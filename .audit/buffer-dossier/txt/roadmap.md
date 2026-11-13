# SOURCE: roadmap
TITLE: API Roadmap
CONTAINER: main .content

## API Roadmap

We're exploring new API features and would love your input. Share your suggestions to help shape what we build next.

Last updated: November 12, 2026

### Exploring

#### Image assets for API

it’s a real blocker that any image to attach thorugh the API must already be hosted online somewhere. It would be ideal if the API had an option to upload an image asset, whish of course when could be purged after post was created.

#### Community API

Feature: Extending the current Buffer API with Community endpoints ⭐️ Goal: allow users to automate comment replies Use case: users can use AI agents in automation tools like Zapier/n8n to automatically respond to comments on their posts. Why: reasonable next step to allow further automation capabilities Future: this could tie nicely to analytics where we can analyze what comments people are posting

#### can you create a claude code skill?

I use Claude Code and it’s taking it a long time to try and understand the new Buffer API. If you created a skill for some of the most common actions then I could be more efficient.

#### Copy media to Buffer storage after post creation

After successful createPost, please ingest/copy media to Buffer-hosted storage so external source URLs can be safely deleted. Currently, deleting source files too early may break media in scheduled posts. This makes external storage management complex and fragile.

#### Binary file upload (FILE_UPLOAD) support for TikTok in MCP API

Hi! Love what you're building with the API - really impressive work so far. Currently, the MCP API only supports URL-based video transfer (PULL_FROM_URL) for TikTok posts. This requires the hosting domain to be verified in TikTok's Developer Dashboard, which creates friction for users hosting videos on third-party services. Adding support for binary file upload (FILE_UPLOAD method from TikTok's Content Posting API) would eliminate the domain verification dependency entirely and allow users to pass video files directly - making TikTok publishing more reliable and flexible.

#### Support video media in createIdea (Public API)

Please add full video support for createIdea. Text and image ideas work, but video ideas fail with: "Video uploads are not supported via the public API. Please use image, gif, or document types." For automation workflows, we need idea + video + thumbnail support via API.

#### Need more analytics capabilities inside of MCP

Hi everyone, I just spent some time in the new analytics dashboard, and my first thought was: I want this data in my own workflow. My LinkedIn ops runs on AI agents with a set of skills, and Buffer is already its scheduling backbone: the agents schedule my posts over the MCP server, up to 14 in a single week, with images and custom timing (thx for that amazing opportunity!). So I tried to make the analytics half work the same way: an agent pulls last week's posts and their metrics over MCP, compares them with previous weeks, and writes my weekly performance review. That review currently...

#### API permissions / scopes

It’d be great to have API permissions or scopes, so that we can create a key with limited powers. Context: We’d like to draft a post or create an idea automatically via GitHub workflow when we merge a community-created pull request. However, because flows may be hijacked (exposing the API key publicly) we need to be sure that the API key cannot be used to directly publish content.

#### Expose channel groups in Zapier

Would be amazing to have channel groups exposed in Zapier to help minimize task usage.

#### Link Shortening

The previous API included a shorten option to enable/disable link shortening. It’d be nice to have feature parity on this new API with a similar flag/functionality.

#### Expose Organization Entitlements via the API

On the Organization type, include entitlements e.g. features/plans the organization has access to. This would allow API consumers to read these entitlements and show/hide functionality accordingly.

### Planned

### In Progress

### Beta

#### Query "Ideas"

Currently on the GraphQL API there is no Query Idea entry point. It would be great to treat Ideas as a source of truth for managing the process of pulling ideas as the “seed” for drafting a Post. Currently this is not possible without the Query node. Any thoughts? Were there reasons this was left off the api or is this something still in the decision phase during this beta? I would be really great to have.

### Released

#### API for Post Analytics

Hi, We are a small company that would like to use your API in order to fetch data from out social media accounts and have a realtime report of how our posts are doing. We already have all the frontend ready, missing the API for this in order to populate it. Is this something that you may offer by any change? Thanks, Flavius

#### API integration with n8n

An API integration directly with n8n with the possibility to post contents would be the best feature !

#### Buffer MCP - API

It would be great if buffer had an MCP (Model Context Protocol) server where LLM’s could use it to add things to the calendar or use Buffer as a service. I’ve started an AI company and my proof of concept while trying to raise capital is an AI-native consulting company. It would be great if i could add the buffer MCP and use the tools either through my application I’m building, and/or Claude desktop. There are so many people who would benefit from this. Check out Buildship.com and their MCP builder Buildship.tools as well. You could literally build this in a little no time if the api...

#### TikTok support for our API

#### Document LinkedIn character limit and Unicode handling in Buffer docs

Buffer enforces a 1,248-character limit for LinkedIn posts (based on tests), but this isn't documented anywhere in Buffer's help center or API docs. Users only discover it when a post fails to schedule. This is especially confusing because: LinkedIn's own limit is 3,000 characters Buffer's limit is measured in UTF-16 characters, not visible characters Unicode bold/italic characters (U+1D400–U+1D7FF, commonly used for LinkedIn formatting) count as 2 characters each, so the effective visible character limit is significantly lower than 1,248 Request: Add a documentation page or help article...

#### Add TikTok AI-Generated setting

Please add support for TikTok’s native content-disclosure settings when scheduling or publishing TikTok videos through Buffer. Specifically, creators need the ability to enable: “AI-generated content” for videos containing realistic AI-generated or significantly AI-edited visuals, voices, people, or scenes. TikTok requires these disclosures for applicable posts, but Buffer’s current publishing workflow does not appear to expose the corresponding settings. This creates a compliance gap for businesses that rely on Buffer for automated TikTok publishing. A post can be scheduled successfully...

#### Pinterest post metadata URL field is ignored when creating posts via API

When creating a Pinterest post via the GraphQL API, the url field in PinterestPostMetadataInput is accepted but not persisted. The destination URL for the pin is silently dropped, meaning pins created via the API have no click-through link.

#### Instagram firstComment field not persisted when creating posts via API

When creating Instagram posts via the Buffer API with the firstComment field in the metadata, the value is silently ignored and not persisted. This works correctly for Facebook and LinkedIn, but Instagram firstComment returns null and is not saved. Expected: firstComment should be persisted when creating Instagram posts via API, and the response should return the saved value.

#### Duplicate post detection blocks new post creation via API after original drafts deleted

Buffer’s duplicate post detection continues to block new post creation via API even after the original drafts that triggered the detection have been deleted. This prevents users from creating posts with the same content after cleaning up drafts.

#### Cloudflare restrictions

It would be great if I could get my API to work which is on a VPS and currently hitting Cloudflare restrictions.

#### Support for addToQueue as Share Mode

#### Expose Basic Insights Through the New Graph API

It would be great to have Graph API access to the new Insights section. In particular, being able to retrieve follower metrics and related data would be very useful. Even access to the latest available insights would be appreciated.

#### I found a bug in the StartPagePostMetadataInput.link

Hello, Team I’m using the GraphQL API createPost mutation for a Start Page channel. The schema exposes: StartPagePostMetadataInput.link and accepts the mutation without validation errors. However, the link is never persisted and always returns null in the resulting post metadata. I tested: - valid HTTPS URLs - GraphQL variables - direct inline values - link assets - metadata.startPage.link The post is created successfully, but metadata.link is always null. Could you confirm whether: 1. StartPagePostMetadataInput.link is currently supported in createPost 2. another field/mechanism is...

#### When creating a post using the API, you also need to set tags

I would like to include tags when creating posts using the Buffer API, but it seems that such an interface does not currently exist in the API. It would be very helpful if this could be added in the future. Being able to set tags along with the posts would make it much easier to analyze posts created via the API.

#### scheduling_type not persisted in MongoDB due to missing Mongoose schema field

scheduling_type is defined on the BaseUpdate TypeScript interface but is not declared in the Mongoose schema. Due to Mongoose strict mode, the field is silently stripped on save, causing the GraphQL API to always return schedulingType: null.

#### Instagram Reel update_type inconsistency: 'reel' vs 'reels' mismatch between GraphQL API and legacy code

There’s an inconsistency between how the GraphQL API stores Instagram Reel posts and how legacy code reads them. New posts created via GraphQL API have the post_type as “reel” whereas posts created natively see it stored as “reels.” This causes the reel radio button to not be selected when editing API-created posts.
