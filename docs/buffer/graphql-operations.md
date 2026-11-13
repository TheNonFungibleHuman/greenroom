# Buffer GraphQL API — operation reference

Extracted from the Buffer developer documentation example pages on 2026-11-13. Every GraphQL
operation below is copied **verbatim** from its source page — operation name, inline
argument objects, field selections, argument order, whitespace, trailing commas and all. Nothing
is reformatted, normalised or "cleaned up". Several pages carry shapes that look inconsistent (a
single enum value where every other page passes a list, a missing comma between arguments); those
are reproduced exactly as published and listed under [Gaps](#gaps), not silently corrected.

Base URL for all sources: `https://developers.buffer.com/examples/<slug>.html`.

## How to read an entry

Each section covers one page, in the order the pages were requested, and has the same five parts:

- **Operation** — the GraphQL document, verbatim from the page's `GraphQL` tab.
- **Variables** — the page's variables JSON, if it publishes one. No page does; see below.
- **Request** — HTTP method, endpoint and headers, taken from the page's `cURL` tab.
- **Example response** — the page's response sample, if it publishes one. No page does.
- **Notes** — the page's prose, verbatim, plus any caveat the page states.

### Two things the source pages do not contain

**No variables JSON block.** All 31 pages pass every value inline in the operation, and the cURL
tab posts a body with a single `query` key — no `variables` key at all. That is why the `Variables`
part of each entry says none was published rather than showing an empty object: a `{}` would be an
invention. If you need a variables form for a build, it has to be split out of the inline arguments
deliberately, and that is a transcription decision, not a quotation.

**No example response.** All 31 pages describe the return shape in prose ("the `PostActionSuccess`
type can be used to retrieve the information for the Post that was created") but print no response
sample. The `Response` part of each entry therefore reads `None published`, and the prose that does
describe the return is quoted under `Notes`.

### Request shape, once

Every page's `cURL` tab is identical apart from the query payload, so the headers are stated once
here and only referenced per entry:

```bash
curl -X POST 'https://api.buffer.com' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -d '{"query": "<the operation, JSON-escaped>"}'
```

- **Method:** `POST`
- **Endpoint:** `https://api.buffer.com` — no path, no `/graphql` suffix, exactly as published.
- **Headers:** `Content-Type: application/json` and `Authorization: Bearer YOUR_API_KEY`.
- **Body:** `{"query": "..."}`. No `variables` key appears on any page.

The escaped query payload inside `-d` is the same document printed in each `Operation` block, so it
is not duplicated entry by entry. That is the only thing omitted from the cURL tabs, and nothing is
lost by it.

## 1. aggregate-post-metrics

`AggregatePostMetrics` (query) · source: <https://developers.buffer.com/examples/aggregate-post-metrics.html>

### Operation

```graphql
query AggregatePostMetrics {
  aggregatedPostMetrics(
    input: {
      organizationId: "some_organization_id"
      startDateTime: "2026-01-01T00:00:00Z"
      endDateTime: "2026-03-31T23:59:59Z"
      channelIds: ["some_channel_id"]
    }
  ) {
    metrics {
      type
      value
      unit
    }
    metricsUpdatedAt
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Aggregate normalized post metrics across a window of sent posts, without paginating through individual posts. Available for personal workflows and automations only, using a personal API key.

The returned `metrics` array always includes a baseline trio — `postCount`, `reactions`, and `comments`. Beyond those, additional metric types are included only when every channel in the filter set supports them.

## 2. create-draft-post

`CreateDraftPost` (mutation) · source: <https://developers.buffer.com/examples/create-draft-post.html>

### Operation

```graphql
mutation CreateDraftPost {
  createPost(input: {
    text: "Hello there, this is a draft post!",
    channelId: "some_channel_id",
    schedulingType: automatic,
    mode: addToQueue,
    saveToDraft: true
  }) {
    ... on PostActionSuccess {
      post {
        id
        text
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Draft posts can be created using the createPost mutation with the `saveToDraft` argument set to `true`.

When saving a post as a draft, there are several required arguments:

- The channel ID that the post is being created for
- The scheduling type to be used for the post (automatic or notification)
- The sharing mode to be used for the post (add the post to the queue, share it now or share it next)
- The content to be used when creating the Post
- The `saveToDraft` flag set to `true` to save the post as a draft instead of scheduling it

When a post is saved as a draft, the post status will be set to 'draft' instead of 'scheduled' and the post will not be published until explicitly scheduled.

When performing the mutation, the PostActionSuccess type can be used to retrieve the information for the Post that was created. Similarly, the MutationError will provide you with information on the error that was triggered when trying to create the post.

## 3. create-idea

`CreateIdea` (mutation) · source: <https://developers.buffer.com/examples/create-idea.html>

### Operation

```graphql
mutation CreateIdea {
  createIdea(input: {
    organizationId: "some_organization_id",
    content: {
      title: "New Idea from GraphQL API"
      text: "This is the text of the new idea created via the GraphQL API."
    }
  }) {
    ... on Idea {
      id
      content {
        title
        text
      }
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Create an idea post for a specified Organization, using the provided content.

## 4. create-image-post

`CreatePost` (mutation) · source: <https://developers.buffer.com/examples/create-image-post.html>

### Operation

```graphql
mutation CreatePost {
  createPost(
    input: {
      text: "Hello there, this is another one!"
      channelId: "some_channel_id"
      schedulingType: automatic
      mode: addToQueue
      assets: [
        {
          image: {
            url: "https://images.unsplash.com/photo-1742850541164-8eb59ecb3282?q=80&w=3388&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
          }
        }
      ]
    }
  ) {
    ... on PostActionSuccess {
      post {
        id
        text
        assets {
          id
          mimeType
        }
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Creating a post with an image works in the same way as creating a text post, with the addition of the `assets` argument. `assets` is an ordered list where each entry specifies exactly one of `image`, `video`, or `document` - for an image post, pass an `image` entry with the URL you want to attach.

> The `url` must point to a publicly accessible file. See [Hosting Media](https://developers.buffer.com/guides/hosting-media.html) for suggested hosts and how to verify a URL works.

## 5. create-instagram-post-with-user-tags

`CreateInstagramPostWithUserTags` (mutation) · source: <https://developers.buffer.com/examples/create-instagram-post-with-user-tags.html>

### Operation

```graphql
mutation CreateInstagramPostWithUserTags {
  createPost(
    input: {
      text: "Your post caption goes here"
      channelId: "your_instagram_channel_id"
      schedulingType: automatic
      mode: addToQueue
      assets: [
        {
          image: {
            url: "https://images.unsplash.com/photo-1742850541164-8eb59ecb3282?q=80&w=3388&auto=format&fit=crop"
            metadata: {
              altText: "Describe the image for accessibility"
              userTags: [
                { handle: "first_account_handle", x: 0.5, y: 0.7 }
                { handle: "second_account_handle", x: 0.5, y: 0.95 }
              ]
            }
          }
        }
      ]
      metadata: { instagram: { type: post, shouldShareToFeed: true } }
    }
  ) {
    ... on PostActionSuccess {
      post {
        id
        text
        assets {
          id
          mimeType
        }
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

User tags let you tag Instagram accounts at a specific point on an image in an Instagram post (not supported for stories). They are attached per image, on the asset's `metadata.userTags` field - not on the Instagram post metadata.

User tags work on posts that are published automatically. They aren't supported on stories.

Each tag is a `UserTagInput` with a `handle` and an `x`/`y` position. The coordinates are **normalized decimal floats between `0.0` and `1.0`**, representing the percentage distance from the **left edge** (`x`) and the **top edge** (`y`) of the image. So `{ x: 0.5, y: 0.5 }` is the center of the image, and `{ x: 0.0, y: 0.0 }` is the top-left corner.

> **Common pitfall:** pass `x` and `y` as numbers, not strings, and as normalized `0.0`-`1.0` values - not raw pixel coordinates. Sending pixel values (e.g. `x: 540` on a 1080px-wide image) or strings causes Instagram's Graph API to reject the post with an error like `Failed to create media container for instagram: (#100) Param user_tags[0]['x'] must be a number less than or equal to 1`. To convert a pixel position, divide by the image's dimension: `x = pixelX / imageWidth`, `y = pixelY / imageHeight`.

Note that `metadata.altText` is required whenever you provide image `metadata`, so it's included alongside `userTags` below.

The `x`/`y` validation rules are enforced by Instagram, so the same constraints apply whether you tag one account or many. See the [UserTag](https://developers.buffer.com/types/UserTag.html) reference for the field definitions, and [Create an Image Post](https://developers.buffer.com/examples/create-image-post.html) for the basics of attaching images.

## 6. create-note-with-mention

`CreateNoteWithMention` (mutation) · source: <https://developers.buffer.com/examples/create-note-with-mention.html>

### Operation

```graphql
mutation CreateNoteWithMention {
  createCollaborationNote(input: {
    subject: { postId: "YOUR_POST_ID" }
    text: "@Alex please review the revised caption."
    annotations: [{
      type: mention
      serviceEntityId: "SELECTED_MEMBER_URN"
      content: "@Alex"
      text: "@Alex"
      indices: [0, 5]
    }]
  }) {
    __typename
    ... on CreateCollaborationNoteSuccess {
      edge {
        node {
          id
          text
          annotations { type serviceEntityId content text indices }
          allowedActions
        }
      }
    }
    ... on MutationError { message }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Create a note mentioning a selected member. This operation is experimental.
Requires `notes:write`; finding the recipient first requires `notes:read`.

Use [Selectable Team Members](https://developers.buffer.com/examples/selectable-team-members.html) to select a recipient from the Post's channel. Replace the example `serviceEntityId` with the selected member's complete `urn`. See [Notes](https://developers.buffer.com/guides/notes.html#add-a-mention) for the full workflow.

For a channel-less draft, find recipients with organization scope and use `{ contentItemId: "YOUR_CONTENT_ITEM_ID" }` as the subject. Update the annotation span when changing the text. Buffer rejects the entire write if any recipient cannot read the subject's Notes.

## 7. create-note

`CreateNote` (mutation) · source: <https://developers.buffer.com/examples/create-note.html>

### Operation

```graphql
mutation CreateNote {
  createCollaborationNote(input: {
    subject: { postId: "YOUR_POST_ID" }
    text: "Please review the revised caption."
    annotations: []
  }) {
    __typename
    ... on CreateCollaborationNoteSuccess {
      edge { cursor node { id text allowedActions } }
    }
    ... on MutationError { message }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Create a note on a post. This operation is experimental.
Requires the `notes:write` scope.

See the [Notes guide](https://developers.buffer.com/guides/notes.html) for the complete workflow and error handling.

For a channel-less draft, replace the subject with `{ contentItemId: "YOUR_CONTENT_ITEM_ID" }`. Use a ContentItem ID, not an Idea-board ID.

## 8. create-scheduled-post

`CreatePost` (mutation) · source: <https://developers.buffer.com/examples/create-scheduled-post.html>

### Operation

```graphql
mutation CreatePost {
  createPost(input: {
    text: "Hello there, this is another one!",
    channelId: "some_channel_id",
    schedulingType: automatic,
    mode: customScheduled,
    dueAt: "2026-03-26T10:28:47.545Z"
  }) {
    ... on PostActionSuccess {
      post {
        id
        text
        assets {
          id
          mimeType
        }
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Scheduled posts can be created using the createPost mutation with the `customScheduled` mode and a `dueAt` timestamp.

When creating a scheduled post, there are several required arguments:

- The channel ID that the post is being created for
- The scheduling type to be used for the post (automatic or notification)
- The sharing mode set to `customScheduled` to schedule the post for a specific time
- The `dueAt` timestamp for when the post should be published
- The text to be used when creating the Post

When performing the mutation, the PostActionSuccess type can be used to retrieve the information for the Post that was created. Similarly, the MutationError will provide you with information on the error that was triggered when trying to create the post.

## 9. create-tag

`CreateTag` (mutation) · source: <https://developers.buffer.com/examples/create-tag.html>

### Operation

```graphql
mutation CreateTag {
  createTag(input: {
    organizationId: "some_organization_id",
    tag: {
      name: "Summer sales"
      color: "#F523F1"
    }
  }) {
    ... on TagActionSuccess {
      tag {
        id
        name
        color
        colorName
        isLocked
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Create a tag in an organization, giving it a name and a color. This operation is experimental.
Names must be unique within the organization, and `color` is a six-digit hex triplet. Requires the `posts:write` scope.

## 10. create-text-post

`CreatePost` (mutation) · source: <https://developers.buffer.com/examples/create-text-post.html>

### Operation

```graphql
mutation CreatePost {
  createPost(input: {
    text: "Hello there, this is another one!",
    channelId: "some_channel_id",
    schedulingType: automatic,
    mode: addToQueue
  }) {
    ... on PostActionSuccess {
      post {
        id
        text
        assets {
          id
          mimeType
        }
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Text posts can be created using the createPost mutation.

When creating a post, there are several required arguments:

- The channel ID that the post is being created for
- The scheduling type to be used for the post (automatic or notification)
- The sharing mode to be used for the post (add the post to the queue, share it now or share it next)
- The text to be used when creating the Post

When performing the mutation, the PostActionSuccess type can be used to retrieve the information for the Post that was created. Similarly, the MutationError will provide you with information on the error that was triggered when trying to create the post.

## 11. create-threaded-post

`CreateThreadedPost` (mutation) · source: <https://developers.buffer.com/examples/create-threaded-post.html>

### Operation

```graphql
mutation CreateThreadedPost {
  createPost(
    input: {
      text: "This is the first post in my thread."
      channelId: "some_channel_id"
      schedulingType: automatic
      mode: addToQueue
      metadata: {
        twitter: {
          thread: [
            { text: "This is the first post in my thread." }
            { text: "Here's the second post, replying to the first." }
            { text: "And the third post wraps everything up." }
          ]
        }
      }
    }
  ) {
    ... on PostActionSuccess {
      post {
        id
        status
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Threaded posts (for example a Twitter/X thread or a Bluesky, Threads, or Mastodon thread) are created with the `createPost` mutation by passing a `thread` array inside the service-specific `metadata`. Each entry in the array is one post in the thread, and they are published in order, each replying to the previous one.

> **Important:** every post in the thread - including the first one - must be provided as an item in the `thread` array. The thread array is the source of truth for what gets published. The top-level `text` on `CreatePostInput` should be set to the same value as the **first** item in the `thread` array so the two stay in sync.

For example, for a three-post thread you have to provide all three posts as `thread` entries, and the top-level `text` repeats the first entry's text.

The same pattern applies to the other services that support threads - swap `twitter` for `bluesky`, `threads`, or `mastodon` in the `metadata` object. Each `ThreadedPostInput` also accepts an ordered `assets` list if you want to attach media to an individual post in the thread.

## 12. create-video-post

`CreatePost` (mutation) · source: <https://developers.buffer.com/examples/create-video-post.html>

### Operation

```graphql
mutation CreatePost {
  createPost(
    input: {
      text: "Hello there, this is another one!"
      channelId: "some_channel_id"
      schedulingType: automatic
      mode: addToQueue
      assets: [
        {
          video: {
            url: "https://example.com/video.mp4"
            metadata: { thumbnailOffset: 2000 }
          }
        }
      ]
    }
  ) {
    ... on PostActionSuccess {
      post {
        id
        text
        assets {
          source
        }
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Creating a post with a video works in the same way as creating a text post, with the addition of a `video` entry in the `assets` array. `assets` is an ordered list where each entry specifies exactly one of `image`, `video`, or `document` - pass a `video` entry with the URL you want to attach.

To set the video thumbnail, choose which frame to use with `metadata.thumbnailOffset` - a millisecond offset into the video - on Instagram, TikTok, or Pinterest.

> The asset `url` must point to a publicly accessible file. See [Hosting Media](https://developers.buffer.com/guides/hosting-media.html) for suggested hosts and how to verify a URL works.

## 13. delete-note

`DeleteNote` (mutation) · source: <https://developers.buffer.com/examples/delete-note.html>

### Operation

```graphql
mutation DeleteNote {
  deleteCollaborationNote(input: { noteId: "YOUR_NOTE_ID" }) {
    __typename
    ... on DeleteCollaborationNoteSuccess { noteId }
    ... on MutationError { message }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Permanently delete a note. This operation is experimental.
Requires the `notes:write` scope.

See the [Notes guide](https://developers.buffer.com/guides/notes.html) for the complete workflow and error handling.

Deletion cannot be undone. Ask the person to confirm before deleting.

## 14. delete-tag

`DeleteTag` (mutation) · source: <https://developers.buffer.com/examples/delete-tag.html>

### Operation

```graphql
mutation DeleteTag {
  deleteTag(input: {
    id: "some_tag_id"
  }) {
    ... on DeleteTagActionSuccess {
      id
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Delete a tag. Posts, ideas and content items carrying it are kept — the tag is removed from them. This operation is experimental.
The deletion cannot be undone. Requires the `posts:write` scope.

## 15. get-channel

`GetChannel` (query) · source: <https://developers.buffer.com/examples/get-channel.html>

### Operation

```graphql
query GetChannel {
  channel(input: {
    id: "some_channel_id"
  }) {
    id
    name
    displayName
    service
    avatar
    isQueuePaused
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch a single channel by its ID.

## 16. get-channels

`GetChannels` (query) · source: <https://developers.buffer.com/examples/get-channels.html>

### Operation

```graphql
query GetChannels {
  channels(input: {
    organizationId: "some_organization_id"
  }) {
    id
    name
    displayName
    service
    avatar
    isQueuePaused
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch all channels for the provided Organization ID.

## 17. get-filtered-channels

`GetChannels` (query) · source: <https://developers.buffer.com/examples/get-filtered-channels.html>

### Operation

```graphql
query GetChannels {
  channels(input: {
    organizationId: "some_organization_id",
    filter:{
      isLocked: false
    }
  }) {
    id
    name
    displayName
    service
    avatar
    isQueuePaused
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch all channels for the provided Organization ID.

## 18. get-organizations

`GetOrganizations` (query) · source: <https://developers.buffer.com/examples/get-organizations.html>

### Operation

```graphql
query GetOrganizations {
  account {
    organizations {
      id
      name
      ownerEmail
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch all of the organizations that belong to the authenticated account.

## 19. get-paginated-posts

`GetPosts` (query) · source: <https://developers.buffer.com/examples/get-paginated-posts.html>

### Operation

```graphql
query GetPosts {
  posts(
    after: "id_to_start_after",
    first: 20,
    input: {organizationId: "some_organization_id", filter: {status: [sent], channelIds: ["some_channel_id"]}}
  ) {
    pageInfo {
      startCursor
      endCursor
      hasNextPage
    }
    edges {
      node {
        id
        text
        createdAt
        channelId
      }
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch a list of posts with support for pagination.

## 20. get-post-metrics

`GetPostMetrics` (query) · source: <https://developers.buffer.com/examples/get-post-metrics.html>

### Operation

```graphql
query GetPostMetrics {
  post(input: { id: "some_post_id" }) {
    id
    text
    channelId
    metrics {
      type
      name
      value
      unit
    }
    metricsUpdatedAt
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch performance metrics for a single post. Available for personal workflows and automations only, using a personal API key.

## 21. get-posts-for-channels

`GetPostsForChannels` (query) · source: <https://developers.buffer.com/examples/get-posts-for-channels.html>

### Operation

```graphql
query GetPostsForChannels {
  posts(
    input: {organizationId: "some_organization_id", sort: [{ field: dueAt, direction: desc  }, { field: createdAt, direction: desc  }] , filter: {status: sent, channelIds: ["some_channel_id"]}}
  ) {
    edges {
      node {
        id
        text
        createdAt
        channelId
      }
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch a list of posts for a specific set of Channel IDs.

## 22. get-posts-with-assets

`GetPostsWithAssets` (query) · source: <https://developers.buffer.com/examples/get-posts-with-assets.html>

### Operation

```graphql
query GetPostsWithAssets {
  posts(
    input: {organizationId: "some_organization_id", filter: {status: [sent], channelIds: ["some_channel_id"]}}
  ) {
    edges {
      node {
        id
        text
        createdAt
        channelId
        assets {
          thumbnail
          mimeType
          source
          ... on ImageAsset {
            image {
              altText
              width
              height
            }
          }
        }
      }
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch a list of posts along with their associated assets (images, videos, etc.) for a specific set of Channel IDs.

## 23. get-posts-with-metrics

`GetPostsWithMetrics` (query) · source: <https://developers.buffer.com/examples/get-posts-with-metrics.html>

### Operation

```graphql
query GetPostsWithMetrics {
  posts(
    first: 20
    input: {
      organizationId: "some_organization_id"
      filter: { status: [sent], channelIds: ["some_channel_id"] }
    }
  ) {
    edges {
      node {
        id
        text
        dueAt
        channelId
        metrics {
          type
          name
          value
          unit
        }
        metricsUpdatedAt
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch a paginated list of sent posts together with their performance metrics. Available for personal workflows and automations only, using a personal API key.

## 24. get-quarterly-performance-report

`QuarterlyPerformanceReport` (query) · source: <https://developers.buffer.com/examples/get-quarterly-performance-report.html>

### Operation

```graphql
query QuarterlyPerformanceReport {
  aggregatedPostMetrics(
    input: {
      organizationId: "some_organization_id"
      startDateTime: "2026-01-01T00:00:00Z"
      endDateTime: "2026-03-31T23:59:59Z"
      channelIds: ["some_channel_id", "another_channel_id"]
      tags: { in: ["some_tag_id"] }
    }
  ) {
    metrics {
      type
      name
      value
      unit
    }
    metricsUpdatedAt
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Roll up a quarter of publishing activity into a single aggregate. Useful for BI exports, board-deck stats, or year-on-year comparisons without paginating through every post.

Available for personal workflows and automations only, using a personal API key. The aggregation window is capped to 365 days.

The result includes a synthetic `postCount` entry (number of matched posts in the window) alongside the metric aggregates. To compare quarters, run the query twice with different `startDateTime`/`endDateTime` windows and diff the values client-side.

## 25. get-scheduled-posts

`GetScheduledPosts` (query) · source: <https://developers.buffer.com/examples/get-scheduled-posts.html>

### Operation

```graphql
query GetScheduledPosts {
  posts(
    input: {organizationId: "some_organization_id", sort: [{ field: dueAt, direction: asc  }, { field: createdAt, direction: desc  }] filter: {status: [scheduled]}}
  ) {
    edges {
      node {
        id
        text
        createdAt
      }
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

Fetch a list of posts that are scheduled for future publishing.

## 26. get-tag

`GetTag` (query) · source: <https://developers.buffer.com/examples/get-tag.html>

### Operation

```graphql
query GetTag {
  tag(input: {
    id: "some_tag_id"
  }) {
    id
    name
    color
    colorName
    isLocked
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Fetch a single tag by its ID. This operation is experimental.

## 27. get-tags

`GetTags` (query) · source: <https://developers.buffer.com/examples/get-tags.html>

### Operation

```graphql
query GetTags {
  tagsV2(
    after: "cursor_to_start_after",
    first: 20,
    input: {organizationId: "some_organization_id", filter: {isLocked: false}}
  ) {
    pageInfo {
      startCursor
      endCursor
      hasNextPage
    }
    edges {
      node {
        id
        name
        color
        colorName
        isLocked
      }
    }
    totalCount
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Fetch a page of an organization's tags, sorted by name. This operation is experimental.
Pass the previous page's `pageInfo.endCursor` as `after` to fetch the next page.

## 28. list-notes

`ListNotes` (query) · source: <https://developers.buffer.com/examples/list-notes.html>

### Operation

```graphql
query ListNotes {
  collaborationNotes(input: { subject: { postId: "YOUR_POST_ID" } }, first: 10, after: null) {
    edges {
      cursor
      node {
        id
        text
        annotations { type text content indices url displayValue serviceEntityId }
        authorId
        author { id name }
        allowedActions
        createdAt
        updatedAt
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

List notes on a post, newest first. This operation is experimental.
Requires the `notes:read` scope.

See the [Notes guide](https://developers.buffer.com/guides/notes.html) for the complete workflow and error handling.

For a channel-less draft, replace the subject with `{ contentItemId: "YOUR_CONTENT_ITEM_ID" }`. Use a ContentItem ID, not an Idea-board ID.

## 29. selectable-team-members

`SelectableTeamMembers` (query) · source: <https://developers.buffer.com/examples/selectable-team-members.html>

### Operation

```graphql
query SelectableTeamMembers {
  selectableTeamMembers(
    input: {
      scope: { channelId: "YOUR_CHANNEL_ID" }
      search: "alex"
    }
    first: 20
    after: null
  ) {
    edges {
      cursor
      node { id urn name email avatar isLocked }
    }
    pageInfo { hasNextPage endCursor }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Find selectable team members on a channel. This operation is experimental.
Requires the `notes:read` scope.

See [Team Members](https://developers.buffer.com/guides/team-members.html) for scopes, search and pagination, and [Notes](https://developers.buffer.com/guides/notes.html#add-a-mention) to use a returned URN in a mention.

For organization members, replace `scope` with `{ organizationId: "YOUR_ORGANIZATION_ID" }`. Omit `search` to list all eligible members. Reset `after` when the scope or search changes.

## 30. update-note

`UpdateNote` (mutation) · source: <https://developers.buffer.com/examples/update-note.html>

### Operation

```graphql
mutation UpdateNote {
  updateCollaborationNote(input: {
    noteId: "YOUR_NOTE_ID"
    text: "The revised caption is ready for review."
    annotations: []
  }) {
    __typename
    ... on UpdateCollaborationNoteSuccess { note { id text allowedActions } }
    ... on MutationError { message }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Replace a note's text and annotations. This operation is experimental.
Requires `notes:write`. This example clears existing annotations with `annotations: []`.

See the [Notes guide](https://developers.buffer.com/guides/notes.html) for the complete workflow and error handling.

An update replaces both text and annotations. Omitting annotations, passing null, or using an empty array clears existing annotations.

## 31. update-tag

`UpdateTag` (mutation) · source: <https://developers.buffer.com/examples/update-tag.html>

### Operation

```graphql
mutation UpdateTag {
  updateTag(input: {
    id: "some_tag_id",
    tag: {
      name: "Summer sales 2026"
      color: "#2AF598"
    }
  }) {
    ... on TagActionSuccess {
      tag {
        id
        name
        color
        colorName
        isLocked
      }
    }
    ... on MutationError {
      message
    }
  }
}
```

### Variables

None published. Every argument is inline in the operation above; the page's cURL body is
`{"query": "..."}` with no `variables` key.

### Request

`POST https://api.buffer.com` with `Content-Type: application/json` and
`Authorization: Bearer YOUR_API_KEY`. Full cURL shape: see [Request shape, once](#request-shape-once).

### Example response

None published on this page.

### Notes

> **Experimental API surface** This example uses an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways. Pin to a specific schema snapshot from the [API Changelog](https://developers.buffer.com/changelog.html) if you need stability.

Rename or recolor an existing tag. This operation is experimental.
Both fields are replaced, so send the current value for the one you are not changing. Requires the `posts:write` scope.

## Field inventory

Everything below is deduplicated and counted from the 31 operations above. Names in the first
three subsections are taken from the operation text itself. The last subsection is resolved against
`https://developers.buffer.com/reference.html` and is marked as such, because the example pages
never name an enum type or an input type in full — they only use the values and fields.

**Totals:** 31 operations — 15 mutations and 16 queries, using 12 distinct mutation names and 15 distinct query names.

### Mutation names

| Operation name | Pages |
| --- | --- |
| `CreateDraftPost` | `create-draft-post` |
| `CreateIdea` | `create-idea` |
| `CreatePost` | `create-image-post`, `create-scheduled-post`, `create-text-post`, `create-video-post` |
| `CreateInstagramPostWithUserTags` | `create-instagram-post-with-user-tags` |
| `CreateNoteWithMention` | `create-note-with-mention` |
| `CreateNote` | `create-note` |
| `CreateTag` | `create-tag` |
| `CreateThreadedPost` | `create-threaded-post` |
| `DeleteNote` | `delete-note` |
| `DeleteTag` | `delete-tag` |
| `UpdateNote` | `update-note` |
| `UpdateTag` | `update-tag` |

`CreatePost` is published on five different pages with five different inputs. They are the same
operation name and must not be merged into one: the arguments differ per page.

### Query names

| Operation name | Pages |
| --- | --- |
| `AggregatePostMetrics` | `aggregate-post-metrics` |
| `GetChannel` | `get-channel` |
| `GetChannels` | `get-channels`, `get-filtered-channels` |
| `GetOrganizations` | `get-organizations` |
| `GetPosts` | `get-paginated-posts` |
| `GetPostMetrics` | `get-post-metrics` |
| `GetPostsForChannels` | `get-posts-for-channels` |
| `GetPostsWithAssets` | `get-posts-with-assets` |
| `GetPostsWithMetrics` | `get-posts-with-metrics` |
| `QuarterlyPerformanceReport` | `get-quarterly-performance-report` |
| `GetScheduledPosts` | `get-scheduled-posts` |
| `GetTag` | `get-tag` |
| `GetTags` | `get-tags` |
| `ListNotes` | `list-notes` |
| `SelectableTeamMembers` | `selectable-team-members` |

`GetChannels` appears twice — `get-channels` and `get-filtered-channels` — differing only in the
`filter` argument.

### Root fields

Fields called on `Query` or `Mutation`, in page order, deduplicated:

`aggregatedPostMetrics`, `createPost`, `createIdea`, `createCollaborationNote`, `createTag`, `deleteCollaborationNote`, `deleteTag`, `channel`, `channels`, `account`, `posts`, `post`, `tag`, `tagsV2`, `collaborationNotes`, `selectableTeamMembers`, `updateCollaborationNote`, `updateTag`

### Argument and input object field names

Every `name:` key that appears inside an argument or an input object, across all 31 operations
(string literals excluded, so timestamps and URLs do not leak in):

`input`, `organizationId`, `startDateTime`, `endDateTime`, `channelIds`, `text`, `channelId`, `schedulingType`, `mode`, `saveToDraft`, `content`, `title`, `assets`, `image`, `url`, `metadata`, `altText`, `userTags`, `handle`, `x`, `y`, `instagram`, `type`, `shouldShareToFeed`, `subject`, `postId`, `annotations`, `serviceEntityId`, `indices`, `dueAt`, `tag`, `name`, `color`, `twitter`, `thread`, `video`, `thumbnailOffset`, `noteId`, `id`, `filter`, `isLocked`, `after`, `first`, `status`, `sort`, `field`, `direction`, `tags`, `in`, `scope`, `search`

### Fragment type conditions

Types named in `... on <Type>` inline fragments:

`PostActionSuccess`, `MutationError`, `Idea`, `CreateCollaborationNoteSuccess`, `TagActionSuccess`, `DeleteCollaborationNoteSuccess`, `DeleteTagActionSuccess`, `ImageAsset`, `UpdateCollaborationNoteSuccess`

### Enum values seen in the operations

Only the literal values. The example pages never state which enum a value belongs to; the mapping
is in the resolved table below.

| Value | Where it appears |
| --- | --- |
| `automatic` | `schedulingType`, on every post-creating page |
| `addToQueue` | `mode`, on the draft/image/text/video/Instagram/thread pages |
| `customScheduled` | `mode`, `create-scheduled-post` |
| `post` | `metadata.instagram.type` |
| `mention` | `annotations[].type`, `create-note-with-mention` |
| `sent` | `filter.status`, `get-paginated-posts`, `get-posts-for-channels`, `get-posts-with-assets`, `get-posts-with-metrics` |
| `scheduled` | `filter.status`, `get-scheduled-posts` |
| `dueAt` | `sort[].field`, `get-posts-for-channels`, `get-scheduled-posts` |
| `createdAt` | `sort[].field`, `get-posts-for-channels`, `get-scheduled-posts` |
| `desc` | `sort[].direction`, those two pages |
| `asc` | `sort[].direction`, `get-scheduled-posts` |

### Scalars and literals seen in the operations

- **Strings** — IDs (`"some_organization_id"`, `"some_channel_id"`, `"some_tag_id"`, `"some_post_id"`, `"YOUR_NOTE_ID"`, `"YOUR_POST_ID"`, `"YOUR_CHANNEL_ID"`, `"SELECTED_MEMBER_URN"`, `"YOUR_CONTENT_ITEM_ID"` in prose), ISO-8601 timestamps (`"2026-01-01T00:00:00Z"`, `"2026-03-31T23:59:59Z"`, `"2026-03-26T10:28:47.545Z"`), copy text, one image URL, one video URL, and two hex colours (`"#F523F1"`, `"#2AF598"`).
- **Integers** — `first: 20`, `first: 10`, `thumbnailOffset: 2000`, `indices: [0, 5]`.
- **Floats** — `x`/`y` user-tag coordinates `0.5`, `0.7`, `0.95`.
- **Booleans** — `true` (`saveToDraft`, `shouldShareToFeed`), `false` (`filter.isLocked`).
- **Null** — `after: null` on `list-notes` and `selectable-team-members`.
- **Empty list** — `annotations: []` on `create-note`, `update-note`.

### Resolved against the API reference

Not from the example pages. Every example uses bare enum values and inline input objects without
naming their types, so the names below were read from the generated reference at
`https://developers.buffer.com/reference.html` (fetched 2026-11-13) and are listed for the values
the examples actually use. Nothing here was inferred.

#### Enums

| Enum | Values | Used by the examples as |
| --- | --- | --- |
| `SchedulingType` | `automatic`, `notification` | `schedulingType` |
| `ShareMode` | `addToQueue`, `customScheduled`, `shareNext`, `shareNow` | `mode` |
| `PostStatus` | `draft`, `error`, `needs_approval`, `scheduled`, `sending`, `sent` | `filter.status` |
| `PostSortableKey` | `dueAt`, `createdAt` | `sort[].field` |
| `SortDirection` | `asc`, `desc` | `sort[].direction` |
| `AnnotationType` | `annotation`, `bold`, `bulletedListItem`, `cashtag`, `hashtag`, `heading`, `italic`, `mention`, `orderedListItem`, `strikethrough`, `url` | `annotations[].type` |
| `PostType` | `carousel`, `event`, `ghost_post`, `offer`, `post`, `reel`, `short`, `story`, `thread`, `whats_new` | `metadata.instagram.type` |
| `PostMetricType` | `averageTimeWatched`, `clicks`, `comments`, `engagementRate`, `favorites`, `follows`, `freeSubscriptions`, `impressions`, `likes`, `link_clicks`, `other`, `paidSubscriptions`, `postCount`, `quotes`, `reach`, `reactions`, `reblogs`, `repins`, `replies`, `reposts`, `retweets`, `saves`, `shares`, `totalTimeWatched`, `viewers`, `views` | `metrics.type` |
| `PostMetricUnit` | `count`, `percentage` | `metrics.unit` |

Two `PostMetricType` members, `freeSubscriptions` and `paidSubscriptions`, are marked experimental in
the reference. The `metrics` pages select `type` and `unit` but pass no value for either, so these
two enums are only observed as selected fields, never as literals.

#### Input types, and the fields the examples pass to them

| Input type | Fields of that type in the reference |
| --- | --- |
| `CreatePostInput` | `aiAssisted`, `assets`, `channelId`, `draftId`, `dueAt`, `ideaId`, `metadata`, `mode`, `needsApproval`, `saveToDraft`, `schedulingType`, `source`, `tagIds`, `text` |
| `PostInputMetaData` | `bluesky`, `facebook`, `google`, `instagram`, `linkedin`, `mastodon`, `pinterest`, `substack`, `threads`, `tiktok`, `twitter`, `youtube` |
| `AssetInput` | `document`, `image`, `link`, `video` |
| `ImageAssetInput` | `metadata`, `thumbnailUrl`, `url` |
| `ImageMetadataInput` | `altText`, `animatedThumbnail`, `dimensions`, `userTags` |
| `UserTagInput` | `handle`, `x`, `y` |
| `VideoAssetInput` | `metadata`, `thumbnailUrl`, `url` |
| `VideoMetadataInput` | `thumbnailOffset`, `title` |
| `InstagramPostMetadataInput` | `firstComment`, `geolocation`, `isAiGenerated`, `link`, `shouldShareToFeed`, `stickerFields`, `type` |
| `TwitterPostMetadataInput` | `isAiGenerated`, `retweet`, `thread` |
| `ThreadedPostInput` | `assets`, `metadata`, `text` |
| `AggregatedPostMetricsInput` | `channelIds`, `endDateTime`, `organizationId`, `startDateTime`, `tags` |
| `TagComparator` | `in`, `isEmpty` |
| `PostsInput` | `filter`, `organizationId`, `sort` |
| `PostsFiltersInput` | `channelIds`, `dueAt`, `dueAtPresence`, `endDate`, `postTypes`, `startDate`, `status`, `tagIds`, `tags`, `createdAt` |
| `PostSortInput` | `direction`, `field` |
| `PostInput` | `id` |
| `ChannelsInput` | `filter`, `organizationId` |
| `ChannelsFiltersInput` | `isLocked`, `product` |
| `CreateIdeaInput` | `content`, `cta`, `group`, `organizationId`, `templateId` |
| `IdeaContentInput` | `aiAssisted`, `date`, `media`, `services`, `tags`, `text`, `title` |
| `CreateTagInput` | `organizationId`, `tag` |
| `TagToCreateInput` | `color`, `name` |
| `UpdateTagInput` | `id`, `tag` |
| `TagToUpdateInput` | `color`, `name` |
| `DeleteTagInput` | `id` |
| `CreateCollaborationNoteInput` | `annotations`, `subject`, `text` |
| `AnnotationInput` | `content`, `displayValue`, `indices`, `serviceEntityId`, `text`, `type`, `url` |
| `CollaborationNoteSubjectInput` | `contentItemId`, `postId` |
| `UpdateCollaborationNoteInput` | `annotations`, `noteId`, `text` |
| `DeleteCollaborationNoteInput` | `noteId` |
| `CollaborationNotesInput` | `subject` |
| `SelectableTeamMembersInput` | `scope`, `search` |
| `TagsInput` | `filter`, `organizationId` |

Names the pages state in prose, which therefore need no resolution: `CreatePostInput`, `ThreadedPostInput`, `UserTagInput`.

#### Scalars the examples populate

Built-in scalars holding the literals listed above: `String`, `Int`, `Float`, `Boolean`, `ID`.
Custom scalars of the same values, per the reference: `ChannelId`, `PostId`, `TagId`, `OrganizationId`, `NoteId`, `ContentItemId`, `AccountId` (all serialised as strings in the examples, e.g. `"some_channel_id"`), and `DateTime` (ISO-8601, e.g. `"2026-01-01T00:00:00Z"`).

#### Return-side types the examples fragment on

| Type | Kind in the reference | Fields the examples select |
| --- | --- | --- |
| `PostActionSuccess` | type | `post { id text assets { ... } }` |
| `MutationError` | interface | `message` |
| `TagActionSuccess` | type | `tag { id name color colorName isLocked }` |
| `DeleteTagActionSuccess` | type | `id` |
| `Idea` | type | `id content { title text }` |
| `CreateCollaborationNoteSuccess` | type | `edge { cursor node { ... } }` |
| `DeleteCollaborationNoteSuccess` | type | `noteId` |
| `UpdateCollaborationNoteSuccess` | type | `note { id text allowedActions }` |
| `ImageAsset` | type, implements `Asset` | `image { altText width height }` |
| `Asset` | interface | `id mimeType source thumbnail type` |

`MutationError` is an interface (`message: String!`) implemented by the concrete error types, which
is why `... on MutationError { message }` resolves on payloads whose possible types are objects such
as `InvalidInputError` and `LimitReachedError`.

## Gaps

### Pages that failed to fetch

None. All 31 requested slugs returned HTTP 200 and parsed. Each page yielded exactly five code
blocks (`graphql`, `bash`, `javascript`, `python`, `php`); no page was truncated and no `graphql`
block was cut short.

### Content the pages do not publish

These are absences in the source, not failures of the extraction. Nothing was invented to fill
them.

| Wanted | Status across all 31 pages |
| --- | --- |
| Variables JSON block | Not present on any page. Values are inline in each operation, and the cURL body has no `variables` key. |
| Example response | Not present on any page. Return shapes are described in prose only, quoted under each entry's Notes. |
| Required scopes | Stated in prose on the notes and tags pages only (`notes:read`, `notes:write`, `posts:write`). Other pages state none. |
| Rate limits, pagination limits | Stated on none of these pages. The `tagsV2` reference notes a 100-tag page cap; the example uses `first: 20`. |

### Referenced but not defined on the example pages

Every type in this list is used by an operation above, and none of the 31 pages defines any of
them. The first group is pinned to a definition in `https://developers.buffer.com/reference.html`
and is resolved in the inventory; the second is what no page I fetched settles.

**Resolved against the reference, not seen defined on the pages:**

- Enum types behind the bare values: `SchedulingType`, `ShareMode`, `PostStatus`, `PostSortableKey`, `SortDirection`, `AnnotationType`, `PostType`, `PostMetricType`, `PostMetricUnit`.
- Input types behind the inline argument objects: `CreatePostInput`, `PostInputMetaData`, `AssetInput`, `ImageAssetInput`, `ImageMetadataInput`, `VideoAssetInput`, `VideoMetadataInput`, `InstagramPostMetadataInput`, `TwitterPostMetadataInput`, `ThreadedPostInput`, `AggregatedPostMetricsInput`, `TagComparator`, `PostsInput`, `PostsFiltersInput`, `PostSortInput`, `PostInput`, `ChannelsInput`, `ChannelsFiltersInput`, `CreateIdeaInput`, `IdeaContentInput`, `CreateTagInput`, `TagToCreateInput`, `UpdateTagInput`, `TagToUpdateInput`, `DeleteTagInput`, `CreateCollaborationNoteInput`, `AnnotationInput`, `CollaborationNoteSubjectInput`, `UpdateCollaborationNoteInput`, `DeleteCollaborationNoteInput`, `CollaborationNotesInput`, `SelectableTeamMembersInput`, `TagsInput`.
- Output types behind the fragments: `PostActionSuccess`, `MutationError`, `TagActionSuccess`, `DeleteTagActionSuccess`, `Idea`, `CreateCollaborationNoteSuccess`, `DeleteCollaborationNoteSuccess`, `UpdateCollaborationNoteSuccess`, `ImageAsset`, `Asset`.
- The payload union each mutation returns, none of them named on the pages: `PostActionPayload` (`PostActionSuccess` + `NotFoundError`, `UnauthorizedError`, `UnexpectedError`, `RestProxyError`, `LimitReachedError`, `InvalidInputError`), `CreateIdeaPayload` (`Idea`, `IdeaResponse` + errors), `CreateTagPayload` and `UpdateTagPayload` (`TagActionSuccess` + errors), `DeleteTagPayload` (`DeleteTagActionSuccess` + errors), `CreateCollaborationNotePayload` (`CreateCollaborationNoteSuccess` + `CollaborationNoteThreadClosedError` + errors), `UpdateCollaborationNotePayload` (`UpdateCollaborationNoteSuccess` + `InvalidInputError`), `DeleteCollaborationNotePayload` (`DeleteCollaborationNoteSuccess` + `VoidMutationError`).

**Not resolved by anything I fetched:**

- Which payload branches each page expects. `create-idea` handles `Idea` but `CreateIdeaPayload` also carries `IdeaResponse`, so a build that copies the page verbatim leaves that branch unselected and `__typename` is the only way to tell them apart. No page selects `__typename` on the idea mutation.
- Which metric `type` values a given channel actually returns. The enum is listed above; the pages only promise the baseline trio `postCount`, `reactions`, `comments` and say the rest depend on channel support.
- OAuth scopes for any page that does not state them. The notes and tags pages name theirs (`notes:read`, `notes:write`, `posts:write`); the posts, channels, organizations and metrics pages name none.

### Inconsistencies between pages

Reproduced verbatim above, listed here so nobody cargo-cults them:

- `filter: {status: sent}` on `get-posts-for-channels` passes a single value, while `PostsFiltersInput.status` is `[PostStatus!]` and every other page passes a list (`[sent]`). GraphQL's list input coercion makes the single value legal, but it is inconsistent with the other four pages.
- `get-scheduled-posts` writes `direction: desc  ]` with a double space and no comma before the next argument (`] filter: {status: [scheduled]}`). Commas are insignificant in GraphQL, so this parses; it is copied as published.
- `get-posts-for-channels` also carries a stray double space in `direction: desc  }`.
- `create-image-post` and `create-video-post` both name their operation `CreatePost`, as do `create-text-post` and `create-scheduled-post`. Four documents, one name, four different inputs.

### How this was verified

- Each of the 31 `graphql` blocks was compared character for character against two independent copies on the page: the syntax-highlighted `<pre>` rendering and the raw text in the copy button's `data-code` attribute. Both copies agree on all 155 code blocks, and the 31 retained blocks match the final `graphql` blocks here exactly — zero mismatches.
- The prose under `Notes` was cross-checked against each page's own `text/markdown` export for a sample of pages. The only differences are that the export drops the experimental callout (which is rendered on the page and kept here, as a blockquote) and that its links point at `.md` where these point at `.html`.
- The extraction is reproducible: the source HTML, the scripts and the intermediate JSON sit in `.audit/buffer-extract/`, and re-running them regenerates this file byte for byte.
