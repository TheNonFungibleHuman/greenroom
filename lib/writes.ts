import { randomUUID } from 'crypto'
import { isVideoUrl } from './media-kind'
import { gql } from './buffer'

export type WriteResult<T> =
  | { ok: true; value: T }
  | { ok: false; message: string }

/**
 * Buffer takes media as a public URL, never a file. One helper so the three write
 * paths build the asset array the same way.
 */
function assets(url?: string) {
  if (!url) return []
  // Buffer takes { image } or { video }; the URL decides which.
  return [isVideoUrl(url) ? { video: { url } } : { image: { url } }]
}

/**
 * A thread is service metadata, not a top-level field, and the root post has to be
 * repeated inside it: "the first item is the root post and should match the
 * top-level text". Only the networks that actually have threads get one.
 */
function threadMeta(service: string, thread?: string[]) {
  if (!thread || thread.length < 2) return undefined
  const items = thread.filter(Boolean).map((text) => ({ text, assets: [] }))
  if (items.length < 2) return undefined
  if (service === 'twitter' || service === 'x') return { twitter: { thread: items } }
  return undefined
}

/**
 * Creates a channel-less draft content item.
 *
 * `correlationId` makes this idempotent: a retry with the same UUID in the same
 * organization returns the first content item instead of creating a second one.
 * That matters because the draft step is the one place a timeout could otherwise
 * leave two copies of the same post behind.
 */
export async function createDraftItem(input: {
  organizationId: string
  text: string
  title?: string
  targetDate?: string
  correlationId?: string
  imageUrl?: string
  headless?: boolean
}): Promise<WriteResult<{ id: string }>> {
  const { data } = await gql<{
    createContentItemDraft:
      | { __typename: 'CreateContentItemDraftSuccess'; contentItem: { id: string } }
      | { __typename: string; message?: string }
  }>(
    `mutation CreateDraft($input: CreateContentItemDraftInput!) {
      createContentItemDraft(input: $input) {
        __typename
        ... on CreateContentItemDraftSuccess {
          contentItem { id }
        }
        ... on MutationError { message }
      }
    }`,
    {
      input: {
        organizationId: input.organizationId,
        correlationId: input.correlationId ?? randomUUID(),
        title: input.title,
        targetDate: input.targetDate,
        draft: { text: input.text, aiAssisted: true, assets: assets(input.imageUrl) },
      },
    },
    input.headless ? { orgId: input.organizationId } : undefined,
  )

  const res = data.createContentItemDraft
  if (res.__typename === 'CreateContentItemDraftSuccess' && 'contentItem' in res) {
    return { ok: true, value: { id: res.contentItem.id } }
  }
  return { ok: false, message: ('message' in res && res.message) || 'Buffer rejected the draft.' }
}

export type PromotedPost = { id: string; status: string; dueAt: string | null; channelId?: string }

/**
 * The only path from a channel-less draft to scheduled posts. All-or-nothing:
 * if any post fails validation, none are created, so there is never a half
 * published campaign to clean up.
 */
export async function promoteDraft(input: {
  contentItemId: string
  orgId?: string
  posts: Array<{ channelId: string; text: string; dueAt: string; imageUrl?: string; thread?: string[]; service?: string }>
}): Promise<WriteResult<PromotedPost[]>> {
  const { data } = await gql<{
    promoteContentItemDraftToPosts:
      | {
          __typename: 'PromoteContentItemDraftToPostsSuccess'
          contentItem: { body: { posts?: PromotedPost[] } }
        }
      | { __typename: string; message?: string }
  }>(
    `mutation Promote($input: PromoteContentItemDraftToPostsInput!) {
      promoteContentItemDraftToPosts(input: $input) {
        __typename
        ... on PromoteContentItemDraftToPostsSuccess {
          contentItem {
            body {
              ... on PostContent {
                posts { id status dueAt }
              }
            }
          }
        }
        ... on MutationError { message }
      }
    }`,
    {
      input: {
        id: input.contentItemId,
        posts: input.posts.map((p) => ({
          channelId: p.channelId,
          text: p.text,
          schedulingType: 'automatic',
          mode: 'customScheduled',
          dueAt: p.dueAt,
          aiAssisted: true,
          assets: assets(p.imageUrl),
          ...(threadMeta(p.service ?? '', p.thread) ? { metadata: threadMeta(p.service ?? '', p.thread) } : {}),
        })),
      },
    },
    input.orgId ? { orgId: input.orgId } : undefined,
  )

  const res = data.promoteContentItemDraftToPosts
  if (res.__typename === 'PromoteContentItemDraftToPostsSuccess' && 'contentItem' in res) {
    return { ok: true, value: res.contentItem.body?.posts ?? [] }
  }
  return { ok: false, message: ('message' in res && res.message) || 'Buffer rejected the promotion.' }
}

/**
 * The fallback path, one channel at a time. `createPost` has no idempotency key,
 * so this is only ever called after a promotion failed and never retried blindly.
 */
export async function createPostDirect(input: {
  channelId: string
  text: string
  dueAt: string
  imageUrl?: string
  thread?: string[]
  service?: string
}): Promise<WriteResult<PromotedPost>> {
  const { data } = await gql<{
    createPost:
      | { __typename: 'PostActionSuccess'; post: PromotedPost }
      | { __typename: string; message?: string }
  }>(
    `mutation CreatePost($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on PostActionSuccess { post { id status dueAt } }
        ... on MutationError { message }
      }
    }`,
    {
      input: {
        channelId: input.channelId,
        text: input.text,
        schedulingType: 'automatic',
        mode: 'customScheduled',
        dueAt: input.dueAt,
        aiAssisted: true,
        assets: assets(input.imageUrl),
        ...(threadMeta(input.service ?? '', input.thread)
          ? { metadata: threadMeta(input.service ?? '', input.thread) }
          : {}),
      },
    },
  )

  const res = data.createPost
  if (res.__typename === 'PostActionSuccess' && 'post' in res) {
    return { ok: true, value: res.post }
  }
  return { ok: false, message: ('message' in res && res.message) || 'Buffer rejected the post.' }
}

export type TeamMember = { id: string; name: string; urn: string; email: string }

/**
 * The people who can be mentioned on a content item's thread. Buffer resolves
 * these per subject, so the scope has to be the content item rather than the
 * organization when we have one.
 */
export async function listMembers(scope: {
  contentItemId?: string
  organizationId?: string
}): Promise<TeamMember[]> {
  const input = scope.contentItemId
    ? { scope: { contentItemId: scope.contentItemId } }
    : { scope: { organizationId: scope.organizationId } }

  const { data } = await gql<{
    selectableTeamMembers: { edges: Array<{ node: TeamMember }> }
  }>(
    `query Members($input: SelectableTeamMembersInput!) {
      selectableTeamMembers(input: $input, first: 20) {
        edges { node { id name urn email } }
      }
    }`,
    { input },
  )
  return data.selectableTeamMembers.edges.map((e) => e.node)
}

export type ReviewNote = {
  id: string
  text: string
  authorName: string
  authorRole?: 'client' | 'owner'
  createdAt: string
}

/**
 * The review thread as it exists in Buffer. Reading it back from Buffer rather
 * than from our own store is deliberate: the owner sees the same conversation in
 * Buffer that the client sees here, so there is one thread, not two.
 */
export async function listNotes(contentItemId: string, orgId?: string): Promise<ReviewNote[]> {
  const { data } = await gql<{
    collaborationNotes: {
      edges: Array<{
        node: { id: string; text: string; createdAt: string; author: { name: string } | null }
      }>
    }
  }>(
    `query Notes($input: CollaborationNotesInput!) {
      collaborationNotes(input: $input, first: 50) {
        edges { node { id text createdAt author { name } } }
      }
    }`,
    { input: { subject: { contentItemId } } },
    orgId ? { orgId } : undefined,
  )

  return data.collaborationNotes.edges
    .map((e) => ({
      id: e.node.id,
      text: e.node.text,
      authorName: e.node.author?.name ?? 'Someone',
      createdAt: e.node.createdAt,
    }))
    .reverse()
}

/**
 * Writes a review comment into Buffer's own note thread on the content item, so
 * client feedback lives where the work lives instead of in a separate inbox.
 *
 * A mention is an annotation, not text: typing "@Sam" produces no notification on
 * its own. The annotation carries the member's URN and the exact character span,
 * and `indices` is counted in UTF-16 code units — the same measure `String.length`
 * uses — so the offsets line up with what Buffer stores.
 */
export async function addNote(input: {
  contentItemId: string
  text: string
  orgId?: string
  mention?: { urn: string; name: string }
}): Promise<WriteResult<{ id: string }>> {
  const mentionLabel = input.mention ? `@${input.mention.name}` : null
  const body = mentionLabel ? `${mentionLabel} — ${input.text}` : input.text

  const annotations = mentionLabel
    ? [
        {
          type: 'mention',
          serviceEntityId: input.mention!.urn,
          content: mentionLabel,
          text: mentionLabel,
          indices: [0, mentionLabel.length],
        },
      ]
    : []

  const { data } = await gql<{
    createCollaborationNote:
      | { __typename: 'CreateCollaborationNoteSuccess'; edge: { node: { id: string } } }
      | { __typename: string; message?: string }
  }>(
    `mutation AddNote($input: CreateCollaborationNoteInput!) {
      createCollaborationNote(input: $input) {
        __typename
        ... on CreateCollaborationNoteSuccess { edge { node { id } } }
        ... on MutationError { message }
      }
    }`,
    {
      input: {
        subject: { contentItemId: input.contentItemId },
        text: body,
        annotations,
      },
    },
    input.orgId ? { orgId: input.orgId } : undefined,
  )

  const res = data.createCollaborationNote
  if (res.__typename === 'CreateCollaborationNoteSuccess' && 'edge' in res) {
    return { ok: true, value: { id: res.edge.node.id } }
  }
  return { ok: false, message: ('message' in res && res.message) || 'Buffer rejected the note.' }
}

/**
 * Delete one post. Buffer only allows this while a post is a draft, awaiting approval,
 * scheduled or failed — a publishing or published post is refused, which is the correct
 * safety net for a cleanup like this.
 */
export async function deletePostById(postId: string): Promise<WriteResult<{ id: string }>> {
  const { data } = await gql<{
    deletePost: { __typename: string; message?: string }
  }>(
    `mutation DeletePost($input: DeletePostInput!) {
      deletePost(input: $input) {
        __typename
        ... on MutationError { message }
      }
    }`,
    { input: { id: postId } },
  )

  const res = data.deletePost
  if (!/error/i.test(res.__typename)) return { ok: true, value: { id: postId } }
  return { ok: false, message: res.message ?? 'Buffer refused to delete it.' }
}

/**
 * Delete a content item and the draft posts under it.
 *
 * Buffer refuses while anything is publishing or published, which is the safety we want.
 * The caller removes it from the week either way — a draft the owner cannot delete is a
 * draft they cannot take back.
 */
export async function deleteContentItem(id: string): Promise<WriteResult<{ id: string }>> {
  const { data } = await gql<{
    deleteContentItem: { __typename: string; message?: string }
  }>(
    `mutation DeleteItem($input: DeleteContentItemInput!) {
      deleteContentItem(input: $input) {
        __typename
        ... on MutationError { message }
      }
    }`,
    { input: { id } },
  )

  const res = data.deleteContentItem
  if (!/error/i.test(res.__typename)) return { ok: true, value: { id } }
  return { ok: false, message: res.message ?? 'Buffer refused to delete it.' }
}
