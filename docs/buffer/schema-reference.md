# Buffer GraphQL API — Schema Reference Dossier

A complete, grep-oriented transcription of the Buffer GraphQL schema as published at
<https://developers.buffer.com/reference.html>.

| | |
|---|---|
| **Source** | `https://developers.buffer.com/reference.html` |
| **Retrieved** | 2026-11-13 |
| **API endpoint** | `https://api.buffer.com` |
| **Authentication** | Bearer token via `Authorization` header |
| **Queries** | 24 |
| **Mutations** | 25 |
| **Directives** | 1 |
| **Types total** | 385 |
| **Enum values** | 281 |

### How this file was produced

The published page is a 2.1 MB HTML document. The plain `web_fetch` of the page truncates after
the site navigation, so the raw HTML was downloaded and parsed with `lxml`; every statement below
comes from the machine-readable schema markup (`.type-detail-content`, `.field-card`,
`.args-table`) rather than from prose. Nothing here is inferred from naming conventions.

Section names (`Account`, `Organizations`, `Channels`, `Tags`, `Posts`, `Ideas`, `Other`) are the
page's own grouping: each of the 385 types is listed in exactly one such section, with no
cross-section duplicates. `Directives` is an eighth section that exists on the page but is not in
the sidebar's seven-item list.

### Reading the tables

- **Type** notation is GraphQL IDL, exactly as published: `!` = non-null, `[...]` = list.
- **Required / Optional** on arguments is not inferred — it reproduces the page's own `Required` badge.
- **⚠️ Experimental** reproduces the page's `⚠️ Experimental` badge, whose tooltip on every occurrence is:
  *"This field is in an experimental stage and likely to have breaking changes"*
- **Deprecated** reproduces the page's `Deprecated` badge plus its stated deprecation reason.
- `Identifies:` on a scalar and `Implements:` on an object type are the page's own relation lines.
- `default:` appears on six input fields only. The HTML field panels omit defaults entirely; these
  six come from the page's own markdown export and were each matched to a real field.
- Argument and field descriptions are quoted from the page. An empty Notes cell means the page
  supplies no description — it prints the placeholder `No description provided.` there, which is
  not reproduced below.

### Legend of type kinds

| Kind | Count | Meaning |
|---|---|---|
| `TYPE` | 169 | Object type |
| `INPUT` | 107 | Input object |
| `ENUM` | 49 | Enum |
| `UNION` | 36 | Union |
| `INTERFACE` | 7 | Interface |
| `SCALAR` | 17 | Custom scalar |

---

## Account

*1 query; 7 types (3 objects, 2 enums, 2 scalars).*

Required scope: **not stated anywhere on this page** for any operation (see [Scopes](#scopes)).

### account

**Query** · returns `Account!`

Retrieves the authenticated user's account information

*No arguments.*

### Account

**Object type** · 10 fields

Account is a representation of a Buffer user.

| Field | Type | Notes |
|---|---|---|
| `id` | `ID!` | Unique identifier for the account |
| `email` | `String!` | Primary email address for the account |
| `backupEmail` | `String` | Backup email address for account recovery |
| `avatar` | `String!` | URL to the account's avatar image |
| `createdAt` | `DateTime` | Date the account was created in the Core DB. For older customers, it's possible a Publish account existed in the Publish DB for this customer before this date |
| `organizations` | `[Organization!]!` | args — filter: OrganizationFilterInput (optional) |
| `timezone` | `String` | The account-level timezone - this is used as a default input for streaks, posting plans, and new channel channel connections. |
| `name` | `String` | The account name, different from the organization name |
| `preferences` | `Preferences` | The accounts preferences |
| `connectedApps` | `[ConnectedApp!]` | The connected apps for the account |

### ConnectedApp

**Object type** · 8 fields

Connected App

| Field | Type | Notes |
|---|---|---|
| `category` | `ConnectedAppCategory` | The category of the connected app, when known. |
| `clientId` | `ID!` | The id of the connectedApp. |
| `description` | `String!` | A brief description of the connected app. |
| `name` | `String!` | The name of the connected app. |
| `scopes` | `[String!]!` | The access scopes granted to this connection for Buffer's public API resources. Empty when the connection holds none. |
| `userId` | `ID!` | The id of the user that has granted access to the app. |
| `website` | `String!` | The website URL of the connected app. |
| `createdAt` | `DateTime!` | The date and time when the connected app was created. |

### Preferences

**Object type** · 3 fields

Account preferences

| Field | Type | Notes |
|---|---|---|
| `timeFormat` | `String` |  |
| `startOfWeek` | `String` |  |
| `defaultScheduleOption` | `ScheduleOption!` |  |

### ConnectedAppCategory

**Enum** · 1 value

The category of a connected app.

| Value | Notes |
|---|---|
| `mcp` | An MCP client connection. |

### ScheduleOption

**Enum** · 4 values

| Value | Notes |
|---|---|
| `Queue` |  |
| `Prioritize` |  |
| `FixedTime` |  |
| `Now` |  |

### AccountId

**Scalar**

The AccountId scalar represents the ID of a Buffer Account

Identifies: `Account`.
### DateTime

**Scalar**

The DateTime scalar represents a date and time following the ISO 8601 standard.
---

## Organizations

*5 types (3 objects, 1 input, 1 scalar).*

### MemberConnection

**Object type** · 1 field

Represents the members connection edge. Later, we can add the list of members with the page info to follow our connection edge pattern.

| Field | Type | Notes |
|---|---|---|
| `totalCount` | `Int!` | The total count of team members counting the org owner and team members from the Publish DB. |

### Organization

**Object type** · 7 fields

Organization is a representation of a Buffer Organization.

| Field | Type | Notes |
|---|---|---|
| `id` | `OrganizationId!` | The ID of the organization. |
| `channelCount` | `Int!` | The total number of channels connected to the organization. |
| `limits` | `OrganizationLimits!` | The limits of the organization. Can be used to check if the organization has reached the limit of channels, members, etc. |
| `members` | `MemberConnection!` | The members of the organization. Can be used to check the total number of members in the organization. In the future, it might contain more information about the members. |
| `name` | `String!` | The name of the organization. |
| `ownerEmail` | `String!` | The owner email of the organization. |
| `shouldEnforce2FASetup` | `Boolean!` | Whether the requesting actor should be sent through 2FA setup before they can use this organization. Derived: true only when the org has settings.enforce2FA ON and the actor has no 2FA configured on their own account. This is the single source of truth for the forced-2FA gate; app-shell and publish-frontend redirect to the setup flow when it's true. Exposed to the API gateway so any stitched consumer reads the same value. |

### OrganizationLimits

**Object type** · 11 fields

Resource limits for an organization including channels, members, and content limits

| Field | Type | Notes |
|---|---|---|
| `channels` | `Int!` | The maximum number of channels allowed for the organization. |
| `generateContent` | `Int!` | The maximum number of content generations allowed for the organization. |
| `ideaGroups` | `Int!` | The maximum number of idea groups allowed for the organization. |
| `ideas` | `Int!` | The maximum number of ideas allowed for the organization. |
| `members` | `Int!` | The maximum number of members allowed for the organization. |
| `postTemplates` | `Int!` | The maximum number of post templates allowed for the organization. |
| `savedReplies` | `Int!` | The maximum number of saved replies allowed for the organization. |
| `scheduledPosts` | `Int!` | The maximum number of scheduled posts allowed for the organization. |
| `scheduledStoriesPerChannel` | `Int!` | The maximum number of scheduled stories allowed per channel. |
| `scheduledThreadsPerChannel` | `Int!` | The maximum number of scheduled threads allowed per channel. |
| `tags` | `Int!` | The maximum number of tags allowed for the organization. |

### OrganizationFilterInput

**Input type** · 1 field

Allow retrieving a specific Organization

| Field | Type | Notes |
|---|---|---|
| `organizationId` | `String!` |  |

### OrganizationId

**Scalar**

The OrganizationId scalar represents the ID of a Buffer Organization

Identifies: `Organization`.
---

## Channels

*2 queries; 61 types (35 objects, 5 inputs, 16 enums, 3 unions, 1 interface, 1 scalar).*

Required scope: **not stated anywhere on this page** for any operation (see [Scopes](#scopes)).

### channel

**Query** · returns `Channel!`

Fetches a single channel using the provided ID

| Argument | Type | Notes |
|---|---|---|
| `input` | `ChannelInput!` | Required · Query's input. |

### channels

**Query** · returns `[Channel!]!`

Fetch all channels for the organization taking into account the current's user permissions

| Argument | Type | Notes |
|---|---|---|
| `input` | `ChannelsInput!` | Required · Query's input. |

### Channel

**Object type** · 27 fields

Channel entity

| Field | Type | Notes |
|---|---|---|
| `id` | `ChannelId!` | The ID of the channel |
| `allowedActions` | `[ChannelAction!]!` | The allowed actions for the current user |
| `avatar` | `String!` | The avatar URL of the channel |
| `descriptor` | `String!` | Formatted name of the channel service and type: e.g. 'Twitter Profile' or 'Facebook Page' |
| `displayName` | `String` | The display name of the channel - nullable (reason?) |
| `externalLink` | `String` | The channel's URL on the social network (e.g. instagram.com/username or facebook.com/page) Returns null if the channel is not supported |
| `hasActiveMemberDevice` | `Boolean!` | Whether at least one member of the orginization who have access to this channel also has a user device registered for push notifications |
| `isDisconnected` | `Boolean!` | Indicates if the channel is properly connected to Buffer |
| `isLocked` | `Boolean!` | Indicates if the channel is locked - Locked channels can't be used for posting. A channel can be locked when the organization downgrades and reduces the channel quantity of their plan. |
| `isNew` | `Boolean!` | Indicates if the channel was recently created (in less than 10 seconds). This is used to determine the redirect modal after channel authorization |
| `isQueuePaused` | `Boolean!` | Indicates is the queue is paused for the channel. A paused queue means schedules posts won't be published. |
| `linkShortening` | `ChannelLinkShortening!` | Link Shortening settings for the channel |
| `metadata` | `ChannelMetadata` | Metadata or settings depending on the service type - such as the server URL for Mastodon or Location data for Facebook/GPB |
| `name` | `String!` | The name of the channel - the handle name, username, etc. |
| `organizationId` | `OrganizationId!` | The organization ID of the channel |
| `postingGoal` | `PostingGoal` | The posting goal for the channel |
| `postingSchedule` | `[ScheduleV2!]!` | Provides the posting slots for each day of the week |
| `products` | `[Product!]` | Products that support a given channel |
| `scopes` | `[String]!` | Scopes requested for a given channel - empty array if we don't have them tracked |
| `service` | `Service!` | Represents the social network |
| `serviceId` | `String!` | Represents the external ID of the channel on social network API |
| `showTrendingTopicSuggestions` | `Boolean!` | Indicates if trending topic suggestions should be shown in the composer. When false, users can still access trends via the trending icon button. Defaults to true for backward compatibility. |
| `timezone` | `String!` | The timezone of the channel - Default if not set is Europe/London |
| `type` | `ChannelType!` | The type of the channel - Page, Profile, Business, Group, Account, etc. |
| `weeklyPostingLimit` | `WeeklyPostingLimit` | **Deprecated** — This field is not used anymore · Weekly posting limit for the channel |
| `createdAt` | `DateTime!` | The creation date of the channel |
| `updatedAt` | `DateTime!` | The last time the channel was updated |

### BlueskyMetadata

**Object type** · 1 field

Bluesky metadata

| Field | Type | Notes |
|---|---|---|
| `serverUrl` | `String!` | The instance of bluesky of the channel |

### ChannelConfiguration

**Object type** · 6 fields · ⚠️ **Experimental**

Everything for one connected channel: its engagement capabilities, its full content config, and per-feature authorization. Each channel carries its own complete config — there is no service-level default to merge against.

| Field | Type | Notes |
|---|---|---|
| `authorizationStatus` | `[FeatureAuthorizationStatus!]!` | Authorization status per feature for this channel. A feature is a capability a channel can expose — e.g. posting, commenting, mentions, insights (see the Feature enum). |
| `channelId` | `ChannelId!` | The connected channel this config describes. |
| `channelType` | `ChannelType!` | The channel's type within the service (e.g. profile, page, business). |
| `content` | `[ContentConfiguration!]!` | Content config — one entry per content type, or a single entry grouping several types that share identical rules (post / story / reel / comment reply). |
| `engagement` | `[EngagementTypeConfiguration!]!` | Engagement capabilities — one entry per engagement type. Empty when engagement isn't supported on the channel. |
| `service` | `Service!` | The channel's social service (e.g. twitter, instagram). |

### ChannelLinkShortening

**Object type** · 2 fields

Settings for link shortening

| Field | Type | Notes |
|---|---|---|
| `config` | `LinkShorteningConfig` | Configuration of link shortening integration. Null if disabled. |
| `isEnabled` | `Boolean!` | If link shortening is enabled for the channel |

### ChannelRefreshRequired

**Object type** · 2 fields · ⚠️ **Experimental**

Error returned when the channel needs a refresh

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelIds` | `[ChannelId!]!` | ChannelIds that need refreshing |
| `message` | `String!` | Error message |

### ContentConfiguration

**Object type** · 3 fields · ⚠️ **Experimental**

Config for one or more content types that share the same properties and rules. Grouping several configurationContentTypes in one entry avoids duplicating an identical config (e.g. story + reel).

| Field | Type | Notes |
|---|---|---|
| `configurationContentTypes` | `[ConfigurationContentType!]!` | The content type(s) this config applies to (grouped when rules are identical). |
| `rules` | `[ValidationRule!]!` | Validation rules that decide whether a draft is valid. |
| `supportedProperties` | `[ContentProperty!]!` | The properties these content types support; absence means unsupported. |

### EngagementSupportedReaction

**Object type** · 2 fields · ⚠️ **Experimental**

A supported reaction. reactionType is the opaque identity echoed back on the react mutation; visual carries everything needed to render it.

| Field | Type | Notes |
|---|---|---|
| `reactionType` | `ReactionType!` | The kind of reaction a user can apply (e.g. like, love, celebrate). This is the identifier the client sends back to the react mutation when the user picks this reaction; treat it as an opaque value rather than parsing it. |
| `visual` | `ReactionVisual!` | How to render this reaction (built-in icon or network image). |

### EngagementTypeConfiguration

**Object type** · 8 fields · ⚠️ **Experimental**

Per-engagement-type configuration. One entry per kind; engagementType discriminates. Adding a kind is additive — a new EngagementType value, not a new type.

| Field | Type | Notes |
|---|---|---|
| `engagementType` | `EngagementType!` | The kind of engagement this entry configures (comment / mention / directMessage). |
| `media` | `MediaConfiguration!` | Media configuration. Always present; supportsMedia: false = the platform doesn't deliver attached media to Buffer, so none can be shown. |
| `metadata` | `EngagementMetadata` | Optional network-specific engagement metadata (e.g. Google Business). null when none applies. |
| `optIn` | `OptInConfiguration` | Whether the channel has been opted in to this engagement type. Only directMessage has an opt-in step today. null when the kind needs no opt-in, and on the service-level catalog, which has no channel to opt in. |
| `reactions` | `ReactionsConfiguration!` | Reactions. Always present; empty supportedReactions with supportsAnyEmoji: false = reacting via Buffer isn't supported. |
| `replying` | `ReplyingConfiguration!` | Reply configuration. Always present; supportsReplying: false = replying via Buffer not supported. |
| `supportedAiFeatures` | `[AiFeature!]!` | AI features supported for this engagement type. Empty when none. |
| `syncData` | `SyncDataConfiguration!` | Sync configuration — realTime/polling mechanism plus optional forced-sync detail. |

### FacebookMetadata

**Object type** · 1 field

Facebook metadata

| Field | Type | Notes |
|---|---|---|
| `locationData` | `LocationData` | Metadata about the location of the business associated with the channel. Only available for Facebook and GPB |

### FeatureAuthorizationStatus

**Object type** · 3 fields · ⚠️ **Experimental**

Pairs a feature with the channel's authorization status for it (token/scope level). One entry per authorization-gated feature the channel exposes.

| Field | Type | Notes |
|---|---|---|
| `feature` | `Feature!` | The feature this status describes — a capability a channel can expose, e.g. posting, commenting, mentions, insights, reacting to engagements (see the Feature enum). |
| `reason` | `String` | Why the feature is in its current status, when a specific cause is known (e.g. the connected platform user lacks rights on the account that owns webhook subscriptions). Informative text for display/support — not a stable machine key, so clients must not parse or switch on it. Null when the status needs no explanation (ok) or no specific cause was identified. |
| `status` | `AuthorizationStatus!` | Whether the channel is currently authorized to use feature: ok (usable), needsRefresh (token refresh required), notEnoughData (missing scopes / webhook metadata), needsUpgrade (client below the minimum version — applies only to the mobile apps), or notEnoughRights (the connected platform user's role is insufficient — reconnecting cannot fix it). See the AuthorizationStatus enum. |

### ForcedSyncConfiguration

**Object type** · 2 fields · ⚠️ **Experimental**

Forced-sync detail. Present only when the kind's sync mechanism supports a forced (manual) sync.

| Field | Type | Notes |
|---|---|---|
| `forcedSyncRateLimit` | `ForcedSyncRateLimit` | Rate limit for forced syncs. null when forced sync is unthrottled. Reuses the ForcedSyncRateLimit type defined by the comment schema. |
| `pollInterval` | `Int!` | How often, in seconds, the channel is automatically polled for new items. |

### ForcedSyncRateLimit

**Object type** · 2 fields · ⚠️ **Experimental**

Rate limit configuration for forced sync operations.

| Field | Type | Notes |
|---|---|---|
| `allowedAttempts` | `Int!` | Number of allowed forced backfill attempts within the period. |
| `period` | `Int!` | Rate limit period in seconds for forced backfill operations. |

### GoogleBusinessEngagementMetadata

**Object type** · 2 fields · ⚠️ **Experimental**

Google Business-specific engagement metadata. Distinct from the channel-level GoogleBusinessMetadata (which carries location data) — this is the engagement surface's rating/note metadata.

| Field | Type | Notes |
|---|---|---|
| `hasUserRating` | `Boolean!` | Whether engagements on this channel carry a user star rating. |
| `permanentNote` | `String!` | A permanent note surfaced to the user about this channel's engagements. Empty when there is nothing to tell the user. |

### GoogleBusinessMetadata

**Object type** · 1 field

Google Business metadata

| Field | Type | Notes |
|---|---|---|
| `locationData` | `LocationData` | Metadata about the location of the business associated with the channel. Only available for Facebook and GPB |

### IconVisual

**Object type** · 1 field · ⚠️ **Experimental**

Render from the built-in client icon set.

| Field | Type | Notes |
|---|---|---|
| `icon` | `ReactionIcon!` | The built-in icon to render. |

### IdeaMedia

**Object type** · 7 fields

Media attached to an idea

| Field | Type | Notes |
|---|---|---|
| `id` | `ID!` | Unique identifier for the media in Buffer's upload system |
| `alt` | `String` | Alternative text description for accessibility |
| `size` | `Int` | File size in bytes |
| `source` | `IdeaMediaSource` | Source platform information for the media |
| `thumbnailUrl` | `String` | URL to a smaller version of the media for preview purposes |
| `type` | `MediaType!` | Type of media (e.g., image, video, gif) |
| `url` | `String!` | Direct URL to access the media file |

### IdeaMediaSource

**Object type** · 4 fields

Media source for the idea, e.g. Unsplash, Gifphy, etc.

| Field | Type | Notes |
|---|---|---|
| `id` | `String` | Unique identifier from the source platform |
| `author` | `String` | Name of the content creator/author |
| `authorUrl` | `String` | URL to the author's profile on the source platform |
| `name` | `String!` | Name of the media source platform (e.g., 'Unsplash', 'Giphy') |

### ImageVisual

**Object type** · 1 field · ⚠️ **Experimental**

Render a network-supplied image (e.g. LinkedIn-branded reactions).

| Field | Type | Notes |
|---|---|---|
| `url` | `String!` | URL of the network-supplied reaction image. |

### LinkedInMetadata

**Object type** · 1 field

LinkedIn metadata

| Field | Type | Notes |
|---|---|---|
| `shouldShowLinkedinAnalyticsRefreshBanner` | `Boolean!` | Property parsed from scopes indicating whether the client should show the LinkedIn analytics refresh banner |

### LinkShorteningConfig

**Object type** · 2 fields

Link Shortening Configuration

| Field | Type | Notes |
|---|---|---|
| `domain` | `String!` | Domain of the link shortener - eg buff.ly, dub.co, or the user's custom domain. |
| `name` | `String!` | Human readable string to describe the link shortening service. |

### LocationData

**Object type** · 3 fields

Location data about the channel

| Field | Type | Notes |
|---|---|---|
| `googleAccountId` | `String` | Google Account Id of the business |
| `location` | `String` | Location of the business associated with the channel |
| `mapsLink` | `String` | Link to the map |

### MastodonMetadata

**Object type** · 2 fields

Mastodon metadata

| Field | Type | Notes |
|---|---|---|
| `maxCharacters` | `Int!` | Maximum character limit allowed for this channel's server instance |
| `serverUrl` | `String!` | The instance of mastodon of the channel |

### MediaConfiguration

**Object type** · 3 fields · ⚠️ **Experimental**

Media configuration for an engagement type — whether media attached to an engagement reaches Buffer and can therefore be shown to the user.

| Field | Type | Notes |
|---|---|---|
| `additionalInformation` | `String` | User-facing explanation of what the client can do about the missing media, worded for the platform (e.g. "Instagram doesn't send media with mentions to Buffer. Open the mention natively to see the full content."). Display text only — not a stable machine key, so clients must not parse or switch on it. Null when supportsMedia is true. |
| `disclaimer` | `String` | User-facing explanation of why media isn't shown. Display text only — not a stable machine key, so clients must not parse or switch on it. Null when supportsMedia is true. |
| `supportsMedia` | `Boolean!` | Whether media attached to this engagement type is delivered by the platform and can be shown. |

### OptInConfiguration

**Object type** · 1 field · ⚠️ **Experimental**

Opt-in state of one engagement type on one channel. Present only when the kind has an opt-in step.

| Field | Type | Notes |
|---|---|---|
| `isEnabled` | `Boolean!` | Whether this engagement type has been turned on for the channel. false until someone opts the channel in. |

### PinterestBoard

**Object type** · 6 fields

A Pinterest board

| Field | Type | Notes |
|---|---|---|
| `id` | `String!` | The ID of the board |
| `avatar` | `String` | The board avatar |
| `description` | `String` | The board description |
| `name` | `String!` | The board name |
| `serviceId` | `String!` | The ID of the service |
| `url` | `String!` | The board URL |

### PinterestMetadata

**Object type** · 1 field

Pinterest metadata

| Field | Type | Notes |
|---|---|---|
| `boards` | `[PinterestBoard!]!` | The list of boards the user has on Pinterest |

### PostChannelNotFoundError

**Object type** · 2 fields · ⚠️ **Experimental**

The channel targeted by a single post in the promoteContentItemDraftToPosts input list was not found or is not accessible.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the failing post. |
| `message` | `String!` | Error message. |

### ReactionsConfiguration

**Object type** · 4 fields · ⚠️ **Experimental**

Reactions configuration. restingIcon is always populated; supportedReactions empty = reacting via Buffer isn't supported (unless supportsAnyEmoji), one = single-button liking, multiple = a reaction set.

| Field | Type | Notes |
|---|---|---|
| `requiresAuthorization` | `Boolean!` | Whether reacting needs an OAuth scope beyond the ones a base connection grants. When true, check the channel's engagementReaction entry in authorizationStatus before offering the reaction — the channel may need a reconnect to grant it. On the service-level catalog this is channel-agnostic and may overstate the requirement, since it can vary with a channel's login flow; the per-channel configuration resolves it exactly. |
| `restingIcon` | `ReactionIcon!` | The resting-state icon — the pre-reaction icon. |
| `supportedReactions` | `[EngagementSupportedReaction!]!` | The reactions the user can apply. Empty when reacting via Buffer isn't supported, or when supportsAnyEmoji is true. |
| `supportsAnyEmoji` | `Boolean!` | Whether the user can react with any single emoji (e.g. direct messages). When true, offer an emoji picker and send the chosen emoji to the network's emoji reaction mutation; supportedReactions is empty. |

### ReplyingConfiguration

**Object type** · 3 fields · ⚠️ **Experimental**

Reply configuration for an engagement type. A rich object (not a bare boolean) so reply metadata can be added later.

| Field | Type | Notes |
|---|---|---|
| `prefixReplyWithMention` | `Boolean!` | Whether replies should be prefixed with the author's @mention. |
| `supportsReplying` | `Boolean!` | Whether replying to this engagement type via Buffer is supported. |
| `supportsReplyTo` | `Boolean!` | Whether a reply can quote a specific message. |

### ScheduleV2

**Object type** · 3 fields

Posting schedule for a specific day of the week

| Field | Type | Notes |
|---|---|---|
| `day` | `DayOfWeek!` | The day of the week: mon, tue, wed, thu, fri, sat, sun |
| `paused` | `Boolean!` | Indicates if this day is paused in the posting schedule. |
| `times` | `[String!]!` | The times the channel is scheduled to post on the day: HH:MM |

### SyncDataConfiguration

**Object type** · 2 fields · ⚠️ **Experimental**

Sync configuration for an engagement type — the realTime/polling syncDataMechanism plus optional forced-sync detail.

| Field | Type | Notes |
|---|---|---|
| `forcedSyncConfiguration` | `ForcedSyncConfiguration` | Forced-sync detail. A forced sync is a user-triggered (manual) refresh that fetches new items on demand instead of waiting for the next scheduled poll or push. null when this kind's sync mechanism has no forced-sync support. |
| `syncDataMechanism` | `SyncDataMechanism!` | How this engagement type syncs on this channel: realTime (push) or polling (pull). |

### TiktokMetadata

**Object type** · 1 field

Tiktok metadata

| Field | Type | Notes |
|---|---|---|
| `defaultToReminders` | `Boolean!` | Indicates if we should default to reminder for Tiktok |

### TwitterMetadata

**Object type** · 1 field

Twitter metadata

| Field | Type | Notes |
|---|---|---|
| `subscriptionType` | `String` | Indicates the type of subscription the user has on Twitter |

### WhatsAppMetadata

**Object type** · 4 fields

The WhatsApp phone's connection details, without credentials or synchronization request IDs.

| Field | Type | Notes |
|---|---|---|
| `businessPortfolioId` | `String!` | The Meta business portfolio that owns the WhatsApp Business Account. |
| `lastSubscribedAt` | `DateTime` | When Buffer last confirmed the WABA subscription. Null before confirmation. |
| `phoneNumberId` | `String!` | Meta's ID for the business phone. |
| `wabaId` | `String!` | The WhatsApp Business Account that owns the phone. |

### YoutubeMetadata

**Object type** · 1 field

Youtube metadata

| Field | Type | Notes |
|---|---|---|
| `defaultToReminders` | `Boolean!` | Indicates if we should default to reminder for Youtube |

### ValidationRule

**Interface** · 1 field · ⚠️ **Experimental**

A validation rule constraining how a content property may be used. Each concrete rule carries only the fields it needs; new constraint kinds are additive (a new type implementing this interface). Clients switch on __typename.

Implemented by 7 types: `CountRule`, `DurationRule`, `ExclusiveRule`, `FileSizeRule`, `FormatRule`, `LengthRule`, `RequiresRule`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `property` | `ContentProperty!` | The content property this rule constrains. |

### ChannelMetadata

**Union** · 11 possible types

Metadata or settings about the channel depending on the service type

Possible types: `InstagramMetadata`, `TiktokMetadata`, `YoutubeMetadata`, `PinterestMetadata`, `MastodonMetadata`, `BlueskyMetadata`, `GoogleBusinessMetadata`, `FacebookMetadata`, `TwitterMetadata`, `LinkedInMetadata`, `WhatsAppMetadata`.

### EngagementMetadata

**Union** · 1 possible type · ⚠️ **Experimental**

Network-specific engagement metadata. Single-member union for now; grows additively as more networks contribute their own shape.

Possible types: `GoogleBusinessEngagementMetadata`.

### ReactionVisual

**Union** · 2 possible types · ⚠️ **Experimental**

How to render a reaction. The client switches on __typename purely as a render strategy (built-in icon vs network image) — never on the network or the reaction identity.

Possible types: `IconVisual`, `ImageVisual`.

### ChannelInput

**Input type** · 1 field

Input for the channel query

| Field | Type | Notes |
|---|---|---|
| `id` | `ChannelId!` | The ID of the channel to be retrieved |

### ChannelsFiltersInput

**Input type** · 2 fields

Filter to pass when fetching channels.

| Field | Type | Notes |
|---|---|---|
| `isLocked` | `Boolean` | If not defined, it returns all channels Else, if true, it only returns locked channels if false, it only returns not locked channels |
| `product` | `Product` | If not passed, it return all channels Else, it filters the channels based on what the product supports. |

### ChannelsInput

**Input type** · 2 fields

Input to pass when fetching channels.

| Field | Type | Notes |
|---|---|---|
| `filter` | `ChannelsFiltersInput` | A list of option filters - passing null means we don't want to filter |
| `organizationId` | `OrganizationId!` | The Organization id to fetch channels for |

### IdeaMediaInput

**Input type** · 6 fields

| Field | Type | Notes |
|---|---|---|
| `url` | `String!` | The URL of the media |
| `alt` | `String` | Alternative text for the media |
| `thumbnailUrl` | `String` | Thumbnail URL for the media |
| `type` | `MediaType!` | The type of media (image, gif, video, link, document, unsupported). Note: 'video' is not supported via public API |
| `size` | `Int` | The size of the media in bytes |
| `source` | `IdeaMediaSourceInput` | Source information for the media |

### IdeaMediaSourceInput

**Input type** · 5 fields

Input type for the source information of media attached to an idea

| Field | Type | Notes |
|---|---|---|
| `name` | `String!` |  |
| `id` | `String` |  |
| `trigger` | `String` |  |
| `author` | `String` | for unsplash only |
| `authorUrl` | `String` |  |

### AiFeature

**Enum** · 2 values · ⚠️ **Experimental**

AI features supported for an engagement type. Grows additively.

| Value | Notes |
|---|---|
| `insights` |  |
| `suggestions` |  |

### AuthorizationStatus

**Enum** · 5 values · ⚠️ **Experimental**

Represents the authorization evaluation result for a feature.

| Value | Notes |
|---|---|
| `needsRefresh` | Authorization exists but requires token refresh |
| `needsUpgrade` | The client version is below the minimum required to access this feature. The client should prompt the user to upgrade. |
| `notEnoughData` | Insufficient data to determine authorization state. Typically indicates missing scopes or webhook metadata. |
| `notEnoughRights` | The connected platform user's role/permissions are insufficient for this feature, so reconnecting with the same user cannot fix it. Clients should prompt the user to contact an administrator of the platform account (or have one connect the channel) instead of offering a reconnect. |
| `ok` | Authorization is valid and the feature can be used. |

### ChannelAction

**Enum** · 27 values

List of possible actions that can be performed on a Channel

| Value | Notes |
|---|---|
| `approvePosts` |  |
| `backfillChannel` |  |
| `cleanQueue` | Delete every failed post of the channel, from every member. |
| `deleteDrafts` | Delete every draft of the channel, from every member. Drafts awaiting approval stay. |
| `emptyQueue` | Delete every queued and failed post of the channel, from every member. |
| `exportInsights` |  |
| `interactWithTakeaways` |  |
| `manageCapabilities` |  |
| `manageChannelSettings` |  |
| `manageComments` |  |
| `manageDms` |  |
| `manageIntegrations` |  |
| `managePostingSchedule` |  |
| `manageUpdates` |  |
| `publishStartPage` |  |
| `readUpdates` |  |
| `reconnectChannel` |  |
| `removeChannel` |  |
| `scheduleUpdates` |  |
| `shuffleQueue` | Shuffle the order of the channel's queued posts. |
| `viewCapabilities` |  |
| `viewChannel` |  |
| `viewComments` |  |
| `viewDms` |  |
| `viewInsights` |  |
| `viewPublish` |  |
| `viewUpdates` | Deprecated: Renamed to `viewPublish`. Still emitted for backward-compat with clients that gate on `viewUpdates`; use `viewPublish` to gate the Publish UI or `readUpdates` to gate reading post data. Will be removed once no client reads it. |

### ChannelType

**Enum** · 6 values

Channel is a representation of a social media account or page that can be connected to Buffer.

| Value | Notes |
|---|---|
| `account` |  |
| `business` |  |
| `channel` |  |
| `group` |  |
| `page` |  |
| `profile` |  |

### ConfigurationContentType

**Enum** · 4 values · ⚠️ **Experimental**

The kinds of content a channel can compose. Grows additively.

| Value | Notes |
|---|---|
| `comment` |  |
| `post` |  |
| `reel` |  |
| `story` |  |

### ContentProperty

**Enum** · 11 values · ⚠️ **Experimental**

A property a content type can carry. Support is expressed by inclusion in supportedProperties — there are no exclusion lists. Grows additively.

| Value | Notes |
|---|---|
| `board` |  |
| `document` |  |
| `firstComment` |  |
| `gif` |  |
| `image` |  |
| `imageAltText` |  |
| `linkAttachment` |  |
| `retweetAttachment` |  |
| `text` |  |
| `thread` |  |
| `video` |  |

### DayOfWeek

**Enum** · 7 values

Day of the week.

| Value | Notes |
|---|---|
| `fri` |  |
| `mon` |  |
| `sat` |  |
| `sun` |  |
| `thu` |  |
| `tue` |  |
| `wed` |  |

### EngagementType

**Enum** · 3 values · ⚠️ **Experimental**

Discriminator used in inputs/filters to scope a query to specific types.

| Value | Notes |
|---|---|
| `comment` | Fetch comments (direct replies to Buffer-managed posts). |
| `directMessage` | Direct messages (private conversations between the account and another user). |
| `mention` | Fetch mentions (references to the account across the network). |

### Feature

**Enum** · 6 values · ⚠️ **Experimental**

A capability a channel can expose, spanning every domain. The shared key for per-channel authorizationStatus. Grows additively.

| Value | Notes |
|---|---|
| `comment` |  |
| `directMessage` |  |
| `engagementReaction` |  |
| `insights` |  |
| `mention` |  |
| `posting` |  |

### MediaFormat

**Enum** · 7 values · ⚠️ **Experimental**

Media formats a FormatRule can allow-list. Grows additively.

| Value | Notes |
|---|---|
| `gif` |  |
| `jpeg` |  |
| `mov` |  |
| `mp4` |  |
| `pdf` |  |
| `png` |  |
| `webm` |  |

### MediaType

**Enum** · 6 values

The type of media attached to a post

| Value | Notes |
|---|---|
| `image` |  |
| `gif` |  |
| `video` |  |
| `link` |  |
| `document` |  |
| `unsupported` |  |

### Product

**Enum** · 6 values

Buffer products, buffer is used as all products

| Value | Notes |
|---|---|
| `analyze` |  |
| `buffer` |  |
| `comments` |  |
| `engage` |  |
| `publish` |  |
| `startPage` |  |

### ReactionIcon

**Enum** · 4 values · ⚠️ **Experimental**

Standard reaction icon set used by IconVisual. Grows additively.

| Value | Notes |
|---|---|
| `heart` |  |
| `smilingFace` | 🙂 (U+1F642). |
| `star` |  |
| `thumbsUp` |  |

### ReactionType

**Enum** · 7 values · ⚠️ **Experimental**

Types of reactions that can be applied to a comment.

| Value | Notes |
|---|---|
| `celebrate` | A celebrate reaction. Supported only for LinkedIn comments. |
| `external` | An external reaction on the comment, using an external link. |
| `funny` | A funny reaction. Supported only for LinkedIn comments. |
| `insightful` | An insightful reaction. Supported only for LinkedIn comments. |
| `like` | A like reaction on the comment. |
| `love` | A love reaction. Supported only for LinkedIn comments. |
| `support` | A support reaction. Supported only for LinkedIn comments. |

### Service

**Enum** · 14 values

The list of services that can be authorized.

| Value | Notes |
|---|---|
| `bluesky` |  |
| `facebook` |  |
| `googlebusiness` |  |
| `instagram` |  |
| `linkedin` |  |
| `mastodon` |  |
| `pinterest` |  |
| `startPage` |  |
| `substack` |  |
| `threads` |  |
| `tiktok` |  |
| `twitter` |  |
| `whatsapp` |  |
| `youtube` |  |

### SyncDataMechanism

**Enum** · 2 values · ⚠️ **Experimental**

How items of an engagement type are pulled / pushed. realTime covers push (webhook / firehose); polling is pull.

| Value | Notes |
|---|---|
| `polling` |  |
| `realTime` |  |

### ChannelId

**Scalar**

The ChannelId scalar represents the ID of a Buffer Channel

Identifies: `Channel`.
---

## Tags

*2 queries; 3 mutations; 13 types (4 objects, 7 inputs, 1 enum, 1 scalar).*

Required scope: **not stated anywhere on this page** for any operation (see [Scopes](#scopes)). 5 of these operations are marked experimental.

### tag

**Query** · returns `Tag` · ⚠️ **Experimental**

Fetch a single tag by id.
Resolves to null with a NOT_FOUND error when no tag has that id, and with an UNAUTHORIZED error when the tag belongs to an organization the caller cannot read. Both are reported in the errors array.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `TagByIdInput!` | Required · Identifies the tag to fetch. |

### tagsV2

**Query** · returns `TagsConnection!` · ⚠️ **Experimental**

Fetch a page of the organization's tags, sorted by name in ascending order. Uses standard cursor pagination: pass the previous page's pageInfo.endCursor as after to fetch the next page. Requesting more than 100 tags in a single page is rejected.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The cursor after which to return results. Cursors are opaque: treat them as a black box and reset to null when the input changes, since a cursor from a different result set produces undefined behavior. |
| `first` | `Int` | Optional · The number of tags to return, up to 100. |
| `input` | `TagsInput!` | Required · Identifies the organization whose tags to list, and how to filter them. |

### createTag

**Mutation** · returns `CreateTagPayload!` · ⚠️ **Experimental**

Create a tag for an organization.
The name must be unique within the organization; a duplicate is refused with DuplicateError. Creation is refused with LimitReachedError once the organization already holds as many tags as its plan allows.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreateTagInput!` | Required · Identifies the organization to create the tag in, and the name and color to give the tag. |

### deleteTag

**Mutation** · returns `DeleteTagPayload!` · ⚠️ **Experimental**

Delete a tag.
The tag is removed from every post, idea and content item carrying it; those items are otherwise untouched. A locked tag can be deleted, and deleting an unlocked tag frees a slot for the oldest locked one. See Tag.isLocked.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `DeleteTagInput!` | Required · Identifies the tag to delete. |

### updateTag

**Mutation** · returns `UpdateTagPayload!` · ⚠️ **Experimental**

Update a tag's name and color.
Both values are replaced, so send the current value for the one you are not changing. The new name must still be unique within the organization; a duplicate is refused with DuplicateError.
A locked tag cannot be edited and the update is refused. See Tag.isLocked.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `UpdateTagInput!` | Required · Identifies the tag to update, and the name and color to set on it. |

### Tag

**Object type** · 5 fields

A label an organization applies to posts and ideas so they can be grouped and filtered together. Tags belong to the organization and are shared by everyone in it, rather than being per channel or per person.

| Field | Type | Notes |
|---|---|---|
| `id` | `TagId!` | The tag's unique identifier. |
| `color` | `String!` | The tag's color as a hex triplet, for example #F523F1. Use colorName where you need a stable identifier rather than a literal color. |
| `colorName` | `TagColorName` | Stable Buffer palette identifier derived from color. Clients should map this value to platform- and theme-specific presentation, falling back to color when this field is null or unsupported. Returns null for custom or unrecognized colors. |
| `isLocked` | `Boolean!` | Whether the tag is locked. A tag locks when the organization holds more tags than its plan allows, typically after a downgrade. Buffer locks the excess rather than deleting it, so nothing is lost if the organization upgrades again. A locked tag cannot be edited — updateTag rejects it. It can still be read, deleted, and applied to posts through the API. Buffer's own apps also hide locked tags when picking a tag for a post; that is a client convention, not something the API enforces. Locking is recalculated when the organization's plan changes, and deleting an unlocked tag frees a slot for the oldest locked one. |
| `name` | `String!` | The tag's display name, for example Summer sales. |

### TagsConnection

**Object type** · 3 fields · ⚠️ **Experimental**

A page of an organization's tags.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[TagEdge!]!` | The list of tag edges. |
| `pageInfo` | `PaginationPageInfo!` | Pagination information for the connection. |
| `totalCount` | `Int!` | The total number of tags matching the request, across every page. |

### TagActionSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Returned when a tag was created or updated successfully.

| Field | Type | Notes |
|---|---|---|
| `tag` | `Tag!` | The tag as persisted, read back after the write. |

### TagEdge

**Object type** · 2 fields · ⚠️ **Experimental**

An edge in a tag connection.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | A cursor for pagination. |
| `node` | `Tag!` | The tag at the end of the edge. |

### TagByIdInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for fetching a single tag by id.

| Field | Type | Notes |
|---|---|---|
| `id` | `TagId!` | The unique identifier of the tag to fetch. |

### TagComparator

**Input type** · 2 fields

Comparator for filtering by tags

| Field | Type | Notes |
|---|---|---|
| `in` | `[TagId!]!` | Include results that have any of the specified tags (union/OR). |
| `isEmpty` | `Boolean!` | default: `false` · When true, include results that have no tags assigned. Can be combined with 'in' for union filtering. Defaults to false if not specified. |

### TagInput

**Input type** · 3 fields

Input type for tag information used in idea creation

| Field | Type | Notes |
|---|---|---|
| `id` | `ID!` |  |
| `name` | `String!` |  |
| `color` | `String!` |  |

### TagsFiltersInput

**Input type** · 1 field · ⚠️ **Experimental**

Filters for listing an organization's tags. Omitted fields do not filter.

| Field | Type | Notes |
|---|---|---|
| `isLocked` | `Boolean` | Return only locked tags when true, only unlocked tags when false. Omit to return both. See Tag.isLocked for what locking means. |

### TagsInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for listing an organization's tags.

| Field | Type | Notes |
|---|---|---|
| `filter` | `TagsFiltersInput` | Filters to apply. When omitted, all of the organization's tags are returned. |
| `organizationId` | `OrganizationId!` | Organization to list tags for. The caller must be a member of this organization. |

### TagToCreateInput

**Input type** · 2 fields · ⚠️ **Experimental**

The name and color to give a new tag.

| Field | Type | Notes |
|---|---|---|
| `color` | `String!` | The tag's color as a hex triplet: # followed by exactly six hex digits, for example #F523F1. Shorthand such as #F51 is rejected. Buffer maps recognized palette colors onto Tag.colorName. |
| `name` | `String!` | The tag's display name, for example Summer sales. Between 1 and 100 characters, and unique within the organization. Names are compared exactly, so Summer sales and summer sales can coexist. |

### TagToUpdateInput

**Input type** · 2 fields · ⚠️ **Experimental**

The name and color to set on an existing tag. Both are replaced, so send the current value for the one you are not changing.

| Field | Type | Notes |
|---|---|---|
| `color` | `String!` | The tag's color as a hex triplet: # followed by exactly six hex digits, for example #F523F1. Shorthand such as #F51 is rejected. Buffer maps recognized palette colors onto Tag.colorName. |
| `name` | `String!` | The tag's display name, for example Summer sales. Between 1 and 100 characters, and unique within the organization. Names are compared exactly, so Summer sales and summer sales can coexist. |

### TagColorName

**Enum** · 18 values

Stable Buffer identifiers for the supported tag color palette. Clients map these values to platform- and theme-specific presentation. Values ending in Light are lighter palette variants, not UI theme modes.

| Value | Notes |
|---|---|
| `blue` | The standard blue palette color. |
| `blueLight` | The lighter blue palette color. |
| `gray` | The standard gray palette color. |
| `grayLight` | The lighter gray palette color. |
| `green` | The standard green palette color. |
| `greenLight` | The lighter green palette color. |
| `orange` | The standard orange palette color. |
| `orangeLight` | The lighter orange palette color. |
| `pink` | The standard pink palette color. |
| `pinkLight` | The lighter pink palette color. |
| `purple` | The standard purple palette color. |
| `purpleLight` | The lighter purple palette color. |
| `red` | The standard red palette color. |
| `redLight` | The lighter red palette color. |
| `teal` | The standard teal palette color. |
| `tealLight` | The lighter teal palette color. |
| `yellow` | The standard yellow palette color. |
| `yellowLight` | The lighter yellow palette color. |

### TagId

**Scalar**

The TagId scalar represents the ID of a Buffer Tag

Identifies: `Tag`.
---

## Posts

*12 queries; 16 mutations; 222 types (84 objects, 74 inputs, 27 enums, 26 unions, 3 interfaces, 8 scalars).*

Required scope: **not stated anywhere on this page** for any operation (see [Scopes](#scopes)). 16 of these operations are marked experimental.

### aggregatedPostMetrics

**Query** · returns `AggregatedPostMetrics!`

Aggregate normalized post metrics across a filtered post set. Useful for yearly summaries, channel-level rollups, and BI exports without paginating through thousands of posts.
For per-post metrics, use posts(input) or post(input) with a metrics { … } selection — this query is purely for aggregation.
The result always contains a baseline trio of entries: postCount (number of matched posts in the window), reactions, and comments. Posts on networks that don't track reactions or comments contribute 0 to those totals.
Beyond the baseline, additional metric types are returned only when every channel in the filter set supports them. A single-network filter surfaces that network's richer metrics (e.g. impressions, reach, engagementRate on LinkedIn); a mixed-network filter trims the extras to those common to every network in the set.

| Argument | Type | Notes |
|---|---|---|
| `input` | `AggregatedPostMetricsInput!` | Required · Query's input: organization, date range, optional channel and tag filters. Date range is capped to 365 days. |

### collaborationNotes

**Query** · returns `CollaborationNotesConnection!` · ⚠️ **Experimental**

The authorized Notes in a thread, in descending creation order.

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The opaque cursor after which to read Notes. |
| `first` | `Int` | Optional · The number of Notes to read, from 1 through 100. The default is 10. |
| `input` | `CollaborationNotesInput!` | Required · The thread whose Notes to read. |

### dailyPostingLimits

**Query** · returns `[DailyPostingLimitStatus!]!`

Returns posting limit status for the given channels at the intended posting time.

| Argument | Type | Notes |
|---|---|---|
| `input` | `DailyPostingLimitsInput!` | Required · Query's input. |

### instagramAudio

**Query** · returns `InstagramAudioPayload!` · ⚠️ **Experimental**

Refresh metadata and preview availability for one Instagram audio asset. Requires Facebook Login. Instagram Login channels return ChannelRefreshRequired.

| Argument | Type | Notes |
|---|---|---|
| `input` | `InstagramAudioInput!` | Required · Channel and audio asset used to refresh metadata. |

### instagramAudioCatalog

**Query** · returns `InstagramAudioCatalogPayload!` · ⚠️ **Experimental**

Return trending music and original sounds in a single request. Requires Facebook Login. Instagram Login channels return ChannelRefreshRequired.

| Argument | Type | Notes |
|---|---|---|
| `input` | `InstagramAudioCatalogInput!` | Required · Channel to load trending audio for. No catalog selection is needed. |

### post

**Query** · returns `Post!`

Fetches a post by PostID for the given organization: first and last can be set for forward pagination using Relay convention

| Argument | Type | Notes |
|---|---|---|
| `input` | `PostInput!` | Required · Query's input. |

### posts

**Query** · returns `PostsResults!`

Fetches posts for the given organization: first and last can be set for forward pagination using Relay convention

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The cursor of the post to start fetching from |
| `first` | `Int` | Optional · The number of posts to return |
| `input` | `PostsInput!` | Required · Query's input. |

### postTemplate

**Query** · returns `PostTemplate`

Fetch a single post template by ID. Returns null if not found.

| Argument | Type | Notes |
|---|---|---|
| `input` | `PostTemplateInput!` | Required · Input for fetching a single post template. |

### postTemplates

**Query** · returns `PostTemplatesConnection!`

Fetch the templates visible to the current actor for the template library: public templates, plus internal templates from the supplied organizationId, plus private templates owned by the actor's account. The visibility scope is always pinned to the actor and the supplied organization — the input filter can only narrow within that scope, never widen it.

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The cursor after which to return results. |
| `first` | `Int` | Optional · The number of templates to return. |
| `input` | `PostTemplatesInput!` | Required · Input containing the organization scope and optional filters. |

### searchInstagramAudio

**Query** · returns `SearchInstagramAudioPayload!` · ⚠️ **Experimental**

Search Instagram audio for one channel. Requires Facebook Login. Instagram Login channels return ChannelRefreshRequired.

| Argument | Type | Notes |
|---|---|---|
| `input` | `SearchInstagramAudioInput!` | Required · Channel, catalog type, and search text. |

### searchInstagramAudioCatalog

**Query** · returns `InstagramAudioCatalogPayload!` · ⚠️ **Experimental**

Search music and original sounds in a single request. Requires Facebook Login. Instagram Login channels return ChannelRefreshRequired.

| Argument | Type | Notes |
|---|---|---|
| `input` | `SearchInstagramAudioCatalogInput!` | Required · Channel and nonblank search text. No catalog selection is needed. |

### trendingInstagramAudio

**Query** · returns `SearchInstagramAudioPayload!` · ⚠️ **Experimental**

Return Meta trending Instagram audio for one channel. Requires Facebook Login. Instagram Login channels return ChannelRefreshRequired.

| Argument | Type | Notes |
|---|---|---|
| `input` | `TrendingInstagramAudioInput!` | Required · Channel and catalog type for Meta trending audio. |

### addPostToContentItem

**Mutation** · returns `AddPostToContentItemPayload!` · ⚠️ **Experimental**

Add a post that already exists to a content item. The mutation creates no post. To add a new post, call createPost first.

| Argument | Type | Notes |
|---|---|---|
| `input` | `AddPostToContentItemInput!` | Required · Input for addPostToContentItem. |

### createCollaborationNote

**Mutation** · returns `CreateCollaborationNotePayload!` · ⚠️ **Experimental**

Creates a collaboration Note in a thread.

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreateCollaborationNoteInput!` | Required · The new Note content. |

### createPost

**Mutation** · returns `PostActionPayload!`

Create post for channel

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreatePostInput!` | Required · The mutation's input |

### createPostTemplate

**Mutation** · returns `CreatePostTemplatePayload!`

Create a post template visible only to the caller (private) or to the caller's organization (internal).

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreatePostTemplateInput!` | Required · Input for creating a post template. |

### deleteCollaborationNote

**Mutation** · returns `DeleteCollaborationNotePayload!` · ⚠️ **Experimental**

Deletes a collaboration Note.

| Argument | Type | Notes |
|---|---|---|
| `input` | `DeleteCollaborationNoteInput!` | Required · The Note to delete. |

### deletePost

**Mutation** · returns `DeletePostPayload!`

Delete a post by id.

| Argument | Type | Notes |
|---|---|---|
| `input` | `DeletePostInput!` | Required · Input for the deletePost mutation. |

### deletePostTemplate

**Mutation** · returns `DeletePostTemplatePayload!`

Delete a post template owned by the caller (or an internal template in the caller's organization, if the caller is an org admin/owner).

| Argument | Type | Notes |
|---|---|---|
| `input` | `DeletePostTemplateInput!` | Required · Input for deleting a post template. |

### editPost

**Mutation** · returns `PostActionPayload!`

Edit post for channel

| Argument | Type | Notes |
|---|---|---|
| `input` | `EditPostInput!` | Required · The mutation's input |

### movePostInQueue

**Mutation** · returns `MovePostInQueuePayload!` · ⚠️ **Experimental**

Move a queued post to the top or bottom of its channel's queue. Unlike editPost, this is a scheduling-only operation that never re-validates the post's content.

| Argument | Type | Notes |
|---|---|---|
| `input` | `MovePostInQueueInput!` | Required · The mutation's input |

### promoteContentItemDraftToPosts

**Mutation** · returns `PromoteContentItemDraftToPostsPayload!` · ⚠️ **Experimental**

Promote a channel-less draft into channel-specific posts. One-way: once promoted, the content item can no longer be edited as a draft. If any post fails validation, none are created. A failure can also be reported when a post could not be fully processed after the promotion already took effect; re-fetch the content item to check its state before retrying.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `PromoteContentItemDraftToPostsInput!` | Required · Input for promoteContentItemDraftToPosts. |

### removePostFromContentItem

**Mutation** · returns `RemovePostFromContentItemPayload!` · ⚠️ **Experimental**

Remove a post from a content item. The post survives on its own channel and keeps its schedule, text, status, and tags. Only the link to the content item goes away. To delete a post, call deletePost.
A second call with a post that belongs to no content item changes nothing, and the mutation reports success.

| Argument | Type | Notes |
|---|---|---|
| `input` | `RemovePostFromContentItemInput!` | Required · Input for removePostFromContentItem. |

### updateCollaborationNote

**Mutation** · returns `UpdateCollaborationNotePayload!` · ⚠️ **Experimental**

Updates a collaboration Note.

| Argument | Type | Notes |
|---|---|---|
| `input` | `UpdateCollaborationNoteInput!` | Required · The replacement Note content. |

### updateContentItem

**Mutation** · returns `UpdateContentItemPayload!` · ⚠️ **Experimental**

Update a content item's title or target date. Fields that are omitted keep their current value.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `UpdateContentItemInput!` | Required · Input for updateContentItem. |

### updateContentItemDraft

**Mutation** · returns `UpdateContentItemDraftPayload!` · ⚠️ **Experimental**

Replace a channel-less draft's content in full, and optionally set the content item's target date in the same write. The draft needs text or at least one asset. Only valid while the content item is still a draft.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `UpdateContentItemDraftInput!` | Required · Input for updateContentItemDraft. |

### updatePostTemplate

**Mutation** · returns `UpdatePostTemplatePayload!`

Update a post template owned by the caller (or an internal template in the caller's organization, if the caller is an org admin/owner).

| Argument | Type | Notes |
|---|---|---|
| `input` | `UpdatePostTemplateInput!` | Required · Input for updating a post template. |

### updateSnippet

**Mutation** · returns `UpdateSnippetPayload!` · ⚠️ **Experimental**

Replaces the name and text of a snippet.

| Argument | Type | Notes |
|---|---|---|
| `input` | `UpdateSnippetInput!` | Required · Input for updateSnippet. |

### AggregatedPostMetrics

**Object type** · 2 fields

Aggregated post metrics across a filtered post set. Each entry in metrics mirrors the shape of a Post.metrics entry; the total number of matched posts is carried as a regular PostMetric entry with type: postCount.

| Field | Type | Notes |
|---|---|---|
| `metrics` | `[PostMetric!]!` | Normalized metric aggregates across the matched posts. Always includes a baseline trio (postCount, reactions, comments) — posts on networks that don't track reactions or comments contribute 0 to those totals. Beyond the baseline, additional metric types are included only when every channel in the filter set supports them. |
| `metricsUpdatedAt` | `DateTime` | The latest metricsUpdatedAt across the matched posts, indicating the freshness of the aggregate. Metrics are refreshed daily, so values can be up to ~24h behind the source network. Null when no posts matched the filter. |

### CollaborationNotesConnection

**Object type** · 2 fields · ⚠️ **Experimental**

A page of authorized Notes.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[CollaborationNoteEdge!]!` | The Notes in this page. |
| `pageInfo` | `PaginationPageInfo!` | The pagination information for this page. |

### ContentItem

**Object type** · 10 fields · ⚠️ **Experimental**

A piece of content in Buffer. It starts as a channel-less draft and can later become a set of channel-specific posts, or it can be created with its posts directly.
This API is an early preview and can change without a deprecation period.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | Unique identifier for this content item. |
| `accountId` | `AccountId!` | Account that owns this content item. |
| `allowedActions` | `[ContentItemAction!]!` | Actions the calling actor can take on this content item. A client reads this set instead of deriving the authorization rules itself. |
| `author` | `Author` | The person who created this content item. Null when that person's account no longer exists. |
| `body` | `ContentItemBody!` | The current content of this item: either a channel-less draft or the channel-specific posts created from it. |
| `organizationId` | `OrganizationId!` | Organization that owns this content item. |
| `tags` | `[Tag!]!` | Tags applied to this content item, in the order they were set. A tag applies to the item as a whole, so it survives the move from a channel-less draft to channel-specific posts. |
| `targetDate` | `DateTime` | Optional date indicating when this piece of content should go out. This is a planning aid only and does not schedule any posts. |
| `title` | `String` | Optional title describing what this piece of content is about. |
| `createdAt` | `DateTime!` | When this content item was created. |

### DailyPostingLimitStatus

**Object type** · 5 fields

Posting limit status at an intended posting time. For X, counts describe the busiest rolling 24-hour window affected by adding a post at that time, including later scheduled posts. Other networks use the channel's local calendar day. Counts include existing posts only, excluding the proposed post.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | The channel ID this status refers to. |
| `isAtLimit` | `Boolean!` | Whether adding a post at the requested time would exceed the posting limit. |
| `limit` | `Int` | The network daily posting limit. Null means unlimited. |
| `scheduled` | `Int!` | Number of existing scheduled posts in the evaluated window. |
| `sent` | `Int!` | Number of existing sent posts in the evaluated window. |

### Post

**Object type** · 28 fields

Post entity

| Field | Type | Notes |
|---|---|---|
| `id` | `PostId!` | The ID of the post |
| `allowedActions` | `[PostAction!]!` | Indicates what actions the current account can perform on the post |
| `assets` | `[Asset!]!` | assets |
| `author` | `Author` | Represents the user who created the post |
| `channel` | `Channel!` | channel |
| `channelId` | `ChannelId!` | channel ID (faster than resolving the channnel.id) |
| `channelService` | `Service!` | channel service (faster than resolving the channnel.service) |
| `contentItemId` | `ContentItemId` | ⚠️ Experimental · The content item this post belongs to. Null when the post belongs to no content item. |
| `dueAt` | `DateTime` | Date when the post is scheduled to be published |
| `error` | `PostPublishingError` | error |
| `externalLink` | `String` | The external URL of the post at the destination service |
| `ideaId` | `IdeaId` | Is set when the Post is generated from an Idea |
| `isCustomScheduled` | `Boolean!` | Indicates whether time to publish was manually selected by the user |
| `metadata` | `PostMetadata` | Metadata of the post which differs based on the social network/service @see post.metadata.graphql |
| `metrics` | `[PostMetric!]` | Metrics for the sent post. If post is not yet sent, this field will be null |
| `metricsUpdatedAt` | `DateTime` | Timestamp of when metrics were last refreshed from the network. Null until the daily ingestion job has processed the post. Buffer pulls fresh metrics once per day, so this can lag the network value by ~24h. |
| `notes` | `[Note!]!` | **Deprecated** — Legacy Notes. Use collaborationNotes. · Legacy Notes on this Post. Notes added in Buffer's Notes aren't included; use collaborationNotes instead. |
| `notificationStatus` | `NotificationStatus` | notificationStatus: notified or markedAsPublished |
| `schedulingType` | `SchedulingType` | How the post publishes: notification for a reminder that asks someone to publish it by hand, automatic for one the publishing workers send. |
| `sentAt` | `DateTime` | Date when the post is published |
| `sharedNow` | `Boolean!` | Indicates whether the post was shared via publish now action |
| `shareMode` | `ShareMode!` | Indicates the share mode of the post (e.g., addToQueue, shareNext, shareNow, customScheduled) |
| `status` | `PostStatus!` | status |
| `tags` | `[Tag!]!` | tags - sorted by name in ascending order |
| `text` | `String!` | Text content of the Post |
| `via` | `PostVia!` | Indicates if the post is created from Buffer or the API |
| `createdAt` | `DateTime!` | Date when the post was created |
| `updatedAt` | `DateTime!` | Date when the post was updated |

### PostsResults

**Object type** · 2 fields

Results for the posts query.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[PostsEdge!]` | The list of posts that match the query. |
| `pageInfo` | `PaginationPageInfo!` | Information to aid in pagination. |

### PostTemplate

**Object type** · 9 fields

A post template used for content inspiration.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostTemplateId!` | The unique identifier for the template. |
| `body` | `String!` | The main content body of the template, may contain {{placeholders}}. |
| `description` | `String!` | A short user-facing description of the template. |
| `emoji` | `String!` | The emoji associated with the template. |
| `organizationId` | `OrganizationId!` | The organization that owns this template. |
| `title` | `String!` | The title of the template. |
| `visibility` | `PostTemplateVisibility!` | The visibility level of the template. public is returned for Buffer-managed templates. |
| `createdAt` | `DateTime!` | The date and time the template was created. |
| `updatedAt` | `DateTime!` | The date and time the template was last updated. |

### PostTemplatesConnection

**Object type** · 3 fields

A paginated connection of post templates.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[PostTemplateEdge!]!` | The list of post template edges. |
| `pageInfo` | `PaginationPageInfo!` | Pagination information for the connection. |
| `totalCount` | `Int!` | The total number of templates matching the filters. |

### AddPostToContentItemPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for addPostToContentItem.

Possible types: `AddPostToContentItemSuccess`, `VoidMutationError`.

### CreateCollaborationNotePayload

**Union** · 4 possible types · ⚠️ **Experimental**

The possible results from collaboration Note creation.

Possible types: `CreateCollaborationNoteSuccess`, `InvalidInputError`, `LimitReachedError`, `CollaborationNoteThreadClosedError`.

### CreatePostTemplatePayload

**Union** · 2 possible types

Result of an end user creating a post template.

Possible types: `CreatePostTemplateSuccess`, `VoidMutationError`.

### CreateTagPayload

**Union** · 8 possible types · ⚠️ **Experimental**

The result of createTag: the tag that was created, or the reason it was refused.
Members on the way out. RestProxyError, NotFoundError, UnauthorizedError and UnexpectedError are being removed from this union. No new operation should select them by name.
RestProxyError is never returned. The other three describe situations a caller cannot correct — the tag not existing, the caller not being permitted, an unexpected fault — and will be reported in the response's top-level errors array instead of here.
Select ... on MutationError { message } rather than naming concrete error types. Every error member implements that interface, so the selection keeps working across the change.

Possible types: `TagActionSuccess`, `InvalidInputError`, `DuplicateError`, `LimitReachedError`, `NotFoundError`, `UnauthorizedError`, `UnexpectedError`, `RestProxyError`.

### DeleteCollaborationNotePayload

**Union** · 2 possible types · ⚠️ **Experimental**

The possible results from collaboration Note deletion.

Possible types: `DeleteCollaborationNoteSuccess`, `VoidMutationError`.

### DeletePostPayload

**Union** · 2 possible types

All possible response types for the deletePost mutation.

Possible types: `DeletePostSuccess`, `VoidMutationError`.

### DeletePostTemplatePayload

**Union** · 2 possible types

Result of an end user deleting a post template.

Possible types: `EmptySuccess`, `VoidMutationError`.

### DeleteTagPayload

**Union** · 6 possible types · ⚠️ **Experimental**

The result of deleteTag: the id of the deleted tag, or the reason the delete was refused.
Members on the way out. RestProxyError, NotFoundError, UnauthorizedError and UnexpectedError are being removed from this union. No new operation should select them by name.
RestProxyError is never returned. The other three describe situations a caller cannot correct — the tag not existing, the caller not being permitted, an unexpected fault — and will be reported in the response's top-level errors array instead of here.
Select ... on MutationError { message } rather than naming concrete error types. Every error member implements that interface, so the selection keeps working across the change.

Possible types: `DeleteTagActionSuccess`, `InvalidInputError`, `NotFoundError`, `UnauthorizedError`, `UnexpectedError`, `RestProxyError`.

### InstagramAudioCatalogPayload

**Union** · 2 possible types · ⚠️ **Experimental**

Combined Instagram audio results or a request to refresh the channel.

Possible types: `InstagramAudioCatalogSuccess`, `ChannelRefreshRequired`.

### InstagramAudioPayload

**Union** · 2 possible types · ⚠️ **Experimental**

Payload returned when refreshing Instagram audio metadata

Possible types: `InstagramAudioSuccess`, `ChannelRefreshRequired`.

### MovePostInQueuePayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible response types that can be returned by movePostInQueue mutation.

Possible types: `PostActionSuccess`, `VoidMutationError`.

### PostActionPayload

**Union** · 7 possible types

Create post's request response payload.

Possible types: `PostActionSuccess`, `NotFoundError`, `UnauthorizedError`, `UnexpectedError`, `RestProxyError`, `LimitReachedError`, `InvalidInputError`.

### PromoteContentItemDraftToPostsPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for promoteContentItemDraftToPosts.

Possible types: `PromoteContentItemDraftToPostsSuccess`, `PromoteContentItemDraftToPostsFailure`.

### RemovePostFromContentItemPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for removePostFromContentItem.

Possible types: `RemovePostFromContentItemSuccess`, `VoidMutationError`.

### SearchInstagramAudioPayload

**Union** · 2 possible types · ⚠️ **Experimental**

Payload returned when searching Instagram audio

Possible types: `SearchInstagramAudioSuccess`, `ChannelRefreshRequired`.

### UpdateCollaborationNotePayload

**Union** · 2 possible types · ⚠️ **Experimental**

The possible results from collaboration Note update.

Possible types: `UpdateCollaborationNoteSuccess`, `InvalidInputError`.

### UpdateContentItemDraftPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for updateContentItemDraft.

Possible types: `UpdateContentItemDraftSuccess`, `UpdateContentItemDraftFailure`.

### UpdateContentItemPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for updateContentItem.

Possible types: `UpdateContentItemSuccess`, `UpdateContentItemFailure`.

### UpdatePostTemplatePayload

**Union** · 2 possible types

Result of an end user updating a post template.

Possible types: `UpdatePostTemplateSuccess`, `VoidMutationError`.

### UpdateSnippetPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for updateSnippet. VoidMutationError reports an empty or too long name or text.

Possible types: `UpdateSnippetSuccess`, `VoidMutationError`.

### UpdateTagPayload

**Union** · 7 possible types · ⚠️ **Experimental**

The result of updateTag: the tag as it now stands, or the reason the edit was refused.
Members on the way out. RestProxyError, NotFoundError, UnauthorizedError and UnexpectedError are being removed from this union. No new operation should select them by name.
RestProxyError is never returned. The other three describe situations a caller cannot correct — the tag not existing, the caller not being permitted, an unexpected fault — and will be reported in the response's top-level errors array instead of here.
Select ... on MutationError { message } rather than naming concrete error types. Every error member implements that interface, so the selection keeps working across the change.

Possible types: `TagActionSuccess`, `InvalidInputError`, `DuplicateError`, `NotFoundError`, `UnauthorizedError`, `UnexpectedError`, `RestProxyError`.

### AddPostToContentItemSuccess

**Object type** · 2 fields · ⚠️ **Experimental**

Successful addPostToContentItem response.

| Field | Type | Notes |
|---|---|---|
| `contentItem` | `ContentItem!` | The content item after the mutation added the post. |
| `post` | `Post!` | The post after the mutation added it. Its contentItemId names this content item. |

### Annotation

**Object type** · 7 fields

Annotation representing all the entities in the text

| Field | Type | Notes |
|---|---|---|
| `content` | `String!` | The content of the annotation. Annotations can sometimes be different from the actual text content. E.g., Mastodon mentions have 'text: @buffer', but includes the server name in the content, 'content: @buffer@threads.net' |
| `displayValue` | `String` | The display value, when present |
| `indices` | `[Int!]!` | The indices of the annotation in the text |
| `serviceEntityId` | `String` | The service entity ID, when present |
| `text` | `String!` | The text representation of the annotation, eg '@buffer' |
| `type` | `AnnotationType!` | The type of the annotation |
| `url` | `String!` | The URL the annotation points to. Empty string when the annotation has no link. |

### Author

**Object type** · 6 fields

Represent the author of a post or note.

| Field | Type | Notes |
|---|---|---|
| `id` | `AccountId!` | The unique identifier of the author. |
| `avatar` | `String!` | The avatar URL of the author. |
| `email` | `String!` | The email address of the author. |
| `isDeleted` | `Boolean!` | Indicates whether the author is a deleted. |
| `name` | `String` | The name of the author. Null if the user has not yet set a name. |
| `urn` | `String` | The Buffer account URN for this author, in the form urn:buffer:account:<account-id>. Null when the author is deleted or the account ID is missing or invalid. A URN identifies an account. It does not prove that the account exists, that the caller has access, or that the account can be mentioned. |

### BlueskyPostMetadata

**Object type** · 5 fields

Bluesky post metadata

Implements: `CommonPostMetadata`, `ThreadedPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `linkAttachment` | `LinkAttachment` | Link attachment |
| `thread` | `[ThreadedPost!]!` | The list of threaded posts (not paginated) |
| `threadCount` | `Int!` | The number of threaded posts |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### CollaborationNote

**Object type** · 8 fields · ⚠️ **Experimental**

A collaboration Note in a Post or ContentItem thread.

| Field | Type | Notes |
|---|---|---|
| `id` | `NoteId!` | The Note ID. |
| `allowedActions` | `[NoteAction!]!` | The actions the current account can perform on the Note. |
| `annotations` | `[Annotation!]!` | The annotations in the Note text. |
| `author` | `Author` | The author, or null when the account no longer exists. |
| `authorId` | `AccountId!` | The author's Account ID, including when the account no longer exists. |
| `text` | `String!` | The Note text. |
| `createdAt` | `DateTime!` | The date and time of Note creation. |
| `updatedAt` | `DateTime!` | The date and time of the last Note update. |

### CollaborationNoteEdge

**Object type** · 2 fields · ⚠️ **Experimental**

A Note and its pagination cursor.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | The opaque cursor for this Note. |
| `node` | `CollaborationNote!` | The Note. |

### CollaborationNoteThreadClosedError

**Object type** · 1 field · ⚠️ **Experimental**

Error returned when a Note is created in a thread that accepts no new Notes. Existing Notes in the thread stay readable.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### ContentItemStateError

**Object type** · 1 field · ⚠️ **Experimental**

updateContentItemDraft and promoteContentItemDraftToPosts need a channel-less draft. They report this error when the item already holds channel-specific posts. Another request can put the item in that state while this one runs.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message. |

### CreateCollaborationNoteSuccess

**Object type** · 1 field · ⚠️ **Experimental**

The result of a successful collaboration Note creation.

| Field | Type | Notes |
|---|---|---|
| `edge` | `CollaborationNoteEdge!` | The new Note and its cursor. |

### CreatePostTemplateSuccess

**Object type** · 1 field

Successful result of an end user creating a post template.

| Field | Type | Notes |
|---|---|---|
| `postTemplate` | `PostTemplate!` | The newly created post template. |

### DeleteCollaborationNoteSuccess

**Object type** · 1 field · ⚠️ **Experimental**

The result of a successful collaboration Note deletion.

| Field | Type | Notes |
|---|---|---|
| `noteId` | `NoteId!` | The deleted Note ID. |

### DeletePostSuccess

**Object type** · 1 field

deletePost success response returns the post id that was deleted.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostId!` | Post id that was delete. |

### DeleteTagActionSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Returned when a tag was deleted successfully.

| Field | Type | Notes |
|---|---|---|
| `id` | `TagId!` | The id of the tag that was deleted. |

### DraftContent

**Object type** · 4 fields · ⚠️ **Experimental**

A content draft that is not attached to any channel yet. Because no channel is selected, no network-specific rules apply, including media type restrictions.

| Field | Type | Notes |
|---|---|---|
| `id` | `DraftContentId!` | Unique identifier for this draft. |
| `aiAssisted` | `Boolean!` | True when the draft content was written with the help of AI. |
| `assets` | `[Asset!]!` | Images, videos, or documents attached to the draft, in display order. |
| `text` | `String!` | The written content of the draft. Empty when the draft holds only assets. |

### DuplicateError

**Object type** · 1 field

Error returned when a unique constraint is violated

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### EmptySuccess

**Object type** · 1 field

Empty mutation success response used when client doesn't need any data back or simply needs to respond to a success or error.

Implements: `MutationSuccess`.

| Field | Type | Notes |
|---|---|---|
| `_empty` | `String!` | The value is always an empty string '' Note: GraphQL doesn't allow types with no fields, so we have to add this field |

### FacebookPostMetadata

**Object type** · 5 fields

Facebook post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `firstComment` | `String` | Facebook post's first comment |
| `linkAttachment` | `LinkAttachment` | Link attachment |
| `title` | `String` | Title of Facebook reel |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### GoogleBusinessEventMetaData

**Object type** · 8 fields

Metadata for a GBP post that is an event

| Field | Type | Notes |
|---|---|---|
| `button` | `GoogleBusinessPostActionType!` | Action button |
| `endDate` | `DateTime!` | End date of the event |
| `endTime` | `String` | **Deprecated** — get time from the endDate · End time of the event |
| `isFullDayEvent` | `Boolean!` | Indicate whether the event has a start or end time. |
| `link` | `String` | Link to the action |
| `startDate` | `DateTime!` | Start date of the event |
| `startTime` | `String` | **Deprecated** — get time from the startDate · Start time of the event |
| `title` | `String!` | Title of the event |

### GoogleBusinessOfferMetaData

**Object type** · 6 fields

Metadata for a GBP post that is an offer

| Field | Type | Notes |
|---|---|---|
| `code` | `String` | Coupon code for the offer |
| `endDate` | `DateTime!` | End date of the offer |
| `link` | `String` | Link to the offer |
| `startDate` | `DateTime!` | Start date of the offer |
| `terms` | `String` | Terms and Conditions |
| `title` | `String!` | Title of the offer |

### GoogleBusinessPostMetadata

**Object type** · 4 fields

Google Business Profile post metadata @deprecated: pending proposal for specific GBP post types: update, offer and event metadata types

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `details` | `GoogleBusinessPostDetails` | Details of the metadata |
| `title` | `String` | Title if available in the given GBP post type: event and offer |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### GoogleBusinessWhatsNewMetaData

**Object type** · 2 fields

Metadata for a GBP post of type Whats new

| Field | Type | Notes |
|---|---|---|
| `button` | `GoogleBusinessPostActionType!` | Action button |
| `link` | `String` | Link to the action |

### InstagramAudio

**Object type** · 8 fields · ⚠️ **Experimental**

An Instagram music track or original sound that can be attached to a Reel.

| Field | Type | Notes |
|---|---|---|
| `id` | `String!` | Meta audio asset ID |
| `coverArtworkUrl` | `URL` | Temporary artwork URL from Meta. May be null. |
| `creatorUsername` | `String` | Creator username for original sounds |
| `displayArtist` | `String` | Artist name for licensed music |
| `duration` | `Int!` | Duration of the audio in milliseconds |
| `previewUrl` | `URL` | Temporary preview URL from Meta. May be null. |
| `title` | `String!` | Display title for the audio |
| `type` | `InstagramAudioType!` | Whether this asset is licensed music or an original sound |

### InstagramAudioCatalogSuccess

**Object type** · 2 fields · ⚠️ **Experimental**

Combined music and original sound results, with duplicate audio IDs removed.

| Field | Type | Notes |
|---|---|---|
| `audio` | `[InstagramAudio!]!` | Available tracks, with duplicate audio IDs removed. Meta's order within each catalog is preserved. Browsing returns music first, then original sounds. Search returns original sounds first, then music, to better reflect the search text: creators write original sound titles, so they usually contain the words people search for, while music results often don't match the query. |
| `failedAudioTypes` | `[InstagramAudioType!]!` | Catalogs that failed to load. Results from successful catalogs are still returned, including an empty list if that catalog has no available tracks. If both catalogs fail, the query returns an error instead. |

### InstagramAudioSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Refreshed metadata for one Instagram audio asset.

| Field | Type | Notes |
|---|---|---|
| `audio` | `InstagramAudio!` | Refreshed audio metadata. |

### InstagramGeolocation

**Object type** · 2 fields

Instagram Geolocation

| Field | Type | Notes |
|---|---|---|
| `id` | `String` | The id of this location |
| `text` | `String` | The name of this location |

### InstagramMetadata

**Object type** · 1 field

Instagram metadata

| Field | Type | Notes |
|---|---|---|
| `defaultToReminders` | `Boolean!` | Indicates if we should default to reminder for Instagram |

### InstagramPostMetadata

**Object type** · 8 fields

Instagram post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `firstComment` | `String` | Instagram post's first comment |
| `geolocation` | `InstagramGeolocation` | Geolocation of the post |
| `isAiGenerated` | `Boolean!` | Whether the post discloses AI-generated content |
| `link` | `String` | Shop Grid link for the post |
| `shouldShareToFeed` | `Boolean!` | Indicates whether post should be shared to feed |
| `stickerFields` | `InstagramStickerFields` | Sticker fields for reminder-based publishing |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### InstagramStickerFields

**Object type** · 5 fields

Instagram fields for reminder-based publishing. Upon the reminder for publishing, the user is prompted to copy and paste these fields into the Instagram app to complete the post.

| Field | Type | Notes |
|---|---|---|
| `music` | `String` | Placeholder text for the post's music |
| `other` | `String` | Additional field for any other post content |
| `products` | `String` | Placeholder text for the post's linked products |
| `text` | `String` | Text for the Story or Reel |
| `topics` | `String` | Placeholder text for the post's topics (Reels only) |

### InvalidInputError

**Object type** · 1 field

Error returned when the input is invalid

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### LimitReachedError

**Object type** · 1 field

Error returned when the limit is reached

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### LinkAttachment

**Object type** · 6 fields

Link attachment

Implements: `ScrapedLink`.

| Field | Type | Notes |
|---|---|---|
| `expandedUrl` | `String` | Full URL that the link asset has been built from |
| `text` | `String!` | Description for the scraped link |
| `thumbnail` | `String` | Selected thumbnail for this link preview |
| `thumbnails` | `[String!]!` | Thumbnails of media available in the link |
| `title` | `String!` | Title for the link attachment |
| `url` | `String!` | URL that the link asset has been built from |

### LinkedInPostMetadata

**Object type** · 4 fields

LinkedIn post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `firstComment` | `String` | LinkedIn post's first comment |
| `linkAttachment` | `LinkAttachment` | Link attachment |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### MastodonPostMetadata

**Object type** · 5 fields

Mastodon post metadata

Implements: `CommonPostMetadata`, `ThreadedPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `spoilerText` | `String` | Spoiler text hiding the root text of this post |
| `thread` | `[ThreadedPost!]!` | The list of threaded posts (not paginated) |
| `threadCount` | `Int!` | The number of threaded posts |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### Note

**Object type** · 7 fields

Note entity

| Field | Type | Notes |
|---|---|---|
| `id` | `NoteId!` | The unique identifier of the note. |
| `allowedActions` | `[NoteAction!]!` | The allowed actions a user can perform on the note. |
| `author` | `Author!` | The author of the note - null if the user is deleted or left the organization. |
| `text` | `String!` | The content of the note. |
| `type` | `NoteType!` | The type of the note. |
| `createdAt` | `DateTime!` | The date and time when the note was created. |
| `updatedAt` | `DateTime` | The date and time when the note was last edited. |

### NotFoundError

**Object type** · 1 field

Error returned when the resource is not found

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### PaginationPageInfo

**Object type** · 4 fields

Information to aid in pagination.

| Field | Type | Notes |
|---|---|---|
| `endCursor` | `String` | The last cursor in the list. It can be used to fetch the next page. |
| `hasNextPage` | `Boolean!` | When set to true, it means there is a next page available. |
| `hasPreviousPage` | `Boolean!` | When set to true, it means there is a previous page available. Will always return false for now as we only support forward pagination. |
| `startCursor` | `String` | The first cursor in the list. It can be used to fetch the previous page. |

### PinterestPostMetadata

**Object type** · 5 fields

Pinterest post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `board` | `PinterestBoard` | The board the Pin is saved to |
| `title` | `String` | The title of the Pin |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |
| `url` | `String` | The Pin destination link |

### PostActionSuccess

**Object type** · 1 field

Success response returns the full up-to-date post from after the action was performed.

| Field | Type | Notes |
|---|---|---|
| `post` | `Post!` | Post on which the action was successfully performed. |

### PostContent

**Object type** · 1 field · ⚠️ **Experimental**

The fixed set of channel-specific posts created from a content item. Each post targets a single channel and follows that channel's network rules.

| Field | Type | Notes |
|---|---|---|
| `posts` | `[Post!]!` | The posts created for this content item, one per channel. Individual posts are edited through their own mutations. In a contents page, ContentEdge.leadPost names the post that matched the filters. |

### PostingGoal

**Object type** · 6 fields

Represents a posting goal for a channel, including target, progress, and status information.

| Field | Type | Notes |
|---|---|---|
| `goal` | `Int!` | The target number of posts for this goal. |
| `periodEnd` | `DateTime!` | The end date of the period for this posting goal. |
| `periodStart` | `DateTime!` | The start date of the period for this posting goal. |
| `scheduledCount` | `Int!` | The number of posts that are scheduled to be sent for this goal. |
| `sentCount` | `Int!` | The number of posts that have been sent (published or ingested) for this goal. |
| `status` | `PostingGoalStatus!` | The current status of the posting goal. |

### PostInvalidInputError

**Object type** · 2 fields · ⚠️ **Experimental**

Invalid input for a single post in the promoteContentItemDraftToPosts input list.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the failing post. |
| `message` | `String!` | Error message. |

### PostLimitReachedError

**Object type** · 2 fields · ⚠️ **Experimental**

Limit reached for a single post in the promoteContentItemDraftToPosts input list.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the failing post. |
| `message` | `String!` | Error message. |

### PostMetric

**Object type** · 5 fields

A single metric for a post (or an entry in an aggregated metrics response).

| Field | Type | Notes |
|---|---|---|
| `description` | `String!` | A human-readable description of what the metric represents. |
| `name` | `String!` | The human-readable name of the metric (e.g. "Reactions", "Eng. Rate"). |
| `type` | `PostMetricType!` | The type of metric. Cross-network metrics use unified naming (reactions, comments, etc.); network-specific metrics retain their network's vocabulary (saves, quotes, etc.). See PostMetricType for the full catalog including deprecated values. |
| `unit` | `PostMetricUnit!` | The unit (count vs percentage) of value. |
| `value` | `Float!` | The metric value. Defaults to 0 when the network did not report the metric. |

### PostNotDeletableError

**Object type** · 2 fields · ⚠️ **Experimental**

A post in this content item cannot be deleted, so the item cannot be deleted either. Either the post is publishing or has already published, and posts in those states can no longer be deleted, or this account is not allowed to delete posts on that channel.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the post that cannot be deleted. |
| `message` | `String!` | Error message. |

### PostPublishingError

**Object type** · 3 fields

Post publishing error

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message to display |
| `rawError` | `String` | The original error from the publishing service (internal use only) |
| `supportUrl` | `String` | Link to a help center article to help resolve the error |

### PostsEdge

**Object type** · 2 fields

Represent a node in the pagination result using the Connect Relay convention.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | Opaque cursor to be used in pagination to fetch from current node. |
| `node` | `Post!` | Represents the current post in the list. |

### PostTemplateEdge

**Object type** · 2 fields

An edge in a post template connection.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | A cursor for pagination. |
| `node` | `PostTemplate!` | The post template node at the end of the edge. |

### PromoteContentItemDraftToPostsFailure

**Object type** · 2 fields · ⚠️ **Experimental**

promoteContentItemDraftToPosts failure. Every recoverable error is reported together so the caller can surface them all at once — for example, every post that failed validation across every targeted channel. A failure does not always mean nothing changed: post-processing errors are reported after the promotion has taken effect.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `errors` | `[PromoteContentItemDraftToPostsError!]!` | The recoverable errors behind this failure. |
| `message` | `String!` | Summary error message. |

### PromoteContentItemDraftToPostsSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Successful promoteContentItemDraftToPosts response.

| Field | Type | Notes |
|---|---|---|
| `contentItem` | `ContentItem!` | The promoted content item. |

### PublishingTag

**Object type** · 4 fields

Tag snapshot associated with content

| Field | Type | Notes |
|---|---|---|
| `id` | `ID!` |  |
| `color` | `String!` | Hex color for tag e.g #F523F1 |
| `colorName` | `TagColorName` | Stable Buffer palette identifier derived from color. Clients should map this value to platform- and theme-specific presentation, falling back to color when this field is null or unsupported. Returns null for custom or unrecognized colors. |
| `name` | `String!` |  |

### RemovePostFromContentItemSuccess

**Object type** · 2 fields · ⚠️ **Experimental**

Successful removePostFromContentItem response.

| Field | Type | Notes |
|---|---|---|
| `contentItem` | `ContentItem!` | The content item after the post left it. |
| `post` | `Post!` | The post after the mutation removed it. It belongs to no content item. |

### RestProxyError

**Object type** · 3 fields

An error passed through from Buffer's legacy REST API.
On the way out. This type exists only because some mutations still forward to that API. It is never returned by the tag mutations, and will be removed from their payloads. The post mutations can still return it, so keep handling it there for now.
Do not select it in new operations. Select ... on MutationError { message } instead, which every error type implements and which keeps working when this one goes away.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `code` | `Int` | **Deprecated** — Being retired along with Buffer's legacy REST API. Select `... on MutationError { message }` to handle errors generically, or the specific recoverable error members of the payload. · Error code from the REST API response - https://buffer.com/developers/api/errors |
| `link` | `String` | **Deprecated** — Being retired along with Buffer's legacy REST API. Select `... on MutationError { message }` to handle errors generically, or the specific recoverable error members of the payload. · Link to our Help center from the REST API response |
| `message` | `String!` | An error message from the REST API response that we proxied here |

### RetweetMetadata

**Object type** · 6 fields

Information about the initial Tweet that was retweeted

Implements: `ScrapedLink`.

| Field | Type | Notes |
|---|---|---|
| `id` | `String!` | Retweet ID |
| `text` | `String!` | Text of the original tweet |
| `thumbnails` | `[String!]!` | Thumbnails to media available in the link |
| `url` | `String!` | Link to original tweet |
| `user` | `RetweetUserMetadata!` | User who created the original tweet |
| `createdAt` | `DateTime!` | Date when the original tweet was created |

### RetweetUserMetadata

**Object type** · 3 fields

Information about the initial author of the Tweet that was retweeted

| Field | Type | Notes |
|---|---|---|
| `avatar` | `String!` | Avatar of the user who created the original Tweet |
| `name` | `String!` | Name of the user who created the original Tweet |
| `username` | `String!` | Username of the user who created the original Tweet |

### SearchInstagramAudioSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Success response for searching Instagram audio

| Field | Type | Notes |
|---|---|---|
| `audio` | `[InstagramAudio!]!` | Matching or trending audio assets |

### Snippet

**Object type** · 3 fields · ⚠️ **Experimental**

A named set of hashtags that a team member saves once and inserts into posts.

| Field | Type | Notes |
|---|---|---|
| `id` | `SnippetId!` | Unique identifier of the snippet. |
| `name` | `String!` | Display name of the snippet. |
| `text` | `String!` | The hashtags, as the text that is inserted into a post. |

### SubstackPostMetadata

**Object type** · 3 fields

Substack post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `linkAttachment` | `LinkAttachment` | Link attachment |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### ThreadedPost

**Object type** · 4 fields

A post authored by the user which is posted to a thread. This is commonly used for long-format twitter and meta threads posts to allow authored content to span multiple threads. Threads are represented as a list of replies, each replying to the previous one.

| Field | Type | Notes |
|---|---|---|
| `assets` | `[Asset!]!` | Media assets of the threaded post |
| `linkAttachment` | `LinkAttachment` | **Deprecated** — Use metadata.{service}.linkAttachment on the thread item instead. This field will be removed on December 15, 2026. · Use metadata.{service}.linkAttachment on the thread item instead. This field will be removed on December 15, 2026. |
| `metadata` | `ThreadItemMetadata` | Service-specific fields for this threaded post |
| `text` | `String!` | The text body content of the threaded post |

### ThreadItemBlueskyMetadata

**Object type** · 1 field

Bluesky fields on a single item of a thread

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachment` | Link attachment |

### ThreadItemMetadata

**Object type** · 2 fields

Service-specific fields on a single item of a thread. The populated key matches the post's service.

| Field | Type | Notes |
|---|---|---|
| `bluesky` | `ThreadItemBlueskyMetadata` | Bluesky fields for this thread item |
| `threads` | `ThreadItemThreadsMetadata` | Threads fields for this thread item |

### ThreadItemThreadsMetadata

**Object type** · 1 field

Threads fields on a single item of a thread

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachment` | Link attachment |

### ThreadsPostMetadata

**Object type** · 8 fields

Threads post metadata

Implements: `CommonPostMetadata`, `ThreadedPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `linkAttachment` | `LinkAttachment` | Link attachment |
| `locationId` | `String` | LocationId associated with the post |
| `locationName` | `String` | Location name associated with the post |
| `thread` | `[ThreadedPost!]!` | The list of threaded posts (not paginated) |
| `threadCount` | `Int!` | The number of threaded posts |
| `topic` | `String` | Topic associated with the post |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### TiktokPostMetadata

**Object type** · 4 fields

Tiktok post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `isAiGenerated` | `Boolean!` | Whether the post discloses AI-generated content (TikTok video only) |
| `title` | `String` | The title of the TikTok post (for photo posts) |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### TwitterPostMetadata

**Object type** · 6 fields

Twitter post metadata

Implements: `CommonPostMetadata`, `ThreadedPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `isAiGenerated` | `Boolean!` | Whether the post discloses AI-generated content |
| `retweet` | `RetweetMetadata` | The details of the tweet being retweeted |
| `thread` | `[ThreadedPost!]!` | The list of threaded posts (not paginated) |
| `threadCount` | `Int!` | The number of threaded posts |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### UpdateCollaborationNoteSuccess

**Object type** · 1 field · ⚠️ **Experimental**

The result of a successful collaboration Note update.

| Field | Type | Notes |
|---|---|---|
| `note` | `CollaborationNote!` | The updated Note. |

### UpdateContentItemDraftFailure

**Object type** · 2 fields · ⚠️ **Experimental**

updateContentItemDraft failure.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `errors` | `[UpdateContentItemDraftError!]!` | The recoverable errors behind this failure. |
| `message` | `String!` | Summary error message. |

### UpdateContentItemDraftSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Successful updateContentItemDraft response.

| Field | Type | Notes |
|---|---|---|
| `contentItem` | `ContentItem!` | The updated content item. |

### UpdateContentItemFailure

**Object type** · 2 fields · ⚠️ **Experimental**

updateContentItem failure. When any part of the input is invalid, nothing is changed.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `errors` | `[InvalidInputError!]!` | The recoverable errors behind this failure. |
| `message` | `String!` | Summary error message. |

### UpdateContentItemSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Successful updateContentItem response.

| Field | Type | Notes |
|---|---|---|
| `contentItem` | `ContentItem!` | The content item after the update. |

### UpdatePostTemplateSuccess

**Object type** · 1 field

Successful result of an end user updating a post template.

| Field | Type | Notes |
|---|---|---|
| `postTemplate` | `PostTemplate!` | The updated post template. |

### UpdateSnippetSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Success response of the updateSnippet mutation.

| Field | Type | Notes |
|---|---|---|
| `snippet` | `Snippet!` | The snippet after the update. |

### UserTag

**Object type** · 3 fields

User tag in the image

| Field | Type | Notes |
|---|---|---|
| `handle` | `String!` | The handle (username) of the tagged account, without the leading @. |
| `x` | `Float!` | Horizontal position of the tag as a normalized decimal float between 0.0 and 1.0 - the fraction of the image width from the left edge (0.5 is the horizontal center). |
| `y` | `Float!` | Vertical position of the tag as a normalized decimal float between 0.0 and 1.0 - the fraction of the image height from the top edge (0.5 is the vertical center). |

### VoidMutationError

**Object type** · 1 field

Error implementation that allows clients to resolve the MutationError on mutations that do not currently have typed errors. This allows clients to automatically handle errors that may be added to a mutation in future.
Do not directly throw this error, use a custom typed error instead

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### WeeklyPostingLimit

**Object type** · 3 fields

Weekly posting limit for a channel

| Field | Type | Notes |
|---|---|---|
| `limit` | `Int!` | The weekly posting limit for the channel |
| `scheduled` | `Int!` | The number of posts the channel has scheduled for this week |
| `sent` | `Int!` | The number of posts the channel has sent this week |

### YoutubeCategory

**Object type** · 2 fields

| Field | Type | Notes |
|---|---|---|
| `categoryId` | `String!` |  |
| `title` | `String!` |  |

### YoutubePostMetadata

**Object type** · 10 fields

Youtube post metadata

Implements: `CommonPostMetadata`.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `category` | `YoutubeCategory` | Post category |
| `embeddable` | `Boolean!` | Indicates whether the video allows embedding |
| `isAiGenerated` | `Boolean!` | Whether the post discloses AI-generated content |
| `license` | `YoutubeLicense` | Video license |
| `madeForKids` | `Boolean!` | Indicates whether the video is suitable for kids |
| `notifySubscribers` | `Boolean!` | Indicates whether to notify subscribers on publish video |
| `privacy` | `YoutubePrivacy` | Privacy setting for post |
| `title` | `String` | Title of the Youtube post |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Youtube |

### Asset

**Interface** · 5 fields

Asset interface with common fields

Implemented by 3 types: `DocumentAsset`, `ImageAsset`, `VideoAsset`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `id` | `ID` | The ID of the asset in the database |
| `mimeType` | `String!` | The MIME type of the asset |
| `source` | `String!` | URL to the file source |
| `thumbnail` | `String!` | URL to the static thumbnail of the asset |
| `type` | `AssetType!` | The type of the asset |

### CommonPostMetadata

**Interface** · 2 fields

Common properties for all post metadata types

Implemented by 12 types: `BlueskyPostMetadata`, `FacebookPostMetadata`, `GoogleBusinessPostMetadata`, `InstagramPostMetadata`, `LinkedInPostMetadata`, `MastodonPostMetadata`, `PinterestPostMetadata`, `SubstackPostMetadata`, `ThreadsPostMetadata`, `TiktokPostMetadata`, `TwitterPostMetadata`, `YoutubePostMetadata`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[Annotation!]!` | Annotations representing entities in the text |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### ThreadedPostMetadata

**Interface** · 2 fields

Common properties for all posts that support threaded replies. See ThreadedPost for more details.

Implemented by 4 types: `BlueskyPostMetadata`, `MastodonPostMetadata`, `ThreadsPostMetadata`, `TwitterPostMetadata`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `thread` | `[ThreadedPost!]!` | The list of threaded posts (not paginated) |
| `threadCount` | `Int!` | The number of threaded posts |

### ContentItemBody

**Union** · 2 possible types · ⚠️ **Experimental**

A content item's content: its channel-less draft while it is a draft, or its channel-specific posts once it holds posts. The body shows one or the other, never both, although a content item keeps its draft after it becomes posts.

Possible types: `DraftContent`, `PostContent`.

### GoogleBusinessPostDetails

**Union** · 3 possible types

GoogleBusiness Metadata details

Possible types: `GoogleBusinessWhatsNewMetaData`, `GoogleBusinessOfferMetaData`, `GoogleBusinessEventMetaData`.

### PostMetadata

**Union** · 12 possible types

Post metadata union type. Contains all possible types of post metadata.

Possible types: `InstagramPostMetadata`, `FacebookPostMetadata`, `LinkedInPostMetadata`, `TwitterPostMetadata`, `PinterestPostMetadata`, `GoogleBusinessPostMetadata`, `YoutubePostMetadata`, `MastodonPostMetadata`, `TiktokPostMetadata`, `ThreadsPostMetadata`, `BlueskyPostMetadata`, `SubstackPostMetadata`.

### PromoteContentItemDraftToPostsError

**Union** · 5 possible types · ⚠️ **Experimental**

A recoverable error that prevented a content item draft from being promoted. Post errors identify the specific channel they apply to; the others apply to the request as a whole.

Possible types: `ContentItemStateError`, `InvalidInputError`, `PostChannelNotFoundError`, `PostInvalidInputError`, `PostLimitReachedError`.

### UpdateContentItemDraftError

**Union** · 2 possible types · ⚠️ **Experimental**

A recoverable error that prevented a content item draft from being updated.

Possible types: `InvalidInputError`, `ContentItemStateError`.

### AddPostToContentItemInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for addPostToContentItem.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The content item to add the post to. |
| `postId` | `PostId!` | The post to add. The post must already exist. The post and the content item must belong to the same organization. |

### AggregatedPostMetricsInput

**Input type** · 5 fields

Input for the aggregatedPostMetrics query.

| Field | Type | Notes |
|---|---|---|
| `channelIds` | `[ChannelId!]` | Optional list of channel IDs to filter by. When omitted (null), the aggregate spans every channel in the organization the actor has insights access to. When set to an empty array, no channels match and the result is empty. |
| `endDateTime` | `DateTime!` | End of the aggregation window. Consumers typically pass UTC midnight of the last calendar day in the window (the backend treats the range as inclusive of that day), for example 2026-01-31T00:00:00Z. Date range is capped to 365 days. |
| `organizationId` | `OrganizationId!` | The organization ID |
| `startDateTime` | `DateTime!` | Start of the aggregation window. Consumers typically pass UTC midnight of the first calendar day in the window, for example 2026-01-01T00:00:00Z. Must be no more than 2 years before now; older requests are rejected. |
| `tags` | `TagComparator` | Filter to posts with specific tags. When omitted, all posts are included regardless of tags. |

### AnnotationInput

**Input type** · 7 fields · ⚠️ **Experimental**

An annotation in text input.

| Field | Type | Notes |
|---|---|---|
| `content` | `String!` | The text content in the annotation span. |
| `displayValue` | `String` | The display value, when present. |
| `indices` | `[Int!]!` | The start and exclusive end offsets in the text. |
| `serviceEntityId` | `String` | The service entity ID, when present. |
| `text` | `String!` | The text representation of the annotation. |
| `type` | `AnnotationType!` | The annotation type. |
| `url` | `String` | The annotation URL, when present. |

### AnnotationInputFacebook

**Input type** · 4 fields

Annotation representing all the entities in the text

| Field | Type | Notes |
|---|---|---|
| `content` | `String!` | The content of the annotation, e.g. '107509875938399' |
| `indices` | `[Int!]!` | The indices of the annotation in the text, e.g. [6, 9] (from 6 to 9 characters in the text) |
| `text` | `String!` | The text representation of the annotation, eg 'Buffer' |
| `url` | `String!` | The URL the annotation points to, e.g. https://www.facebook.com/107509875938399 |

### AnnotationInputLinkedIn

**Input type** · 7 fields

Annotation representing all the entities in the text

| Field | Type | Notes |
|---|---|---|
| `id` | `String!` | The id of the annotation, e.g. 1521226 |
| `entity` | `String!` | The entity of the annotation, e.g. urn:li:organization:1521226 |
| `length` | `Int!` | The length of the annotation, e.g. 6 |
| `link` | `String!` | The link of the annotation, e.g. https://www.linkedin.com/company/bufferapp |
| `localizedName` | `String!` | The localized name of the annotation, e.g. Buffer |
| `start` | `Int!` | The start of the annotation, e.g. 5 |
| `vanityName` | `String!` | The vanity name of the annotation, e.g. bufferapp |

### AssetInput

**Input type** · 4 fields

A single entity's asset. Exactly one variant must be provided.

| Field | Type | Notes |
|---|---|---|
| `document` | `DocumentAssetInput` | Document asset |
| `image` | `ImageAssetInput` | Image asset |
| `link` | `LinkAssetInput` | Use metadata.{service}.linkAttachment instead. This field will be removed on December 15, 2026. |
| `video` | `VideoAssetInput` | Video asset |

### BlueskyPostMetadataInput

**Input type** · 2 fields

Bluesky post metadata

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |
| `thread` | `[ThreadedPostInput!]` | The ordered list of posts that make up the thread (not paginated). This array is the source of truth for what gets published: every post in the thread, including the root post, must be provided here. Posts are published in order, each replying to the previous one. The first item is the root post and should match the top-level text on the post input. |

### CollaborationNotesInput

**Input type** · 1 field · ⚠️ **Experimental**

The Notes thread to read.

| Field | Type | Notes |
|---|---|---|
| `subject` | `CollaborationNoteSubjectInput!` | The entity whose Notes thread to read. |

### CollaborationNoteSubjectInput

**Input type** · 2 fields · ⚠️ **Experimental**

The entity whose Notes thread to use. Set exactly one field.

| Field | Type | Notes |
|---|---|---|
| `contentItemId` | `ContentItemId` | The ContentItem ID. Selects the ContentItem's own thread, not the threads of its Posts. |
| `postId` | `PostId` | The Post ID. |

### CreateCollaborationNoteInput

**Input type** · 3 fields · ⚠️ **Experimental**

The content for a new collaboration Note.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[AnnotationInput!]` | The annotations for the Note. Omit or pass null to use an empty list. |
| `subject` | `CollaborationNoteSubjectInput!` | The entity whose Notes thread gets the Note. |
| `text` | `String!` | The Note text. |

### CreatePostInput

**Input type** · 14 fields

Create post's request input.
Note: metadata.{service}.linkAttachment is mutually exclusive with a non-empty assets array. Input providing both is rejected.

| Field | Type | Notes |
|---|---|---|
| `aiAssisted` | `Boolean` | If this post was created with the help of AI |
| `assets` | `[AssetInput!]!` | default: `[]` · Ordered list of assets on this post. |
| `channelId` | `ChannelId!` | Channel's Id for which we want to create the post |
| `draftId` | `DraftId` | Is set when the Post is generated from a Draft |
| `dueAt` | `DateTime` | Date when the post is scheduled to be published |
| `ideaId` | `IdeaId` | Is set when the Post is generated from an Idea |
| `metadata` | `PostInputMetaData` | Metadata of the post which differs based on the social network/service |
| `mode` | `ShareMode!` | How the post is being scheduled. |
| `needsApproval` | `Boolean!` | default: `false` · Submit the post for approval instead of scheduling it. A post submitted for approval is always a draft, so this conflicts with turning saveToDraft off. Only valid when your posting policy on the target channel requires approval. |
| `saveToDraft` | `Boolean` | If true, saves the post as a draft instead of scheduling it. When saving as draft: |
| `schedulingType` | `SchedulingType!` | Scheduling type to indicate notification publishing or automatic publishing |
| `source` | `String` | source where the composer was initiated from, used for tracking. |
| `tagIds` | `[TagId!]` | List of tag IDs |
| `text` | `String` | Text content of the Post. Note: for threaded posts, this needs to match the first item in the thread array. |

### CreatePostTemplateInput

**Input type** · 6 fields

Input for an end user creating a post template. Buffer-curated taxonomy fields are server-defaulted; setting them is only available to official Buffer clients.

| Field | Type | Notes |
|---|---|---|
| `body` | `String!` | The main content body of the template, may contain {{placeholders}}. |
| `description` | `String` | A short user-facing description of the template. Nullable for backwards-compat at the GraphQL boundary — the resolver rejects null/empty values with a clear input error so the underlying storage contract (non-empty string) is still honored. |
| `emoji` | `String` | The emoji associated with the template. |
| `organizationId` | `OrganizationId!` | Organization the template belongs to. The caller must be a member of this organization. For internal visibility this is the team scope; for private it's recorded on the template but does not affect visibility. |
| `title` | `String!` | The title of the template. |
| `visibility` | `PostTemplateVisibility` | Defaults to private if omitted. public is rejected — it is only available to official Buffer clients. |

### CreateTagInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for creating a tag.

| Field | Type | Notes |
|---|---|---|
| `organizationId` | `OrganizationId!` | Organization to create the tag in. The caller must be an administrator of this organization. |
| `tag` | `TagToCreateInput!` | The name and color to give the new tag. |

### DailyPostingLimitsInput

**Input type** · 2 fields

Input for the dailyPostingLimits query.

| Field | Type | Notes |
|---|---|---|
| `channelIds` | `[ChannelId!]!` | List of channel IDs to check limits for. All channels must belong to the same organization. |
| `date` | `DateTime` | The intended posting time. Defaults to now if not provided. For X, the exact time determines the affected rolling 24-hour windows. For other networks, the date selects the channel's local calendar day. |

### DateTimeComparator

**Input type** · 2 fields

Comparator for filtering by date

| Field | Type | Notes |
|---|---|---|
| `end` | `DateTime` | Include results with dates equal to or before the specified date |
| `start` | `DateTime` | Include results with dates equal to or after the specified date |

### DeleteCollaborationNoteInput

**Input type** · 1 field · ⚠️ **Experimental**

The collaboration Note to delete.

| Field | Type | Notes |
|---|---|---|
| `noteId` | `NoteId!` | The Note ID. |

### DeletePostInput

**Input type** · 1 field

deletePost mutation deletes a post by id.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostId!` | Post id to delete. |

### DeletePostTemplateInput

**Input type** · 1 field

Input for an end user deleting a post template.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostTemplateId!` | The ID of the template to delete. |

### DeleteTagInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for deleting a tag.

| Field | Type | Notes |
|---|---|---|
| `id` | `TagId!` | The tag to delete. Its organization is taken from the tag itself, and the caller must be an administrator of that organization. |

### DocumentAssetInput

**Input type** · 3 fields

Document asset

| Field | Type | Notes |
|---|---|---|
| `thumbnailUrl` | `String!` | Document thumbnail URL |
| `title` | `String!` | Document title |
| `url` | `String!` | Document URL |

### DraftContentInput

**Input type** · 3 fields · ⚠️ **Experimental**

A channel-less draft to save on a content item.

| Field | Type | Notes |
|---|---|---|
| `aiAssisted` | `Boolean!` | default: `false` · Set to true when the draft content was written with the help of AI. |
| `assets` | `[AssetInput!]!` | default: `[]` · Images, videos, or documents to attach to the draft, in display order. |
| `text` | `String!` | The written content of the draft. Can be empty when the draft holds at least one asset. |

### EditPostInput

**Input type** · 14 fields

Edit post's request input.
Note: metadata.{service}.linkAttachment is mutually exclusive with a non-empty assets array. Input providing both is rejected.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostId!` | ID of the post to edit |
| `aiAssisted` | `Boolean` | If this post was edited with the help of AI |
| `approvalChange` | `PostApprovalChange` | Change the post's approval state alongside this edit. Leave unset to keep the post's current approval state. Only valid when your posting policy on the post's channel requires approval, and only on your own drafts. Asking for the state the post is already in does nothing. |
| `assets` | `[AssetInput!]` | Ordered list of assets on this post. Omit to preserve the existing list, pass an empty array to clear it |
| `draftId` | `DraftId` | Is set when the Post is generated from a Draft |
| `dueAt` | `DateTime` | Date when the post is scheduled to be published |
| `ideaId` | `IdeaId` | Is set when the Post is generated from an Idea |
| `metadata` | `PostInputMetaData` | Metadata of the post which differs based on the social network/service |
| `mode` | `ShareMode` | How the post is being scheduled. Omit the field or pass null to make no scheduling change — null does not clear or reset the schedule: a scheduled post keeps its current share mode, queue slot, and any custom time, and the edit applies only the other provided fields. Pass a non-null ShareMode to apply that mode. |
| `saveToDraft` | `Boolean` | If true, saves the post as a draft instead of keeping it scheduled. When saving as draft: |
| `schedulingType` | `SchedulingType` | Scheduling type to indicate notification publishing or automatic publishing. Omit it, or send null, to leave the post publishing the way it already does. |
| `source` | `String` | source where the composer was initiated from, used for tracking. |
| `tagIds` | `[TagId!]` | tags |
| `text` | `String` | Text content of the Post. Omit the field to keep the current text; pass an empty string or null to clear it. Note: for threaded posts, this needs to match the first item in the thread array. |

### FacebookPostMetadataInput

**Input type** · 4 fields

Facebook post metadata

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[AnnotationInputFacebook!]` | Annotations representing entities in the text |
| `firstComment` | `String` | Facebook post's first comment |
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |
| `type` | `PostTypeFacebook!` | The channel-specific type of the post, eg, post, story, reel for Facebook |

### GoogleBusinessEventMetaDataInput

**Input type** · 6 fields

Metadata for a GBP post that is an event

| Field | Type | Notes |
|---|---|---|
| `button` | `GoogleBusinessPostActionType` | Action button. Optional: a post with no button, or none, publishes without a call-to-action. On edit, omitting it preserves the existing value. |
| `endDate` | `DateTime` | End date of the event. Required on create; optional on edit (omitted preserves existing value). |
| `isFullDayEvent` | `Boolean!` | Indicate whether the event has a start or end time. |
| `link` | `String` | Link to the action |
| `startDate` | `DateTime` | Start date of the event. Required on create; optional on edit (omitted preserves existing value). |
| `title` | `String` | Title of the event. Required on create; optional on edit (omitted preserves existing value). |

### GoogleBusinessOfferMetaDataInput

**Input type** · 6 fields

Metadata for a GBP post that is an offer

| Field | Type | Notes |
|---|---|---|
| `code` | `String` | Coupon code for the offer |
| `endDate` | `DateTime` | End date of the offer. Required on create; optional on edit (omitted preserves existing value). |
| `link` | `String` | Link to the offer |
| `startDate` | `DateTime` | Start date of the offer. Required on create; optional on edit (omitted preserves existing value). |
| `terms` | `String` | Terms and Conditions |
| `title` | `String` | Title of the offer. Required on create; optional on edit (omitted preserves existing value). |

### GoogleBusinessPostMetadataInput

**Input type** · 5 fields

Google Business Profile post metadata @deprecated: pending proposal for specific GBP post types: update, offer and event metadata types

| Field | Type | Notes |
|---|---|---|
| `detailsEvent` | `GoogleBusinessEventMetaDataInput` | Details of the Event metadata |
| `detailsOffer` | `GoogleBusinessOfferMetaDataInput` | Details of the Offer metadata |
| `detailsWhatsNew` | `GoogleBusinessWhatsNewMetaDataInput` | Details of the Whats new metadata |
| `title` | `String` | Title if available in the given GBP post type: event and offer |
| `type` | `PostTypeGoogleBusiness!` | The channel-specific type of the post, eg, post, offer, event for Google Business Profile |

### GoogleBusinessWhatsNewMetaDataInput

**Input type** · 2 fields

Metadata for a GBP post of type Whats new

| Field | Type | Notes |
|---|---|---|
| `button` | `GoogleBusinessPostActionType` | Action button. Optional: a post with no button, or none, publishes without a call-to-action. On edit, omitting it preserves the existing value. |
| `link` | `String` | Link to the action |

### ImageAssetInput

**Input type** · 3 fields

Image asset

| Field | Type | Notes |
|---|---|---|
| `metadata` | `ImageMetadataInput` | Image specific metadata |
| `thumbnailUrl` | `String` | URL to the static thumbnail of the asset |
| `url` | `String!` | URL to the file source |

### ImageDimensionsInput

**Input type** · 2 fields

Image dimensions

| Field | Type | Notes |
|---|---|---|
| `height` | `Int!` | Image height in pixels |
| `width` | `Int!` | Image width in pixels |

### ImageMetadataInput

**Input type** · 4 fields

Image metadata

| Field | Type | Notes |
|---|---|---|
| `altText` | `String!` | Alternative text for accessibility |
| `animatedThumbnail` | `String` | Animated thumbnail URL |
| `dimensions` | `ImageDimensionsInput` | Ignored — the API resolves image dimensions itself. |
| `userTags` | `[UserTagInput!]` | Accounts to tag at specific points on the image. Each tag's x/y position uses normalized 0.0-1.0 coordinates - see UserTagInput. |

### InstagramAudioCatalogInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for browsing trending music and original sounds.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Instagram channel used to authorize the catalog request. |

### InstagramAudioInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for refreshing a single Instagram audio asset

| Field | Type | Notes |
|---|---|---|
| `audioId` | `String!` | Meta audio asset ID |
| `channelId` | `ChannelId!` | Instagram channel used to authorize the refresh |

### InstagramGeolocationInput

**Input type** · 2 fields

Instagram Geolocation

| Field | Type | Notes |
|---|---|---|
| `id` | `String` | The id of this location |
| `text` | `String` | The name of this location |

### InstagramPostMetadataInput

**Input type** · 7 fields

Instagram post metadata

| Field | Type | Notes |
|---|---|---|
| `firstComment` | `String` | Instagram post's first comment |
| `geolocation` | `InstagramGeolocationInput` | Geolocation of the post |
| `isAiGenerated` | `Boolean` | Whether the post discloses AI-generated content |
| `link` | `String` | Shop Grid link for the post |
| `shouldShareToFeed` | `Boolean!` | Indicates whether post should be shared to feed |
| `stickerFields` | `InstagramStickerFieldsInput` | Sticker fields for reminder-based publishing |
| `type` | `PostType!` | The channel-specific type of the post, eg, post, story, reel for Instagram |

### InstagramStickerFieldsInput

**Input type** · 5 fields

Instagram fields for reminder-based publishing. Upon the reminder for publishing, the user is prompted to copy and paste these fields into the Instagram app to complete the post.

| Field | Type | Notes |
|---|---|---|
| `music` | `String` | Placeholder text for the post's music |
| `other` | `String` | Additional field for any other post content |
| `products` | `String` | Placeholder text for the post's linked products |
| `text` | `String` | Text for the Story or Reel |
| `topics` | `String` | Placeholder text for the post's topics (Reels only) |

### LinkAssetInput

**Input type** · 4 fields

Link attached to the post

| Field | Type | Notes |
|---|---|---|
| `description` | `String` | Description of the link |
| `thumbnailUrl` | `String` | Thumbnail URL of the link |
| `title` | `String` | Title of the link |
| `url` | `String!` | URL to the link |

### LinkAttachmentInput

**Input type** · 4 fields

Link attachment

| Field | Type | Notes |
|---|---|---|
| `description` | `String` | Description shown on the link card |
| `thumbnail` | `LinkAttachmentThumbnailInput` | Thumbnail shown on the link card |
| `title` | `String` | Title shown on the link card |
| `url` | `String!` | URL that the link asset has been built from |

### LinkAttachmentThumbnailInput

**Input type** · 1 field

Thumbnail of a link attachment

| Field | Type | Notes |
|---|---|---|
| `url` | `String!` | URL of the thumbnail image |

### LinkedInPostMetadataInput

**Input type** · 3 fields

LinkedIn post metadata

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[AnnotationInputLinkedIn!]` | Annotations representing entities in the text |
| `firstComment` | `String` | LinkedIn post's first comment |
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |

### MastodonPostMetadataInput

**Input type** · 2 fields

Mastodon post metadata

| Field | Type | Notes |
|---|---|---|
| `spoilerText` | `String` | Spoiler text hiding the root text of this post |
| `thread` | `[ThreadedPostInput!]` | The ordered list of posts that make up the thread (not paginated). This array is the source of truth for what gets published: every post in the thread, including the root post, must be provided here. Posts are published in order, each replying to the previous one. The first item is the root post and should match the top-level text on the post input. |

### MovePostInQueueInput

**Input type** · 2 fields · ⚠️ **Experimental**

movePostInQueue mutation moves a queued post to the top or bottom of its channel's queue.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostId!` | ID of the post to move. |
| `position` | `QueuePosition!` | Target position within the channel's queue. |

### PinterestPostMetadataInput

**Input type** · 3 fields

Pinterest post metadata

| Field | Type | Notes |
|---|---|---|
| `boardServiceId` | `String` | The board ID of the Pin, can be obtained when fetching the channel details with the following query: Required on create; optional on edit (omitted preserves existing board). |
| `title` | `String` | The title of the Pin |
| `url` | `String` | The Pin destination link |

### PostInput

**Input type** · 1 field

Input for the post query

| Field | Type | Notes |
|---|---|---|
| `id` | `PostId!` | The ID of the post to be retrieved |

### PostInputMetaData

**Input type** · 12 fields

Metadata of the post which differs based on the social network/service

| Field | Type | Notes |
|---|---|---|
| `bluesky` | `BlueskyPostMetadataInput` | Metadata for Bluesky post |
| `facebook` | `FacebookPostMetadataInput` | Metadata for Facebook post |
| `google` | `GoogleBusinessPostMetadataInput` | Metadata for Google Business Profile post |
| `instagram` | `InstagramPostMetadataInput` | Metadata for Instagram post |
| `linkedin` | `LinkedInPostMetadataInput` | Metadata for LinkedIn post |
| `mastodon` | `MastodonPostMetadataInput` | Metadata for Mastodon post |
| `pinterest` | `PinterestPostMetadataInput` | Metadata for Pinterest post |
| `substack` | `SubstackPostMetadataInput` | Metadata for Substack post |
| `threads` | `ThreadsPostMetadataInput` | Metadata for Threads post |
| `tiktok` | `TikTokPostMetadataInput` | Metadata for TikTok post |
| `twitter` | `TwitterPostMetadataInput` | Metadata for Twitter post |
| `youtube` | `YoutubePostMetadataInput` | Metadata for Youtube post |

### PostsFiltersInput

**Input type** · 10 fields

Filter to apply to the posts query

| Field | Type | Notes |
|---|---|---|
| `channelIds` | `[ChannelId!]` | When set, it will filter posts by channel |
| `dueAt` | `DateTimeComparator` | When set, it will filter posts by their scheduled posting date |
| `dueAtPresence` | `DateTimePresence` | When set, it will filter posts by whether their scheduled posting date exists. absent cannot be combined with dueAt, because absent dates cannot also match a date range. |
| `endDate` | `DateTime` | When set, it will return posts with createdAt or dueAt date before endDate |
| `postTypes` | `[PostType!]` | ⚠️ Experimental · When set, it will filter posts by format. post is a fallback bucket rather than one stored format: it matches every post the other formats do not claim, which is what Post.metadata.type reports for the same post. carousel and thread are rejected, because no stored value resolves to them. |
| `startDate` | `DateTime` | When set, it will return posts with createdAt or dueAt date after startDate |
| `status` | `[PostStatus!]` | When set, it will filter posts by status |
| `tagIds` | `[TagId!]` | When set, it will filter posts by tag |
| `tags` | `TagComparator` | Filter posts by tags. Supports specific tags, untagged posts, or union of both. |
| `createdAt` | `DateTimeComparator` | When set, it will filter posts by the date they were created |

### PostsInput

**Input type** · 3 fields

Input for the posts query

| Field | Type | Notes |
|---|---|---|
| `filter` | `PostsFiltersInput` | The filters to apply to the posts query |
| `organizationId` | `OrganizationId!` | The Organization id to fetch posts for |
| `sort` | `[PostSortInput!]` | The sort to apply to the posts results |

### PostSortInput

**Input type** · 2 fields

Sort order of post results. List multiple to create tie-breaking order.

| Field | Type | Notes |
|---|---|---|
| `direction` | `SortDirection!` | The direction to sort by. |
| `field` | `PostSortableKey!` | The field to sort by. |

### PostTemplateInput

**Input type** · 1 field

Input for fetching a single post template by ID.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostTemplateId!` | The unique identifier of the template to fetch. |

### PostTemplatesFilterInput

**Input type** · 1 field

Filters for the template library. Visibility narrows the actor-scoped result set; it can never widen it.

| Field | Type | Notes |
|---|---|---|
| `visibility` | `PostTemplateVisibility` | Narrow the result to a single visibility scope. Omit to receive the union of: public templates, internal templates from the supplied organization, and private templates from the actor's account. |

### PostTemplatesInput

**Input type** · 2 fields

Input for fetching templates accessible to the current actor for the template library. A caller can never reach templates outside their own scope — the server pins private to the actor's account and internal to the supplied organizationId regardless of input.

| Field | Type | Notes |
|---|---|---|
| `filter` | `PostTemplatesFilterInput` | Optional filters to narrow the template list. |
| `organizationId` | `OrganizationId!` | Organization to scope internal-visibility templates to. The caller must be a member of this organization. |

### PromoteContentItemDraftToPostsInput

**Input type** · 3 fields · ⚠️ **Experimental**

Input for promoteContentItemDraftToPosts.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The content item to promote. |
| `posts` | `[CreatePostInput!]!` | The channel-specific posts to create, one per channel. Provide at least one post, and at most one post per channel. |
| `tagIds` | `[TagId!]` | Tags to apply to this content item. Omit to keep the current tags. An empty list or null removes them all. |

### RemovePostFromContentItemInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for removePostFromContentItem.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The content item to remove the post from. |
| `postId` | `PostId!` | The post to remove from a content item. |

### RetweetMetadataInput

**Input type** · 2 fields

Information about the initial Tweet that was retweeted

| Field | Type | Notes |
|---|---|---|
| `id` | `String!` | Retweet ID |
| `comment` | `String` | Optional user comment shown above the embedded retweet |

### SearchInstagramAudioCatalogInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for searching both Instagram audio catalogs.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Instagram channel used to authorize the search. |
| `query` | `String!` | Search text. Must not be blank. |

### SearchInstagramAudioInput

**Input type** · 3 fields · ⚠️ **Experimental**

Input for searching Instagram audio for one channel.

| Field | Type | Notes |
|---|---|---|
| `audioType` | `InstagramAudioType!` | Music or original sound catalog |
| `channelId` | `ChannelId!` | Instagram channel to search audio for |
| `query` | `String!` | Search text. Required. Use trendingInstagramAudio for trending results. |

### SubstackPostMetadataInput

**Input type** · 1 field

Substack post metadata

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |

### ThreadedPostInput

**Input type** · 3 fields

A post authored by the user which is posted to a thread. This is commonly used for long-format twitter and meta threads posts to allow authored content to span multiple threads. Threads are represented as a list of replies, each replying to the previous one. The first item in the list is the root post of the thread and should match the top-level text on the post input; the remaining items are replies.

| Field | Type | Notes |
|---|---|---|
| `assets` | `[AssetInput!]!` | default: `[]` · Ordered list of assets on this threaded post |
| `metadata` | `ThreadItemMetadataInput` | Service-specific fields for this threaded post |
| `text` | `String` | The text body content of the threaded post |

### ThreadItemBlueskyMetadataInput

**Input type** · 1 field

Bluesky fields on a single item of a thread

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |

### ThreadItemMetadataInput

**Input type** · 2 fields

Service-specific fields on a single item of a thread. The key must match the channel's service; input under any other key is rejected.

| Field | Type | Notes |
|---|---|---|
| `bluesky` | `ThreadItemBlueskyMetadataInput` | Bluesky fields for this thread item |
| `threads` | `ThreadItemThreadsMetadataInput` | Threads fields for this thread item |

### ThreadItemThreadsMetadataInput

**Input type** · 1 field

Threads fields on a single item of a thread

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |

### ThreadsPostMetadataInput

**Input type** · 6 fields

Threads post metadata

| Field | Type | Notes |
|---|---|---|
| `linkAttachment` | `LinkAttachmentInput` | Link attachment. Mutually exclusive with a non-empty assets array — input providing both is rejected. |
| `locationId` | `String` | LocationId associated with the post |
| `locationName` | `String` | Location name associated with the post |
| `thread` | `[ThreadedPostInput!]` | The ordered list of posts that make up the thread (not paginated). This array is the source of truth for what gets published: every post in the thread, including the root post, must be provided here. Posts are published in order, each replying to the previous one. The first item is the root post and should match the top-level text on the post input. |
| `topic` | `String` | Topic associated with the post |
| `type` | `PostType` | The type of the post |

### TikTokPostMetadataInput

**Input type** · 2 fields

TikTok post metadata

| Field | Type | Notes |
|---|---|---|
| `isAiGenerated` | `Boolean` | Whether the post discloses AI-generated content (TikTok video only) |
| `title` | `String` | The title of the TikTok post (for photo posts) |

### TrendingInstagramAudioInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for trending Instagram audio for one channel.

| Field | Type | Notes |
|---|---|---|
| `audioType` | `InstagramAudioType!` | Music or original sound catalog |
| `channelId` | `ChannelId!` | Instagram channel to load trending audio for |

### TwitterPostMetadataInput

**Input type** · 3 fields

Twitter post metadata

| Field | Type | Notes |
|---|---|---|
| `isAiGenerated` | `Boolean` | Whether the post discloses AI-generated content (original tweets only, never retweets) |
| `retweet` | `RetweetMetadataInput` | The details of the tweet being retweeted |
| `thread` | `[ThreadedPostInput!]` | The ordered list of posts that make up the thread (not paginated). This array is the source of truth for what gets published: every post in the thread, including the root post, must be provided here. Posts are published in order, each replying to the previous one. The first item is the root post and should match the top-level text on the post input. |

### UpdateCollaborationNoteInput

**Input type** · 3 fields · ⚠️ **Experimental**

The content that replaces a collaboration Note.

| Field | Type | Notes |
|---|---|---|
| `annotations` | `[AnnotationInput!]` | The annotations for the Note. Omit or pass null to replace them with an empty list. |
| `noteId` | `NoteId!` | The Note ID. |
| `text` | `String!` | The replacement Note text. |

### UpdateContentItemDraftInput

**Input type** · 4 fields · ⚠️ **Experimental**

Input for updateContentItemDraft.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The content item whose channel-less draft is replaced. |
| `draft` | `DraftContentInput!` | The new draft content. Replaces the current draft in full. |
| `tagIds` | `[TagId!]` | Tags to apply to this content item. Omit to keep the current tags. An empty list or null removes them all. |
| `targetDate` | `DateTime` | Date indicating when this piece of content should go out. This is a planning aid only and does not schedule any posts. Omit to preserve the existing target date. Null clears it. |

### UpdateContentItemInput

**Input type** · 3 fields · ⚠️ **Experimental**

Input for updateContentItem. Only the fields provided are changed. Omitted fields keep their current value.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The content item to update. |
| `targetDate` | `DateTime` | Omit to preserve the existing target date. Null clears it. |
| `title` | `String` | Omit to preserve the existing title. Null clears it. |

### UpdatePostTemplateInput

**Input type** · 6 fields

Input for an end user updating a post template. Buffer-curated taxonomy fields are ignored; setting them is only available to official Buffer clients.

| Field | Type | Notes |
|---|---|---|
| `id` | `PostTemplateId!` | The ID of the template to update. |
| `body` | `String` | The main content body of the template, may contain {{placeholders}}. |
| `description` | `String` | A short user-facing description of the template. |
| `emoji` | `String` | The emoji associated with the template. |
| `title` | `String` | The title of the template. |
| `visibility` | `PostTemplateVisibility` | public is rejected — it is only available to official Buffer clients. |

### UpdateSnippetInput

**Input type** · 4 fields · ⚠️ **Experimental**

Input for the updateSnippet mutation. Both name and text are replaced.

| Field | Type | Notes |
|---|---|---|
| `id` | `SnippetId!` | The snippet to update. |
| `name` | `String!` | The new display name of the snippet. |
| `organizationId` | `OrganizationId!` | The organization that owns the snippet. |
| `text` | `String!` | The new hashtags, as the text that is inserted into a post. |

### UpdateTagInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for updating a tag.

| Field | Type | Notes |
|---|---|---|
| `id` | `TagId!` | The tag to update. Its organization is taken from the tag itself, and the caller must be an administrator of that organization. |
| `tag` | `TagToUpdateInput!` | The name and color to set on the tag. |

### UserTagInput

**Input type** · 3 fields

User tag in the image

| Field | Type | Notes |
|---|---|---|
| `handle` | `String!` | The handle (username) of the account to tag, without the leading @. |
| `x` | `Float!` | Horizontal position of the tag as a normalized decimal float between 0.0 and 1.0 - the fraction of the image width from the left edge (0.5 is the horizontal center). Pass a number, not a string, and do not use pixel coordinates; to convert, divide the pixel X by the image width. |
| `y` | `Float!` | Vertical position of the tag as a normalized decimal float between 0.0 and 1.0 - the fraction of the image height from the top edge (0.5 is the vertical center). Pass a number, not a string, and do not use pixel coordinates; to convert, divide the pixel Y by the image height. |

### VideoAssetInput

**Input type** · 3 fields

Video asset

| Field | Type | Notes |
|---|---|---|
| `metadata` | `VideoMetadataInput` | Video specific metadata |
| `thumbnailUrl` | `String` | Do not use: social networks do not accept custom video thumbnail images, and the API rejects video assets that set this field. To choose the video thumbnail, set metadata.thumbnailOffset to select a frame from the video (supported for Instagram, TikTok, and Pinterest only). |
| `url` | `String!` | URL to the file source |

### VideoMetadataInput

**Input type** · 2 fields

Video metadata

| Field | Type | Notes |
|---|---|---|
| `thumbnailOffset` | `Int` | Offset of the thumbnail chosen for the video, in ms |
| `title` | `String` | Video title |

### YoutubePostMetadataInput

**Input type** · 8 fields

Youtube post metadata

| Field | Type | Notes |
|---|---|---|
| `categoryId` | `String` | Youtube Category ID, one ID of this list: ID: 1 -> Film & Animation ID: 2 -> Autos & Vehicles ID: 10 -> Music ID: 15 -> Pets & Animals ID: 17 -> Sports ID: 19 -> Travel & Events ID: 20 -> Gaming ID: 22 -> People & Blogs ID: 23 -> Comedy ID: 24 -> Entertainment ID: 25 -> News & Politics ID: 26 -> Howto & Style ID: 27 -> Education ID: 28 -> Science & Technology ID: 29 -> Nonprofits & Activism Required on create; optional on edit (omitted preserves existing value). |
| `embeddable` | `Boolean` | Indicates whether the video allows embedding (default: true) |
| `isAiGenerated` | `Boolean` | Whether the post discloses AI-generated content |
| `license` | `YoutubeLicense` | Video license (default: youtube) |
| `madeForKids` | `Boolean` | Indicates whether the video is suitable for kids (default: false) |
| `notifySubscribers` | `Boolean` | Indicates whether to notify subscribers on publish video (default: true) |
| `privacy` | `YoutubePrivacy` | Privacy setting for post (default: public) |
| `title` | `String` | Title of the Youtube post. Required on create; optional on edit (omitted preserves existing value). |

### AnnotationType

**Enum** · 11 values

List of possible types for an annotation

| Value | Notes |
|---|---|
| `annotation` |  |
| `bold` |  |
| `bulletedListItem` |  |
| `cashtag` |  |
| `hashtag` |  |
| `heading` |  |
| `italic` |  |
| `mention` |  |
| `orderedListItem` |  |
| `strikethrough` |  |
| `url` |  |

### AssetType

**Enum** · 3 values

Asset types

| Value | Notes |
|---|---|
| `document` |  |
| `image` |  |
| `video` |  |

### ContentItemAction

**Enum** · 2 values · ⚠️ **Experimental**

Actions the calling actor can take on a ContentItem. The server computes this set from the same rules the content item mutations enforce. A client reads it to drive UI affordances instead of deriving the rules itself.
The set carries an action only when a client can offer it on this one item. An action whose answer is the same for every item in a response drives no affordance, so it stays out. Read access is one of those: the API returns only a content item the actor may read.

| Value | Notes |
|---|---|
| `deleteContentItem` | The actor can delete this content item. An item that holds channel-specific posts gets a second check. The mutation checks each post, so a delete can still fail. |
| `updateContentItem` | The actor can change this content item's title and target date. The actor can also change the tags and the draft text while the item holds a channel-less draft. |

### DateTimePresence

**Enum** · 2 values

Presence filter for nullable date fields. When filtering the same field, absent dates cannot also match a date comparator range.

| Value | Notes |
|---|---|
| `absent` | Include results where the date field is missing or null |
| `present` | Include results where the date field exists and is not null |

### GoogleBusinessPostActionType

**Enum** · 7 values

List of possible types for GBP cta

| Value | Notes |
|---|---|
| `book` |  |
| `call` |  |
| `learn_more` |  |
| `none` |  |
| `order` |  |
| `shop` |  |
| `signup` |  |

### InstagramAudioType

**Enum** · 2 values · ⚠️ **Experimental**

Instagram audio catalog type from Meta's Audio API.

| Value | Notes |
|---|---|
| `music` | Licensed music from Meta's audio catalog. |
| `originalSound` | Audio created by an Instagram account. |

### NoteAction

**Enum** · 3 values

List of possible actions that can be performed on a note

| Value | Notes |
|---|---|
| `deleteNote` | The user can delete the note. |
| `reactToNote` | The user can add or remove their emoji reactions on the note. |
| `updateNote` | The user can update the note. |

### NoteType

**Enum** · 3 values

The type of a note.

| Value | Notes |
|---|---|
| `aiGenerated` | A note that was generated by our AI system. |
| `bufferGenerated` | A note that was generated by our internal system. Can be used for approval flows notifications or other automated processes. |
| `userGenerated` | A note that was manually written by a user. |

### NotificationStatus

**Enum** · 2 values

List of possible statuses for a notification

| Value | Notes |
|---|---|
| `markedAsPublished` |  |
| `notified` |  |

### PostAction

**Enum** · 22 values

List of possible actions that can be performed on a Post

| Value | Notes |
|---|---|
| `addPostNote` |  |
| `addPostToQueue` |  |
| `approvePost` |  |
| `cancelPostRecurrence` |  |
| `copyPostLink` |  |
| `createPostRecurrence` |  |
| `deletePost` |  |
| `duplicatePost` |  |
| `editPostRecurrence` |  |
| `movePostToDraft` |  |
| `publishPostNext` |  |
| `publishPostNow` |  |
| `rejectPost` |  |
| `removePostScheduledTime` |  |
| `requestPostApproval` |  |
| `revertPostApprovalRequest` |  |
| `sharePostLink` |  |
| `updatePost` |  |
| `updatePostSchedule` |  |
| `updatePostTags` |  |
| `updateShopGridLink` |  |
| `viewPost` |  |

### PostApprovalChange

**Enum** · 2 values

A change to a post's approval state, for a post that is already a draft.

| Value | Notes |
|---|---|
| `request` | Submit the draft for approval. |
| `revert` | Withdraw a pending approval request, returning the post to a plain draft. |

### PostingGoalStatus

**Enum** · 3 values

PostingGoalStatus is used to track the status of a posting goal.

| Value | Notes |
|---|---|
| `AtRisk` |  |
| `Hit` |  |
| `OnTrack` |  |

### PostMetricType

**Enum** · 26 values

List of possible metrics available for a Post.
Values fall into three groups:
Deprecated values are pre-normalization legacy or tied to features being removed. They're kept in the enum for backwards compatibility until clients migrate.

| Value | Notes |
|---|---|
| `averageTimeWatched` | Average time watched, in seconds, for video-style posts (TikTok, Instagram Reels). |
| `clicks` | How many times people clicked on your post. |
| `comments` | The count of comments and replies on your post. Unified across networks (Threads `replies` maps here). |
| `engagementRate` | The percentage of people who interacted with your post compared to how many saw it. Unit: percentage. |
| `favorites` | Deprecated: not emitted by any per-network definition. Use `reactions` instead — Twitter and Mastodon favorites normalize into `reactions`. Will be removed on 2026-12-01. Deprecated: Not emitted by any per-network definition; use `reactions` instead. Will be removed on 2026-12-01. |
| `follows` | The number of new followers gained from this post (Instagram). |
| `freeSubscriptions` | ⚠️ Experimental · The number of free subscriptions Substack attributes to this Note. |
| `impressions` | How many times your post was shown on screen. May include multiple views by the same person — useful for spotting how often the content gets surfaced. |
| `likes` | The Like-reaction subcount on Facebook. Distinct from `reactions` (which is the total of all reaction types — Like, Love, Care, Haha, Wow, Sad, Angry); Facebook's Graph API reports them separately and we mirror that. |
| `link_clicks` | Deprecated: StartPage link-clicks metric. StartPage is being deprecated as a product. Will be removed on 2026-12-01. Deprecated: StartPage is being deprecated as a product. Will be removed on 2026-12-01. |
| `other` | Deprecated catch-all from pre-normalization. Never emitted. Will be removed on 2026-12-01. Deprecated: Catch-all from pre-normalization; never emitted. Will be removed on 2026-12-01. |
| `paidSubscriptions` | ⚠️ Experimental · The number of paid subscriptions Substack attributes to this Note. |
| `postCount` | The count of posts included in an aggregated response. Only meaningful on aggregate endpoints — never emitted per-post. |
| `quotes` | How many times your post was quoted (Threads). |
| `reach` | The number of unique people who saw your post. |
| `reactions` | How many people reacted to your post. Unified across networks: Instagram/Twitter `likes`, Mastodon `favorites`, etc. all map to this value. |
| `reblogs` | Deprecated: not emitted by any per-network definition. Use `reposts` instead — Mastodon reblogs normalize into `reposts`. Will be removed on 2026-12-01. Deprecated: Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-12-01. |
| `repins` | Deprecated: not emitted by any per-network definition. Pre-normalization legacy from the Pinterest era. Will be removed on 2026-12-01. Deprecated: Not emitted by any per-network definition. Will be removed on 2026-12-01. |
| `replies` | Deprecated: not emitted by any per-network definition. Use `comments` instead — replies are normalized into `comments` on the networks that distinguish them (Threads). Will be removed on 2026-12-01. Deprecated: Not emitted by any per-network definition; use `comments` instead. Will be removed on 2026-12-01. |
| `reposts` | How many times your post was reposted by others. Twitter `retweets`, Mastodon `reblogs`, Threads `reposts` all normalize to this value. |
| `retweets` | Deprecated: not emitted by any per-network definition. Use `reposts` instead — Twitter retweets normalize into `reposts`. Will be removed on 2026-12-01. Deprecated: Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-12-01. |
| `saves` | How many times people saved your post (Instagram, Pinterest). A strong signal that the content is worth revisiting. |
| `shares` | How many times your post was shared or forwarded by others. |
| `totalTimeWatched` | Total time watched, in minutes, for video-style posts (LinkedIn, TikTok, Instagram Reels). |
| `viewers` | Unique viewer count for video-style posts (LinkedIn). |
| `views` | How many times your post was viewed. Used for video-style posts and on networks that report views distinctly from impressions. |

### PostMetricUnit

**Enum** · 2 values

The unit representing the value of a PostMetric.

| Value | Notes |
|---|---|
| `count` | An integer count (e.g. number of reactions, impressions, reach). |
| `percentage` | A percentage value between 0 and 100 (e.g. engagement rate). |

### PostSortableKey

**Enum** · 2 values

Key of collection to use for sorting

| Value | Notes |
|---|---|
| `dueAt` | Sort by the post's dueAt field. Due at is the date when the post is scheduled to be published. |
| `createdAt` | Sort by the post's createdAt field. Created at is the date when the post was created. |

### PostStatus

**Enum** · 6 values

List of possible statuses for a Post

| Value | Notes |
|---|---|
| `draft` |  |
| `error` |  |
| `needs_approval` |  |
| `scheduled` |  |
| `sending` |  |
| `sent` |  |

### PostTemplateVisibility

**Enum** · 3 values

The visibility level of a post template. public is reserved for Buffer-curated templates; setting it is only available to official Buffer clients.

| Value | Notes |
|---|---|
| `internal` | All members of the template's organization can access this template. |
| `private` | Only the creator can access this template. |
| `public` | Anyone across all organizations can access this template. Reserved for Buffer-curated templates — `createPostTemplate` and `updatePostTemplate` reject this value; setting it is only available to official Buffer clients. It appears in read results. |

### PostType

**Enum** · 10 values

List of possible types for a Post. Some services may have different types (e.g., Instagram has story, reel, post but Twitter has only post)

| Value | Notes |
|---|---|
| `carousel` |  |
| `event` |  |
| `ghost_post` |  |
| `offer` |  |
| `post` |  |
| `reel` |  |
| `short` |  |
| `story` |  |
| `thread` |  |
| `whats_new` |  |

### PostTypeFacebook

**Enum** · 3 values

List of specific post types available for Facebook

| Value | Notes |
|---|---|
| `post` |  |
| `reel` |  |
| `story` |  |

### PostTypeGoogleBusiness

**Enum** · 3 values

List of specific post types available for Google Business profiles

| Value | Notes |
|---|---|
| `event` |  |
| `offer` |  |
| `whats_new` |  |

### PostVia

**Enum** · 3 values

List of possible ways to create a Post

| Value | Notes |
|---|---|
| `api` |  |
| `buffer` |  |
| `network` |  |

### QueuePosition

**Enum** · 2 values · ⚠️ **Experimental**

Target position within a channel's queue that a post can be moved to.

| Value | Notes |
|---|---|
| `bottom` | Move the post to the bottom of the queue, taking the last slot. |
| `top` | Move the post to the top of the queue, taking the next available slot. |

### SchedulingType

**Enum** · 2 values

Indicates whether the post was scheduled for notification publishing or automatic publishing

| Value | Notes |
|---|---|
| `automatic` | Buffer's publishing workers send the post, with nobody having to act |
| `notification` | Buffer reminds someone to publish the post by hand |

### ShareMode

**Enum** · 4 values

How the post is being scheduled.

| Value | Notes |
|---|---|
| `addToQueue` |  |
| `customScheduled` |  |
| `shareNext` |  |
| `shareNow` |  |

### SortDirection

**Enum** · 2 values

Direction to sort the results by.

| Value | Notes |
|---|---|
| `asc` | Sort records in ascending order. |
| `desc` | Sort records in descending order. |

### YoutubeLicense

**Enum** · 2 values

List of license types

| Value | Notes |
|---|---|
| `creativeCommon` |  |
| `youtube` |  |

### YoutubePrivacy

**Enum** · 3 values

List of privacy types

| Value | Notes |
|---|---|
| `private` |  |
| `public` |  |
| `unlisted` |  |

### ContentItemId

**Scalar** · ⚠️ **Experimental**

A unique identifier for a content item.

Identifies: `ContentItem`.
### DraftContentId

**Scalar** · ⚠️ **Experimental**

A unique identifier for a channel-less draft's content.

Identifies: `DraftContent`.
### DraftId

**Scalar**

The DraftId scalar represents the ID of a Buffer Draft
### NoteId

**Scalar**

The NoteId scalar represents the ID of a Buffer Note

Identifies: `Note`.
### PostId

**Scalar**

The PostId scalar represents the ID of a Buffer Post

Identifies: `Post`.
### PostTemplateId

**Scalar**

The PostTemplateId scalar represents the ID of a Post Template.

Identifies: `PostTemplate`.
### SnippetId

**Scalar**

The SnippetId scalar represents the ID of a Snippet.

Identifies: `Snippet`.
### URL

**Scalar**

The URL scalar represents a valid URL
---

## Ideas

*2 queries; 1 mutation; 17 types (8 objects, 6 inputs, 1 enum, 1 union, 1 scalar).*

Required scope: **not stated anywhere on this page** for any operation (see [Scopes](#scopes)).

### ideaGroups

**Query** · returns `[IdeaGroup!]!`

Retrieves idea groups based on the provided input parameters.

| Argument | Type | Notes |
|---|---|---|
| `input` | `IdeaGroupsInput!` | Required · Input for retrieving idea groups. |

### ideas

**Query** · returns `IdeasConnection!`

Fetch a paginated list of ideas with optional filtering

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · Cursor for pagination, marks where to start fetching from |
| `first` | `Int` | Optional · Maximum number of items to return |
| `input` | `IdeasInput!` | Required · Filtering criteria for the ideas list |

### createIdea

**Mutation** · returns `CreateIdeaPayload!`

Create a new idea with the given content and metadata

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreateIdeaInput!` | Required · Input to create an idea |

### IdeaGroup

**Object type** · 3 fields

Idea groups are used to organize ideas in the board

| Field | Type | Notes |
|---|---|---|
| `id` | `ID!` | Unique identifier for the idea group. |
| `isLocked` | `Boolean!` | Whether the idea group is locked. |
| `name` | `String!` | The name of the idea group. |

### IdeasConnection

**Object type** · 2 fields

Relay connection for paginated ideas.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[IdeaEdge!]!` | List of idea edges containing the ideas and their cursors |
| `pageInfo` | `PaginationPageInfo!` | Pagination metadata including hasNextPage and endCursor |

### CreateIdeaPayload

**Union** · 6 possible types

createIdea response (including errors)

Possible types: `Idea`, `IdeaResponse`, `InvalidInputError`, `UnauthorizedError`, `UnexpectedError`, `LimitReachedError`.

### Idea

**Object type** · 7 fields

Ideas are the main entity in the create space

| Field | Type | Notes |
|---|---|---|
| `id` | `ID!` | Unique identifier for the idea |
| `content` | `IdeaContent!` | The actual content and metadata of the idea |
| `groupId` | `ID` | ID of the group this idea belongs to (if any) |
| `organizationId` | `ID!` | ID of the organization that owns this idea |
| `position` | `Float` | Numerical position for ordering within a group |
| `createdAt` | `Int!` | Unix timestamp of when the idea was created |
| `updatedAt` | `Int!` | Unix timestamp of when the idea was last modified |

### IdeaContent

**Object type** · 7 fields

Content of an idea

| Field | Type | Notes |
|---|---|---|
| `aiAssisted` | `Boolean!` | Indicates whether AI tools were used in creating this idea |
| `date` | `DateTime` | DateTime set by user associated with the idea - this often reflects a target publish date. |
| `media` | `[IdeaMedia!]` | List of media items attached to the idea |
| `services` | `[Service!]!` | Services tagged by the user - this is typically used to annotate ideas with their target services |
| `tags` | `[PublishingTag!]!` | Tags used to categorize and organize the idea |
| `text` | `String` | Main body text or description of the idea |
| `title` | `String` | Title or headline of the idea |

### IdeaEdge

**Object type** · 2 fields

Pagination type for Ideas

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | Opaque cursor for pagination, used to fetch subsequent pages |
| `node` | `Idea!` | The idea object |

### IdeaResponse

**Object type** · 2 fields

createIdea response type

| Field | Type | Notes |
|---|---|---|
| `idea` | `Idea` | The affected idea |
| `refreshIdeas` | `Boolean!` | If true, the client should refresh the ideas list because other ideas might have been moved |

### UnauthorizedError

**Object type** · 1 field

Error returned when the user is not authorized to perform the action

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### UnexpectedError

**Object type** · 1 field

Error returned when unexpected error occurs

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### CreateIdeaInput

**Input type** · 5 fields

createIdea input type

| Field | Type | Notes |
|---|---|---|
| `content` | `IdeaContentInput!` | Content and metadata for the new idea |
| `cta` | `String` | Call-to-action identifier for analytics tracking |
| `group` | `IdeaGroupInput` | Group placement (null for unassigned group) |
| `organizationId` | `ID!` | Organization ID that will own the idea |
| `templateId` | `String` | Template ID used to create the idea |

### IdeaContentInput

**Input type** · 7 fields

content input for creating/updating an idea

| Field | Type | Notes |
|---|---|---|
| `aiAssisted` | `Boolean` | Whether AI tools were used in creation |
| `date` | `DateTime` | Target date for the idea, often used for planning publish schedules |
| `media` | `[IdeaMediaInput!]` | List of media items to attach |
| `services` | `[Service!]` | Services associated with the idea for targeting specific platforms |
| `tags` | `[TagInput!]` | Tags to categorize the idea |
| `text` | `String` | Main body text or description |
| `title` | `String` | Title or headline of the idea |

### IdeaGroupInput

**Input type** · 2 fields

idea group input for create/update

| Field | Type | Notes |
|---|---|---|
| `groupId` | `ID` | Target group ID (null for unassigned group) |
| `placeAfterId` | `ID` | ID of idea to place after (null for top position) |

### IdeaGroupsInput

**Input type** · 1 field

Input type for retrieving idea groups by organization ID.

| Field | Type | Notes |
|---|---|---|
| `organizationId` | `ID!` | Unique identifier for the organization. |

### IdeasGroupFilter

**Input type** · 2 fields

Selects which ideas to return by group membership. Exactly one field must be provided (enforced by @oneOf). To return ideas from all groups, omit groupFilter on IdeasInput rather than setting a field here.

| Field | Type | Notes |
|---|---|---|
| `groups` | `[ID!]` | Return only ideas that belong to these specific groups (union/OR). |
| `membership` | `IdeaGroupMembership` | Return ideas by a group-membership bucket rather than by specific group IDs. |

### IdeasInput

**Input type** · 3 fields

Filtering criteria for the ideas list.

| Field | Type | Notes |
|---|---|---|
| `groupFilter` | `IdeasGroupFilter` | Filter ideas by group membership. Omit this field entirely to return ideas across all groups. |
| `organizationId` | `OrganizationId!` | The organization to fetch ideas from. |
| `tagsFilter` | `TagComparator` | Filter ideas by tags using TagComparator. |

### IdeaGroupMembership

**Enum** · 2 values

Named buckets for filtering ideas by their group membership.

| Value | Notes |
|---|---|
| `grouped` | Only ideas that are assigned to a group. |
| `ungrouped` | Only ideas that are not assigned to any group. |

### IdeaId

**Scalar**

The IdeaId scalar represents the ID of a Buffer Idea

Identifies: `Idea`.
---

## Other

*5 queries; 5 mutations; 60 types (32 objects, 14 inputs, 2 enums, 6 unions, 3 interfaces, 3 scalars).*

Required scope: **not stated anywhere on this page** for any operation (see [Scopes](#scopes)). 10 of these operations are marked experimental.

### configuration

**Query** · returns `Configuration!` · ⚠️ **Experimental**

Global, per-organization configuration: the connected channels the actor can view (with per-feature authorization) plus the service-level capability catalog (services). One round trip for every capability domain; clients select only what they need.

| Argument | Type | Notes |
|---|---|---|
| `input` | `ConfigurationInput!` | Required · Input for the configuration query. |

### contentItem

**Query** · returns `ContentItem!` · ⚠️ **Experimental**

Fetch a single content item by id. Errors if no content item with that id exists.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `ContentItemInput!` | Required · Input for fetching a single content item. |

### contentItems

**Query** · returns `ContentItemsConnection!` · ⚠️ **Experimental**

Fetch an organization's content items in the requested order, newest first by default. Uses standard cursor pagination: pass the previous page's pageInfo.endCursor as after to fetch the next page. Requesting more than 100 items in a single page is rejected.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The cursor after which to return results. Cursors are opaque: treat them as a black box and reset to null when the input changes, since a cursor from a different result set produces undefined behavior. |
| `first` | `Int` | Optional · The number of content items to return, up to 100. |
| `input` | `ContentItemsInput!` | Required · Input for listing content items. |

### selectableTeamMembers

**Query** · returns `SelectableTeamMembersConnection!` · ⚠️ **Experimental**

The team members the requesting account may offer for selection, ordered by display name and then by account ID. On an organization with Roles, a locked member with an assigned role remains eligible in both scopes, because the lock keeps viewer-level access. Locked members without a role, and those in organizations without Roles, are excluded from both scopes. Backs the @-mention picker in Notes and is reusable for any other member picker.
The list is live rather than snapshotted, and the sort key is a display name, so a member renamed while a client is paging can arrive twice or be missed. Merge pages by node ID if that matters.

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The opaque cursor after which to read team members. |
| `first` | `Int` | Optional · The number of team members to read, from 1 through 100. The default is 10. |
| `input` | `SelectableTeamMembersInput!` | Required · The scope and search term. |

### snippets

**Query** · returns `SnippetsConnection!` · ⚠️ **Experimental**

Returns the snippets of an organization, sorted by name. Uses standard cursor pagination: pass the previous page's pageInfo.endCursor as after to fetch the next page. Requesting more than 100 snippets in a single page is rejected. A cursor whose snippet was deleted reports a BAD_USER_INPUT error. Fetch again from the first page.

| Argument | Type | Notes |
|---|---|---|
| `after` | `String` | Optional · The cursor after which to return results. Cursors are opaque: treat them as a black box. |
| `first` | `Int` | Optional · The number of snippets to return, from 1 to 100. Defaults to 10. |
| `input` | `SnippetsInput!` | Required · The query input. |

### createContentItem

**Mutation** · returns `CreateContentItemPayload!` · ⚠️ **Experimental**

Create a content item together with all of its channel-specific post variants in a single operation. Validation is all-or-nothing: if any variant fails validation, no content item and no variants are created. Variants that fail while being processed after creation are reported per channel in the failure payload; the content item and its variants are still created in that case.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreateContentItemInput!` | Required · Input for createContentItem. |

### createContentItemDraft

**Mutation** · returns `CreateContentItemDraftPayload!` · ⚠️ **Experimental**

Create a content item holding a channel-less draft, before any channels are selected. No network-specific validation applies to the draft content. The draft needs text or at least one asset.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreateContentItemDraftInput!` | Required · Input for createContentItemDraft. |

### createSnippet

**Mutation** · returns `CreateSnippetPayload!` · ⚠️ **Experimental**

Creates a snippet in an organization.

| Argument | Type | Notes |
|---|---|---|
| `input` | `CreateSnippetInput!` | Required · Input for createSnippet. |

### deleteContentItem

**Mutation** · returns `DeleteContentItemPayload!` · ⚠️ **Experimental**

Delete a content item: the item itself and any posts created from it. Deletion is all-or-nothing. Every post must be deletable on its own, or nothing is deleted and every blocked post is reported at once. A post can only be deleted while it is a draft, awaiting approval, scheduled, or failed, so an item cannot be deleted while any of its posts is publishing or already published. An item still holding a channel-less draft has no posts, so nothing blocks it. An error can also be reported when a post could not be fully processed after the deletion already took effect; re-fetch before retrying.
Deleting a content item also deletes the team notes on the item and on its posts. The notes are removed shortly after the item is deleted.
This API is an early preview and can change without a deprecation period.

| Argument | Type | Notes |
|---|---|---|
| `input` | `DeleteContentItemInput!` | Required · Input for deleteContentItem. |

### deleteSnippet

**Mutation** · returns `DeleteSnippetPayload!` · ⚠️ **Experimental**

Deletes a snippet.

| Argument | Type | Notes |
|---|---|---|
| `input` | `DeleteSnippetInput!` | Required · Input for deleteSnippet. |

### Configuration

**Object type** · 2 fields · ⚠️ **Experimental**

Organization configuration. channels carries the per-connected-channel config the actor can view (including per-Feature authorizationStatus); services carries the service-level capability catalog — the engagement and content config for every supported service + channelType, independent of which channels are connected (e.g. for composing before a channel is connected); collaborationRoleAbilities carries the Roles ability catalog.
@public is set per field rather than on the type, so a field is external only when tagged. A new field is internal until it carries its own @public.

| Field | Type | Notes |
|---|---|---|
| `channels` | `[ChannelConfiguration!]!` | Per-connected-channel config for every channel the actor can view. |
| `services` | `[ServiceConfiguration!]!` | Service-level capability catalog for every supported service + channel type. |

### ContentItemsConnection

**Object type** · 3 fields · ⚠️ **Experimental**

A paginated connection of content items.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[ContentItemEdge!]!` | The list of content item edges. |
| `pageInfo` | `PaginationPageInfo!` | Pagination information for the connection. |
| `totalCount` | `Int!` | The total number of content items matching the request. |

### SelectableTeamMembersConnection

**Object type** · 2 fields · ⚠️ **Experimental**

A page of selectable team members.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[SelectableTeamMemberEdge!]!` | The team members in this page. |
| `pageInfo` | `PaginationPageInfo!` | The pagination information for this page. |

### SnippetsConnection

**Object type** · 2 fields · ⚠️ **Experimental**

A paginated connection of snippets, sorted by name.

| Field | Type | Notes |
|---|---|---|
| `edges` | `[SnippetEdge!]!` | The list of snippet edges. |
| `pageInfo` | `PaginationPageInfo!` | Pagination information for the connection. |

### CreateContentItemDraftPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for createContentItemDraft.

Possible types: `CreateContentItemDraftSuccess`, `CreateContentItemDraftFailure`.

### CreateContentItemPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for createContentItem.

Possible types: `CreateContentItemSuccess`, `CreateContentItemFailure`.

### CreateSnippetPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for createSnippet. VoidMutationError reports an empty or too long name or text.

Possible types: `CreateSnippetSuccess`, `VoidMutationError`.

### DeleteContentItemPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for deleteContentItem.

Possible types: `EmptySuccess`, `DeleteContentItemFailure`.

### DeleteSnippetPayload

**Union** · 2 possible types · ⚠️ **Experimental**

All possible responses for deleteSnippet.

Possible types: `DeleteSnippetSuccess`, `VoidMutationError`.

### ContentItemEdge

**Object type** · 2 fields · ⚠️ **Experimental**

An edge in a content item connection.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | A cursor for pagination. |
| `node` | `ContentItem!` | The content item node at the end of the edge. |

### CountRule

**Object type** · 3 fields · ⚠️ **Experimental**

Bounds how many of a property are allowed. min null/absent = no lower bound (optional); min: 1 = required. max null = unlimited. At least one of min or max is always present — a rule that bounds neither is never emitted.

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `max` | `Int` | Maximum allowed count. Null = unlimited. |
| `min` | `Int` | Minimum allowed count. Null = no lower bound (optional). |
| `property` | `ContentProperty!` | The content property this rule constrains. |

### CreateContentItemDraftFailure

**Object type** · 2 fields · ⚠️ **Experimental**

createContentItemDraft failure. When any part of the input is invalid, nothing is created.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `errors` | `[InvalidInputError!]!` | The recoverable errors behind this failure. |
| `message` | `String!` | Summary error message. |

### CreateContentItemDraftSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Successful createContentItemDraft response.

| Field | Type | Notes |
|---|---|---|
| `contentItem` | `ContentItem!` | The content item first created for this request, including its current state. |

### CreateContentItemFailure

**Object type** · 2 fields · ⚠️ **Experimental**

createContentItem failure. Every recoverable error is reported together so the caller can surface them all at once. When the input fails validation, no content item and no variants are created. When one or more variants fail while being processed after creation, the content item and all of its variants already exist; the per-channel errors identify the variants that need attention.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `errors` | `[CreateContentItemError!]!` | The recoverable errors behind this failure. |
| `message` | `String!` | Summary error message. |

### CreateContentItemSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Successful createContentItem response.

| Field | Type | Notes |
|---|---|---|
| `content` | `ContentItem!` | The content item created by this mutation. |

### CreateContentItemVariantInvalidInputError

**Object type** · 2 fields · ⚠️ **Experimental**

Invalid input for a single post variant in the createContentItem input list.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the failing variant. |
| `message` | `String!` | Error message. |

### CreateContentItemVariantLimitReachedError

**Object type** · 2 fields · ⚠️ **Experimental**

Limit reached for a single post variant in the createContentItem input list.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the failing variant. |
| `message` | `String!` | Error message. |

### CreateContentItemVariantNotFoundError

**Object type** · 2 fields · ⚠️ **Experimental**

The channel targeted by a single post variant in the createContentItem input list was not found or is not accessible.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId!` | Channel targeted by the failing variant. |
| `message` | `String!` | Error message. |

### CreateSnippetSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Success response of the createSnippet mutation.

| Field | Type | Notes |
|---|---|---|
| `snippet` | `Snippet!` | The snippet that was created. |

### DeleteContentItemFailure

**Object type** · 2 fields · ⚠️ **Experimental**

deleteContentItem failure. When any post cannot be deleted, nothing is deleted: the content item and all of its posts remain unchanged. Every blocked post is reported together so the caller can surface them all at once.

Implements: `MutationError`.

| Field | Type | Notes |
|---|---|---|
| `errors` | `[PostNotDeletableError!]!` | The recoverable errors behind this failure. |
| `message` | `String!` | Summary error message. |

### DeleteSnippetSuccess

**Object type** · 1 field · ⚠️ **Experimental**

Success response of the deleteSnippet mutation.

| Field | Type | Notes |
|---|---|---|
| `id` | `SnippetId!` | The id of the deleted snippet. |

### DocumentAsset

**Object type** · 6 fields

Document asset

Implements: `Asset`.

| Field | Type | Notes |
|---|---|---|
| `id` | `ID` | The ID of the asset in the database |
| `document` | `DocumentMetadata!` | Document specific metadata |
| `mimeType` | `String!` | The MIME type of the asset |
| `source` | `String!` | URL to the file source |
| `thumbnail` | `String!` | URL to the static thumbnail of the asset |
| `type` | `AssetType!` | The type of the asset |

### DocumentMetadata

**Object type** · 4 fields

Document metadata

| Field | Type | Notes |
|---|---|---|
| `filesize` | `Int` | Document fileSize in bytes |
| `numPages` | `Int!` | Number of pages in the document |
| `thumbnails` | `[String!]!` | URLs to the static thumbnails of the document pages |
| `title` | `String` | Document title |

### DurationRule

**Object type** · 2 fields · ⚠️ **Experimental**

Caps the duration of a time-based media property.

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `maxDurationSeconds` | `Int!` | Maximum allowed duration in seconds. |
| `property` | `ContentProperty!` | The content property this rule constrains. |

### ExclusiveRule

**Object type** · 2 fields · ⚠️ **Experimental**

property cannot be combined with any of conflictsWith.

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `conflictsWith` | `[ContentProperty!]!` | Properties that property cannot be combined with. |
| `property` | `ContentProperty!` | The content property this rule constrains. |

### FileSizeRule

**Object type** · 2 fields · ⚠️ **Experimental**

Caps the byte size of a media property.

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `maxMegabytes` | `Int!` | Maximum allowed size in megabytes (MB). |
| `property` | `ContentProperty!` | The content property this rule constrains. |

### FormatRule

**Object type** · 2 fields · ⚠️ **Experimental**

Restricts a media property to specific formats (allow-list).

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `allowedFormats` | `[MediaFormat!]!` | The formats property is allowed to use. |
| `property` | `ContentProperty!` | The content property this rule constrains. |

### ImageAsset

**Object type** · 6 fields

Image asset

Implements: `Asset`.

| Field | Type | Notes |
|---|---|---|
| `id` | `ID` | The ID of the asset in the database |
| `image` | `ImageMetadata!` | Image specific metadata |
| `mimeType` | `String!` | The MIME type of the asset |
| `source` | `String!` | URL to the file source |
| `thumbnail` | `String!` | URL to the static thumbnail of the asset |
| `type` | `AssetType!` | The type of the asset |

### ImageMetadata

**Object type** · 6 fields

Image metadata

| Field | Type | Notes |
|---|---|---|
| `altText` | `String!` | Alternative text for accessibility |
| `animatedThumbnail` | `String` | Animated thumbnail URL |
| `height` | `Int!` | Image height in pixels |
| `isAnimated` | `Boolean!` | Is the image animated? |
| `userTags` | `[UserTag!]` | User tags in the image |
| `width` | `Int!` | Image width in pixels |

### LengthRule

**Object type** · 2 fields · ⚠️ **Experimental**

Caps the character length of a text-like property (e.g. 280 for X post text).

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `maxLength` | `Int!` | Maximum allowed character length. |
| `property` | `ContentProperty!` | The content property this rule constrains. |

### RequiresRule

**Object type** · 2 fields · ⚠️ **Experimental**

property requires all of requires to also be present.

Implements: `ValidationRule`.

| Field | Type | Notes |
|---|---|---|
| `property` | `ContentProperty!` | The content property this rule constrains. |
| `requires` | `[ContentProperty!]!` | Properties that must also be present when property is used. |

### SelectableTeamMember

**Object type** · 6 fields · ⚠️ **Experimental**

A team member the requesting account may select, for example to mention in a Note. It carries only what a picker shows. The team-management fields on TeamMember, such as roles and channel permissions, stay with the teamMembers query, which needs more access than this one.

| Field | Type | Notes |
|---|---|---|
| `id` | `AccountId!` | The member's Account ID. |
| `avatar` | `String!` | The member's avatar URL. |
| `email` | `String!` | The member's email address. |
| `isLocked` | `Boolean!` | Whether the member's access to the organization is locked. On an organization with Roles, a locked member with an assigned role keeps viewer-level access and can still be selected. Locked members receive no Notes notifications while locked. |
| `name` | `String` | The member's name. Null if the member has not set one. |
| `urn` | `String!` | The member's Buffer account URN, in the form urn:buffer:account:<account-id>. Use it as the serviceEntityId of a mention annotation. Selecting a member does not authorize a mention: a Note write checks every mentioned account against the Note's subject. |

### SelectableTeamMemberEdge

**Object type** · 2 fields · ⚠️ **Experimental**

A selectable team member and its pagination cursor.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | The opaque cursor for this team member. |
| `node` | `SelectableTeamMember!` | The team member. |

### ServiceConfiguration

**Object type** · 4 fields · ⚠️ **Experimental**

Service-level configuration for one supported service + channelType: its engagement capabilities and content. The channel-agnostic baseline — today the same fields as ChannelConfiguration minus channelId and the per-channel authorizationStatus. This overlap is incidental, not a contract: it is a distinct type so the service-level catalog can evolve independently of the per-channel config (either side may add fields the other doesn't share).

| Field | Type | Notes |
|---|---|---|
| `channelType` | `ChannelType!` | The channel type within the service (e.g. profile, page, business). |
| `content` | `[ContentConfiguration!]!` | Content config — one entry per content type, or a single entry grouping several types that share identical rules. Empty when none is exposed. |
| `engagement` | `[EngagementTypeConfiguration!]!` | Engagement capabilities — one entry per engagement type. Empty when engagement isn't supported for this service + channel type. |
| `service` | `Service!` | The social service this config describes (e.g. twitter, instagram). |

### SnippetEdge

**Object type** · 2 fields · ⚠️ **Experimental**

An edge in a snippets connection.

| Field | Type | Notes |
|---|---|---|
| `cursor` | `String!` | A cursor for pagination. |
| `node` | `Snippet!` | The snippet at the end of the edge. |

### VideoAsset

**Object type** · 6 fields

Video asset

Implements: `Asset`.

| Field | Type | Notes |
|---|---|---|
| `id` | `ID` | The ID of the asset in the database |
| `mimeType` | `String!` | The MIME type of the asset |
| `source` | `String!` | URL to the file source |
| `thumbnail` | `String!` | URL to the static thumbnail of the asset |
| `type` | `AssetType!` | The type of the asset |
| `video` | `VideoMetadata!` | Video specific metadata |

### VideoMetadata

**Object type** · 14 fields

Video metadata

| Field | Type | Notes |
|---|---|---|
| `audioCodec` | `String` | Audio codec |
| `containerFormat` | `String` | Video container format |
| `durationMs` | `Int!` | Video duration in seconds |
| `fileSize` | `Int` | Video fileSize in bytes |
| `frameRate` | `Int` | Video framerate |
| `height` | `Int!` | Video height in pixels |
| `isTranscodingRequired` | `Boolean!` | Whether the video needs to be transcoded before it can be broadcasted |
| `isVideoProcessing` | `Boolean!` | Whether the video is currently being processed (transcoding in progress) |
| `rotationDegree` | `Int` | Rotation degree |
| `thumbnailOffset` | `Int` | Offset of the thumbnail chosen for the video, in ms |
| `title` | `String` | Video title |
| `videoBitRate` | `Int` | Video bitrate in kbps |
| `videoCodec` | `String` | Video codec |
| `width` | `Int!` | Video width in pixels |

### MutationError

**Interface** · 1 field

Base Mutation Error type

Implemented by 24 types: `ChannelRefreshRequired`, `CollaborationNoteThreadClosedError`, `ContentItemStateError`, `CreateContentItemDraftFailure`, `CreateContentItemFailure`, `CreateContentItemVariantInvalidInputError`, `CreateContentItemVariantLimitReachedError`, `CreateContentItemVariantNotFoundError`, `DeleteContentItemFailure`, `DuplicateError`, `InvalidInputError`, `LimitReachedError`, `NotFoundError`, `PostChannelNotFoundError`, `PostInvalidInputError`, `PostLimitReachedError`, `PostNotDeletableError`, `PromoteContentItemDraftToPostsFailure`, `RestProxyError`, `UnauthorizedError`, `UnexpectedError`, `UpdateContentItemDraftFailure`, `UpdateContentItemFailure`, `VoidMutationError`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `message` | `String!` | Error message |

### MutationSuccess

**Interface** · 1 field

Base Mutation Success type Used when we have a success response with no data, we return this type with empty string

Implemented by 1 type: `EmptySuccess`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `_empty` | `String!` | The value is alwaus an empty string '' Note: GraphQL doesn't allow types with no fields, so we have to add this field |

### ScrapedLink

**Interface** · 3 fields

Link data for link preview

Implemented by 2 types: `LinkAttachment`, `RetweetMetadata`.
*(Reverse index of the `Implements:` declarations listed on each object type — the
interface's own panel does not list implementers.)*

| Field | Type | Notes |
|---|---|---|
| `text` | `String!` | Description for the scraped link |
| `thumbnails` | `[String!]!` | Thumbnails of media available in the link |
| `url` | `String!` | URL that the link asset has been built from |

### CreateContentItemError

**Union** · 6 possible types · ⚠️ **Experimental**

A recoverable error that prevented a content item from being created. Variant errors identify the specific channel they apply to; the others apply to the request as a whole.

Possible types: `InvalidInputError`, `NotFoundError`, `LimitReachedError`, `CreateContentItemVariantInvalidInputError`, `CreateContentItemVariantLimitReachedError`, `CreateContentItemVariantNotFoundError`.

### ConfigurationInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for the configuration query.

| Field | Type | Notes |
|---|---|---|
| `organizationId` | `OrganizationId!` | The organization to return configuration for. |

### ContentItemInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for fetching a single content item by id.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The unique identifier of the content item to fetch. |

### ContentItemsFilter

**Input type** · 3 fields · ⚠️ **Experimental**

Filters for listing content items. Omitted fields do not filter.

| Field | Type | Notes |
|---|---|---|
| `contentStatus` | `ContentItemStatus` | Only return content items with this content status. When omitted, content items in every status are returned. |
| `tags` | `TagComparator` | Only return content items carrying one of these tags, or, with isEmpty, content items with no tags at all. Matches the tags applied to the content item itself, not tags applied later to an individual post. |
| `targetDate` | `ContentItemsTargetDateFilter` | Only return content items matching this target date filter. |

### ContentItemsInput

**Input type** · 3 fields · ⚠️ **Experimental**

Input for listing an organization's content items.

| Field | Type | Notes |
|---|---|---|
| `filter` | `ContentItemsFilter` | Filters to apply. When omitted, all of the organization's content items are returned. |
| `organizationId` | `OrganizationId!` | Organization to list content items for. The caller must be a member of this organization. |
| `sort` | `[ContentItemsSortInput!]` | Sorting to apply, each entry breaking ties in the one before it. Defaults to newest first. A pagination cursor is only valid for the sort that produced it, so reset after to null whenever the sort changes. |

### ContentItemsSortInput

**Input type** · 2 fields · ⚠️ **Experimental**

One sorting criterion for the content items query. List several to break ties.

| Field | Type | Notes |
|---|---|---|
| `direction` | `SortDirection!` | The direction to sort by. |
| `field` | `ContentItemSortableKey!` | The field to sort by. |

### ContentItemsTargetDateFilter

**Input type** · 2 fields · ⚠️ **Experimental**

Filter for a content item's target date. Provide exactly one field (enforced by @oneOf).

| Field | Type | Notes |
|---|---|---|
| `presence` | `DateTimePresence` | Only return content items by whether a target date is set: present returns only dated items, absent only undated ones. |
| `range` | `DateTimeComparator` | Only return content items whose target date falls within this range. A range with no bounds returns every content item that has a target date. |

### CreateContentItemDraftInput

**Input type** · 6 fields · ⚠️ **Experimental**

Input for createContentItemDraft.

| Field | Type | Notes |
|---|---|---|
| `correlationId` | `Uuid` | Client-generated UUID that makes draft creation idempotent. A retry with the same UUID in the same organization returns the first content item in its current state. |
| `draft` | `DraftContentInput!` | The channel-less draft content to start with. |
| `organizationId` | `OrganizationId!` | Organization that will own the content item. |
| `tagIds` | `[TagId!]` | Tags to apply to this content item. Omit to create it with no tags. |
| `targetDate` | `DateTime` | Optional date indicating when this piece of content should go out. This is a planning aid only and does not schedule any posts. |
| `title` | `String` | Optional title describing what this piece of content is about. |

### CreateContentItemInput

**Input type** · 5 fields · ⚠️ **Experimental**

Input for createContentItem.

| Field | Type | Notes |
|---|---|---|
| `organizationId` | `OrganizationId!` | Organization that owns the content item and all variants created in it. |
| `posts` | `[CreatePostInput!]!` | The channel-specific post variants to create, one per channel. Provide at least one variant, and at most one variant per channel. |
| `tagIds` | `[TagId!]` | Tags to apply to this content item. Omit to create it with no tags. |
| `targetDate` | `DateTime` | Optional date indicating when this piece of content should go out. This is a planning aid only and does not schedule any posts. |
| `title` | `String` | Optional title describing what this piece of content is about. |

### CreateSnippetInput

**Input type** · 3 fields · ⚠️ **Experimental**

Input for the createSnippet mutation.

| Field | Type | Notes |
|---|---|---|
| `name` | `String!` | Display name of the snippet. |
| `organizationId` | `OrganizationId!` | The organization that owns the snippet. |
| `text` | `String!` | The hashtags, as the text that is inserted into a post. |

### DeleteContentItemInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for deleteContentItem.

| Field | Type | Notes |
|---|---|---|
| `id` | `ContentItemId!` | The content item to delete. |

### DeleteSnippetInput

**Input type** · 2 fields · ⚠️ **Experimental**

Input for the deleteSnippet mutation.

| Field | Type | Notes |
|---|---|---|
| `id` | `SnippetId!` | The snippet to delete. |
| `organizationId` | `OrganizationId!` | The organization that owns the snippet. |

### SelectableTeamMembersInput

**Input type** · 2 fields · ⚠️ **Experimental**

The team members to offer for selection.

| Field | Type | Notes |
|---|---|---|
| `scope` | `TeamMemberSelectionScopeInput!` | The scope to select team members from. |
| `search` | `String` | A case-insensitive substring to match against name or email. Omitted, null or blank returns every member in scope. Reset after to null when this changes, because the cursor is only meaningful within one filtered list. |

### SnippetsInput

**Input type** · 1 field · ⚠️ **Experimental**

Input for the snippets query.

| Field | Type | Notes |
|---|---|---|
| `organizationId` | `OrganizationId!` | The organization whose snippets to return. |

### TeamMemberSelectionScopeInput

**Input type** · 2 fields · ⚠️ **Experimental**

The scope to select team members from. Provide exactly one field.

| Field | Type | Notes |
|---|---|---|
| `channelId` | `ChannelId` | Select from the members who can read Notes on this channel. The organization is derived from the channel. |
| `organizationId` | `OrganizationId` | Select from the members of this organization. |

### ContentItemSortableKey

**Enum** · 2 values · ⚠️ **Experimental**

Field to sort content items by.

| Value | Notes |
|---|---|
| `targetDate` | Sort by the content item's target date, the date it is planned for. Content items with no target date sort first in ascending order. |
| `createdAt` | Sort by the date the content item was created. |

### ContentItemStatus

**Enum** · 2 values · ⚠️ **Experimental**

The status of a content item's body.

| Value | Notes |
|---|---|
| `draftContent` | The content item holds a channel-less draft. |
| `postContent` | The content item holds channel-specific posts. |

### Email

**Scalar**

The Email scalar represents a valid, normalized email address. Input is trimmed and lowercased before validation.
### InvitationId

**Scalar**

The InvitationId scalar represents the ID of a pending team invitation
### Uuid

**Scalar**

The Uuid scalar represents an RFC 4122 v4 UUID, e.g. 550e8400-e29b-41d4-a716-446655440000.
---

## Directives

*1 directive.*

### @oneOf

**Directive**

Indicates exactly one field must be supplied and this field must not be null.

`Locations: INPUT_OBJECT`

*No arguments.*

---

## Pagination

The schema uses a Relay-style cursor connection pattern. Two shapes appear; both are reproduced
from the types below, and connection returns are noted per operation.

### Cursor arguments

Eight operations declare explicit cursor arguments and return a connection. Every one of them
takes exactly the same pair — `first: Int` and `after: String` — alongside its required `input`:

| Operation | Cursor args | Returns |
|---|---|---|
| `tagsV2` | `after: String`, `first: Int` | `TagsConnection!` |
| `collaborationNotes` | `after: String`, `first: Int` | `CollaborationNotesConnection!` |
| `posts` | `after: String`, `first: Int` | `PostsResults!` |
| `postTemplates` | `after: String`, `first: Int` | `PostTemplatesConnection!` |
| `ideas` | `after: String`, `first: Int` | `IdeasConnection!` |
| `contentItems` | `after: String`, `first: Int` | `ContentItemsConnection!` |
| `selectableTeamMembers` | `after: String`, `first: Int` | `SelectableTeamMembersConnection!` |
| `snippets` | `after: String`, `first: Int` | `SnippetsConnection!` |

Note the mismatch: the `posts` query's description says *"first and last can be set for forward
pagination using Relay convention"*, but no operation on the page declares a `last` or `before`
argument. `PaginationPageInfo.hasPreviousPage` settles it — its description reads *"Will always
return false for now as we only support forward pagination."* — so forward-only is the
documented behaviour and the `last` mention is stale prose.

### `pageInfo` shape

**`PaginationPageInfo`** (the `pageInfo` object):

| Field | Type | Notes |
|---|---|---|
| `endCursor` | `String` | The last cursor in the list. It can be used to fetch the next page. |
| `hasNextPage` | `Boolean!` | When set to true, it means there is a next page available. |
| `hasPreviousPage` | `Boolean!` | When set to true, it means there is a previous page available. Will always return false for now as we only support forward pagination. |
| `startCursor` | `String` | The first cursor in the list. It can be used to fetch the previous page. |

**Edge shape**: every `*Edge` type carries `cursor: String!` and a `node` field.

**Connection shape**: `edges: [<Type>Edge!]!` and `pageInfo: PaginationPageInfo!`; some add `totalCount`.

| Connection | Fields | Page info? | totalCount? |
|---|---|---|---|
| `CollaborationNotesConnection` | `edges`, `pageInfo` | yes | no |
| `ContentItemsConnection` | `edges`, `pageInfo`, `totalCount` | yes | yes |
| `IdeasConnection` | `edges`, `pageInfo` | yes | no |
| `MemberConnection` | `totalCount` | **no** | yes |
| `PostTemplatesConnection` | `edges`, `pageInfo`, `totalCount` | yes | yes |
| `SelectableTeamMembersConnection` | `edges`, `pageInfo` | yes | no |
| `SnippetsConnection` | `edges`, `pageInfo` | yes | no |
| `TagsConnection` | `edges`, `pageInfo`, `totalCount` | yes | yes |

Two connection-shaped results are named without the suffix: `PostsResults` (`edges`, `pageInfo`)
and `MemberConnection` (`totalCount` only — no edges and no pageInfo).

---

## Deprecations

Seven fields carry a `Deprecated` badge with a stated reason. **No** query, mutation, type, or
enum value is deprecated on this page. Inline markers also appear in the section tables above.

| Type | Field | Deprecation reason |
|---|---|---|
| `Channel` | `weeklyPostingLimit` | This field is not used anymore |
| `GoogleBusinessEventMetaData` | `endTime` | get time from the endDate |
| `GoogleBusinessEventMetaData` | `startTime` | get time from the startDate |
| `Post` | `notes` | Legacy Notes. Use collaborationNotes. |
| `RestProxyError` | `code` | Being retired along with Buffer's legacy REST API. Select `... on MutationError { message }` to handle errors generically, or the specific recoverable error members of the payload. |
| `RestProxyError` | `link` | Being retired along with Buffer's legacy REST API. Select `... on MutationError { message }` to handle errors generically, or the specific recoverable error members of the payload. |
| `ThreadedPost` | `linkAttachment` | Use metadata.{service}.linkAttachment on the thread item instead. This field will be removed on December 15, 2026. |

---

## Scopes

### What this page states

**Nothing.** `reference.html` documents no per-operation, per-type, or per-field OAuth scope.
This was checked, not assumed: the string `scope` appears only in (a) the two `scopes` fields
listed below, (b) prose about token/scope authorization status, and (c) argument descriptions
that use "scope" in the unrelated sense of *organization scope* (e.g. "Input containing the
organization scope and optional filters."). No query or mutation on this page declares a
required scope. Any per-operation scope table therefore has to come from elsewhere.

The two `scopes` fields the schema does expose:

| Type | Field | Type | Notes |
|---|---|---|---|
| `Channel` | `scopes` | `[String]!` | Scopes requested for a given channel - empty array if we don't have them tracked |
| `ConnectedApp` | `scopes` | `[String!]!` | The access scopes granted to this connection for Buffer's public API resources. Empty when the connection holds none. |

### Scope names, from the Authentication guide

Sourced from `https://developers.buffer.com/guides/authentication.html` (a different page in the
same docs site), not from the reference page. Recorded here because the reference page supplies
none, and an integration needs them. The guide lists these in its `Scopes` table:

| Scope | Grants |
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

The guide's example authorization request uses exactly: `posts:write posts:read ideas:read`
`ideas:write account:read account:write offline_access`.

**Not established by any page read:** which scope guards which specific query or mutation — in
particular whether `tags`, `channels`, `organizations` or `postMetrics` operations require a
scope not listed above. See [Gaps](#gaps).

---

## Experimental surfaces

Two different caveats appear on the page, and they are not equivalent. Both are reproduced
verbatim below; nothing is paraphrased.

### Caveat 1 — the badge tooltip (attached to every experimental item)

| | |
|---|---|
| **Applies to** | all 31 experimental operations, all 161 experimental types, both experimental fields, both experimental enum values |
| **Exact wording** | This field is in an experimental stage and likely to have breaking changes |

### Caveat 2 — the inline API-level warning (stronger, and only on some)

| | |
|---|---|
| **Applies to** | 13 of the experimental operations, plus the `ContentItem` type |
| **Exact wording** | This API is an early preview and can change without a deprecation period. |

This second sentence is the more consequential one: it is an explicit statement that these
surfaces may change **with no deprecation period at all**, which is stronger than the tooltip.
18 of the 31 experimental operations carry only the tooltip and not this sentence — their
stability is stated no more precisely than "likely to have breaking changes".

### Experimental summary

| Surface | Count |
|---|---|
| Queries | 13 |
| Mutations | 18 |
| **Operations total** | **31 of 49** |
| …of which carry caveat 2 | 13 |
| Types | 161 of 385 |
| Fields on types | 2 |
| Enum values | 2 |

### Experimental operations (31)

| Operation | Kind | Returns | Section | Inline caveat 2? |
|---|---|---|---|---|
| `tag` | Query | `Tag` | Tags | **yes** |
| `tagsV2` | Query | `TagsConnection!` | Tags | **yes** |
| `createTag` | Mutation | `CreateTagPayload!` | Tags | **yes** |
| `deleteTag` | Mutation | `DeleteTagPayload!` | Tags | **yes** |
| `updateTag` | Mutation | `UpdateTagPayload!` | Tags | **yes** |
| `collaborationNotes` | Query | `CollaborationNotesConnection!` | Posts | no |
| `instagramAudio` | Query | `InstagramAudioPayload!` | Posts | no |
| `instagramAudioCatalog` | Query | `InstagramAudioCatalogPayload!` | Posts | no |
| `searchInstagramAudio` | Query | `SearchInstagramAudioPayload!` | Posts | no |
| `searchInstagramAudioCatalog` | Query | `InstagramAudioCatalogPayload!` | Posts | no |
| `trendingInstagramAudio` | Query | `SearchInstagramAudioPayload!` | Posts | no |
| `addPostToContentItem` | Mutation | `AddPostToContentItemPayload!` | Posts | no |
| `createCollaborationNote` | Mutation | `CreateCollaborationNotePayload!` | Posts | no |
| `deleteCollaborationNote` | Mutation | `DeleteCollaborationNotePayload!` | Posts | no |
| `movePostInQueue` | Mutation | `MovePostInQueuePayload!` | Posts | no |
| `promoteContentItemDraftToPosts` | Mutation | `PromoteContentItemDraftToPostsPayload!` | Posts | **yes** |
| `removePostFromContentItem` | Mutation | `RemovePostFromContentItemPayload!` | Posts | no |
| `updateCollaborationNote` | Mutation | `UpdateCollaborationNotePayload!` | Posts | no |
| `updateContentItem` | Mutation | `UpdateContentItemPayload!` | Posts | **yes** |
| `updateContentItemDraft` | Mutation | `UpdateContentItemDraftPayload!` | Posts | **yes** |
| `updateSnippet` | Mutation | `UpdateSnippetPayload!` | Posts | no |
| `configuration` | Query | `Configuration!` | Other | no |
| `contentItem` | Query | `ContentItem!` | Other | **yes** |
| `contentItems` | Query | `ContentItemsConnection!` | Other | **yes** |
| `selectableTeamMembers` | Query | `SelectableTeamMembersConnection!` | Other | no |
| `snippets` | Query | `SnippetsConnection!` | Other | no |
| `createContentItem` | Mutation | `CreateContentItemPayload!` | Other | **yes** |
| `createContentItemDraft` | Mutation | `CreateContentItemDraftPayload!` | Other | **yes** |
| `createSnippet` | Mutation | `CreateSnippetPayload!` | Other | no |
| `deleteContentItem` | Mutation | `DeleteContentItemPayload!` | Other | **yes** |
| `deleteSnippet` | Mutation | `DeleteSnippetPayload!` | Other | no |

The sidebar additionally tags 15 guide and example pages as `Experimental` — `Content Items`,
`Notes`, `Team Members` and `Tags` guides, plus their create/update/delete examples.

### Experimental types (161)

Grouped by section, since a type's section determines where it is documented above.

- **Channels (30)**: `ChannelConfiguration`, `ChannelRefreshRequired`, `ContentConfiguration`, `EngagementSupportedReaction`, `EngagementTypeConfiguration`, `FeatureAuthorizationStatus`, `ForcedSyncConfiguration`, `ForcedSyncRateLimit`, `GoogleBusinessEngagementMetadata`, `IconVisual`, `ImageVisual`, `MediaConfiguration`, `OptInConfiguration`, `PostChannelNotFoundError`, `ReactionsConfiguration`, `ReplyingConfiguration`, `SyncDataConfiguration`, `ValidationRule`, `EngagementMetadata`, `ReactionVisual`, `AiFeature`, `AuthorizationStatus`, `ConfigurationContentType`, `ContentProperty`, `EngagementType`, `Feature`, `MediaFormat`, `ReactionIcon`, `ReactionType`, `SyncDataMechanism`
- **Tags (8)**: `TagsConnection`, `TagActionSuccess`, `TagEdge`, `TagByIdInput`, `TagsFiltersInput`, `TagsInput`, `TagToCreateInput`, `TagToUpdateInput`
- **Posts (75)**: `CollaborationNotesConnection`, `ContentItem`, `AddPostToContentItemPayload`, `CreateCollaborationNotePayload`, `CreateTagPayload`, `DeleteCollaborationNotePayload`, `DeleteTagPayload`, `InstagramAudioCatalogPayload`, `InstagramAudioPayload`, `MovePostInQueuePayload`, `PromoteContentItemDraftToPostsPayload`, `RemovePostFromContentItemPayload`, `SearchInstagramAudioPayload`, `UpdateCollaborationNotePayload`, `UpdateContentItemDraftPayload`, `UpdateContentItemPayload`, `UpdateSnippetPayload`, `UpdateTagPayload`, `AddPostToContentItemSuccess`, `CollaborationNote`, `CollaborationNoteEdge`, `CollaborationNoteThreadClosedError`, `ContentItemStateError`, `CreateCollaborationNoteSuccess`, `DeleteCollaborationNoteSuccess`, `DeleteTagActionSuccess`, `DraftContent`, `InstagramAudio`, `InstagramAudioCatalogSuccess`, `InstagramAudioSuccess`, `PostContent`, `PostInvalidInputError`, `PostLimitReachedError`, `PostNotDeletableError`, `PromoteContentItemDraftToPostsFailure`, `PromoteContentItemDraftToPostsSuccess`, `RemovePostFromContentItemSuccess`, `SearchInstagramAudioSuccess`, `Snippet`, `UpdateCollaborationNoteSuccess`, `UpdateContentItemDraftFailure`, `UpdateContentItemDraftSuccess`, `UpdateContentItemFailure`, `UpdateContentItemSuccess`, `UpdateSnippetSuccess`, `ContentItemBody`, `PromoteContentItemDraftToPostsError`, `UpdateContentItemDraftError`, `AddPostToContentItemInput`, `AnnotationInput`, `CollaborationNotesInput`, `CollaborationNoteSubjectInput`, `CreateCollaborationNoteInput`, `CreateTagInput`, `DeleteCollaborationNoteInput`, `DeleteTagInput`, `DraftContentInput`, `InstagramAudioCatalogInput`, `InstagramAudioInput`, `MovePostInQueueInput`, `PromoteContentItemDraftToPostsInput`, `RemovePostFromContentItemInput`, `SearchInstagramAudioCatalogInput`, `SearchInstagramAudioInput`, `TrendingInstagramAudioInput`, `UpdateCollaborationNoteInput`, `UpdateContentItemDraftInput`, `UpdateContentItemInput`, `UpdateSnippetInput`, `UpdateTagInput`, `ContentItemAction`, `InstagramAudioType`, `QueuePosition`, `ContentItemId`, `DraftContentId`
- **Other (48)**: `Configuration`, `ContentItemsConnection`, `SelectableTeamMembersConnection`, `SnippetsConnection`, `CreateContentItemDraftPayload`, `CreateContentItemPayload`, `CreateSnippetPayload`, `DeleteContentItemPayload`, `DeleteSnippetPayload`, `ContentItemEdge`, `CountRule`, `CreateContentItemDraftFailure`, `CreateContentItemDraftSuccess`, `CreateContentItemFailure`, `CreateContentItemSuccess`, `CreateContentItemVariantInvalidInputError`, `CreateContentItemVariantLimitReachedError`, `CreateContentItemVariantNotFoundError`, `CreateSnippetSuccess`, `DeleteContentItemFailure`, `DeleteSnippetSuccess`, `DurationRule`, `ExclusiveRule`, `FileSizeRule`, `FormatRule`, `LengthRule`, `RequiresRule`, `SelectableTeamMember`, `SelectableTeamMemberEdge`, `ServiceConfiguration`, `SnippetEdge`, `CreateContentItemError`, `ConfigurationInput`, `ContentItemInput`, `ContentItemsFilter`, `ContentItemsInput`, `ContentItemsSortInput`, `ContentItemsTargetDateFilter`, `CreateContentItemDraftInput`, `CreateContentItemInput`, `CreateSnippetInput`, `DeleteContentItemInput`, `DeleteSnippetInput`, `SelectableTeamMembersInput`, `SnippetsInput`, `TeamMemberSelectionScopeInput`, `ContentItemSortableKey`, `ContentItemStatus`

### Experimental fields (2)

| Type | Field |
|---|---|
| `Post` | `contentItemId` |
| `PostsFiltersInput` | `postTypes` |

### Experimental enum values (2)

| Enum | Value |
|---|---|
| `PostMetricType` | `freeSubscriptions` |
| `PostMetricType` | `paidSubscriptions` |

Note: the two experimental values render the badge inline inside the value name (the page's
`enum-value-name` span contains the text `⚠️ Experimental`), so they are shown cleaned as
`freeSubscriptions` and `paidSubscriptions`. No other enum value on the page is marked
experimental.

---

## Gaps

Everything below is missing from this dossier because it is missing from, or unreadable on, the
source page — not because it was skipped. Each item states what is absent and how that was
established.

### 1. Required scope per operation — absent from the page

The page states no required scope for any query or mutation. Searched every text node and every
element class for `scope`: 43 text nodes mention it, none is an operation-level scope
declaration. The `## Scopes` table above is therefore assembled from the Authentication guide,
which gives scope *names* and grants but does **not** map them to individual operations. The
per-operation mapping is a genuine unknown for a production build; it may be enforced server-side
without being documented.

### 2. Interface membership is reconstructed, not listed

No interface panel has an "Implemented by" or "Possible Types" section — the literal string
`Implemented by` occurs 0 times on the page. Membership is therefore rebuilt as a reverse index
of the `Implements:` lines that 49 object types publish, and those lists appear under each
interface above. Two limits remain:

1. An object type that implements an interface *without* a rendered `Implements:` line would be
   invisible to this method, and I cannot rule that out from the page.
2. No interface on the page declares that it implements another interface, so interface
   inheritance is undocumented.

Unions are unaffected: all 36 publish their possible types directly.

### 3. Per-operation examples not reproduced

Each operation card embeds an `Example Response` JSON block. These were deliberately not copied,
because they are illustrative snippets (`"..."` placeholders) rather than normative schema. If
an example is needed, it is on the page under the operation's card.

### 4. Enum values and fields without descriptions

182 of 281 enum values have no description on the page (for example every value of `ChannelType`),
and 16 type fields have none. Those rows have an empty Notes column. This is the page's own
omission, not a parsing artifact — the markup contains an empty `enum-value-desc` element.

### 5. Malformed / inconsistent material on the page

- **Card badges disagree with detail-panel badges.** In the section grids, 45 types are labelled
  `OUTPUT` and the remaining 167 `TYPE`; only the per-type detail panel distinguishes `TYPE`,
  `INPUT`, `ENUM`, `UNION`, `INTERFACE` and `SCALAR`. A union or an interface therefore shows as
  a flat `TYPE` in the grid. This file uses the detail-panel badge as the authoritative kind.
- **`MemberConnection` is not a Relay connection.** It lives in `Organizations` but carries only
  `totalCount` — no `edges` and no `pageInfo`. Recorded as-is rather than assumed to be a
  connection because of its name.
- **Missing descriptions are rendered as text.** Where the schema has no description, the page
  prints the literal string `No description provided.`. That is a placeholder, not documentation;
  those rows show an empty Notes cell here.
- **The page's two renderings disagree on defaults.** The rendered HTML field panels never show a
  default value, but the page's embedded markdown export (the `data-markdown` attribute behind
  its copy-as-Markdown button) annotates six input fields with `(default: …)`. Those six are
  recorded above and each was verified against a real field. I did not try to reconcile the two
  renderings any further.

### 6. Sections not fully read

**None.** The page was downloaded as complete HTML (2,120,461 bytes) and parsed directly, so the
`web_fetch` truncation did not limit coverage. All 385 types resolved to a detail panel and all
385 type cards resolved to a type; no type appears in two sections. Counts reconcile exactly:
169 object types + 107 input types + 49 enums + 36 unions + 7 interfaces + 17 scalars = 385;
24 queries + 25 mutations + 1 directive = 50 operations.

`Directives` is an eighth section not named in the sidebar's seven-item list and not mentioned in
the task brief; it contains the single `@oneOf` directive and is documented above.

### 7. Not read at all

The guides and examples linked from the navigation (`guides/*`, `examples/*`) were not extracted,
apart from the Authentication guide's scope table cited above. They may define behavioural
semantics — rate limits, character limits, error handling — that the schema reference itself does
not carry.
