# Buffer API — Engineering Dossier

Distilled from the official Buffer API guides at `https://developers.buffer.com/guides/<slug>.html`, plus `/changelog.html` and `/roadmap.html`. Site navigation boilerplate is excluded; only guide bodies are represented.

Provenance rule for this document: every value below was read from a Buffer page. Where a guide defers a detail to another page, that is recorded under **Gaps** rather than filled in from assumption.

Source pages read: 22 guides + changelog + roadmap = 24. All returned HTTP 200. Read dates per the pages themselves: changelog runs **January 28, 2026 → November 12, 2026**; roadmap "Last updated: **November 12, 2026**".

---

## introduction

- The API is GraphQL. "The Buffer API gives you programmatic access to your Buffer account."
- Single endpoint, stated verbatim:
  ```
  https://api.buffer.com
  ```
- Stated capabilities, verbatim:
  - **Create posts:** Schedule text and image posts to any connected channel
  - **Delete posts:** Remove scheduled or sent posts
  - **Create ideas:** Save content ideas for later
  - **Retrieve channels:** List and filter your connected social media profiles
  - **Retrieve posts:** Fetch scheduled, sent, and draft posts
  - **Retrieve organizations:** Access organization and account data
- Rationale given for GraphQL: "instead of hitting different URLs for different resources, you send queries to a single endpoint".
- Support channels: Help Center FAQ `https://support.buffer.com/articles/using-buffers-api-GtIYIQilz5`, and a Discord developer community (`https://discord.gg/9skbzTz6vQ`).
- Note the wording "text and image posts" — see **Gotchas** for the conflict with `hosting-media`, which documents video and document assets.

---

## getting-started

- Prerequisites: a Buffer account (`https://buffer.com/signup`) and an API key.
- API key is created at `https://publish.buffer.com/settings/api`.
- Supported operations, verbatim list: Post Creation, Post Deletion, Post Retrieval, Idea Creation, Account Retrieval, Organization Retrieval, Channel Retrieval.
- "Your API key lets you perform actions against **your own Buffer account**."
- Endpoint: `https://api.buffer.com`. For Postman etc., "point your requests to the endpoint above".
- Auth header, required on every request:
  ```
  Authorization: Bearer YOUR_TOKEN
  ```
- Transport shape: `POST` with `Content-Type: application/json` and a JSON body carrying a `query` key.
- First query returns organization IDs:
  ```graphql
  query GetOrganizations {
    account {
      organizations {
        id
      }
    }
  }
  ```
- Canonical curl form (note: flag order and single-quoted body):
  ```bash
  curl -X POST 'https://api.buffer.com' \
    -H 'Content-Type: application/json' \
    -H 'Authorization: Bearer YOUR_API_KEY' \
    -d '{"query": "query GetOrganizations { ... }"}'
  ```
- "Once you have your organization ID, you can use it to fetch channels, posts, and other data for that organization."
- Interactive explorer exists at `../explorer.html` ("no local setup required").

---

## authentication

### Personal API key

- Path: log in to Buffer → Settings → API (`https://publish.buffer.com/settings/api`) → create a new API key → copy.
- Header on every request: `Authorization: Bearer YOUR_TOKEN`.
- Failure mode: "Requests without a valid key will return a `401 Unauthorized` error."
- Scope of a key, verbatim:
  - "Your API key acts on behalf of **your account only**"
  - "It can access all organizations and channels in your account"
  - "There is no per-organization scoping at this time"
  - "The key is account-based, not organization-based"
- "If you belong to multiple organizations, your key gives you access to all of them. Use the organization ID in your queries to target a specific one."
- Security guidance: never commit to VCS; do not put it in client-side code ("API calls should be made from your server, not from a browser or mobile app"); use an env var such as `BUFFER_API_KEY`; rotate if compromised.

### OAuth 2.0

"The Authorization Code flow with PKCE … is **required for all Buffer OAuth clients**."

Prerequisites:
- A Buffer account.
- A registered OAuth client at Settings → API. **Confidential clients** (server apps) receive `client_id` + `client_secret`. **Public clients** (mobile, desktop, SPA) receive only `client_id` and "authenticate using PKCE alone".
- A **redirect URI** that "must match the URI you registered".

Flow, five steps as stated:
1. App redirects user to Buffer's authorization page.
2. User logs in and approves.
3. Buffer redirects back with an authorization code.
4. App exchanges the code for access and refresh tokens.
5. App uses the access token to call the API.

**Step 1 — PKCE code verifier and challenge.** Generate a random `code_verifier` and the SHA-256 hash of it (`code_challenge`). The JS reference implementation uses 32 random bytes, base64url-encoded, with `+`→`-`, `/`→`_`, and `=` stripped. Store the `code_verifier` in your session; it is needed in step 4.

**Step 2 — authorization URL.** Exact endpoint and parameter set:

```
GET https://auth.buffer.com/auth
  ?client_id=YOUR_CLIENT_ID
  &redirect_uri=YOUR_REDIRECT_URI
  &response_type=code
  &scope=posts:write posts:read ideas:read ideas:write account:read account:write offline_access
  &state=RANDOM_STATE_VALUE
  &code_challenge=CODE_CHALLENGE
  &code_challenge_method=S256
  &prompt=consent
```

| Parameter | Description (verbatim) |
|---|---|
| `client_id` | Your app's client ID. |
| `redirect_uri` | Where Buffer sends the user after they approve. Must match your registered URI. |
| `response_type` | Always `code`. |
| `scope` | The permissions your app needs. See Scopes. |
| `state` | A random string to prevent CSRF. Verify it on return. |
| `code_challenge` | The base64url-encoded SHA-256 hash of your `code_verifier`. |
| `code_challenge_method` | Always `S256`. |

Note `prompt=consent` is present in the documented URL. Scopes are **space-separated**.

**Step 3 — callback.** Success and denial shapes:

```
https://yourapp.com/callback?code=AUTHORIZATION_CODE&state=STATE_VALUE
https://yourapp.com/callback?error=access_denied&state=STATE_VALUE
```

"Verify the `state` matches what you stored in Step 2, then extract the `code`."

**Step 4 — token exchange.** Exact endpoint, method and content type:

```
POST https://auth.buffer.com/token
Content-Type: application/x-www-form-urlencoded

client_id=YOUR_CLIENT_ID
&client_secret=YOUR_CLIENT_SECRET   # confidential clients only — omit for public clients
&grant_type=authorization_code
&code=AUTHORIZATION_CODE
&redirect_uri=https://yourapp.com/callback
&code_verifier=CODE_VERIFIER
```

"Public clients authenticate with the `code_verifier` alone and must **not** send a `client_secret`. Confidential clients send both the `client_secret` and the `code_verifier`."

Response JSON shape:

```json
{
  "access_token": "eyJhbGciOi...",
  "refresh_token": "v1.MjAyNi...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "scope": "posts:write posts:read ideas:read ideas:write account:read account:write offline_access"
}
```

| Field | Description (verbatim) |
|---|---|
| `access_token` | The token to send with API requests. |
| `refresh_token` | Long-lived token used to obtain a new access_token. **Only returned if the `offline_access` scope is requested** |
| `token_type` | Always `Bearer`. |
| `expires_in` | Lifetime of the access_token in seconds. |
| `scope` | Space-separated list of scopes granted. |

`expires_in` is `3600` in the documented example, i.e. one hour.

**Step 5 — call the API.** `POST https://api.buffer.com` with `Authorization: Bearer <access_token>` and `Content-Type: application/json`, body `{ "query": "{ account { id email } }" }`.

**Refreshing tokens.** Documented warning, verbatim:

> ⚠️ **Refresh tokens are single-use.** Every successful refresh returns a **new** `refresh_token` and invalidates the one you sent. Always save the latest refresh token and discard the old one. **Reusing an old refresh token revokes all tokens for that grant** — your user will need to re-authorize.

```
POST https://auth.buffer.com/token
Content-Type: application/x-www-form-urlencoded

client_id=YOUR_CLIENT_ID
&client_secret=YOUR_CLIENT_SECRET   # confidential clients only — omit for public clients
&grant_type=refresh_token
&refresh_token=REFRESH_TOKEN
```

"Public clients refresh tokens using only their `client_id` and `refresh_token` — no `client_secret` is required. Confidential clients must include the `client_secret`."

### Scopes (complete table, verbatim)

| Scope | Description |
|---|---|
| `posts:read` | View posts and queue. |
| `posts:write` | Create and manage posts on the user's behalf. |
| `ideas:read` | View ideas. |
| `ideas:write` | Create and manage ideas on the user's behalf. |
| `account:read` | View account information. |
| `account:write` | Update account settings. |
| `snippets:read` | View snippets. |
| `snippets:write` | Create and manage snippets on the user's behalf. |
| `notes:read` | View Notes and find selectable team members. |
| `notes:write` | Create, update, and delete Notes. |
| `offline_access` | Receive a refresh token for long-lived access. |

Eleven scopes total. There is **no** `insights:read`/`insightsRead` in this table — see `post-metrics`, which states metrics need `insightsRead` and that an App Client cannot request it.

### Authorization errors

Redirect `error` parameter:

| Error | Meaning |
|---|---|
| `access_denied` | The user denied your app. |
| `invalid_request` | The request is missing or has invalid parameters. |
| `invalid_client` | The client_id is not recognized. |
| `invalid_grant` | The code is expired, already used, or invalid. |
| `invalid_scope` | The requested scope is not valid. |

Token exchange errors come back as JSON:

```json
{
  "error": "invalid_grant",
  "error_description": "Authorization code has expired"
}
```

### Revoking access

"Users can revoke your app from their Buffer account settings at any time. When access is revoked, all tokens for your app are invalidated. Handle `401 Unauthorized` responses by prompting the user to re-authorize."

---

## your-first-post

Three-step walkthrough; the ID chain is `account → organizations[].id → channels[].id → createPost`.

**Step 1 — organization ID.**
```graphql
query GetOrganizations {
  account { organizations { id name } }
}
```
Response shape:
```json
{ "data": { "account": { "organizations": [ { "id": "your_org_id", "name": "My Company" } ] } } }
```

**Step 2 — channel ID.**
```graphql
query GetChannels {
  channels(input: { organizationId: "your_org_id" }) { id name service }
}
```
Response shape:
```json
{ "data": { "channels": [
  { "id": "your_channel_id", "name": "My Twitter", "service": "twitter" },
  { "id": "your_other_channel_id", "name": "My Instagram", "service": "instagram" }
] } }
```

**Step 3 — create.**
```graphql
mutation CreateFirstPost {
  createPost(input: {
    text: "Hello from the Buffer API!",
    channelId: "your_channel_id",
    schedulingType: automatic,
    mode: addToQueue
  }) {
    ... on PostActionSuccess { post { id text dueAt } }
    ... on MutationError { message }
  }
}
```
Success response includes `dueAt`, e.g. `"2026-03-05T14:30:00.000Z"` — millisecond precision, `Z` suffix.

**Step 4 — verify** at `https://publish.buffer.com`; with `mode: addToQueue` "we've assigned it to the next available time slot".

**Scheduling options.** `dueAt` "accepts an ISO 8601 datetime string in UTC". Custom time example uses `mode: customScheduled` with `dueAt: "2026-03-10T15:00:00.000Z"`.

**Error handling.** Failure returns `MutationError` instead of `PostActionSuccess`:
```json
{ "data": { "createPost": { "message": "Channel not found" } } }
```
Common issues named verbatim:
- **Invalid channelId** — double-check you copied the right ID
- **Missing required fields** — `text` and `channelId` are always required
- **Queue limit reached**: your channel's queue is full

---

## graphql-intro

- REST style (`GET /posts`, `GET /channels`, `GET /organizations`) is replaced by one endpoint: `POST https://api.buffer.com`.
- "Instead of choosing a URL, you write a **query** that describes what you want. The endpoint is always the same."
- Field selection is explicit: asking for `id` and `name` "returns only `id` and `name`, nothing extra."
- Operation types replace verbs: `query` reads (like GET); `mutation` creates or changes (like POST/PUT/DELETE). "Both are sent as POST requests to the same endpoint. The operation type inside the request body tells the server what you're doing."
- Errors differ fundamentally: "GraphQL always returns HTTP 200. Errors are in the response body, in two places." (1) the `errors` array for non-recoverable problems, with `extensions.code`, e.g. `UNAUTHORIZED`; (2) typed errors in `data` for recoverable problems.
- Exploration tools named: Buffer API Explorer, API Reference, "Any GraphQL client" (Postman, Insomnia).

---

## rest-migration

Legacy base URL is `https://api.bufferapp.com/1/`. This guide is the clearest statement of the transport contract.

|  | REST API | GraphQL API |
|---|---|---|
| Base URL | `https://api.bufferapp.com/1/` | `https://api.buffer.com` |
| HTTP method | GET, POST per endpoint | Always POST |
| Endpoints | One per resource (`/profiles.json`, `/updates/:id.json`) | Single endpoint for everything |
| Auth | OAuth 2.0 access token | API key via `Authorization: Bearer` header (personal workflows), or OAuth 2.0 (App Clients) |
| Response shape | Fixed - server decides what fields to return | You choose exactly which fields you need |
| Pagination | Offset-based (`page=1&count=10`) | Cursor-based (`first`, `after`) |
| Errors | HTTP status codes (401, 404, etc.) | Typed error unions in the response body |

"The body is always a JSON object with a `query` field."

### Endpoint mapping (REST → GraphQL)

| REST | GraphQL |
|---|---|
| `GET /user.json` | `account { id email name organizations { id name } }` |
| `GET /profiles.json` | `channels(input: { organizationId })` → `id name service avatar isQueuePaused` |
| `GET /profiles/:id.json` | `channel(input: { id })` → `id name service displayName avatar` |
| `GET /profiles/:id/updates/pending.json?count=10&page=1` | `posts(first:…, input: { organizationId, filter: { status: [scheduled], channelIds: [...] }, sort: [{ field: dueAt, direction: asc }] })` |
| `GET /profiles/:id/updates/sent.json?count=10` | `posts(... filter: { status: [sent] … }, sort: [{ field: createdAt, direction: desc }])` → includes `sentAt`, `externalLink` |
| `POST /updates/create.json` (`profile_ids[]`, `text`, `scheduled_at`, `media[photo]`) | `createPost(input: { text, channelId, schedulingType, mode })` |
| `GET /profiles/:id/schedules.json`, `POST /profiles/:id/schedules/update.json` | No recurring-slot API; `mode` per post |
| `GET /links/shares.json?url=…` | **No direct equivalent** |
| `GET /info/configuration.json` | "no longer exposed as a standalone endpoint" (see **Gaps** and **Gotchas** — the changelog shows a `Query.configuration` field was later added) |

Terminology: "Profiles are now called **channels**"; "Updates are now called **posts**".

Key difference called out for channels: "You now need an `organizationId` to list channels. Query your account first to get it."

Key differences for post creation, verbatim:
> Posts are created for a single `channelId` instead of an array of `profile_ids`. To post to multiple channels, send one mutation per channel.
> Use `mode: addToQueue` to add to the queue, or `mode: customScheduled` with a `dueAt` timestamp for a specific time.
> Errors are returned as typed unions in the response, not as HTTP status codes.

### Scheduling modes

Three modes, all stated here; each is set via `mode` on `createPost`, "alongside the required `schedulingType: automatic`":
- **Add to queue:** `mode: addToQueue`
- **Custom time:** `mode: customScheduled` with `dueAt` as ISO 8601 UTC
- **Post now:** `mode: shareNow`

`shareNow` appears **only** in this guide.

### Rate limits (stated here; numbers live elsewhere)

- "The GraphQL API applies rate limits across **15-minute, 24-hour, and 30-day** windows."
- "All of your API keys and MCP connections share one quota, which depends on your Buffer plan."
- "Its 30-day limit grows with the number of unlocked channels in your organization, up to your plan's maximum."
- "Each App Client gets its own quota, which grows with the number of Buffer users who have authorized it."
- "Every response includes `RateLimit` headers so you can track your remaining quota, and exceeding a limit returns HTTP 429 with a `RATE_LIMIT_EXCEEDED` error."

### Concepts that don't carry over (verbatim list)

- **/updates/:id/share.json** (post immediately) - use `mode: shareNow` on `createPost` instead
- **/updates/:id/move_to_top.json** and **reorder/shuffle** - Queue management is handled through scheduling
- **/user/deauthorize.json** - API keys can be revoked from your account settings
- **/links/shares.json** - share counts are not available via the API
- **/info/configuration.json** - platform limits are enforced server-side with clear validation errors

Old REST error shape for comparison: `HTTP 403` with `{"code": 1023, "error": "Profile update quota exceeded."}`; new shape is `{"data": {"createPost": {"message": "Queue limit reached"}}}`.

---

## data-model

Object hierarchy, verbatim:

```
Account
  └── Organizations (one or more)
        ├── Channels (one or more per org)
        │     └── Posts (belong to a channel)
        ├── Ideas (belong to an organization)
        └── Tags (belong to an organization, applied to posts and ideas)
```

| Object | Belongs to | Key point |
|---|---|---|
| **Account** | — | "represents your Buffer login … you're acting as your account" |
| **Organization** | Account | "You'll need an organization ID for most operations." |
| **Channel** | Organization | Connected social profile; `service` field names the platform |
| **Post** | **Channel** | Created per channel; carries scheduling |
| **Idea** | **Organization** | "Ideas belong to an organization (not a channel) because they haven't been assigned to a specific platform yet." |
| **Tag** | **Organization** | "shared by everyone in it, rather than to a single channel or person" |

- Channel query shape: `channels(input: { organizationId: "your_org_id" }) { id name service }`; "The `service` field tells you which platform the channel is on (e.g., twitter, instagram, facebook, linkedin)."
- Minimal `createPost` needs exactly: `text`, `channelId`, `schedulingType: automatic`, `mode: addToQueue`.
- Minimal `createIdea` needs `organizationId` + `content { text }`; success fragment is `... on Idea`.
- Tags are read via `tagsV2(first: 20, input: { organizationId: "your_org_id" })` returning `edges { node { id name color } }`.
- Tags "have their own guide, covering colors, locking, and the create, edit and delete mutations".
- Post retention: "Sent and failed posts are kept for two years, then permanently deleted along with their media."
- Typical flow, verbatim: Authenticate → Query account for organization IDs → Query channels for target org → Create posts on channels, or create ideas on the organization → Query tags and "pass their IDs where a `tagIds` field is accepted".

---

## posts-and-scheduling

Post fields named: `id`, `text`, `channelId`, `dueAt`, `status`, `assets`.

### Scheduling types

| `mode` | Behaviour |
|---|---|
| `addToQueue` | "We'll add the post to the next available time slot from your posting schedule. This is the simplest option." |
| `customScheduled` | "You specify an exact date and time using the `dueAt` field in ISO 8601 format (UTC)" |

`dueAt` example: `"2026-03-10T15:00:00.000Z"`.

### Status lifecycle (verbatim)

- **Scheduled** the post is in the queue, waiting for its `dueAt` time
- **Sent** the post was successfully published to the social platform
- **Error** the post could not be published (e.g., the channel was disconnected)

Filter values used in queries across the docs: `[scheduled]`, `[sent]`, `[error]`.

### Creating posts

`createPost` required fields, verbatim: **text**, **channelId**, **schedulingType** ("how to schedule (`automatic`)").

"Always include both `PostActionSuccess` and `MutationError` in your response." The canonical mutation selects `post { id text dueAt assets { id mimeType } }`.

### Channel-specific configuration

"the API supports channel-specific configuration through the `metadata` field on `createPost`." Capabilities stated:
- create a **thread** on X (Twitter), Bluesky, Threads, or Mastodon
- add a **first comment** on LinkedIn, Facebook, or Instagram
- set the **post type** (post, story, reel) on Instagram
- attach a **board** to a Pinterest pin

"You only need to provide the metadata for the network the channel belongs to." Full shapes live in the `PostInputMetaData` type reference.

Some options live on the asset rather than network metadata: "Instagram user tags are positioned per image via `image.metadata.userTags`".

### Retrieving posts

```graphql
query {
  posts(
    first: 20
    input: {
      organizationId: "your_org_id"
      filter: { status: [sent], channelIds: ["your_channel_id"] }
    }
  ) {
    edges { node { id text dueAt channelId } }
    pageInfo { hasNextPage endCursor }
  }
}
```
Cursor pagination via `first` and `after`.

### Retention (verbatim block)

> **Buffer keeps sent and failed posts for two years.**
> After two years, a post and the media attached to it are permanently deleted, and the `posts` query no longer returns it. Drafts and scheduled posts are not affected. Deleting a post from Buffer does not remove it from the social network it was published to. If you need a longer history, save your own copy of the posts you want to keep.

### Metrics access restriction (verbatim)

"Once a post is sent, the network reports performance data … Buffer normalizes those values across networks and exposes them on `Post.metrics`. Reading metrics is available for **personal workflows and automations only, using a personal API key**."

### Supported platforms (12, verbatim order)

Instagram, Threads, LinkedIn, X (Twitter), Facebook, Google Business Profiles, Mastodon, YouTube, Pinterest, Bluesky, TikTok, Substack.

---

## ideas

- "Ideas let you capture content thoughts and plan ahead before scheduling to a specific channel."
- Posts belong to a **channel** and "have a scheduled time". Ideas belong to an **organization** and are "not tied to any channel or schedule yet".
- "Think of ideas as your content backlog. When you're ready to publish, you create a post from an idea by assigning it to a channel."
- Mutation:
  ```graphql
  mutation {
    createIdea(input: {
      organizationId: "your_org_id",
      content: {
        title: "Blog post announcement",
        text: "We just published our guide to social media automation. …"
      }
    }) {
      ... on Idea { id content { title text } }
      ... on MutationError { message }
    }
  }
  ```
- `content` supports: **title** — "a short heading for the idea (optional)"; **text** — "the body content of the idea".
- Success fragment is `... on Idea` (not a `*Success` union member). Error still arrives as `... on MutationError`.
- Rationale for org-level ownership: one idea might become a tweet, an Instagram carousel, or a LinkedIn post.
- No listing/query example for ideas appears in this guide (see `changelog` for `Query.ideas` and `Query.ideaGroups`, and **Gaps**).

---

## content-items

Flagged at the top: "This guide documents an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways before the surface is finalized."

- Definition: "A content item is one piece of content. It holds either a channel-less draft, or the channel-specific posts for that content."
- Problem it solves, verbatim: "Today you create one post per channel, one `createPost` call at a time. Five channels means five calls. Nothing ties those posts together…"
- "It is also one call. `createContentItem` takes a list of posts and creates all of them together."
- Validation is **all-or-nothing**: "if one post is rejected, none are created. So you never have to clean up a partial result."
- Posts need not match: "Each one keeps its own text and its own media".

### Two states — `body` tells you which

| State | Meaning |
|---|---|
| `DraftContent` | "a channel-less draft. No channel is selected, so no network rules apply, including media type restrictions." |
| `PostContent` | "the channel-specific posts. Each post targets one channel and follows that channel's rules." |

"The move from a draft to posts goes one way. Once you promote a draft, you cannot edit it as a draft again."

Read via `contentItem(input: { id })` with inline fragments on each union member.

### Mutations

| Mutation | Input essentials | Notes |
|---|---|---|
| `createContentItem` | `organizationId`, `title`, `targetDate`, `posts: [ { channelId, text, schedulingType, mode } ]` | One call, many channels. `title`/`tagIds`/`targetDate` belong to the item, not a post. |
| `createContentItemDraft` | `organizationId`, `title`, `targetDate`, `draft: { text, aiAssisted, assets }` | "A draft is a state you can stay in, not a step you have to pass through." |
| `updateContentItemDraft` | `id`, `draft { … }`, `targetDate` | "replaces the draft content in full … anything you leave out is dropped." `tagIds` and `targetDate`: "Omit either one to keep its current value." |
| `promoteContentItemDraftToPosts` | `id`, `posts: [ … ]` | Attaches channels, creates one post per channel. One-way. |
| `addPostToContentItem` | `id`, `postId` | See failure list below |
| `removePostFromContentItem` | `id`, `postId` | Post stays on its channel; `post.contentItemId` becomes `null` |
| `updateContentItem` | `id`, `title` | "works in either state. Omitted fields keep their current value, and an explicit null clears them." |
| `deleteContentItem` | — | Deletes item **and** its posts, all-or-nothing |

Success union members are named `CreateContentItemSuccess`, `CreateContentItemDraftSuccess`, `UpdateContentItemSuccess`, `UpdateContentItemDraftSuccess`, `PromoteContentItemDraftToPostsSuccess`, `AddPostToContentItemSuccess`, `RemovePostFromContentItemSuccess`; failures are `*Failure` carrying `message` + `errors`.

Per-channel error variants (each carries `channelId`): `CreateContentItemVariantInvalidInputError`, `CreateContentItemVariantLimitReachedError`, `CreateContentItemVariantNotFoundError`; on promote: `PostChannelNotFoundError`, `PostInvalidInputError`, `PostLimitReachedError`. Request-level errors carry message only: `InvalidInputError`, `NotFoundError`, `LimitReachedError`, `ContentItemStateError`.

`addPostToContentItem` fails, "and changes nothing", when:
- the content item is still a channel-less draft
- the item already holds a post on that channel — "An item holds at most one post for each channel."
- the post belongs to a different content item — "A post belongs to one item at most"
- the post or item does not exist, or they belong to different organizations

Idempotency, stated:
- Adding a post already in the item → "changes nothing and returns success. So you can safely retry a request that timed out."
- Removing a post that belongs to no item → "changes nothing and returns success. So a retry is safe here too."
- A content item "must keep at least one post, so the call fails when you remove the last one."

Moving a post between items: `removePostFromContentItem` on the first, then `addPostToContentItem` on the second.

### Item-level fields

- **title** — "a short description of what the content is about."
- **tags** — "tags for the item as a whole. They survive the move from a draft to posts."
- **targetDate** — "This is a planning aid. **It does not schedule anything.** The posts carry their own scheduled times."

`deleteContentItem`: "Every post must be deletable on its own, so an item cannot be deleted while any of its posts is publishing or already published."

### Listing

```graphql
contentItems(
  input: {
    organizationId: "your_org_id",
    filter: { contentStatus: draftContent, targetDate: { presence: present } },
    sort: [{ field: targetDate, direction: asc }]
  },
  first: 20
)
```
- Filter by content status, by tag, by target date; sort by target date or creation date. `contentStatus` value seen: `draftContent`. `targetDate` filter takes `{ presence: present }`.
- Returns `edges { cursor node { … } }`, `pageInfo { hasNextPage endCursor }`, and `totalCount`.
- "ask for at most 100 items per page."
- **Cursor scoping rule, verbatim:** "A cursor is only valid for the request that produced it. Reset `after` to null whenever the filter or the sort changes, because a cursor from a different result set gives undefined results."

### Scopes

"The content item operations use the post scopes, because a content item creates and reads posts":
- `posts:read` for `contentItem` and `contentItems`
- `posts:write` for `createContentItem`, `createContentItemDraft`, `updateContentItem`, `updateContentItemDraft`, `promoteContentItemDraftToPosts`, `addPostToContentItem`, `removePostFromContentItem`, `deleteContentItem`

---

## notes

Flagged as evolving; "These operations are experimental."

- Purpose: "add feedback, review comments, or internal context to a post or channel-less draft".
- Auth: personal API key or OAuth token. "Request `notes:read` to list Notes and `notes:write` to create, update, or delete them."
- "These permissions do not replace the connected person's organization, channel, or role permissions."
- **Upgrade trap, verbatim:** "Existing tokens do not gain Notes access automatically. Create a new personal key, or update your app client's permitted scopes and ask the person to authorize again with the Notes scopes."

### Thread subject

A Note belongs to exactly one subject — either:
```json
{ "postId": "YOUR_POST_ID" }
```
```json
{ "contentItemId": "YOUR_CONTENT_ITEM_ID" }
```
- "Provide exactly one subject field, with a non-null value."
- `contentItemId` is "a ContentItem ID, not an Idea-board ID."
- "After a channel-less draft becomes channel-specific Posts, its original thread is closed to new Notes; use a Post's thread for new feedback."

### 1. List — `collaborationNotes`

```graphql
query ListNotes($input: CollaborationNotesInput!, $first: Int = 10, $after: String) {
  collaborationNotes(input: $input, first: $first, after: $after) {
    edges { cursor node { id text annotations { type text content indices url displayValue serviceEntityId } authorId author { id name } allowedActions createdAt updatedAt } }
    pageInfo { hasNextPage endCursor }
  }
}
```
- "Notes are returned newest first. A page defaults to 10 Notes and accepts 1–100."
- "The author can be null if their account was deleted. `authorId` remains available."

### 2. Create — `createCollaborationNote`

Success member: `CreateCollaborationNoteSuccess`, returning `edge { cursor node { id text allowedActions } }`. "Save `edge.node.id` for later edits or deletion. Creating a Note does not publish the post."

Mentions require both `notes:read` and `notes:write`, and a recipient lookup:
```graphql
query FindNoteRecipients($input: SelectableTeamMembersInput!) {
  selectableTeamMembers(input: $input, first: 20) {
    edges { node { id urn name email } }
    pageInfo { hasNextPage endCursor }
  }
}
```
Scope for a Post is `{ "channelId": … }`; for a channel-less draft, `{ "organizationId": … }`.

Annotation shape for a mention:
```json
{
  "type": "mention",
  "serviceEntityId": "SELECTED_MEMBER_URN",
  "content": "@Alex",
  "text": "@Alex",
  "indices": [0, 5]
}
```
Rules stated verbatim:
- `serviceEntityId` is the member's `urn`, e.g. `urn:buffer:account:507f1f77bcf86cd799439011`.
- "Typing `@Alex` in the text alone does not create a mention. The annotation identifies the account."
- "`indices` contains the zero-based start and exclusive end of the mention in the full Note text: `[0, 5]` covers `@Alex`. Count UTF-16 code units, as JavaScript string offsets do; some emoji take two units."
- "`content` must equal the exact text covered by `indices`, or the write is rejected."
- "The annotation's `text` must be non-empty"
- "Recalculate the offsets if you change the text or mention label."
- Access is rechecked: "If any recipient cannot read the subject's Notes, the entire write returns `InvalidInputError` without saving a partial Note."

### 3. Update — `updateCollaborationNote`

`{ "input": { "noteId": …, "text": …, "annotations": [] } }`

- "An update replaces the Note's text and annotations. Omitting `annotations`, passing null, or passing an empty array clears existing annotations."
- "Use `updateNote` and `deleteNote` in the Note's `allowedActions` response to decide whether to show edit or delete controls."

### 4. Delete — `deleteCollaborationNote`

`{ "input": { "noteId": "YOUR_NOTE_ID" } }` → `DeleteCollaborationNoteSuccess { noteId }`. "Deletion is permanent."

### Errors

"Check both top-level GraphQL `errors` and the mutation result's `__typename`. HTTP 200 alone does not mean the mutation succeeded."
- `INSUFFICIENT_SCOPE` in top-level `errors` for missing scopes — "retrying with the same token will not add access."
- Create can return `InvalidInputError`, `LimitReachedError`, or `CollaborationNoteThreadClosedError`; update can return `InvalidInputError`.
- "A closed thread accepts no new Notes, but existing Notes remain readable."
- "Do not blindly retry a create request after a network timeout: it may already have saved the Note."

### Notifications

"Notes created through the API use Buffer's existing batched notification flow. Eligible activity is grouped by recipient and organization in **30-minute windows**." Delivery depends on preferences, access, read state. "Locked organization members receive no Notes notifications while locked." "A successful create response is not confirmation that an email was sent."

---

## team-members

Flagged as evolving; "The query is experimental. It returns member profiles, not team-management roles or channel permissions."

- Auth: `notes:read` (plus `notes:write` to create/edit a Note with a mention). Looking up a Post with `post`/`posts` requires `posts:read`; listing channels requires `account:read`.
- `input.scope` must contain "exactly one non-null field":

| Scope | Who is returned |
|---|---|
| `{ "channelId": "YOUR_CHANNEL_ID" }` | "Members who can read Notes on that channel. Buffer derives the organization from the channel." |
| `{ "organizationId": "YOUR_ORGANIZATION_ID" }` | "Selectable members of the organization." |

- "The organization list can include members who cannot read Notes on a particular Post or channel-less draft. Use the Post's channel scope when choosing recipients for that Post."
- "If the scope cannot be found, or the connected person lacks permission or feature access, the query reports a **top-level GraphQL error** rather than a typed error payload."

```graphql
selectableTeamMembers(input: $input, first: $first, after: $after) {
  edges { cursor node { id urn name email avatar isLocked } }
  pageInfo { hasNextPage endCursor }
}
```

Field semantics:
- `id` — "a Buffer Account ID."
- `urn` — "the complete account URN, in the form `urn:buffer:account:<account-id>`; use the returned value as a mention annotation's `serviceEntityId`. It is **not** a social-platform account ID or username."
- `name` — "can be null, so a picker can fall back to `email`."
- `isLocked` — locked members with an assigned role "keep viewer-level access and can be returned with `isLocked: true`. Locked members without a role, and those in organizations using older permissions, are excluded."

Search & pagination:
- "`search` matches a substring of a member's name or email, without case sensitivity. Omitted, null, empty or whitespace-only search returns every eligible member in scope."
- "Results are ordered by display name, with email used when no name is set, then by Account ID."
- "The default page size is 10; `first` accepts integers from 1 through 100."
- "Reset `after` to null when the scope or search changes. The list is live, so a member renamed between pages can appear twice or be missed. Merge pages by `node.id`."

Errors: "Missing `notes:read` can return `INSUFFICIENT_SCOPE`… A scope with both IDs, neither ID, or a null selected ID is invalid. A page size outside 1–100 is also rejected."

"A selection is not a permission grant." Re-checked on write; any ineligible recipient rejects the whole write with `InvalidInputError`.

---

## hosting-media

**There is no upload endpoint.** "When you attach an image, video, or document to a post, the Buffer API doesn't accept a file upload - there's no upload endpoint. Instead, you host the file yourself and pass a publicly accessible URL in the `assets` array."

- `url` "must point to a file that is reachable over the public internet without authentication."
- "Links that require a viewer to be signed in - for example a Google Drive or Dropbox 'share' link - will not work."
- "Some assets take more than one URL. A document needs both the file and a thumbnail, and a link attachment can carry its own thumbnail. Every URL you pass has to meet the same bar, not just the main one."

### The stability requirement (verbatim block)

> **The URL must stay reachable until the post publishes, not just when you create it.**
> Buffer fetches the media when the post goes out, which for scheduled or queued posts can be hours or days later. Avoid expiring or signed URLs (such as S3 pre-signed links or Cloudinary signed-delivery URLs) - they often work the moment you call `createPost` but expire before the post publishes, causing it to fail silently. Use a stable, permanent URL.

> **Media on sent and failed posts is kept for two years.**
> When Buffer deletes a post that is more than two years old, the media attached to it is deleted too. The files you host yourself are not affected.

### Recommended hosts (only these two named)

- **Cloudinary** — free tier; "Use the delivery URL (e.g. `https://res.cloudinary.com/...`), not the link to the dashboard or media-library page."
- **Cloudflare R2** — free tier object storage; "enable public access on the bucket (or attach a public custom domain) so the file is reachable without credentials."

### Verifying a URL

"open it in a private/incognito browser window". Warning: "some hosts, such as WordPress sites or those using Cloudflare bot protection, may block automated requests even when the file loads in your browser."

Properties of a good media URL (verbatim):
- **Public** - loads without authentication
- **Direct** - points straight at the file (not a redirect or preview page)
- **HTTPS** - served over `https://`
- **Stable** - won't expire before the post publishes

Note the **Direct** requirement explicitly excludes redirects, and **Stable** explicitly excludes signed URLs. No maximum file size, no pixel dimension, and no allowed-MIME list appears in this guide — see **Gaps** for where those live.

### Asset shapes

`assets` "is an ordered list where each entry specifies exactly one asset."

Image — `url`, optionally `thumbnailUrl` ("a second hosted URL and needs to be just as public and stable as the image itself"):
```graphql
assets: [ { image: { url: "https://your-host.example.com/photo.jpg" } } ]
```

Video — `url`, plus `metadata.thumbnailOffset` ("a millisecond offset into the video") on **Instagram, TikTok, or Pinterest**:
```graphql
assets: [ { video: { url: "…/clip.mp4" metadata: { thumbnailOffset: 2000 } } } ]
```

Document — "pass both the file URL and a thumbnail URL, plus a title. **All three are required**, so a document post means hosting two files, not one":
```graphql
assets: [ { document: { url: "…/report.pdf" thumbnailUrl: "…/report-cover.jpg" title: "Q3 report" } } ]
```

Full mutation shape: `createPost(input: { text, channelId, schedulingType: automatic, mode: addToQueue, assets: [ … ] })`. `assets` is also accepted on `editPost`.

### Link attachments

"A link card is not an asset." Use `metadata.{service}.linkAttachment`, "supported on **Bluesky, Facebook, LinkedIn, Substack, and Threads**":

```graphql
metadata: {
  linkedin: {
    linkAttachment: {
      url: "https://example.com/announcement"
      title: "Our latest announcement"
      description: "What we shipped this quarter"
      thumbnail: { url: "https://your-host.example.com/card.jpg" }
    }
  }
}
```

- "The `thumbnail.url` is fetched by Buffer the same way asset URLs are… The link's own `url` is the page you're linking to and is **not** fetched as media."
- **"`linkAttachment` is mutually exclusive with a non-empty `assets` array. Passing both is rejected, so a post is either a link card or a media post, never both."**

### Troubleshooting

Fetch failure surfaces as a `MutationError`:
```json
{ "data": { "createPost": { "message": "Failed to create post: Failed to fetch image dimensions: Not Found" } } }
```
Checklist repeated: Public, Direct, HTTPS, Still live. "If the post has a document or a link attachment, check the thumbnail URL against the same list. A thumbnail that can't be fetched fails the whole mutation."

---

## tags

Flagged twice, and explicitly unstable:

> This guide documents an API surface that is still evolving. Field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways before the surface is finalized. Pin to a specific schema snapshot from the API Changelog if you need stability…

> The whole tag API is an early preview. **It can change, or be withdrawn, without a deprecation period** — see API Standards for what that means in practice.

### Reading

```graphql
query {
  tagsV2(first: 20, input: { organizationId: "your_org_id" }) {
    edges { node { id name color colorName isLocked } }
    pageInfo { hasNextPage endCursor }
  }
}
```
- "Tags come back a page at a time, **sorted by name in ascending order**."
- "Asking for more than **100** in one call is rejected."
- `tag(input: { id: ... })` fetches one directly; "It resolves to `null` with a `NOT_FOUND` entry in the `errors` array when no tag has that ID."
- "Reading tags needs the `posts:read` scope."

### Colors

- `color` is "a literal hex triplet such as `#F523F1` — `#` followed by exactly six hex digits. Shorthand such as `#F51` is rejected."
- `colorName` is "a stable identifier for a Buffer palette color, and is `null` when the tag uses a custom one." It is **read-only**: "there is no way to ask for a palette color by name on write, so send the hex value and read `colorName` back to find out whether it landed on one."

### Locked tags

- Locking "happens when an organization holds more tags than its plan allows, usually after a downgrade. Buffer locks the excess rather than deleting it."
- "A locked tag can still be read, deleted, and applied to posts. It just **cannot be renamed or recolored**."

### Writes — need `posts:write`

"a read-only token can list an organization's tags but cannot change them."

```graphql
mutation {
  createTag(input: {
    organizationId: "your_org_id",
    tag: { name: "Summer sales", color: "#F523F1" }
  }) {
    ... on TagActionSuccess { tag { id name color colorName isLocked } }
    ... on MutationError { message }
  }
}
```

- `updateTag` "takes the tag's ID and **replaces both** its name and its color, so send the current value for whichever one you are not changing. It does not take an `organizationId` — the organization comes from the tag. It refuses to edit a locked tag."
- `deleteTag` "removes the tag from every post, idea and content item carrying it; those items are otherwise untouched, and **the deletion cannot be undone**. A locked tag can be deleted, and **deleting an unlocked one frees a slot, so the organization's oldest locked tag is unlocked in its place**."

### Error table (verbatim)

| Error | When | What to do |
|---|---|---|
| `DuplicateError` | "Another tag in the organization already has that name. **Names are compared exactly, so Summer sales and summer sales can both exist.**" | Pick a different name. |
| `LimitReachedError` | "`createTag` only. The organization is at its plan's tag limit — **3 on the Free plan, 250 on a paid one**." | Delete a tag, or upgrade the plan. |
| `InvalidInputError` | "The name or the color is malformed — an empty name, **a name over 100 characters**, a color that is not a six-digit hex triplet." | Correct the input. |

- **Misleading error, verbatim:** "Editing a locked tag is currently refused with `UnauthorizedError`. That reads as a permissions problem, but it is not one — an organization administrator gets the same refusal, because the tag is in a plan-limited state rather than a protected one. Treat it as 'this tag cannot be edited right now', not as 'this caller lacks access', and **expect the error type to change**."
- **Fields on the way out:** "`NotFoundError`, `UnauthorizedError`, `UnexpectedError` and `RestProxyError` are also members of the three tag payload unions today, and all four are on their way out — they will be reported in the response's top-level `errors` array instead. **Do not write new code that names them.** The `... on MutationError { message }` selection above survives their removal; an inline fragment naming one of them does not."
- On posts: "A post carries its tags as `tagIds`."

---

## post-metrics

### Access restriction (verbatim block)

> **Post metrics are only available with a personal API key. App Clients cannot read them.**
> Reading metrics requires the `insightsRead` scope, which an App Client cannot request through OAuth. A personal API key acts on your own account's behalf and carries that access, so metrics are for personal workflows and automations rather than apps acting for other users.

This is an architectural fork for anyone building a multi-tenant app.

### Per-post fields

- `metrics: [PostMetric!]` — "the list of metric values collected for the post."
- `metricsUpdatedAt: DateTime` — "the timestamp of the most recent metric refresh from the network."

```graphql
query {
  post(input: { id: "your_post_id" }) {
    id
    text
    metrics { type name value unit }
    metricsUpdatedAt
  }
}
```

`PostMetric` fields:
- `type: PostMetricType!` — "the normalized identifier (e.g. `reactions`, `impressions`). Stable across networks."
- `name: String!` — "a human-readable label … Suitable for displaying in a UI without your own lookup table."
- `value: Float!` — "the numeric value."
- `unit: PostMetricUnit!` — "either `count` … or `percentage` (e.g. `engagementRate` — values between 0 and 100)."

### Aggregation — `aggregatedPostMetrics`

```graphql
query {
  aggregatedPostMetrics(
    input: {
      organizationId: "your_organization_id"
      startDateTime: "2026-01-01T00:00:00Z"
      endDateTime: "2026-03-31T23:59:59Z"
      channelIds: ["your_channel_id"]
    }
  ) {
    metrics { type value unit }
    metricsUpdatedAt
  }
}
```

Returns `AggregatedPostMetrics { metrics: [PostMetric!]!, metricsUpdatedAt: DateTime }` — "`null` when no posts matched the filter."

`AggregatedPostMetricsInput`:
- `organizationId: OrganizationId!`
- `startDateTime: DateTime!` / `endDateTime: DateTime!` — "the **inclusive** aggregation window… The range is **capped at 365 days**; longer windows are rejected."
- `channelIds: [ChannelId!]` — optional; "Omit (or pass `null`) to aggregate across every channel… **Passing an empty array matches no channels.**"
- `tags: TagComparator` — optional.

> **Aggregates only count posts from the last two years.** Buffer permanently deletes sent posts after two years, so a date range that reaches further back only counts the posts Buffer still has. If you compare results year on year, save your own copy of each period's totals.

**Baseline trio:** "Every successful response includes a baseline trio of entries: `postCount`, `reactions`, and `comments`." Networks that don't track them contribute `0`.

**`postCount` is synthetic** — "the number of posts that matched the filter window, surfaced as a regular `PostMetric` with `type: postCount` and `unit: count`. It only appears on aggregate responses; the per-post `Post.metrics` field never emits it."

**Cross-channel intersection, verbatim:** "the response includes additional metric types **only when every channel in the filter set supports them**… A mixed-network filter trims the extras to the intersection — anything not reported by every network in the set is dropped from the result rather than zero-padded." Rationale: "zero-padding a metric that one network doesn't track at all would misrepresent the aggregate."

### Normalized names

| Metric | Mapping stated |
|---|---|
| `reactions` | "Instagram and Twitter `likes`, Mastodon `favorites`, and similar fields all normalize into `reactions`." |
| `reposts` | "Twitter `retweets`, Mastodon `reblogs`, and Threads `reposts` all normalize into `reposts`." |
| `comments` | "Threads `replies` normalizes here." |
| `shares` | "explicit share/forward actions (distinct from `reposts`, which is a repost-as-new-content action)." |
| `impressions` / `reach` / `views` | "`impressions` may double-count repeat viewers; `reach` counts unique people; `views` is reported separately by networks that distinguish video views." |

Network-specific only:
- `saves` — Instagram, Pinterest
- `follows` — Instagram ("new followers attributed to the post")
- `quotes` — Threads
- `viewers` — LinkedIn ("unique video viewers")
- `totalTimeWatched` — LinkedIn ("total watch time in minutes")
- `likes` — "**Facebook only.** This is the **Like-reaction subcount**, distinct from `reactions` (which sums all Facebook reaction types: Like, Love, Care, Haha, Wow, Sad, Angry)."

### Freshness

- "Metric values are pulled from each network on a **daily cadence**. Newly sent posts can therefore take up to **~24 hours** before metrics first appear."
- "**A missing metric does not mean zero.** The `metrics` array on a single post only includes metric types that the network has actually reported for that post." Non-null `value: Float!` means "when a metric is in the array, you can read it without null-checking."
- "`metricsUpdatedAt` reflects the most recent ingestion, not the most recent network change… gate downstream actions on `metricsUpdatedAt` being recent enough rather than on the values themselves."

### Deprecated metric types — removed 2026-07-31

"Seven `PostMetricType` values are deprecated and will be removed on **2026-07-31**."

| Deprecated value | Replacement |
|---|---|
| `favorites` | `reactions` |
| `retweets` | `reposts` |
| `reblogs` | `reposts` |
| `repins` | (no replacement — never emitted) |
| `replies` | `comments` |
| `link_clicks` | (no replacement — StartPage-only) |
| `other` | (no replacement — never emitted) |

"GraphQL tooling will flag these values with deprecation warnings."

---

## api-standards

### Schema contract

**"Always Add, Never Modify or Remove"** — "We only add to the schema. We won't modify or remove existing fields and types." Retirement is signalled with `@deprecated` plus a `reason`:
```graphql
oldField: String @deprecated(reason: "Use `newField`. This will be removed on the 12/10/2021")
```

**Input objects, not inline args** — `createPost(input: PostInput!)` rather than positional scalars, so "new fields can be added to the input type without affecting existing operations."

**Typed responses** — operations return objects, not scalars, enabling union error handling:
```graphql
union PostActionPayload = PostActionSuccess | LimitReachedError
```

### Nullability

- `!` "guarantees a value will always be present"; nullable "may return `null`, and your client should handle that case."
- Array nullability is precise and four-valued:

| Declaration | Meaning (verbatim) |
|---|---|
| `posts: [Post]` | "Both the array and its entries can be null… `[ATTACHMENT, null, ATTACHMENT]`" |
| `posts: [Post]!` | "The array will never be null … but individual entries may be null … `[null, TAG, null]` or `[]`, but never `null`." |
| `posts: [Post!]` | "The array may be null, but when present, its entries will never be null … `[]`, `null`, or `[MEDIA, MEDIA]`." |
| `posts: [Post!]!` | "You are guaranteed a non-null array with non-null entries." |

- **"Boolean fields are always non-null. You will always receive either `true` or `false`"** — no null handling needed for booleans.

### Contextual responses

`PostActionSuccess` returns the affected resource (`post: Post!`), not `success: Boolean!`. Side benefit stated: "If you're using Apollo Client, the local cache will automatically update when it receives a response matching the `id` and `__typename` of an already-cached object."

### Input ordering — a real client-side hazard

"We always append new fields to the end of input types. This matters because some code-generated clients send arguments positionally."

The guide walks a concrete break: adding `groupId` in the middle of `IdeaCreationInput` shifts generated Kotlin constructor positions so "Clients that have not updated would now send the `source` value as `groupId`."

Rule stated: "always use **named arguments** rather than positional arguments when constructing input types in your client code."

### Pagination contract

- Response: `edges`, `pageInfo`, `totalCount` — "optional, but when present, always non-null. The total count of all results matching the query filters."
- Request: `input` (top-level static required fields, typically `organizationId`, plus optional `filter`), `first` ("synonymous with 'limit'"), `after` ("Cursors are opaque strings. Do not parse or construct them yourself.").
- Filters: "Filter values are typically lists of string IDs. Fields are nullable — omitting a filter field means no filtering is applied for that criterion. Filtering logic uses an **AND** operation between all defined items."
- `pageInfo`: `startCursor`, `endCursor`, `hasPreviousPage` ("Currently always `false` as only forward pagination is supported"), `hasNextPage`.
- Payload union naming convention: "`{MutationName}Payload`".

### Errors

Two categories:
- **Non-recoverable** in the `errors` array — "issues outside your control - authentication failures, missing resources, or server errors", each with `extensions.code` (`NOT_FOUND`, `FORBIDDEN`, `UNAUTHORIZED`, `UNEXPECTED`).
- **Recoverable** as typed data — "situations you can act on, like input validation failures or account limits being reached."

```graphql
interface MutationError {
    message: String!
}
```
Every typed error implements it. `message` is "a human-readable string suitable for display".

**`VoidMutationError`** — "We'll never explicitly return a `VoidMutationError`, but its presence in the union means that if you include `... on MutationError` in your query, your client will automatically receive the `message` for any new error types we add later - no code changes needed."

Queries normally return data or a top-level error; rarely they use a union — example `ChannelReconnectRequired implements MutationError { message: String! channelId: String! }` for when "fetching a post requires reconnecting a channel".

---

## character-limits

"Every social network enforces a maximum length for post text, and Buffer validates against that limit before a post is scheduled or published."

### Per-network limits (verbatim table)

| Channel | Post limit | First comment |
|---|---|---|
| Facebook (pages and groups) | 5,000 | 5,000 |
| Instagram | 2,196 | 2,200 |
| X (Twitter), Free | 280 | - |
| X (Twitter), Basic/Premium/Premium+ | 25,000 | - |
| LinkedIn (pages and profiles) | 3,000 | 1,250 |
| Pinterest | 500 | - |
| TikTok (photo and text posts) | 4,000 | - |
| TikTok (with a video attached) | 2,200 | - |
| Threads | 500 | - |
| Bluesky | 300 | - |
| YouTube (video description) | 5,000 | - |
| Google Business Profiles | 4,000 | - |
| Mastodon | Set by the server, 500 by default | - |
| Substack | 10,000 | - |

Other limited fields:
- "Pinterest and YouTube titles: **100 characters**, and a YouTube title cannot contain `<` or `>`"
- "Threads topics: **50 characters**, and a topic cannot contain `&` or `.`"
- "TikTok comments: **150 characters**"

Mastodon: "the limit comes from the server your channel is on, so read `maxCharacters` from the channel's `MastodonMetadata` rather than assuming 500. **Buffer caps it at 20,000 however high the server sets it.**"

Media and characters: "Attached images and videos do not use up any of your characters. The one exception is TikTok, where attaching a video lowers the limit as shown above."

### YouTube specifics

- "On YouTube, the post `text` becomes the video description."
- "A description cannot contain `<` or `>`, the same rule that applies to YouTube titles."
- "The API rejects a scheduled post or a draft whose text contains either character, both when you create it and when you edit it, with the message `YouTube description cannot contain < or > characters.`"
- **Exception:** "Reminder posts are the exception. Buffer doesn't upload them to YouTube, so their description can include `<` and `>`."
- "YouTube returns the same 'invalid video description' error for a description that is too long and for one that contains `<` or `>`."

### Counting model

"On most networks Buffer measures `text` length in **UTF-16 code units**, the same value you get from `string.length` in JavaScript."

- BMP characters "are one code unit each".
- "Characters outside that plane are encoded as a surrogate pair and count as **two** code units each. This includes most emoji and the mathematical alphanumeric letters (U+1D400 to U+1D7FF) that power bold and italic text on LinkedIn."

Per-network counting overrides:

| Network | How the text is counted |
|---|---|
| Facebook, Google Business Profiles, Pinterest, Substack, Threads, TikTok, YouTube | UTF-16 code units |
| LinkedIn | "UTF-16 code units, and **every URL counts as 24** whatever its real length" |
| Instagram | "UTF-16 code units, and **every line break counts as 2**" |
| Mastodon | "UTF-16 code units, **URLs count as 23**, and the server part of an `@user@server.com` mention is not counted" |
| X (Twitter) | "X's own weighted count, where **URLs are 23** and emoji are 2" |
| Bluesky | "**Graphemes**, so an emoji counts as 1 however it is encoded. URLs count as the host plus up to 16 more characters" |

### Unicode bold/italic (verbatim table)

| What you type | Glyphs you see | UTF-16 networks | Bluesky | X (Twitter) |
|---|---|---|---|---|
| `Hello` (plain) | 5 | 5 | 5 | 5 |
| 𝗛𝗲𝗹𝗹𝗼 (bold) | 5 | 10 | 5 | 10 |
| 𝘏𝘦𝘭𝘭𝘰 (italic) | 5 | 10 | 5 | 10 |
| 🚀 (emoji) | 1 | 2 | 1 | 2 |
| 👨‍👩‍👧 (family emoji, ZWJ sequence) | 1 | **8** | 1 | 2 |
| café (precomposed é) | 4 | 4 | 4 | 4 |
| café (e plus combining accent) | 4 | 5 | 4 | 4 |

- Cause: "Networks don't natively support rich text in the post body, so any bold or italic formatting in a post is really a substitution of mathematical alphanumeric symbols."
- Consequence, verbatim: "**A post written entirely in bold letters reaches LinkedIn's 3,000 at roughly 1,500 visible characters, and a free X post's 280 at roughly 140.** That is why a post that looks far short of the limit can still fail validation."

### Exceeding the limit

"Exceeding the character limit is a typed mutation error. The request returns HTTP `200` and the failure is reported in the mutation payload's `message` field."

```json
{
  "data": {
    "createPost": {
      "message": "LinkedIn posts cannot exceed 3000 characters."
    }
  }
}
```

"The other fields report the same way, with their own wording: `LinkedIn first comment cannot exceed 1250 characters.`, `YouTube title cannot exceed 100 characters.`, etc."

---

## error-handling

### Two categories

| Type | Where | When | HTTP Status |
|---|---|---|---|
| Typed mutation errors | In the response data | User-fixable problems (validation, limits) | 200 |
| Non-recoverable errors | In the errors array | System problems (auth, not found, server) | 200 |

"GraphQL always returns HTTP 200. Check the response body to determine success or failure."

### Typed errors

"Mutations return a **union type** that includes both the success case and possible error cases." Match with inline fragments:
```graphql
createPost(input: { ... }) {
  ... on PostActionSuccess { post { id } }
  ... on LimitReachedError { message }
  ... on InvalidInputError { message }
  ... on MutationError { message }
}
```
"The `... on MutationError` at the end acts as a **catch-all**. Because all error types implement the `MutationError` interface, any error type you don't explicitly handle will still return a `message`."

Validation failure example:
```json
{ "data": { "createPost": { "message": "Text is required" } } }
```

`VoidMutationError`: "The API never explicitly returns this type, but it ensures that if new error types are added later, your `... on MutationError` catch-all will still receive the `message` - no code changes needed." Hence: "**This is why you should always include `... on MutationError` in every mutation.**"

### Non-recoverable error codes (verbatim table)

| Code | Meaning | What to do |
|---|---|---|
| `UNAUTHORIZED` | Missing or invalid API key | Check your Authorization header and API key |
| `FORBIDDEN` | Valid key, but no permission | Verify you're accessing resources in your own account |
| `NOT_FOUND` | Resource doesn't exist | Check the ID you're using is correct |
| `UNEXPECTED` | Server error | Retry after a short delay; contact support if persistent |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Wait and retry; see Rate Limits |

Retryability read off this table: only `UNEXPECTED` and `RATE_LIMIT_EXCEEDED` are presented as retry candidates. `UNAUTHORIZED`, `FORBIDDEN`, and `NOT_FOUND` require a change, not a retry.

Response shape:
```json
{
  "data": null,
  "errors": [
    { "message": "Not authorized", "extensions": { "code": "UNAUTHORIZED" } }
  ]
}
```

### Best practices (verbatim)

- "**Always include ... on MutationError { message } in every mutation.** This catches current and future error types."
- "**Check the errors array on every response.** Even successful mutations can include warnings."
- "**Don't display raw error messages to end users.** Use the error type to decide what to show."
- "**Log the full error response for debugging.** Include the query, variables, and complete response."
- "**Handle RATE_LIMIT_EXCEEDED with exponential backoff.**"

The guide's reference client reads `error.extensions?.code` from `result.errors[0]` and branches on `RATE_LIMIT_EXCEEDED`; for mutations it distinguishes success by `data.createPost.post` versus `data.createPost.message`.

---

## pagination

- "The Buffer API uses **cursor-based pagination** for queries that return lists of items." Not page numbers: "You request a batch of items, receive a cursor pointing to the last item, then pass that cursor to fetch the next batch."
- Benefit stated: "you won't skip or duplicate results if new items are added between requests."

Request arguments: **`first`** (page size), **`after`** (cursor; "omit for the first page"), **`input`** (filters).
Response: **`edges`** ("each wrapped in a `node`"), **`pageInfo`**.

### `pageInfo` fields (verbatim)

- `hasNextPage` — "`true` if there are more items after this batch"
- `endCursor` — "the cursor of the last item, used to fetch the next page"
- `startCursor` — "the cursor of the first item"
- `hasPreviousPage` — "currently always `false` (**only forward pagination is supported**)"

### Mechanics

"To get the next page, pass the `endCursor` from the previous response as the `after` argument."

### Tips (verbatim)

- "**Choose an appropriate page size.** A `first` value of **20–50** works well for most use cases. Larger pages mean fewer requests but larger responses."
- "**Don't parse cursors.** Cursors are opaque strings. Store them and pass them back as-is."
- "**Respect rate limits.** … Consider adding a small delay between requests if needed."

### Filtering

"Most paginated queries support filtering via the `input.filter` object. **Filters are combined with AND logic** - all conditions must match." Example filters `status` and `channelIds` together.

Hard ceiling stated elsewhere (not this guide): 100 items per request (`efficient-api-usage`, `tags`, `content-items`).

---

## efficient-api-usage

Nine stated techniques. These are the load-bearing "save requests" patterns.

### 1. Request only the data you need

"Every field you select adds complexity to your requests." Example: "if you are building a queue view, you may not need `metrics`, `notes`, `assets` and `author` on every post."

### 2. Combine queries into one request

"A single query can include multiple top-level fields." The `Bootstrap` query fetches `account`, `channels`, and `dailyPostingLimits` in one round trip:
```graphql
query Bootstrap {
  account { id email timezone }
  channels(input: { organizationId: "your_org_id" }) { id name service }
  dailyPostingLimits(input: { channelIds: ["your_channel_id"] }) {
    channelId
    isAtLimit
    scheduled
  }
}
```
"Each top-level field resolves independently, and the response contains all three results under a single `data` object."

Also: "Many Buffer API fields also accept lists - for example, `dailyPostingLimits` takes an array of `channelIds`".

### 3. Aliases

"if you request the same field twice with different arguments, the server rejects the query - the response is keyed by field name". Aliases rename the response key:
```graphql
query QueueOverview {
  scheduled: posts(first: 100 input: { organizationId: "your_org_id" filter: { status: [scheduled] } }) { ... }
  failed: posts(first: 100 input: { … filter: { status: [error] } }) { ... }
}
```

**Hard limit:** "A query is capped at **30 aliases**, so where a filter can describe what you want, prefer the filter."

Rationale for aliased lookups: "`posts` filters on status, channel and date but **not on ID**. Checking 25 posts one request at a time is 25 requests; the same 25 `post` lookups aliased into one document is one."

### 4. Fragments

```graphql
fragment PostFields on Post { id text status dueAt channelId }
```
"They also keep query documents small, which matters against the **15,000-token document limit**."

### 5. Filter and sort on the server

"`posts` support filters on status, channel, post type, tags, and date ranges through `dueAt` and `createdAt` comparators."
```graphql
input: {
  organizationId: "your_org_id"
  filter: {
    status: [sent]
    channelIds: ["your_channel_id"]
    dueAt: { start: "2026-01-01T00:00:00Z" }
  }
  sort: { field: dueAt, direction: desc }
}
```
Note both `sort` forms appear across the docs: `sort: { field: dueAt, direction: desc }` (single object) and `sort: [{ field: dueAt, direction: asc }]` (list of objects, in `rest-migration` and `content-items`).

### 6. Flat fields over nested objects — the biggest single win

"a `Post` carries `channelId` and `channelService` as plain fields, and the same values are also reachable through the `channel` object… **Requesting the `channel` object makes the API load the full channel first**, even if all you select inside it is `id` and `service`."

```graphql
# Slower: loads the full channel for every post
posts(first: 100, input: { organizationId: "your_org_id" }) {
  edges { node { id channel { id service } } }
}

# Faster: reads values the post already has
posts(first: 100, input: { organizationId: "your_org_id" }) {
  edges { node { id channelId channelService } }
}
```
"At 100 posts per page, that's 100 channel loads you didn't need."

### 7. Pagination with a large enough page

"the Buffer API supports returning up to **100 items per request**." Caveat: "**page size and selection width multiply.** Every field you select is resolved once per item in the page, which counts towards the query complexity budget and towards the size of the response."

### 8. Aggregate when possible

`aggregatedPostMetrics` "rolls up post performance across a date range of up to **365 days** and returns the totals in a single request". Baseline trio every time:
```json
{
  "metrics": [
    { "type": "postCount", "name": "Posts", "value": 250, "unit": "count" },
    { "type": "reactions", "name": "Reactions", "value": 6800, "unit": "count" },
    { "type": "comments", "name": "Comments", "value": 750, "unit": "count" }
  ],
  "metricsUpdatedAt": "2026-06-30T03:23:11.120Z"
}
```
Note `name` values here: `Posts`, `Reactions`, `Comments`.

### 9. Cache what rarely changes

"Channels, organization IDs and tags mostly change when someone connects or disconnects an account… they are good candidates for client-side caching. This can drop the request volume by an order of magnitude."

- "**Cache the organization ID and channel list, and refresh them on a schedule.** A daily refresh, or a manual 'refresh channels' button in your UI, beats a fetch on every operation."
- **"Avoid fetching channels just to validate a channel ID. If you already stored the ID, use it. `createPost` returns a typed `NotFoundError` with `"Channel not found"` when an ID is wrong**, so you can recover from the failure instead of paying for a lookup before every write."
- Apollo `InMemoryCache` normalizes by `id`; default `fetchPolicy` is `cache-first`; use `fetchPolicy: 'network-only'` when freshness matters.

### 10. Poll less, and poll narrowly

**"There are no webhooks, so keeping data in sync means polling."**

- "Ask only for what changed. Keep a checkpoint of the last time you synced, and filter on `createdAt: { start: $checkpoint }` rather than walking the full history each run."
- **"Cursors are tied to the result set that produced them, so store the timestamp, not the cursor, between runs."**
- "Buffer permanently deletes sent and failed posts after two years. If your app needs a longer history, keep it in your own storage."

### MCP-related facts (in this guide)

- "MCP connections and your personal API keys **share one rate-limit bucket**, so connecting another assistant does not give you more room."
- MCP recommended workflow: "starts at `get_account` for the organization, moves to `list_channels` for channels, and routes summaries and averages to `get_aggregated_post_metrics`."
- "**Every ID parameter is constrained to a 24-character hex pattern**, so an invented ID is rejected before it costs a request."
- "`create_post` and `edit_post` return the post they saved, and the post tools report each post's `allowedActions`".
- "a post's ID on a social network has the same shape as its Buffer ID" — the pattern cannot distinguish them.
- Quota visibility: "Every successful response carries the requests left in each window and the seconds until it resets. An error does not: a `429` reports `Retry-After` instead."
- **Billing nuance:** "Every request counts against your quota whether it succeeds or fails. **Only a `429` is refunded**, so a retry loop on a broken assumption is pure waste."
- **Write idempotency:** "the write tools take **no idempotency key**, so a `create_post` that succeeded on a request whose response never arrived will publish a second post if the agent simply tries again." Recovery: "`list_posts` filtered to the channel and a narrow `createdAt` window says whether it landed."

---

## cli

"What it is", verbatim: "Schedule posts, manage channels, and access account data directly from your terminal. Built for developers and AI agents."

- "Every command is generated from Buffer's public GraphQL schema, with structured JSON output and predictable error handling".
- "The CLI ships with markdown skill files for Claude Code and Codex".

### Install (exact commands)

```bash
npm install -g @bufferapp/cli
buffer --version
```
- "Requires **Node.js 18 or later**."

### Quick start (exact commands)

```bash
buffer init
```
"`buffer init` writes your API token, default organization, and timezone to the global config. It also offers to install a Buffer skill into Claude Code or Codex."

```bash
buffer doctor
```
"checks your Node version, config, token, and network access."

```bash
buffer account
buffer channels list
```

Ephemeral/CI alternative, verbatim: "If you prefer not to persist a token to disk (CI, containers, ephemeral environments), skip `buffer init` and export `BUFFER_API_KEY` instead":
```bash
export BUFFER_API_KEY=your-token-here
```

### AI agent use (exact commands)

```bash
# Print all topics as concatenated markdown
buffer context

# Or list available topics
buffer context --list
```

```bash
buffer install claude   # writes ~/.claude/skills/buffer/SKILL.md
buffer install codex    # appends a managed block to ~/.codex/AGENTS.md
```
"Both targets are idempotent — re-running keeps the file current. Reverse with `buffer uninstall <agent>`. No API call, no auth required."

### Command shape

"Every command follows the same shape: `buffer <group> <command> [flags]`."

```bash
buffer account
buffer channels list
buffer channels get --id <channel-id>
```

```bash
# List posts on a channel
buffer posts list --channel-id <channel-id>

# Get a single post
buffer posts get --id <post-id>

# Create a post with flags
buffer posts create \
  --channel-id <channel-id> \
  --scheduling-type automatic \
  --mode addToQueue \
  --text "Hello from the CLI"

# Or pass the input as JSON
buffer posts create --json '{
  "channelId": "...",
  "schedulingType": "automatic",
  "mode": "addToQueue",
  "text": "Hello"
}'
```

```bash
buffer posts create --input post.json
cat post.json | buffer posts create --input -
```

```bash
buffer ideas create --organization-id <org-id> --text "Idea body"

buffer ideas create --json '{
  "organizationId": "...",
  "content": { "text": "Idea body" }
}'
```

### Dry run

"All mutations support `--dry-run`. The CLI validates input locally and prints the payload that would be sent, without calling the API."
```bash
buffer posts create --json '{"channelId": "abc"}' --dry-run
```

### Field selection

"Each command ships with a curated default field set so responses stay small. Use `--fields` to override it with a comma-separated list of dot-notation paths".

```bash
buffer posts get --id post_123
buffer posts get --id post_123 --fields id,text,channel.name
buffer posts list --fields items.id,items.text,pageInfo.endCursor
buffer posts list --fields 'items.{id,text,status},pageInfo.endCursor'
buffer posts get --id post_123 --fields all
```
"Connections expose `items.*` and `pageInfo.*`". Brace expansion must be quoted "so the shell doesn't expand the braces before the CLI sees them."

### Schema introspection

```bash
buffer schema list
buffer schema describe posts create
```
"`buffer schema describe` returns a full method signature as JSON — input types, output shape, required fields, enum values."

### Global flags (verbatim table)

| Flag | Purpose |
|---|---|
| `--output <json\|pretty\|auto>` | "Rendering. auto pretty-prints to a TTY, JSON otherwise. Use json for scripts and agents." |
| `--quiet` | "Suppress spinners, completion lines, update notices, and rate-limit warnings on stderr." |
| `--verbose` | "Print a one-line rate-limit summary to stderr after every request." |
| `--no-color` | "Disable ANSI colors in pretty output." |
| `--timeout <ms>` | "Per-command timeout (default 30000ms). 0 disables." |
| `--dry-run` | "Validate locally and print the payload that would be sent. Mutations only." |

### Exit codes (verbatim table)

| Code | Meaning |
|---|---|
| 0 | Success |
| 1 | General error |
| 2 | Usage error (bad flags, missing fields, validation failure) |
| 3 | API error |
| 4 | Auth error (missing or invalid token) |
| 130 | Interrupted by SIGINT (Ctrl-C) |
| 143 | Terminated by SIGTERM |

"When stdout is closed by the consumer (`buffer ... | head`), the CLI exits `0` silently instead of printing an EPIPE stack trace."

### Configuration

| Scope | Path | Notes |
|---|---|---|
| Global | `$XDG_CONFIG_HOME/buffer/config.json` (or `~/.config/buffer/config.json`) | "User-level defaults. **Only place apiKey can be stored.**" |
| Repo | `.buffer/config.json` (walking up from the cwd) | "Project-level overrides. **apiKey is stripped on load.**" |

```bash
buffer config get --all
buffer config path
buffer config set outputFormat pretty
buffer config set timeout 60000
buffer config unset outputFormat
```

**Resolution order, verbatim:** "command flag → environment (`BUFFER_API_KEY` for `apiKey`) → repo config → global config → built-in default."

### Shell completion

```bash
buffer completion bash --install
buffer completion zsh  --install
buffer completion fish --install
```
"`--install` appends a sourcing block to `~/.bashrc` or `~/.zshrc` (idempotent); for fish it writes to `~/.config/fish/completions/buffer.fish`."

### Troubleshooting

"Run `buffer doctor`… It checks Node version, config validity, API token, default organization, network reachability, rate-limit headroom, and CLI version freshness."
```bash
buffer doctor            # only failing checks
buffer doctor --verbose  # include passing checks
```

---

## integrations

The entire guide body is one sentence plus a link grid:

> "Connect Buffer with your favorite tools and AI assistants. Browse our integrations below to automate your social media workflow."

The 13 listed integrations, with the descriptions as given (each links to `integrations/<slug>.html`):

| Integration | Description (verbatim) |
|---|---|
| Zapier | "Automate workflows by connecting Buffer with thousands of apps." |
| Claude | "Manage your content from Claude and Claude Code" |
| ChatGPT | "Manage your content from ChatGPT and Codex" |
| Notion | "Manage your content from Notion custom agents" |
| Manus | "Manage your content from Manus" |
| MCP server | "The tools, rate limits and security of Buffer's MCP server" |
| Other AI tools | "Using an AI tool we don't list? Connect it with an API key." |
| Grok | "Manage your content from Grok" |
| Cursor | "Manage Buffer content directly from your AI-powered code editor." |
| Antigravity | "Manage your content from Google's agent-first IDE" |
| n8n | "Build visual automation workflows with Buffer and hundreds of services." |
| Raycast | "Schedule posts and manage your queue with a quick keyboard shortcut." |
| Perplexity | "Manage your content from Perplexity Web and Desktop" |

This guide contains no API mechanics. The substantive MCP facts are spread across `efficient-api-usage` (rate-limit bucket sharing, ID pattern, tool workflow) and the `integrations/mcp.html` sub-page, which was not in the required set.

---

## changelog (`/changelog.html`)

Page self-description: "A running log of additions, changes, and deprecations to the Buffer GraphQL API".

**Form:** it is a **generated schema diff**, not prose. Entries are machine-written lines naming a schema coordinate plus a file link, e.g.:

- `ChannelAction.cleanQueue <types/ChannelAction.html>` / "Enum value 'cleanQueue' was added to enum 'ChannelAction'"
- `Post.notes.@deprecated <types/Post.html>` / "Field 'Post.notes' is deprecated"

**Volume and span:** 75 distinct dates, **January 28, 2026 → November 12, 2026**; 115 date+category blocks; 344 occurrences of the `⚠️ Experimental` marker.

**Category vocabulary:** `Added` (68 blocks), `Changed` (22), `Deprecated` (14), `Removed` (11).

**The substring "breaking" does not appear anywhere on the page.** Breaking-change signalling is done via `@deprecated` + `reason` and the `Removed` category, consistent with `api-standards`.

### Most recent entries (verbatim coordinates)

**November 12, 2026 — Added.** Four new `ChannelAction` enum values, each "from every member":
- `cleanQueue` — "Delete every failed post of the channel, from every member."
- `deleteDrafts` — "Delete every draft of the channel, from every member."
- `emptyQueue` — "Delete every queued and failed post of the channel, from every member."
- `shuffleQueue` — "Shuffle the order of the channel's queued posts."

**November 12, 2026 — Changed.** `ChannelAction.deleteDrafts` description gained a clause: "…from every member. **Drafts awaiting approval stay.**" (i.e. `deleteDrafts` does *not* remove approval-pending drafts).

**November 11, 2026 — Added.** `OptInConfiguration` (experimental) with `isEnabled`; `EngagementTypeConfiguration.optIn`.

**November 9, 2026 — Deprecated.** `Post.notes` field deprecated. (Notes are now reached through `collaborationNotes`, per the `notes` guide.)

**November 4, 2026 — Added.** The `selectableTeamMembers` surface, all experimental: `TeamMemberSelectionScopeInput` (with `channelId`, `organizationId`, and an `@oneOf` directive), `SelectableTeamMembersInput` (`scope: TeamMemberSelectionScopeInput!`, `search: String`), `SelectableTeamMember` (`id`, `avatar`, `email`, `isLocked`, `name`, `urn`), `SelectableTeamMemberEdge`, `SelectableTeamMembersConnection`, and `Query.selectableTeamMembers` with args `input`, `first`, `after`.

**November 3, 2026 — Added.** The whole Notes surface, experimental: `AnnotationInput` (`content`, `displayValue`, `indices: [Int!]!`, `serviceEntityId`, `text`, `type: AnnotationType!`), `CollaborationNote`, `CollaborationNoteSubjectInput`, `Create/Update/DeleteCollaborationNoteInput`, `Create/Update/DeleteCollaborationNoteSuccess`, `CollaborationNoteThreadClosedError`, `CollaborationNotesInput`, and the three payload unions.

**October 22, 2026 — Added/Changed.** Engagement capability fields: `ReactionsConfiguration.supportsAnyEmoji`, `ReplyingConfiguration.supportsReplyTo`. The `ReactionsConfiguration` description documents its own semantics: "`restingIcon` is always populated; `supportedReactions` empty = reacting via Buffer isn't supported, one = single-button liking, multiple = a reaction set." (Both types experimental.)

**October 21, 2026 — Added.** `ReactionIcon.smilingFace` ("🙂 (U+1F642)."); `EngagementType.directMessage` — "Direct messages (private conversations between the account and another user)."

**October 19, 2026 — Changed.** `DailyPostingLimitStatus` description rewritten, and this is the only precise statement of how daily posting limits are measured anywhere in the 24 pages:

> Posting limit status at an intended posting time. **For X, counts describe the busiest rolling 24-hour window affected by adding a post at that time, including later scheduled posts. Other networks use the channel's local calendar day. Counts include existing posts only, excluding the proposed post.**

Two consequences worth flagging: on X the limit is a **rolling 24-hour window**, not a calendar day, and on every network the count **excludes the post you are proposing to add**.

**October 20, 2026 — Deprecated.** `RestProxyError.message` deprecated — a step in retiring that type.

**October 15, 2026 — Added.** `ChannelAction.approvePosts` enum value.

**October 13, 2026 — Added.** `ChannelAction.interactWithTakeaways` enum value.

**October 13, 2026 — Changed.** The `Configuration` type's description was extended, and this is the only prose definition of that surface anywhere in the 24 pages (quoted in full below).

**October 6, 2026 — Added.** Instagram audio catalog: `InstagramAudioCatalogInput`, `SearchInstagramAudioCatalogInput`, `InstagramAudioCatalogSuccess`, `InstagramAudioCatalogPayload`, `Query.instagramAudioCatalog`, `Query.searchInstagramAudioCatalog`.

**October 1, 2026 — Added.** Snippets: `SnippetId`, `Create/Update/DeleteSnippetInput` + `…Success` + `…Payload`, `SnippetsInput`, `SnippetEdge`, `SnippetsConnection`, `Snippet`. (Explains the `snippets:read`/`snippets:write` OAuth scopes, which no guide documents.)

**September 29, 2026 — Added.** Tag mutations: `DuplicateError`, `TagToCreateInput`, `CreateTagInput`, `TagToUpdateInput`, `UpdateTagInput`, `DeleteTagInput`, `TagActionSuccess`, `DeleteTagActionSuccess`, `CreateTagPayload`, `UpdateTagPayload`, `DeleteTagPayload`, `Mutation.createTag`, `Mutation.updateTag`, `Mutation.deleteTag`.

**September 24, 2026 — Added.** Tag reads: `TagsFiltersInput`, `TagsInput`, `TagByIdInput`, `TagEdge`, `TagsConnection`, `Query.tag`, `Query.tagsV2`.

**September 23, 2026 — Added.** Content-item post linking: `AddPostToContentItemInput/Success/Payload`, `RemovePostFromContentItemInput/Success/Payload`, `Mutation.addPostToContentItem`, `Mutation.removePostFromContentItem`.

### The high-value discovery: machine-readable per-channel limits

**September 9, 2026 — Added** (all `⚠️ Experimental`), a configuration surface that no guide in the required set documents:

- `Query.configuration(input: ConfigurationInput!)` — `ConfigurationInput.organizationId`
- `Configuration { channels, services }`
- `ChannelConfiguration { channelId, service, channelType, authorizationStatus, content, engagement }`
- `ServiceConfiguration { service, channelType, content, engagement }`
- `ContentConfiguration { rules, supportedProperties, configurationContentTypes }`
- `MediaConfiguration { supportsMedia, additionalInformation, disclaimer }`
- `Feature { posting, comment, engagementReaction, insights, mention }`
- `FeatureAuthorizationStatus { feature, status, reason }`
- `AuthorizationStatus { ok, notEnoughData, notEnoughRights, … }` — `notEnoughRights` reason, verbatim: "The connected platform user's role/permissions are insufficient for this feature, so reconnecting with the same user cannot fix it."

The `rules` field is a `ValidationRule` interface with these implementations, each carrying a `property`:

| Rule type | Limit field it carries |
|---|---|
| `LengthRule` | `maxLength` |
| `FileSizeRule` | **`maxMegabytes`** |
| `DurationRule` | `maxDurationSeconds` |
| `FormatRule` | `allowedFormats` |
| `CountRule` | `min`, `max` |
| `ExclusiveRule` | `conflictsWith` |
| `RequiresRule` | `requires` |

This is precisely the file-size cap, video-duration cap, and allowed-format data that `hosting-media` does not state, plus the per-channel character limit that `character-limits` gives only as a static table. It directly contradicts `rest-migration`'s claim that platform configuration is "no longer exposed" (see **Gotchas**).

**What `Configuration` actually means, verbatim** (from the October 13, 2026 `Changed` entry — the only prose definition of this surface):

> Organization configuration. `channels` carries the per-connected-channel config the actor can view (including per-`Feature` `authorizationStatus`); `services` carries the service-level capability catalog — the engagement and content config for every supported `service` + `channelType`, independent of which channels are connected (e.g. for composing before a channel is connected); `collaborationRoleAbilities` carries the Roles ability catalog.

That resolves the `channels` vs `services` split: `services` is the static capability catalogue (compose before connecting), `channels` is what the authenticated actor can reach on a specific connected channel.

**Caveat that limits the value of this finding** — same entry, verbatim:

> `@public` is set per field rather than on the type, so a field is external only when tagged. A new field is internal until it carries its own `@public`.

So the type existing in the schema does **not** mean a given field is callable by an external client. Treat every field here as internal-until-proven, and verify with `buffer schema describe` before designing against it.

Also on September 9: `MediaFormat` (experimental) enum with values **`gif`, `jpeg`, `mov`, `mp4`, `pdf`, `png`, `webm`** — the only statement of acceptable media formats anywhere in these 24 pages.

### Other notable additions (dated)

| Date | Shipped |
|---|---|
| August 27, 2026 | Content Items: `ContentItemId`, `DraftContentId`, `ContentItem`, `DraftContent`, `PostContent`, `ContentItemBody`, `CreateContentItemInput/Success/Failure/Payload`, `CreateContentItemVariantInvalidInputError`, `…LimitReachedError`, `…NotFoundError`, `ContentItemError` |
| August 17, 2026 | Thread metadata: `ThreadItemBlueskyMetadata(Input)`, `ThreadItemThreadsMetadata(Input)`, `ThreadItemMetadata(Input)`, `ThreadItemMetadataInput` |
| August 11, 2026 | `LinkAttachmentThumbnailInput` |
| July 28, 2026 | `ConnectedAppCategory`, `PostApprovalChange`, **`TagColorName`**, `PostMetricType` |
| July 22, 2026 | `Query.ideaGroups`, `Query.postTemplate`, `Mutation.deletePost`, `Mutation.createPostTemplate`, `Mutation.deletePostTemplate`, `Mutation.updatePostTemplate` |
| July 14, 2026 | `IdeasGroupFilter`, `IdeaGroupMembership` |
| July 9, 2026 | Post templates: `MutationSuccess`, `EmptySuccess`, `PostTemplateId`, `Create/Update/DeletePostTemplateInput` + `…Success` + `…Payload`, `PostTemplateInput`, `PostTemplatesInput`, `PostTemplatesFilterInput` |
| July 8, 2026 | `DateTimePresence` |
| July 2, 2026 | Queue control: `QueuePosition`, `MovePostInQueueInput`, `MovePostInQueuePayload`, `Mutation.movePostInQueue` |
| June 29, 2026 | `Email` scalar |
| June 25, 2026 | `IdeaGroup`, `IdeaGroupsInput`, `Query.ideaGroups` |
| June 23, 2026 | `IdeaEdge`, `IdeasInput`, `IdeasConnection`, **`Query.ideas`** |
| June 11, 2026 | `AggregatedPostMetricsInput`, `AggregatedPostMetrics`, **`Query.aggregatedPostMetrics`** |
| June 9, 2026 | `PostMetricType`, `PostMetricUnit`, `PostMetric` |
| May 15, 2026 | `PostGroupId`, `Uuid` |
| April 22, 2026 | **`EditPostInput`, `Mutation.editPost`** |
| March 16, 2026 | `DailyPostingLimitStatus`, `DailyPostingLimitsInput`, `DeletePostInput`, `DeletePostPayload`, `DeletePostSuccess`, `Query.dailyPostingLimits`, **`Mutation.deletePost`** |
| February 17, 2026 | `TagComparator` |
| January 28, 2026 | `TikTokPostMetadataInput` (`title`), `PostInputMetaData.tiktok` |

### Deprecations (all 14 blocks)

| Date | Deprecated |
|---|---|
| November 9, 2026 | `Post.notes` |
| October 20, 2026 | `RestProxyError.message` |
| September 28, 2026 | `RestProxyError.code`, `RestProxyError.link` |
| September 9, 2026 | `ContentItemAction.viewContentItem` — "deprecated (…) was removed from enum" |
| September 8, 2026 | `ContentItemAction.viewContentItem` — reason: "The API no longer returns this value. A read query returns only a content item the actor may read, so the value was true for every item and drove no affordance. Will be removed once this has rolled out." |
| September 7 / 3, 2026 | `PostMetricType` description rewritten to add `averageTimeWatched`, `freeSubscriptions`, `paidSubscriptions` and the three-group explanation |
| August 17, 2026 | `AssetInput.link`, `ThreadedPost.linkAttachment` |
| July 27, 2026 | `ImageMetadataInput.dimensions` |
| June 25, 2026 | `ChannelAction.viewUpdates` |
| June 16 / 9, 2026 | `PostMetricType.replies`, `.favorites`, `.retweets`, `.reblogs`, `.repins`, `.link_clicks`, `.other` — the seven with a 2026-07-31 removal date |
| June 11, 2026 | `PostMetric.displayName` |

### Removals (all 11 blocks)

| Date | Removed |
|---|---|
| September 28, 2026 | `RestProxyError` (whole type) |
| September 25, 2026 | `WhatsAppSignupMode`, `WhatsAppWebhookState`, `WhatsAppMetadata.signupMode`, `WhatsAppMetadata.webhookState` |
| September 2, 2026 | `PostGroupId`, `OrganizationAction` |
| May 26, 2026 | `StartPagePostMetadata`, `StartPagePostMetadataInput`, `PostMetadata` |
| May 12, 2026 | `AssetsInput` |
| February 9, 2026 | `PublishUserId` |
| February 4, 2026 | `AccountOrganization`; `Organization` "no longer implements 'AccountOrganization' interface" |
| January 28, 2026 | `Organization.allowedActions` |

### A `Changed` entry with real behavioural weight

**February 3, 2026:** `Account.organizations` "changed type from '[AccountOrganization!]!' to '[Organization!]!'", and `AccountOrganization` "kind changed from 'ObjectTypeDefinition' to 'InterfaceTypeDefinition'" (then removed entirely on February 4). Anything written before that date against `AccountOrganization` as a concrete type is now wrong.

---

## roadmap (`/roadmap.html`)

Page self-description: "We're exploring new API features and would love your input." **"Last updated: November 12, 2026."**

**Critical framing:** every item is a **user-submitted feature request**, quoted verbatim including its typos. It is not a commitment list. The board has five columns, and the state of each matters as much as its content:

| Column | Contents |
|---|---|
| **Exploring** | 11 items |
| **Planned** | **empty** |
| **In Progress** | **empty** |
| **Beta** | 1 item |
| **Released** | 16 items |

Counting matters here: `Planned` and `In Progress` are both empty, so *nothing on this page is committed work in flight*.

### Exploring (verbatim request titles)

1. **Image assets for API** — "it's a real blocker that any image to attach thorugh the API must already be hosted online somewhere. It would be ideal if the API had an option to upload an image asset"
2. **Community API** — "extending the current Buffer API with Community endpoints ⭐️ Goal: allow users to automate comment replies"
3. **can you create a claude code skill?**
4. **Copy media to Buffer storage after post creation** — "After successful createPost, please ingest/copy media to Buffer-hosted storage so external source URLs can be safely deleted. Currently, deleting source files too early may break media in scheduled posts."
5. **Binary file upload (FILE_UPLOAD) support for TikTok in MCP API** — "Currently, the MCP API only supports URL-based video transfer (PULL_FROM_URL) for TikTok posts. This requires the hosting domain to be verified in TikTok's Developer Dashboard"
6. **Support video media in createIdea (Public API)** — "Text and image ideas work, but video ideas fail with: "Video uploads are not supported via the public API. Please use image, gif, or document types.""
7. **Need more analytics capabilities inside of MCP**
8. **API permissions / scopes** — "It'd be great to have API permissions or scopes, so that we can create a key with limited powers." (Directly explains the missing per-org scoping noted in `authentication`.)
9. **Expose channel groups in Zapier**
10. **Link Shortening** — "The previous API included a shorten option to enable/disable link shortening. It'd be nice to have feature parity"
11. **Expose Organization Entitlements via the API**

That is the complete list: 11 items.

### Beta (1)

**Query "Ideas"** — "Currently on the GraphQL API there is no Query Idea entry point… Currently this is not possible without the Query node."

### Released (16, verbatim titles)

**API for Post Analytics**, **API integration with n8n**, **Buffer MCP - API**, **TikTok support for our API**, **Document LinkedIn character limit and Unicode handling in Buffer docs**, **Add TikTok AI-Generated setting**, **Pinterest post metadata URL field is ignored when creating posts via API**, **Instagram firstComment field not persisted when creating posts via API**, **Duplicate post detection blocks new post creation via API after original drafts deleted**, **Cloudflare restrictions**, **Support for addToQueue as Share Mode**, **Expose Basic Insights Through the New Graph API**, **I found a bug in the StartPagePostMetadataInput.link**, **When creating a post using the API, you also need to set tags**, **scheduling_type not persisted in MongoDB due to missing Mongoose schema field**, **Instagram Reel update_type inconsistency: 'reel' vs 'reels' mismatch between GraphQL API and legacy code**.

Several "Released" items are bug reports whose body describes the bug in present tense — the column is the status, not the text.

### Themes a builder should weigh

- **Media upload genuinely does not exist** and is the single most-requested gap (items 1, 4, 5, 6 all ask for some form of upload or Buffer-side media ingestion). Betting a product on the current URL-only model means betting against the top of Buffer's own backlog.
- **Comment/reply automation** ("Community API") is explicitly *not* supported; it is an Exploring item.
- **Scoped/limited API keys** do not exist; keys are all-or-nothing per account.
- **Ideas cannot be listed** in the documented API (`Beta`: "no Query Idea entry point") — even though the changelog shows `Query.ideas` added June 23, 2026. See **Gotchas**.

### The LinkedIn character-limit discrepancy

The Released item **"Document LinkedIn character limit and Unicode handling in Buffer docs"** asserts, verbatim:

> "Buffer enforces a **1,248-character limit** for LinkedIn posts (based on tests), but this isn't documented anywhere in Buffer's help center or API docs… LinkedIn's own limit is 3,000 characters; Buffer's limit is measured in UTF-16 characters"

The shipped `character-limits` guide states LinkedIn (pages and profiles) = **3,000**, with first comment 1,250. These are different numbers. See **Gotchas**.

---

## Gotchas

Footguns, edge cases, and "this will bite you" details, each with its source guide.

### Media and assets

- **A media URL that works at `createPost` can still kill the post later.** "Buffer fetches the media when the post goes out, which for scheduled or queued posts can be hours or days later. Avoid expiring or signed URLs (such as S3 pre-signed links or Cloudinary signed-delivery URLs) - they often work the moment you call `createPost` but expire before the post publishes, **causing it to fail silently**." (`hosting-media`)
- **Signed URLs are explicitly named as wrong**, both S3 pre-signed and Cloudinary signed-delivery. If your architecture uploads to S3 and hands Buffer a pre-signed URL, you have built the exact thing this guide warns against. (`hosting-media`)
- **Redirects are not followed**, or at least are not acceptable: a good URL is "**Direct** - points straight at the file (not a redirect or preview page)". (`hosting-media`)
- **A working URL in your browser can still fail.** "some hosts, such as WordPress sites or those using Cloudflare bot protection, may block automated requests even when the file loads in your browser." (`hosting-media`)
- **A bad thumbnail fails the whole mutation**, not just the thumbnail. Applies to documents and link attachments. (`hosting-media`)
- **Link attachments and media are mutually exclusive.** "`linkAttachment` is mutually exclusive with a non-empty `assets` array. Passing both is rejected." (`hosting-media`)
- **A document needs two hosted files plus a title** — `url`, `thumbnailUrl`, and `title` are all required. (`hosting-media`)
- **The link attachment's `thumbnail.url` is fetched as media; the link's own `url` is not.** Two different rules in one object. (`hosting-media`)
- **`assets` is an ordered list, one asset per entry.** "each entry specifies exactly one asset". (`hosting-media`)
- **Media on sent/failed posts is deleted after two years**; self-hosted originals are not affected. (`hosting-media`, `posts-and-scheduling`)

### Character limits

- **Bold/italic text costs double.** Networks have no rich text, so styling is Unicode math-alphanumeric substitution, and those code points are outside the BMP. "A post written entirely in bold letters reaches LinkedIn's 3,000 at roughly 1,500 visible characters, and a free X post's 280 at roughly 140." (`character-limits`)
- **URLs are not free.** LinkedIn counts every URL as 24; X counts 23; Mastodon 23; Bluesky counts "the host plus up to 16 more characters". (`character-limits`)
- **Instagram counts every line break as 2.** (`character-limits`)
- **A ZWJ family emoji costs 8 UTF-16 units** on UTF-16 networks but 1 grapheme on Bluesky. (`character-limits`)
- **Mastodon's limit is per-server.** Read `maxCharacters` from `MastodonMetadata` instead of assuming 500; Buffer caps it at 20,000. (`character-limits`)
- **TikTok: attaching a video *lowers* the text limit** from 4,000 to 2,200. The only network where media reduces the allowance. (`character-limits`)
- **Instagram's first-comment limit (2,200) is larger than its post limit (2,196)** — counter-intuitive, easy to code backwards. (`character-limits`)
- **YouTube rejects `<` and `>` in the description**, with the exact message `YouTube description cannot contain < or > characters.` — and this is enforced on **drafts and edits too**, not just publish. (`character-limits`)
- **Reminder posts are exempt** from the YouTube `<`/`>` rule because "Buffer doesn't upload them to YouTube". (`character-limits`)
- **The failure is HTTP 200.** An over-limit post is a `MutationError` in `data`, so a client checking only HTTP status records a success. (`character-limits`, `error-handling`)

### Auth

- **Refresh tokens are single-use, and reuse nukes the grant.** "Reusing an old refresh token **revokes all tokens for that grant** — your user will need to re-authorize." (`authentication`)
- **Concurrent refreshes are therefore dangerous.** Two parallel requests both seeing an expired token will race, and the loser revokes the winner's grant. Serialize refresh per user. (`authentication`, inference from the single-use rule)
- **Public clients must not send `client_secret`**; confidential clients must. Sending the wrong one fails. (`authentication`)
- **`refresh_token` is only returned if `offline_access` was requested.** Omit that scope and you cannot refresh at all. (`authentication`)
- **`prompt=consent` is in the documented authorization URL** — an implementation that omits it is off-spec. (`authentication`)
- **Scopes are space-separated**, not comma-separated, in both the request and the response. (`authentication`)
- **No per-organization scoping exists.** One key reaches every org and channel in the account. (`authentication`, and confirmed as a roadmap request)
- **Existing tokens do not gain new scopes.** For Notes: "Existing tokens do not gain Notes access automatically. Create a new personal key, or … ask the person to authorize again." (`notes`)
- **`INSUFFICIENT_SCOPE` is not retryable** — "retrying with the same token will not add access." (`notes`, `team-members`)
- **App Clients can never read metrics.** `insightsRead` "cannot be requested through OAuth". A multi-tenant app built on metrics is architecturally impossible on App Clients. (`post-metrics`)
- **MCP and API keys share one quota.** "connecting another assistant does not give you more room." (`efficient-api-usage`)

### ID and data model

- **Everything needs an `organizationId`, but you start with none.** `account → organizations` is the mandatory first call, and `channels` will not work without it. (`rest-migration`: "You now need an `organizationId` to list channels.")
- **IDs are 24-character hex** on the MCP surface, and "a post's ID on a social network has the same shape as its Buffer ID" — so a shape check cannot tell them apart. (`efficient-api-usage`)
- **Ideas belong to the organization, posts to the channel.** Passing an org ID where a channel ID is wanted (or vice versa) is the most natural mistake in this hierarchy. (`data-model`, `ideas`)
- **`contentItemId` in Notes is a ContentItem ID, not an Idea-board ID.** (`notes`)
- **A post belongs to at most one content item, and an item holds at most one post per channel.** (`content-items`)
- **Content-item promotion is one-way.** Once promoted, you can no longer edit it as a draft. (`content-items`)
- **`updateContentItemDraft` replaces in full** — "anything you leave out is dropped" — but `tagIds` and `targetDate` are keep-on-omit, and `updateContentItem` clears on explicit null. Same-looking APIs, three different omission semantics in two adjacent mutations. (`content-items`)
- **`targetDate` schedules nothing.** It is "a planning aid"; posts carry their own times. (`content-items`)
- **`Post.notes` is deprecated** in favour of `collaborationNotes`. (`changelog`, November 9, 2026)

### Pagination

- **`hasPreviousPage` is always `false`.** "only forward pagination is supported". (`pagination`, `api-standards`)
- **Cursors are bound to their result set.** Resetting filters or sort without resetting `after` gives "undefined results". (`content-items`)
- **Do not persist cursors between runs.** "store the timestamp, not the cursor". (`efficient-api-usage`)
- **100 is the hard page ceiling** (`tags`, `content-items`, `efficient-api-usage`), even though `pagination` recommends 20–50 for most cases.
- **`totalCount` is optional** — "optional, but when present, always non-null". Code that assumes it exists will break on the queries that omit it. (`api-standards`)
- **Page size multiplies with selection width** against the query-complexity budget. (`efficient-api-usage`)

### Query construction

- **Two top-level fields with the same name and different arguments are rejected.** You must alias. (`efficient-api-usage`)
- **A query is capped at 30 aliases.** An aliased fan-out of 31 lookups fails. (`efficient-api-usage`)
- **The document is capped at 15,000 tokens.** Fragments exist partly to stay under this. (`efficient-api-usage`)
- **`posts` filters on status, channel, and date but not on ID.** Fetching by ID requires `post`, aliased, and capped at 30. (`efficient-api-usage`)
- **Nested `channel { id service }` on 100 posts costs 100 channel loads.** Use the flat `channelId` / `channelService`. (`efficient-api-usage`)
- **`sort` appears in two shapes** across the docs: a single object (`sort: { field: dueAt, direction: desc }`) and a list (`sort: [{ field: dueAt, direction: asc }]`). Both are shown in official examples, on different queries. (`efficient-api-usage` vs `rest-migration`, `content-items`)
- **Passing an empty `channelIds` array matches no channels**, rather than matching all. Omitting or `null` means all. (`post-metrics`)
- **`aggregatedPostMetrics` windows are capped at 365 days**; longer ranges are rejected. (`post-metrics`)
- **Aggregate extras are dropped, not zero-padded.** A mixed-network filter silently loses metrics that only some networks report — so a report's metric set changes when you add a channel. (`post-metrics`)
- **`postCount` exists only on aggregates**, never per-post. (`post-metrics`)
- **A missing metric is not zero.** Absent means "not reported yet or not supported". (`post-metrics`)
- **Metrics refresh daily**, so new posts have no metrics for up to ~24h. (`post-metrics`)

### Mutations and errors

- **HTTP 200 does not mean success.** Every failure mode except rate limiting and auth arrives as 200. (`error-handling`)
- **Without `... on MutationError`, a new error type returns nothing readable** — that is the entire purpose of `VoidMutationError`. (`api-standards`)
- **Input field ordering is a cross-version hazard.** Adding a field mid-input shifts positional arguments in code-generated clients; the docs' answer is "always use **named arguments**". (`api-standards`)
- **The MCP write tools take no idempotency key.** "the write tools take **no idempotency key**, so a `create_post` that succeeded on a request whose response never arrived will publish a second post if the agent simply tries again." The documented recovery is to list posts by channel and a narrow `createdAt` window. No guide states an idempotency mechanism for the raw GraphQL `createPost` either. (`efficient-api-usage`)
- **Notes creation has the same timeout hazard** — "Do not blindly retry a create request after a network timeout: it may already have saved the Note." (`notes`)
- **Only a `429` is refunded from quota**; every other request, successful or failed, is charged. (`efficient-api-usage`)
- **Queue limit is a first-class failure.** `Queue limit reached` / "your channel's queue is full" is a common `MutationError`, not an edge case. (`your-first-post`, `rest-migration`)
- **Daily posting limits are not a calendar day on X.** Per the `DailyPostingLimitStatus` description: "For X, counts describe the busiest **rolling 24-hour window** affected by adding a post at that time, including later scheduled posts. **Other networks use the channel's local calendar day.**" And "Counts include existing posts only, **excluding the proposed post**" — so a client that adds 1 to `scheduled` and compares against a per-day cap will be wrong twice. (`changelog`, October 19, 2026; the `dailyPostingLimits` query itself is shown in `efficient-api-usage` but its semantics are documented only here)
- **`Channel not found`** is returned by `createPost` for a bad channel ID — usable deliberately as validation instead of pre-fetching channels. (`efficient-api-usage`)

### Tags

- **The tag API can be withdrawn without a deprecation period.** "It can change, or be withdrawn, without a deprecation period." This overrides the general always-add-never-remove promise. (`tags`)
- **Editing a locked tag returns `UnauthorizedError`, which is not a permissions error.** "an organization administrator gets the same refusal". Do not map it to "no access" in your UI, and "expect the error type to change". (`tags`)
- **`updateTag` replaces both name and color.** Sending only one silently wipes the other. (`tags`)
- **`updateTag` has no `organizationId`** — unlike `createTag`. (`tags`)
- **Deleting an unlocked tag unlocks the organization's oldest locked tag.** Deleting therefore has a side effect beyond removal. (`tags`)
- **`deleteTag` strips the tag from every post, idea, and content item**, irreversibly. (`tags`)
- **Tag names are compared exactly** — "Summer sales and summer sales can both exist", so duplicate detection will not stop near-duplicates. (`tags`)
- **Tag limits: 3 on Free, 250 paid.** (`tags`)
- **`colorName` cannot be written** — send hex, read `colorName` back to discover whether it matched a palette color. (`tags`)
- **`#F51` shorthand is rejected**; exactly six hex digits. (`tags`)
- **Asking for more than 100 tags in one call is rejected** (an error, not a truncation). (`tags`)
- **`tag(id)` returns `null` with `NOT_FOUND` in `errors`** rather than throwing a typed error. (`tags`)

### Notes and team members

- **Typing `@Alex` does not create a mention.** Only the annotation does. (`notes`)
- **Annotation `indices` are UTF-16 offsets with an exclusive end**, and `content` "must equal the exact text covered by `indices`, or the write is rejected". Any text edit requires recomputing every offset. (`notes`)
- **Any ineligible recipient fails the entire write** — no partial Note. (`notes`)
- **The org-scoped member list can return people who cannot read that subject's Notes**, because "organization scope does not check access to each specific subject". (`notes`, `team-members`)
- **Omitting `annotations` on update clears them.** (`notes`)
- **A promoted draft's thread closes** to new Notes; existing Notes stay readable. (`notes`)
- **A successful create is not proof an email was sent** — notifications are batched in 30-minute windows and filtered by preference, access, and lock state. (`notes`)
- **Locked members get no notifications but can still be mentioned and read.** (`notes`, `team-members`)
- **The live member list can duplicate or drop members across pages** — "Merge pages by `node.id`". (`team-members`)
- **A page size outside 1–100 is rejected** (`team-members`), as is a scope with both IDs, neither, or a null one.

### Content items

- **`createContentItem` is all-or-nothing but `addPostToContentItem` is idempotent** — different failure philosophies in the same family. (`content-items`)
- **You cannot remove an item's last post**; use `deleteContentItem`. (`content-items`)
- **An item cannot be deleted while any post is publishing or published.** (`content-items`)

### Documentation conflicts (all real, all in these pages)

- **`introduction` says "Schedule text and image posts"**, while `hosting-media` documents `video` and `document` assets and `posts-and-scheduling` lists 12 platforms. The introduction is a simplification that understates media support. (`introduction` vs `hosting-media`)
- **`rest-migration` says platform configuration is "no longer exposed as a standalone endpoint"** and that limits are "enforced server-side with clear validation errors". But the changelog records `Query.configuration(input: ConfigurationInput!)` added September 9, 2026, with `ContentConfiguration.rules` returning `LengthRule`/`FileSizeRule`/`DurationRule`/`FormatRule`. The statement was true when written and is now stale. Note the countervailing caveat from the same source: `@public` is per field, so not every field on that type is reachable. (`rest-migration` vs `changelog`)
- **The roadmap says Buffer enforces "1,248 characters" for LinkedIn; the shipped guide says 3,000.** The roadmap text describes a *past* state it was asking to fix ("but this isn't documented anywhere"), and the guide is the later, shipped answer — but the numbers are irreconcilable as written, and a builder who read only the roadmap would halve their LinkedIn allowance. (`roadmap` vs `character-limits`)
- **The roadmap lists "Query Ideas" under Beta as missing**, while the changelog shows `Query.ideas`, `IdeasInput`, `IdeasConnection`, `IdeaEdge` added June 23, 2026. The `ideas` guide documents only `createIdea` and never a list query. (`roadmap` vs `changelog` vs `ideas`)
- **`error-handling` lists `RATE_LIMIT_EXCEEDED` as an error code; `api-standards` does not** (it lists only `NOT_FOUND`, `FORBIDDEN`, `UNAUTHORIZED`, `UNEXPECTED`). Both are correct in scope — `api-standards` says "common error codes include" — but a client built from `api-standards` alone will not branch on rate limiting. (`error-handling` vs `api-standards`)
- **`schedulingType` is documented with exactly one value, `automatic`,** across all 22 guides; `shareNow` appears only in `rest-migration`. Anyone treating `schedulingType` as the publish-now switch will not find the value. (`rest-migration`)
- **`mode` values are never given a complete enum in one place**: `addToQueue` and `customScheduled` in `posts-and-scheduling`, `shareNow` only in `rest-migration`. (`posts-and-scheduling` vs `rest-migration`)

### CLI

- **`--fields` brace expansion must be quoted** or the shell eats the braces before the CLI sees them. (`cli`)
- **`apiKey` is only storable in global config**; "apiKey is stripped on load" from repo config. (`cli`)
- **Exit code 2 is a usage/validation error and 3 is API error and 4 is auth** — scripts must distinguish, and `buffer ... | head` exits `0` silently rather than EPIPE. (`cli`)
- **Default timeout is 30,000 ms** and must be raised for large paginated work. (`cli`)

---

## What is NOT supported

Explicit limitations and non-goals read from the pages. Each is stated by Buffer, not inferred.

### Media

- **No file upload endpoint exists.** "the Buffer API doesn't accept a file upload - there's no upload endpoint". You must host media yourself. (`hosting-media`)
- **No Buffer-side media copy or storage.** Not offered; it is an open roadmap request ("Copy media to Buffer storage after post creation"). (`roadmap`)
- **No binary upload for TikTok** — "the MCP API only supports URL-based video transfer (PULL_FROM_URL)", requiring domain verification in TikTok's Developer Dashboard. (`roadmap`)
- **`createIdea` does not accept video.** Error quoted: "Video uploads are not supported via the public API. Please use image, gif, or document types." (`roadmap`)
- **Signed/expiring URLs are unsupported in practice**, and **redirects are not acceptable** media URLs. (`hosting-media`)

### Features

- **No webhooks.** "There are no webhooks, so keeping data in sync means polling." (`efficient-api-usage`)
- **No comment/reply automation.** A "Community API" for comment replies is an *Exploring* roadmap item, not a feature. (`roadmap`)
- **No link shortening control.** The old API had a shorten flag; parity is an open request. (`roadmap`)
- **No share counts via the API.** "share counts are not available via the API" (`/links/shares.json` has no equivalent). (`rest-migration`)
- **No per-organization API scoping.** "There is no per-organization scoping at this time"; key scopes are an open roadmap request. (`authentication`, `roadmap`)
- **No platform-configuration endpoint** — "no longer exposed as a standalone endpoint"; limits are enforced server-side. (`rest-migration`) *See the `configuration` discovery for the now-contradicting reality.*
- **No queue reordering via REST-style endpoints.** "Queue management is handled through scheduling" (`move_to_top` has no direct port). (`rest-migration`) *Note: `Mutation.movePostInQueue` does appear in the changelog, July 2, 2026.*
- **No recurring posting-schedule management.** "Instead of managing recurring time slots, you control scheduling per post." (`rest-migration`)
- **No `post` lookup by ID through `posts`** — "`posts` filters on status, channel and date but not on ID". (`efficient-api-usage`)
- **No backward pagination.** "only forward pagination is supported"; `hasPreviousPage` is always `false`. (`pagination`, `api-standards`)
- **No deletion of an item whose posts are publishing/published**; and no way to remove an item's last post. (`content-items`)
- **No way to write a tag's `colorName`.** (`tags`)
- **No per-slug scoped token for tags** — read needs `posts:read`, write needs `posts:write`. (`tags`)

### Data retention and history

- **Sent and failed posts are permanently deleted after two years**, along with their media; the `posts` query stops returning them. (`posts-and-scheduling`, `hosting-media`, `efficient-api-usage`)
- **Aggregates only cover the last two years** of surviving posts. (`post-metrics`)
- **No history recovery** — "If you need a longer history, save your own copy". (`posts-and-scheduling`)
- **Deleting a post from Buffer does not remove it from the social network.** (`posts-and-scheduling`)

### Metrics

- **App Clients cannot read metrics at all.** (`post-metrics`)
- **Aggregation windows beyond 365 days are rejected.** (`post-metrics`)
- **Network-specific metrics vanish from mixed-network aggregates** rather than being zero-padded. (`post-metrics`)
- **Per-post `metrics` never includes `postCount`.** (`post-metrics`)

### Schema guarantees that do not hold everywhere

- **The always-add-never-remove promise is explicitly waived for tags**: "can be withdrawn, without a deprecation period". (`tags`)
- **Notes, team members, content items, tags, and the configuration surface are all marked experimental/evolving**, with warnings that "field shapes, normalization rules, and the OAuth scope requirement may change in non-backwards-compatible ways". (`notes`, `team-members`, `content-items`, `tags`)

### Errors and nullability

- **HTTP status codes do not signal application errors.** Everything is 200 except the 429/401 paths. (`error-handling`, `graphql-intro`)
- **Booleans are never null** — so a null-check on a boolean is dead code, and absence is never "unknown" for a boolean. (`api-standards`)

---

## Gaps

What this dossier does not cover, and why. No value above was invented to fill a hole; where a guide pointed elsewhere, that is recorded here.

### Guides that failed to fetch

**None.** All 24 requested URLs returned HTTP 200 with non-empty bodies and were parsed from their content containers (`div.guide-body` for guides; `main .content` for changelog and roadmap). Verified: no page produced a "NO BODY" result, and encoding was re-fetched as strict UTF-8 after an initial PowerShell pass produced mojibake (e.g. `itâ€™s`), which was corrected.

### Guides that were truncated

**None in the sense of partial content.** Two are *thin by nature*, not truncated:
- **`integrations`** is a single sentence plus a 13-item link grid. Its real content lives in 13 sub-pages (`integrations/zapier.html`, `integrations/mcp.html`, `integrations/claude.html`, …). Of these, **`integrations/mcp.html` is the consequential omission**, because it is described as covering "The tools, rate limits and security of Buffer's MCP server".
- **`introduction`** is ~1.6k characters of orientation with no mechanics.

### Substantive topics the 22 guides do not answer

Each topic below is either referenced out of the guide set or simply absent. These are the holes a builder will hit.

1. **Rate-limit numbers.** No guide in the required set gives a numeric quota. `rest-migration`, `error-handling`, `pagination`, `post-metrics`, and `efficient-api-usage` all cite `api-limits.html` (titled "Rate Limits") for "the quotas, the headers, and how to back off" and for the `query complexity` budget. Only the *windows* (15-minute, 24-hour, 30-day) and the 429/`Retry-After`/`RateLimit`-header behaviour are stated here. **`api-limits.html` was not in the required slug list and was not fetched.**
2. **Media size caps, pixel dimensions, aspect ratios, and allowed MIME types.** `hosting-media` states only Public/Direct/HTTPS/Stable. **No maximum file size and no pixel dimension appears in any of the 24 pages.** The only format information anywhere is the experimental `MediaFormat` enum in the changelog (`gif`, `jpeg`, `mov`, `mp4`, `pdf`, `png`, `webm`) and the experimental `FormatRule.allowedFormats` / `FileSizeRule.maxMegabytes` / `DurationRule.maxDurationSeconds` rules. **There is no aspect-ratio guidance anywhere in these pages** — the `Attachment`/`MediaConfiguration` type references would carry it.
3. **Per-network asset counts, media-type restrictions, and thread mechanics.** `content-items` alludes to "media type restrictions" per channel, and `posts-and-scheduling` says threads are possible on X, Bluesky, Threads, and Mastodon via `metadata`. The actual shapes — thread item counts, per-network attachment maximums, Instagram post-type enums, Pinterest board handling — live in `types/PostInputMetaData.html` and the `examples/*` pages, which are outside the required set.
4. **The `Configuration` query's response shapes.** Discovered in the changelog (`Query.configuration`, September 9, 2026) but **documented in no guide**. What *is* known: the intent of `channels` vs `services` vs `collaborationRoleAbilities` (October 13 description, quoted above), the member field names, and the seven rule types with their limit fields. What is **not** known from these pages: the nesting (`rules` hangs off `ContentConfiguration`, but which rules attach to which content property and in what order), argument optionality beyond `ConfigurationInput.organizationId`, whether `engagement` returns the same rule family, and — critically — **which fields actually carry `@public`** and are therefore callable. Treat the shape as unverified and confirm via `buffer schema describe`.
5. **Ideas listing.** The `ideas` guide documents `createIdea` only. The changelog records `Query.ideas` (June 23, 2026) and `Query.ideaGroups` (June 25 / July 22, 2026), and the roadmap still lists an Ideas query as *Beta*. No guide explains how to read ideas. Unresolved conflict.
6. **Post editing and deletion.** `introduction` promises "Delete posts"; `rest-migration` maps `deletePost`; `changelog` records `Mutation.deletePost` (March 16, 2026) and `Mutation.editPost` + `EditPostInput` (April 22, 2026). **No guide in the required set documents either mutation's input or payload.** Only `deleteContentItem` and `deletePost`'s existence are mentioned in passing.
7. **Post templates, snippets, idea groups, `movePostInQueue`, Instagram audio, approval changes.** All appear in the changelog as shipped types and mutations, and `snippets:read`/`snippets:write` exist as OAuth scopes, but **no guide documents any of them**. They are discoverable only via `buffer schema` (CLI) or the API reference.
8. **`PostInputMetaData` per-network field inventory.** Referenced twice as the authority for channel-specific configuration. Not read here.
9. **OAuth client registration UI details** (exact fields, whether multiple redirect URIs are allowed, token lifetime beyond `expires_in: 3600` in the example). Only the flow is documented.
10. **Rate-limit headers by exact name.** `RateLimit` is named as a family ("`RateLimit` headers") but individual header names are not given in these pages.
11. **`ValidationRule.property` semantics.** The rule types each carry a `property` field, but what values that property takes (field paths? enum?) is not stated in the changelog and not documented in any guide.

### Deliberate exclusions

- Site navigation, breadcrumbs, the search modal, the copy-page menu, and the announcement banner were stripped as boilerplate, per the brief.
- The changelog's 115 blocks are summarised to type-level changes rather than reproduced field-by-field; the raw extraction remains available at `.audit/buffer-dossier/txt/changelog.md` (201k characters) if a field-level diff is ever needed.
