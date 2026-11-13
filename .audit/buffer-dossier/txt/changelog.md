# SOURCE: changelog
TITLE: API Changelog
CONTAINER: main .content

## API Changelog

A running log of additions, changes, and deprecations to the Buffer GraphQL API

### November 12, 2026

### Changed

- ChannelAction.deleteDrafts <types/ChannelAction.html>
Description for enum value 'ChannelAction.deleteDrafts' changed from 'Delete every draft of the channel, from every member.' to 'Delete every draft of the channel, from every member. Drafts awaiting approval
stay.'

### November 12, 2026

### Added

- ChannelAction.cleanQueue <types/ChannelAction.html>
Enum value 'cleanQueue' was added to enum 'ChannelAction'

- ChannelAction.cleanQueue <types/ChannelAction.html>
Description 'Delete every failed post of the channel, from every member.' was added to enum value 'ChannelAction.cleanQueue'

- ChannelAction.deleteDrafts <types/ChannelAction.html>
Enum value 'deleteDrafts' was added to enum 'ChannelAction'

- ChannelAction.deleteDrafts <types/ChannelAction.html>
Description 'Delete every draft of the channel, from every member.' was added to enum value 'ChannelAction.deleteDrafts'

- ChannelAction.emptyQueue <types/ChannelAction.html>
Enum value 'emptyQueue' was added to enum 'ChannelAction'

- ChannelAction.emptyQueue <types/ChannelAction.html>
Description 'Delete every queued and failed post of the channel, from every member.' was added to enum value 'ChannelAction.emptyQueue'

- ChannelAction.shuffleQueue <types/ChannelAction.html>
Enum value 'shuffleQueue' was added to enum 'ChannelAction'

- ChannelAction.shuffleQueue <types/ChannelAction.html>
Description 'Shuffle the order of the channel\'s queued posts.' was added to enum value 'ChannelAction.shuffleQueue'

### November 11, 2026

### Added

- OptInConfiguration <types/OptInConfiguration.html> ⚠️ Experimental
Type 'OptInConfiguration' was added

- OptInConfiguration.isEnabled <types/OptInConfiguration.html>
Field 'isEnabled' was added to object type 'OptInConfiguration'

- EngagementTypeConfiguration.optIn <types/EngagementTypeConfiguration.html>
Field 'optIn' was added to object type 'EngagementTypeConfiguration'

### November 9, 2026

### Deprecated

- Post.notes.@deprecated <types/Post.html>
Field 'Post.notes' is deprecated

- Post.notes.@deprecated <types/Post.html>
Directive 'deprecated' was added to field 'Post.notes'

- Post.notes.@deprecated.reason <types/Post.html>
Argument 'reason' was added to '@deprecated'

### November 4, 2026

### Added

- TeamMemberSelectionScopeInput <types/TeamMemberSelectionScopeInput.html> ⚠️ Experimental
Type 'TeamMemberSelectionScopeInput' was added

- TeamMemberSelectionScopeInput.channelId <types/TeamMemberSelectionScopeInput.html>
Input field 'channelId' of type 'ChannelId' was added to input object type 'TeamMemberSelectionScopeInput'

- TeamMemberSelectionScopeInput.organizationId <types/TeamMemberSelectionScopeInput.html>
Input field 'organizationId' of type 'OrganizationId' was added to input object type 'TeamMemberSelectionScopeInput'

- TeamMemberSelectionScopeInput.@oneOf <types/TeamMemberSelectionScopeInput.html>
Directive 'oneOf' was added to input object 'TeamMemberSelectionScopeInput'

- SelectableTeamMembersInput <types/SelectableTeamMembersInput.html> ⚠️ Experimental
Type 'SelectableTeamMembersInput' was added

- SelectableTeamMembersInput.scope <types/SelectableTeamMembersInput.html>
Input field 'scope' of type 'TeamMemberSelectionScopeInput!' was added to input object type 'SelectableTeamMembersInput'

- SelectableTeamMembersInput.search <types/SelectableTeamMembersInput.html>
Input field 'search' of type 'String' was added to input object type 'SelectableTeamMembersInput'

- SelectableTeamMember <types/SelectableTeamMember.html> ⚠️ Experimental
Type 'SelectableTeamMember' was added

- SelectableTeamMember.id <types/SelectableTeamMember.html>
Field 'id' was added to object type 'SelectableTeamMember'

- SelectableTeamMember.avatar <types/SelectableTeamMember.html>
Field 'avatar' was added to object type 'SelectableTeamMember'

- SelectableTeamMember.email <types/SelectableTeamMember.html>
Field 'email' was added to object type 'SelectableTeamMember'

- SelectableTeamMember.isLocked <types/SelectableTeamMember.html>
Field 'isLocked' was added to object type 'SelectableTeamMember'

- SelectableTeamMember.name <types/SelectableTeamMember.html>
Field 'name' was added to object type 'SelectableTeamMember'

- SelectableTeamMember.urn <types/SelectableTeamMember.html>
Field 'urn' was added to object type 'SelectableTeamMember'

- SelectableTeamMemberEdge <types/SelectableTeamMemberEdge.html> ⚠️ Experimental
Type 'SelectableTeamMemberEdge' was added

- SelectableTeamMemberEdge.cursor <types/SelectableTeamMemberEdge.html>
Field 'cursor' was added to object type 'SelectableTeamMemberEdge'

- SelectableTeamMemberEdge.node <types/SelectableTeamMemberEdge.html>
Field 'node' was added to object type 'SelectableTeamMemberEdge'

- SelectableTeamMembersConnection <types/SelectableTeamMembersConnection.html> ⚠️ Experimental
Type 'SelectableTeamMembersConnection' was added

- SelectableTeamMembersConnection.edges <types/SelectableTeamMembersConnection.html>
Field 'edges' was added to object type 'SelectableTeamMembersConnection'

- SelectableTeamMembersConnection.pageInfo <types/SelectableTeamMembersConnection.html>
Field 'pageInfo' was added to object type 'SelectableTeamMembersConnection'

- Query.selectableTeamMembers <reference.html#field-selectableTeamMembers> ⚠️ Experimental
Field 'selectableTeamMembers' was added to object type 'Query'

- Query.selectableTeamMembers.after <reference.html#field-selectableTeamMembers> ⚠️ Experimental
Argument 'after: String' added to field 'Query.selectableTeamMembers'

- Query.selectableTeamMembers.first <reference.html#field-selectableTeamMembers> ⚠️ Experimental
Argument 'first: Int' added to field 'Query.selectableTeamMembers'

- Query.selectableTeamMembers.input <reference.html#field-selectableTeamMembers> ⚠️ Experimental
Argument 'input: SelectableTeamMembersInput!' added to field 'Query.selectableTeamMembers'

### November 3, 2026

### Added

- AnnotationInput <types/AnnotationInput.html> ⚠️ Experimental
Type 'AnnotationInput' was added

- AnnotationInput.content <types/AnnotationInput.html>
Input field 'content' of type 'String!' was added to input object type 'AnnotationInput'

- AnnotationInput.displayValue <types/AnnotationInput.html>
Input field 'displayValue' of type 'String' was added to input object type 'AnnotationInput'

- AnnotationInput.indices <types/AnnotationInput.html>
Input field 'indices' of type '[Int!]!' was added to input object type 'AnnotationInput'

- AnnotationInput.serviceEntityId <types/AnnotationInput.html>
Input field 'serviceEntityId' of type 'String' was added to input object type 'AnnotationInput'

- AnnotationInput.text <types/AnnotationInput.html>
Input field 'text' of type 'String!' was added to input object type 'AnnotationInput'

- AnnotationInput.type <types/AnnotationInput.html>
Input field 'type' of type 'AnnotationType!' was added to input object type 'AnnotationInput'

- AnnotationInput.url <types/AnnotationInput.html>
Input field 'url' of type 'String' was added to input object type 'AnnotationInput'

- CollaborationNote <types/CollaborationNote.html> ⚠️ Experimental
Type 'CollaborationNote' was added

- CollaborationNote.id <types/CollaborationNote.html>
Field 'id' was added to object type 'CollaborationNote'

- CollaborationNote.allowedActions <types/CollaborationNote.html>
Field 'allowedActions' was added to object type 'CollaborationNote'

- CollaborationNote.annotations <types/CollaborationNote.html>
Field 'annotations' was added to object type 'CollaborationNote'

- CollaborationNote.author <types/CollaborationNote.html>
Field 'author' was added to object type 'CollaborationNote'

- CollaborationNote.authorId <types/CollaborationNote.html>
Field 'authorId' was added to object type 'CollaborationNote'

- CollaborationNote.text <types/CollaborationNote.html>
Field 'text' was added to object type 'CollaborationNote'

- CollaborationNote.createdAt <types/CollaborationNote.html>
Field 'createdAt' was added to object type 'CollaborationNote'

- CollaborationNote.updatedAt <types/CollaborationNote.html>
Field 'updatedAt' was added to object type 'CollaborationNote'

- CollaborationNoteSubjectInput <types/CollaborationNoteSubjectInput.html> ⚠️ Experimental
Type 'CollaborationNoteSubjectInput' was added

- CollaborationNoteSubjectInput.contentItemId <types/CollaborationNoteSubjectInput.html>
Input field 'contentItemId' of type 'ContentItemId' was added to input object type 'CollaborationNoteSubjectInput'

- CollaborationNoteSubjectInput.postId <types/CollaborationNoteSubjectInput.html>
Input field 'postId' of type 'PostId' was added to input object type 'CollaborationNoteSubjectInput'

- CollaborationNoteSubjectInput.@oneOf <types/CollaborationNoteSubjectInput.html>
Directive 'oneOf' was added to input object 'CollaborationNoteSubjectInput'

- CreateCollaborationNoteInput <types/CreateCollaborationNoteInput.html> ⚠️ Experimental
Type 'CreateCollaborationNoteInput' was added

- CreateCollaborationNoteInput.annotations <types/CreateCollaborationNoteInput.html>
Input field 'annotations' of type '[AnnotationInput!]' was added to input object type 'CreateCollaborationNoteInput'

- CreateCollaborationNoteInput.subject <types/CreateCollaborationNoteInput.html>
Input field 'subject' of type 'CollaborationNoteSubjectInput!' was added to input object type 'CreateCollaborationNoteInput'

- CreateCollaborationNoteInput.text <types/CreateCollaborationNoteInput.html>
Input field 'text' of type 'String!' was added to input object type 'CreateCollaborationNoteInput'

- UpdateCollaborationNoteInput <types/UpdateCollaborationNoteInput.html> ⚠️ Experimental
Type 'UpdateCollaborationNoteInput' was added

- UpdateCollaborationNoteInput.annotations <types/UpdateCollaborationNoteInput.html>
Input field 'annotations' of type '[AnnotationInput!]' was added to input object type 'UpdateCollaborationNoteInput'

- UpdateCollaborationNoteInput.noteId <types/UpdateCollaborationNoteInput.html>
Input field 'noteId' of type 'NoteId!' was added to input object type 'UpdateCollaborationNoteInput'

- UpdateCollaborationNoteInput.text <types/UpdateCollaborationNoteInput.html>
Input field 'text' of type 'String!' was added to input object type 'UpdateCollaborationNoteInput'

- DeleteCollaborationNoteInput <types/DeleteCollaborationNoteInput.html> ⚠️ Experimental
Type 'DeleteCollaborationNoteInput' was added

- DeleteCollaborationNoteInput.noteId <types/DeleteCollaborationNoteInput.html>
Input field 'noteId' of type 'NoteId!' was added to input object type 'DeleteCollaborationNoteInput'

- CreateCollaborationNoteSuccess <types/CreateCollaborationNoteSuccess.html> ⚠️ Experimental
Type 'CreateCollaborationNoteSuccess' was added

- CreateCollaborationNoteSuccess.edge <types/CreateCollaborationNoteSuccess.html>
Field 'edge' was added to object type 'CreateCollaborationNoteSuccess'

- UpdateCollaborationNoteSuccess <types/UpdateCollaborationNoteSuccess.html> ⚠️ Experimental
Type 'UpdateCollaborationNoteSuccess' was added

- UpdateCollaborationNoteSuccess.note <types/UpdateCollaborationNoteSuccess.html>
Field 'note' was added to object type 'UpdateCollaborationNoteSuccess'

- DeleteCollaborationNoteSuccess <types/DeleteCollaborationNoteSuccess.html> ⚠️ Experimental
Type 'DeleteCollaborationNoteSuccess' was added

- DeleteCollaborationNoteSuccess.noteId <types/DeleteCollaborationNoteSuccess.html>
Field 'noteId' was added to object type 'DeleteCollaborationNoteSuccess'

- CollaborationNoteThreadClosedError <types/CollaborationNoteThreadClosedError.html> ⚠️ Experimental
Type 'CollaborationNoteThreadClosedError' was added

- CollaborationNoteThreadClosedError <types/CollaborationNoteThreadClosedError.html> ⚠️ Experimental
'CollaborationNoteThreadClosedError' object implements 'MutationError' interface

- CollaborationNoteThreadClosedError.message <types/CollaborationNoteThreadClosedError.html>
Field 'message' was added to object type 'CollaborationNoteThreadClosedError'

- CreateCollaborationNotePayload <types/CreateCollaborationNotePayload.html> ⚠️ Experimental
Type 'CreateCollaborationNotePayload' was added

- CreateCollaborationNotePayload <types/CreateCollaborationNotePayload.html> ⚠️ Experimental
Member 'CreateCollaborationNoteSuccess' was added to Union type 'CreateCollaborationNotePayload'

- CreateCollaborationNotePayload <types/CreateCollaborationNotePayload.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'CreateCollaborationNotePayload'

- CreateCollaborationNotePayload <types/CreateCollaborationNotePayload.html> ⚠️ Experimental
Member 'LimitReachedError' was added to Union type 'CreateCollaborationNotePayload'

- CreateCollaborationNotePayload <types/CreateCollaborationNotePayload.html> ⚠️ Experimental
Member 'CollaborationNoteThreadClosedError' was added to Union type 'CreateCollaborationNotePayload'

- UpdateCollaborationNotePayload <types/UpdateCollaborationNotePayload.html> ⚠️ Experimental
Type 'UpdateCollaborationNotePayload' was added

- UpdateCollaborationNotePayload <types/UpdateCollaborationNotePayload.html> ⚠️ Experimental
Member 'UpdateCollaborationNoteSuccess' was added to Union type 'UpdateCollaborationNotePayload'

- UpdateCollaborationNotePayload <types/UpdateCollaborationNotePayload.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'UpdateCollaborationNotePayload'

- DeleteCollaborationNotePayload <types/DeleteCollaborationNotePayload.html> ⚠️ Experimental
Type 'DeleteCollaborationNotePayload' was added

- DeleteCollaborationNotePayload <types/DeleteCollaborationNotePayload.html> ⚠️ Experimental
Member 'DeleteCollaborationNoteSuccess' was added to Union type 'DeleteCollaborationNotePayload'

- DeleteCollaborationNotePayload <types/DeleteCollaborationNotePayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'DeleteCollaborationNotePayload'

- CollaborationNotesInput <types/CollaborationNotesInput.html> ⚠️ Experimental
Type 'CollaborationNotesInput' was added

- CollaborationNotesInput.subject <types/CollaborationNotesInput.html>
Input field 'subject' of type 'CollaborationNoteSubjectInput!' was added to input object type 'CollaborationNotesInput'

- CollaborationNotesConnection <types/CollaborationNotesConnection.html> ⚠️ Experimental
Type 'CollaborationNotesConnection' was added

- CollaborationNotesConnection.edges <types/CollaborationNotesConnection.html>
Field 'edges' was added to object type 'CollaborationNotesConnection'

- CollaborationNotesConnection.pageInfo <types/CollaborationNotesConnection.html>
Field 'pageInfo' was added to object type 'CollaborationNotesConnection'

- CollaborationNoteEdge <types/CollaborationNoteEdge.html> ⚠️ Experimental
Type 'CollaborationNoteEdge' was added

- CollaborationNoteEdge.cursor <types/CollaborationNoteEdge.html>
Field 'cursor' was added to object type 'CollaborationNoteEdge'

- CollaborationNoteEdge.node <types/CollaborationNoteEdge.html>
Field 'node' was added to object type 'CollaborationNoteEdge'

- Query.collaborationNotes <reference.html#field-collaborationNotes> ⚠️ Experimental
Field 'collaborationNotes' was added to object type 'Query'

- Query.collaborationNotes.after <reference.html#field-collaborationNotes> ⚠️ Experimental
Argument 'after: String' added to field 'Query.collaborationNotes'

- Query.collaborationNotes.first <reference.html#field-collaborationNotes> ⚠️ Experimental
Argument 'first: Int' added to field 'Query.collaborationNotes'

- Query.collaborationNotes.input <reference.html#field-collaborationNotes> ⚠️ Experimental
Argument 'input: CollaborationNotesInput!' added to field 'Query.collaborationNotes'

- Mutation.createCollaborationNote <reference.html#field-createCollaborationNote> ⚠️ Experimental
Field 'createCollaborationNote' was added to object type 'Mutation'

- Mutation.createCollaborationNote.input <reference.html#field-createCollaborationNote> ⚠️ Experimental
Argument 'input: CreateCollaborationNoteInput!' added to field 'Mutation.createCollaborationNote'

- Mutation.deleteCollaborationNote <reference.html#field-deleteCollaborationNote> ⚠️ Experimental
Field 'deleteCollaborationNote' was added to object type 'Mutation'

- Mutation.deleteCollaborationNote.input <reference.html#field-deleteCollaborationNote> ⚠️ Experimental
Argument 'input: DeleteCollaborationNoteInput!' added to field 'Mutation.deleteCollaborationNote'

- Mutation.updateCollaborationNote <reference.html#field-updateCollaborationNote> ⚠️ Experimental
Field 'updateCollaborationNote' was added to object type 'Mutation'

- Mutation.updateCollaborationNote.input <reference.html#field-updateCollaborationNote> ⚠️ Experimental
Argument 'input: UpdateCollaborationNoteInput!' added to field 'Mutation.updateCollaborationNote'

- Annotation.displayValue <types/Annotation.html>
Field 'displayValue' was added to object type 'Annotation'

- Annotation.serviceEntityId <types/Annotation.html>
Field 'serviceEntityId' was added to object type 'Annotation'

### October 22, 2026

### Added

- ReactionsConfiguration.supportsAnyEmoji <types/ReactionsConfiguration.html>
Field 'supportsAnyEmoji' was added to object type 'ReactionsConfiguration'

- ReplyingConfiguration.supportsReplyTo <types/ReplyingConfiguration.html>
Field 'supportsReplyTo' was added to object type 'ReplyingConfiguration'

### Changed

- ReactionsConfiguration <types/ReactionsConfiguration.html> ⚠️ Experimental
Description 'Reactions configuration. `restingIcon` is always populated; `supportedReactions`
empty = reacting via Buffer isn\'t supported, one = single-button liking, multiple
= a reaction set.' on type 'ReactionsConfiguration' has changed to 'Reactions configuration. `restingIcon` is always populated; `supportedReactions`
empty = reacting via Buffer isn\'t supported (unless `supportsAnyEmoji`), one =
single-button liking, multiple = a reaction set.'

### October 21, 2026

### Added

- ReactionIcon.smilingFace <types/ReactionIcon.html>
Enum value 'smilingFace' was added to enum 'ReactionIcon'

- ReactionIcon.smilingFace <types/ReactionIcon.html>
Description '🙂 (U+1F642).' was added to enum value 'ReactionIcon.smilingFace'

- EngagementType.directMessage <types/EngagementType.html>
Enum value 'directMessage' was added to enum 'EngagementType'

- EngagementType.directMessage <types/EngagementType.html>
Description 'Direct messages (private conversations between the account and another user).' was added to enum value 'EngagementType.directMessage'

### October 20, 2026

### Deprecated

- RestProxyError.message.@deprecated <types/RestProxyError.html>
Field 'RestProxyError.message' is no longer deprecated

- RestProxyError.message.@deprecated <types/RestProxyError.html>
Directive 'deprecated' was removed from field 'RestProxyError.message'

### October 19, 2026

### Changed

- DailyPostingLimitStatus <types/DailyPostingLimitStatus.html>
Description 'Status of daily posting limits for a channel on a given day.' on type 'DailyPostingLimitStatus' has changed to 'Posting limit status at an intended posting time. For X, counts describe the
busiest rolling 24-hour window affected by adding a post at that time, including
later scheduled posts. Other networks use the channel\'s local calendar day.
Counts include existing posts only, excluding the proposed post.'

### October 15, 2026

### Added

- ChannelAction.approvePosts <types/ChannelAction.html>
Enum value 'approvePosts' was added to enum 'ChannelAction'

### October 13, 2026

### Changed

- Configuration <types/Configuration.html> ⚠️ Experimental
Description 'Organization configuration. `channels` carries the per-connected-channel config
the actor can view (including per-`Feature` `authorizationStatus`); `services`
carries the service-level capability catalog — the engagement and content config
for every supported `service` + `channelType`, independent of which channels are
connected (e.g. for composing before a channel is connected).' on type 'Configuration' has changed to 'Organization configuration. `channels` carries the per-connected-channel config
the actor can view (including per-`Feature` `authorizationStatus`); `services`
carries the service-level capability catalog — the engagement and content config
for every supported `service` + `channelType`, independent of which channels are
connected (e.g. for composing before a channel is connected);
`collaborationRoleAbilities` carries the Roles ability catalog.

`@public` is set per field rather than on the type, so a field is external only
when tagged. A new field is internal until it carries its own `@public`.'

### October 13, 2026

### Added

- ChannelAction.interactWithTakeaways <types/ChannelAction.html>
Enum value 'interactWithTakeaways' was added to enum 'ChannelAction'

### October 6, 2026

### Added

- InstagramAudioCatalogInput <types/InstagramAudioCatalogInput.html> ⚠️ Experimental
Type 'InstagramAudioCatalogInput' was added

- InstagramAudioCatalogInput.channelId <types/InstagramAudioCatalogInput.html>
Input field 'channelId' of type 'ChannelId!' was added to input object type 'InstagramAudioCatalogInput'

- SearchInstagramAudioCatalogInput <types/SearchInstagramAudioCatalogInput.html> ⚠️ Experimental
Type 'SearchInstagramAudioCatalogInput' was added

- SearchInstagramAudioCatalogInput.channelId <types/SearchInstagramAudioCatalogInput.html>
Input field 'channelId' of type 'ChannelId!' was added to input object type 'SearchInstagramAudioCatalogInput'

- SearchInstagramAudioCatalogInput.query <types/SearchInstagramAudioCatalogInput.html>
Input field 'query' of type 'String!' was added to input object type 'SearchInstagramAudioCatalogInput'

- InstagramAudioCatalogSuccess <types/InstagramAudioCatalogSuccess.html> ⚠️ Experimental
Type 'InstagramAudioCatalogSuccess' was added

- InstagramAudioCatalogSuccess.audio <types/InstagramAudioCatalogSuccess.html>
Field 'audio' was added to object type 'InstagramAudioCatalogSuccess'

- InstagramAudioCatalogSuccess.failedAudioTypes <types/InstagramAudioCatalogSuccess.html>
Field 'failedAudioTypes' was added to object type 'InstagramAudioCatalogSuccess'

- InstagramAudioCatalogPayload <types/InstagramAudioCatalogPayload.html> ⚠️ Experimental
Type 'InstagramAudioCatalogPayload' was added

- InstagramAudioCatalogPayload <types/InstagramAudioCatalogPayload.html> ⚠️ Experimental
Member 'InstagramAudioCatalogSuccess' was added to Union type 'InstagramAudioCatalogPayload'

- InstagramAudioCatalogPayload <types/InstagramAudioCatalogPayload.html> ⚠️ Experimental
Member 'ChannelRefreshRequired' was added to Union type 'InstagramAudioCatalogPayload'

- Query.instagramAudioCatalog <reference.html#field-instagramAudioCatalog> ⚠️ Experimental
Field 'instagramAudioCatalog' was added to object type 'Query'

- Query.instagramAudioCatalog.input <reference.html#field-instagramAudioCatalog> ⚠️ Experimental
Argument 'input: InstagramAudioCatalogInput!' added to field 'Query.instagramAudioCatalog'

- Query.searchInstagramAudioCatalog <reference.html#field-searchInstagramAudioCatalog> ⚠️ Experimental
Field 'searchInstagramAudioCatalog' was added to object type 'Query'

- Query.searchInstagramAudioCatalog.input <reference.html#field-searchInstagramAudioCatalog> ⚠️ Experimental
Argument 'input: SearchInstagramAudioCatalogInput!' added to field 'Query.searchInstagramAudioCatalog'

### October 5, 2026

### Changed

- ContentItemBody <types/ContentItemBody.html> ⚠️ Experimental
Description 'A content item contains either a channel-less draft or channel-specific
posts, but never both.' on type 'ContentItemBody' has changed to 'A content item\'s content: its channel-less draft while it is a draft, or its
channel-specific posts once it holds posts. The body shows one or the other,
never both, although a content item keeps its draft after it becomes posts.'

### October 1, 2026

### Added

- SnippetId <types/SnippetId.html>
Type 'SnippetId' was added

- CreateSnippetInput <types/CreateSnippetInput.html> ⚠️ Experimental
Type 'CreateSnippetInput' was added

- CreateSnippetInput.name <types/CreateSnippetInput.html>
Input field 'name' of type 'String!' was added to input object type 'CreateSnippetInput'

- CreateSnippetInput.organizationId <types/CreateSnippetInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'CreateSnippetInput'

- CreateSnippetInput.text <types/CreateSnippetInput.html>
Input field 'text' of type 'String!' was added to input object type 'CreateSnippetInput'

- CreateSnippetSuccess <types/CreateSnippetSuccess.html> ⚠️ Experimental
Type 'CreateSnippetSuccess' was added

- CreateSnippetSuccess.snippet <types/CreateSnippetSuccess.html>
Field 'snippet' was added to object type 'CreateSnippetSuccess'

- CreateSnippetPayload <types/CreateSnippetPayload.html> ⚠️ Experimental
Type 'CreateSnippetPayload' was added

- CreateSnippetPayload <types/CreateSnippetPayload.html> ⚠️ Experimental
Member 'CreateSnippetSuccess' was added to Union type 'CreateSnippetPayload'

- CreateSnippetPayload <types/CreateSnippetPayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'CreateSnippetPayload'

- UpdateSnippetInput <types/UpdateSnippetInput.html> ⚠️ Experimental
Type 'UpdateSnippetInput' was added

- UpdateSnippetInput.id <types/UpdateSnippetInput.html>
Input field 'id' of type 'SnippetId!' was added to input object type 'UpdateSnippetInput'

- UpdateSnippetInput.name <types/UpdateSnippetInput.html>
Input field 'name' of type 'String!' was added to input object type 'UpdateSnippetInput'

- UpdateSnippetInput.organizationId <types/UpdateSnippetInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'UpdateSnippetInput'

- UpdateSnippetInput.text <types/UpdateSnippetInput.html>
Input field 'text' of type 'String!' was added to input object type 'UpdateSnippetInput'

- UpdateSnippetSuccess <types/UpdateSnippetSuccess.html> ⚠️ Experimental
Type 'UpdateSnippetSuccess' was added

- UpdateSnippetSuccess.snippet <types/UpdateSnippetSuccess.html>
Field 'snippet' was added to object type 'UpdateSnippetSuccess'

- UpdateSnippetPayload <types/UpdateSnippetPayload.html> ⚠️ Experimental
Type 'UpdateSnippetPayload' was added

- UpdateSnippetPayload <types/UpdateSnippetPayload.html> ⚠️ Experimental
Member 'UpdateSnippetSuccess' was added to Union type 'UpdateSnippetPayload'

- UpdateSnippetPayload <types/UpdateSnippetPayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'UpdateSnippetPayload'

- DeleteSnippetInput <types/DeleteSnippetInput.html> ⚠️ Experimental
Type 'DeleteSnippetInput' was added

- DeleteSnippetInput.id <types/DeleteSnippetInput.html>
Input field 'id' of type 'SnippetId!' was added to input object type 'DeleteSnippetInput'

- DeleteSnippetInput.organizationId <types/DeleteSnippetInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'DeleteSnippetInput'

- DeleteSnippetSuccess <types/DeleteSnippetSuccess.html> ⚠️ Experimental
Type 'DeleteSnippetSuccess' was added

- DeleteSnippetSuccess.id <types/DeleteSnippetSuccess.html>
Field 'id' was added to object type 'DeleteSnippetSuccess'

- DeleteSnippetPayload <types/DeleteSnippetPayload.html> ⚠️ Experimental
Type 'DeleteSnippetPayload' was added

- DeleteSnippetPayload <types/DeleteSnippetPayload.html> ⚠️ Experimental
Member 'DeleteSnippetSuccess' was added to Union type 'DeleteSnippetPayload'

- DeleteSnippetPayload <types/DeleteSnippetPayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'DeleteSnippetPayload'

- SnippetsInput <types/SnippetsInput.html> ⚠️ Experimental
Type 'SnippetsInput' was added

- SnippetsInput.organizationId <types/SnippetsInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'SnippetsInput'

- SnippetEdge <types/SnippetEdge.html> ⚠️ Experimental
Type 'SnippetEdge' was added

- SnippetEdge.cursor <types/SnippetEdge.html>
Field 'cursor' was added to object type 'SnippetEdge'

- SnippetEdge.node <types/SnippetEdge.html>
Field 'node' was added to object type 'SnippetEdge'

- SnippetsConnection <types/SnippetsConnection.html> ⚠️ Experimental
Type 'SnippetsConnection' was added

- SnippetsConnection.edges <types/SnippetsConnection.html>
Field 'edges' was added to object type 'SnippetsConnection'

- SnippetsConnection.pageInfo <types/SnippetsConnection.html>
Field 'pageInfo' was added to object type 'SnippetsConnection'

- Snippet <types/Snippet.html> ⚠️ Experimental
Type 'Snippet' was added

- Snippet.id <types/Snippet.html>
Field 'id' was added to object type 'Snippet'

- Snippet.name <types/Snippet.html>
Field 'name' was added to object type 'Snippet'

- Snippet.text <types/Snippet.html>
Field 'text' was added to object type 'Snippet'

- Query.snippets <reference.html#field-snippets> ⚠️ Experimental
Field 'snippets' was added to object type 'Query'

- Query.snippets.after <reference.html#field-snippets> ⚠️ Experimental
Argument 'after: String' added to field 'Query.snippets'

- Query.snippets.first <reference.html#field-snippets> ⚠️ Experimental
Argument 'first: Int' added to field 'Query.snippets'

- Query.snippets.input <reference.html#field-snippets> ⚠️ Experimental
Argument 'input: SnippetsInput!' added to field 'Query.snippets'

- Mutation.createSnippet <reference.html#field-createSnippet> ⚠️ Experimental
Field 'createSnippet' was added to object type 'Mutation'

- Mutation.createSnippet.input <reference.html#field-createSnippet> ⚠️ Experimental
Argument 'input: CreateSnippetInput!' added to field 'Mutation.createSnippet'

- Mutation.deleteSnippet <reference.html#field-deleteSnippet> ⚠️ Experimental
Field 'deleteSnippet' was added to object type 'Mutation'

- Mutation.deleteSnippet.input <reference.html#field-deleteSnippet> ⚠️ Experimental
Argument 'input: DeleteSnippetInput!' added to field 'Mutation.deleteSnippet'

- Mutation.updateSnippet <reference.html#field-updateSnippet> ⚠️ Experimental
Field 'updateSnippet' was added to object type 'Mutation'

- Mutation.updateSnippet.input <reference.html#field-updateSnippet> ⚠️ Experimental
Argument 'input: UpdateSnippetInput!' added to field 'Mutation.updateSnippet'

### September 30, 2026

### Added

- ChannelAction.manageDms <types/ChannelAction.html>
Enum value 'manageDms' was added to enum 'ChannelAction'

- ChannelAction.viewDms <types/ChannelAction.html>
Enum value 'viewDms' was added to enum 'ChannelAction'

### September 29, 2026

### Added

- DuplicateError <types/DuplicateError.html>
Type 'DuplicateError' was added

- DuplicateError <types/DuplicateError.html>
'DuplicateError' object implements 'MutationError' interface

- DuplicateError.message <types/DuplicateError.html>
Field 'message' was added to object type 'DuplicateError'

- TagToCreateInput <types/TagToCreateInput.html> ⚠️ Experimental
Type 'TagToCreateInput' was added

- TagToCreateInput.color <types/TagToCreateInput.html>
Input field 'color' of type 'String!' was added to input object type 'TagToCreateInput'

- TagToCreateInput.name <types/TagToCreateInput.html>
Input field 'name' of type 'String!' was added to input object type 'TagToCreateInput'

- CreateTagInput <types/CreateTagInput.html> ⚠️ Experimental
Type 'CreateTagInput' was added

- CreateTagInput.organizationId <types/CreateTagInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'CreateTagInput'

- CreateTagInput.tag <types/CreateTagInput.html>
Input field 'tag' of type 'TagToCreateInput!' was added to input object type 'CreateTagInput'

- TagToUpdateInput <types/TagToUpdateInput.html> ⚠️ Experimental
Type 'TagToUpdateInput' was added

- TagToUpdateInput.color <types/TagToUpdateInput.html>
Input field 'color' of type 'String!' was added to input object type 'TagToUpdateInput'

- TagToUpdateInput.name <types/TagToUpdateInput.html>
Input field 'name' of type 'String!' was added to input object type 'TagToUpdateInput'

- UpdateTagInput <types/UpdateTagInput.html> ⚠️ Experimental
Type 'UpdateTagInput' was added

- UpdateTagInput.id <types/UpdateTagInput.html>
Input field 'id' of type 'TagId!' was added to input object type 'UpdateTagInput'

- UpdateTagInput.tag <types/UpdateTagInput.html>
Input field 'tag' of type 'TagToUpdateInput!' was added to input object type 'UpdateTagInput'

- DeleteTagInput <types/DeleteTagInput.html> ⚠️ Experimental
Type 'DeleteTagInput' was added

- DeleteTagInput.id <types/DeleteTagInput.html>
Input field 'id' of type 'TagId!' was added to input object type 'DeleteTagInput'

- TagActionSuccess <types/TagActionSuccess.html> ⚠️ Experimental
Type 'TagActionSuccess' was added

- TagActionSuccess.tag <types/TagActionSuccess.html>
Field 'tag' was added to object type 'TagActionSuccess'

- DeleteTagActionSuccess <types/DeleteTagActionSuccess.html> ⚠️ Experimental
Type 'DeleteTagActionSuccess' was added

- DeleteTagActionSuccess.id <types/DeleteTagActionSuccess.html>
Field 'id' was added to object type 'DeleteTagActionSuccess'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Type 'CreateTagPayload' was added

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'TagActionSuccess' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'DuplicateError' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'LimitReachedError' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'NotFoundError' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'UnauthorizedError' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'UnexpectedError' was added to Union type 'CreateTagPayload'

- CreateTagPayload <types/CreateTagPayload.html> ⚠️ Experimental
Member 'RestProxyError' was added to Union type 'CreateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Type 'UpdateTagPayload' was added

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'TagActionSuccess' was added to Union type 'UpdateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'UpdateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'DuplicateError' was added to Union type 'UpdateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'NotFoundError' was added to Union type 'UpdateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'UnauthorizedError' was added to Union type 'UpdateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'UnexpectedError' was added to Union type 'UpdateTagPayload'

- UpdateTagPayload <types/UpdateTagPayload.html> ⚠️ Experimental
Member 'RestProxyError' was added to Union type 'UpdateTagPayload'

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Type 'DeleteTagPayload' was added

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Member 'DeleteTagActionSuccess' was added to Union type 'DeleteTagPayload'

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'DeleteTagPayload'

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Member 'NotFoundError' was added to Union type 'DeleteTagPayload'

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Member 'UnauthorizedError' was added to Union type 'DeleteTagPayload'

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Member 'UnexpectedError' was added to Union type 'DeleteTagPayload'

- DeleteTagPayload <types/DeleteTagPayload.html> ⚠️ Experimental
Member 'RestProxyError' was added to Union type 'DeleteTagPayload'

- Mutation.createTag <reference.html#field-createTag> ⚠️ Experimental
Field 'createTag' was added to object type 'Mutation'

- Mutation.createTag.input <reference.html#field-createTag> ⚠️ Experimental
Argument 'input: CreateTagInput!' added to field 'Mutation.createTag'

- Mutation.deleteTag <reference.html#field-deleteTag> ⚠️ Experimental
Field 'deleteTag' was added to object type 'Mutation'

- Mutation.deleteTag.input <reference.html#field-deleteTag> ⚠️ Experimental
Argument 'input: DeleteTagInput!' added to field 'Mutation.deleteTag'

- Mutation.updateTag <reference.html#field-updateTag> ⚠️ Experimental
Field 'updateTag' was added to object type 'Mutation'

- Mutation.updateTag.input <reference.html#field-updateTag> ⚠️ Experimental
Argument 'input: UpdateTagInput!' added to field 'Mutation.updateTag'

### September 28, 2026

### Deprecated

- RestProxyError.code.@deprecated <types/RestProxyError.html>
Field 'RestProxyError.code' is deprecated

- RestProxyError.code.@deprecated <types/RestProxyError.html>
Directive 'deprecated' was added to field 'RestProxyError.code'

- RestProxyError.code.@deprecated.reason <types/RestProxyError.html>
Argument 'reason' was added to '@deprecated'

- RestProxyError.link.@deprecated <types/RestProxyError.html>
Field 'RestProxyError.link' is deprecated

- RestProxyError.link.@deprecated <types/RestProxyError.html>
Directive 'deprecated' was added to field 'RestProxyError.link'

- RestProxyError.link.@deprecated.reason <types/RestProxyError.html>
Argument 'reason' was added to '@deprecated'

- RestProxyError.message.@deprecated <types/RestProxyError.html>
Field 'RestProxyError.message' is deprecated

- RestProxyError.message.@deprecated <types/RestProxyError.html>
Directive 'deprecated' was added to field 'RestProxyError.message'

- RestProxyError.message.@deprecated.reason <types/RestProxyError.html>
Argument 'reason' was added to '@deprecated'

### Removed

- RestProxyError <types/RestProxyError.html>
Description 'Error proxied from the REST API response' on type 'RestProxyError' has changed to 'An error passed through from Buffer\'s legacy REST API.

**On the way out.** This type exists only because some mutations still forward
to that API. It is never returned by the tag mutations, and will be removed from
their payloads. The post mutations can still return it, so keep handling it
there for now.

Do not select it in new operations. Select `... on MutationError { message }`
instead, which every error type implements and which keeps working when this one
goes away.'

### September 25, 2026

### Removed

- WhatsAppSignupMode <types/WhatsAppSignupMode.html>
Type 'WhatsAppSignupMode' was removed

- WhatsAppWebhookState <types/WhatsAppWebhookState.html>
Type 'WhatsAppWebhookState' was removed

- WhatsAppMetadata.signupMode <types/WhatsAppMetadata.html>
Field 'signupMode' was removed from object type 'WhatsAppMetadata'

- WhatsAppMetadata.webhookState <types/WhatsAppMetadata.html>
Field 'webhookState' was removed from object type 'WhatsAppMetadata'

### September 24, 2026

### Added

- TagsFiltersInput <types/TagsFiltersInput.html> ⚠️ Experimental
Type 'TagsFiltersInput' was added

- TagsFiltersInput.isLocked <types/TagsFiltersInput.html>
Input field 'isLocked' of type 'Boolean' was added to input object type 'TagsFiltersInput'

- TagsInput <types/TagsInput.html> ⚠️ Experimental
Type 'TagsInput' was added

- TagsInput.filter <types/TagsInput.html>
Input field 'filter' of type 'TagsFiltersInput' was added to input object type 'TagsInput'

- TagsInput.organizationId <types/TagsInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'TagsInput'

- TagByIdInput <types/TagByIdInput.html> ⚠️ Experimental
Type 'TagByIdInput' was added

- TagByIdInput.id <types/TagByIdInput.html>
Input field 'id' of type 'TagId!' was added to input object type 'TagByIdInput'

- TagEdge <types/TagEdge.html> ⚠️ Experimental
Type 'TagEdge' was added

- TagEdge.cursor <types/TagEdge.html>
Field 'cursor' was added to object type 'TagEdge'

- TagEdge.node <types/TagEdge.html>
Field 'node' was added to object type 'TagEdge'

- TagsConnection <types/TagsConnection.html> ⚠️ Experimental
Type 'TagsConnection' was added

- TagsConnection.edges <types/TagsConnection.html>
Field 'edges' was added to object type 'TagsConnection'

- TagsConnection.pageInfo <types/TagsConnection.html>
Field 'pageInfo' was added to object type 'TagsConnection'

- TagsConnection.totalCount <types/TagsConnection.html>
Field 'totalCount' was added to object type 'TagsConnection'

- Query.tag <reference.html#field-tag> ⚠️ Experimental
Field 'tag' was added to object type 'Query'

- Query.tag.input <reference.html#field-tag> ⚠️ Experimental
Argument 'input: TagByIdInput!' added to field 'Query.tag'

- Query.tagsV2 <reference.html#field-tagsV2> ⚠️ Experimental
Field 'tagsV2' was added to object type 'Query'

- Query.tagsV2.after <reference.html#field-tagsV2> ⚠️ Experimental
Argument 'after: String' added to field 'Query.tagsV2'

- Query.tagsV2.first <reference.html#field-tagsV2> ⚠️ Experimental
Argument 'first: Int' added to field 'Query.tagsV2'

- Query.tagsV2.input <reference.html#field-tagsV2> ⚠️ Experimental
Argument 'input: TagsInput!' added to field 'Query.tagsV2'

### Changed

- Tag <types/Tag.html>
Description 'Tag entity' on type 'Tag' has changed to 'A label an organization applies to posts and ideas so they can be grouped and
filtered together. Tags belong to the organization and are shared by everyone
in it, rather than being per channel or per person.'

### September 24, 2026

### Added

- AnnotationType.bulletedListItem <types/AnnotationType.html>
Enum value 'bulletedListItem' was added to enum 'AnnotationType'

- AnnotationType.heading <types/AnnotationType.html>
Enum value 'heading' was added to enum 'AnnotationType'

- AnnotationType.orderedListItem <types/AnnotationType.html>
Enum value 'orderedListItem' was added to enum 'AnnotationType'

### September 23, 2026

### Changed

- AccountId <types/AccountId.html>
Description 'The `AccountId` scalar represents the MongoDB ObjectId of a Buffer Account' on type 'AccountId' has changed to 'The `AccountId` scalar represents the ID of a Buffer Account'

- ChannelId <types/ChannelId.html>
Description 'The `ChannelId` scalar represents the MongoDB ObjectId of a Buffer Channel' on type 'ChannelId' has changed to 'The `ChannelId` scalar represents the ID of a Buffer Channel'

- IdeaId <types/IdeaId.html>
Description 'The `IdeaId` scalar represents the MongoDB ObjectId of a Buffer Idea' on type 'IdeaId' has changed to 'The `IdeaId` scalar represents the ID of a Buffer Idea'

- InvitationId <types/InvitationId.html>
Description 'The `InvitationId` scalar represents the MongoDB ObjectId of a pending team invitation' on type 'InvitationId' has changed to 'The `InvitationId` scalar represents the ID of a pending team invitation'

- NoteId <types/NoteId.html>
Description 'The `NoteId` scalar represents the MongoDB ObjectId of a Buffer Note' on type 'NoteId' has changed to 'The `NoteId` scalar represents the ID of a Buffer Note'

- DraftId <types/DraftId.html>
Description 'The `DraftId` scalar represents the MongoDB ObjectId of a Buffer Draft' on type 'DraftId' has changed to 'The `DraftId` scalar represents the ID of a Buffer Draft'

- OrganizationId <types/OrganizationId.html>
Description 'The `OrganizationId` scalar represents the MongoDB ObjectId of a Buffer Organization' on type 'OrganizationId' has changed to 'The `OrganizationId` scalar represents the ID of a Buffer Organization'

- PostId <types/PostId.html>
Description 'The `PostId` scalar represents the MongoDB ObjectId of a Buffer Post' on type 'PostId' has changed to 'The `PostId` scalar represents the ID of a Buffer Post'

- TagId <types/TagId.html>
Description 'The `TagId` scalar represents the MongoDB ObjectId of a Buffer Tag' on type 'TagId' has changed to 'The `TagId` scalar represents the ID of a Buffer Tag'

- PostTemplateId <types/PostTemplateId.html>
Description 'The `PostTemplateId` scalar represents the MongoDB ObjectId of a Post Template.' on type 'PostTemplateId' has changed to 'The `PostTemplateId` scalar represents the ID of a Post Template.'

### September 23, 2026

### Added

- AddPostToContentItemInput <types/AddPostToContentItemInput.html> ⚠️ Experimental
Type 'AddPostToContentItemInput' was added

- AddPostToContentItemInput.id <types/AddPostToContentItemInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'AddPostToContentItemInput'

- AddPostToContentItemInput.postId <types/AddPostToContentItemInput.html>
Input field 'postId' of type 'PostId!' was added to input object type 'AddPostToContentItemInput'

- AddPostToContentItemSuccess <types/AddPostToContentItemSuccess.html> ⚠️ Experimental
Type 'AddPostToContentItemSuccess' was added

- AddPostToContentItemSuccess.contentItem <types/AddPostToContentItemSuccess.html>
Field 'contentItem' was added to object type 'AddPostToContentItemSuccess'

- AddPostToContentItemSuccess.post <types/AddPostToContentItemSuccess.html>
Field 'post' was added to object type 'AddPostToContentItemSuccess'

- AddPostToContentItemPayload <types/AddPostToContentItemPayload.html> ⚠️ Experimental
Type 'AddPostToContentItemPayload' was added

- AddPostToContentItemPayload <types/AddPostToContentItemPayload.html> ⚠️ Experimental
Member 'AddPostToContentItemSuccess' was added to Union type 'AddPostToContentItemPayload'

- AddPostToContentItemPayload <types/AddPostToContentItemPayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'AddPostToContentItemPayload'

- RemovePostFromContentItemInput <types/RemovePostFromContentItemInput.html> ⚠️ Experimental
Type 'RemovePostFromContentItemInput' was added

- RemovePostFromContentItemInput.id <types/RemovePostFromContentItemInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'RemovePostFromContentItemInput'

- RemovePostFromContentItemInput.postId <types/RemovePostFromContentItemInput.html>
Input field 'postId' of type 'PostId!' was added to input object type 'RemovePostFromContentItemInput'

- RemovePostFromContentItemSuccess <types/RemovePostFromContentItemSuccess.html> ⚠️ Experimental
Type 'RemovePostFromContentItemSuccess' was added

- RemovePostFromContentItemSuccess.contentItem <types/RemovePostFromContentItemSuccess.html>
Field 'contentItem' was added to object type 'RemovePostFromContentItemSuccess'

- RemovePostFromContentItemSuccess.post <types/RemovePostFromContentItemSuccess.html>
Field 'post' was added to object type 'RemovePostFromContentItemSuccess'

- RemovePostFromContentItemPayload <types/RemovePostFromContentItemPayload.html> ⚠️ Experimental
Type 'RemovePostFromContentItemPayload' was added

- RemovePostFromContentItemPayload <types/RemovePostFromContentItemPayload.html> ⚠️ Experimental
Member 'RemovePostFromContentItemSuccess' was added to Union type 'RemovePostFromContentItemPayload'

- RemovePostFromContentItemPayload <types/RemovePostFromContentItemPayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'RemovePostFromContentItemPayload'

- Mutation.addPostToContentItem <reference.html#field-addPostToContentItem> ⚠️ Experimental
Field 'addPostToContentItem' was added to object type 'Mutation'

- Mutation.addPostToContentItem.input <reference.html#field-addPostToContentItem> ⚠️ Experimental
Argument 'input: AddPostToContentItemInput!' added to field 'Mutation.addPostToContentItem'

- Mutation.removePostFromContentItem <reference.html#field-removePostFromContentItem> ⚠️ Experimental
Field 'removePostFromContentItem' was added to object type 'Mutation'

- Mutation.removePostFromContentItem.input <reference.html#field-removePostFromContentItem> ⚠️ Experimental
Argument 'input: RemovePostFromContentItemInput!' added to field 'Mutation.removePostFromContentItem'

- NoteAction.reactToNote <types/NoteAction.html>
Enum value 'reactToNote' was added to enum 'NoteAction'

- NoteAction.reactToNote <types/NoteAction.html>
Description 'The user can add or remove their emoji reactions on the note.' was added to enum value 'NoteAction.reactToNote'

- Post.contentItemId <types/Post.html> ⚠️ Experimental
Field 'contentItemId' was added to object type 'Post'

### Changed

- ContentItemStateError <types/ContentItemStateError.html> ⚠️ Experimental
Description 'The content item is not currently a draft: it may already have been
published as channel-specific posts, including concurrently with this
request.' on type 'ContentItemStateError' has changed to 'updateContentItemDraft and promoteContentItemDraftToPosts need a
channel-less draft. They report this error when the item already holds
channel-specific posts. Another request can put the item in that state while
this one runs.'

### September 22, 2026

### Added

- WhatsAppSignupMode <types/WhatsAppSignupMode.html>
Type 'WhatsAppSignupMode' was added

- WhatsAppSignupMode.coexistence <types/WhatsAppSignupMode.html>
Enum value 'coexistence' was added to enum 'WhatsAppSignupMode'

- WhatsAppSignupMode.coexistence <types/WhatsAppSignupMode.html>
Description 'Keep using the WhatsApp Business app after connecting to Buffer.' was added to enum value 'WhatsAppSignupMode.coexistence'

- WhatsAppSignupMode.migration <types/WhatsAppSignupMode.html>
Enum value 'migration' was added to enum 'WhatsAppSignupMode'

- WhatsAppSignupMode.migration <types/WhatsAppSignupMode.html>
Description 'Move the phone from another provider to Buffer.' was added to enum value 'WhatsAppSignupMode.migration'

- WhatsAppSignupMode.standard <types/WhatsAppSignupMode.html>
Enum value 'standard' was added to enum 'WhatsAppSignupMode'

- WhatsAppSignupMode.standard <types/WhatsAppSignupMode.html>
Description 'Set up a phone without Coexistence or a provider move.' was added to enum value 'WhatsAppSignupMode.standard'

- WhatsAppWebhookState <types/WhatsAppWebhookState.html>
Type 'WhatsAppWebhookState' was added

- WhatsAppWebhookState.needsRepair <types/WhatsAppWebhookState.html>
Enum value 'needsRepair' was added to enum 'WhatsAppWebhookState'

- WhatsAppWebhookState.needsRepair <types/WhatsAppWebhookState.html>
Description 'The saved Channel does not meet all ready conditions.' was added to enum value 'WhatsAppWebhookState.needsRepair'

- WhatsAppWebhookState.ready <types/WhatsAppWebhookState.html>
Enum value 'ready' was added to enum 'WhatsAppWebhookState'

- WhatsAppWebhookState.ready <types/WhatsAppWebhookState.html>
Description 'The Channel has valid credentials, a confirmed message subscription, and no setup error.
Coexistence also requires both accepted synchronization request IDs.' was added to enum value 'WhatsAppWebhookState.ready'

- WhatsAppMetadata <types/WhatsAppMetadata.html>
Type 'WhatsAppMetadata' was added

- WhatsAppMetadata.businessPortfolioId <types/WhatsAppMetadata.html>
Field 'businessPortfolioId' was added to object type 'WhatsAppMetadata'

- WhatsAppMetadata.lastSubscribedAt <types/WhatsAppMetadata.html>
Field 'lastSubscribedAt' was added to object type 'WhatsAppMetadata'

- WhatsAppMetadata.phoneNumberId <types/WhatsAppMetadata.html>
Field 'phoneNumberId' was added to object type 'WhatsAppMetadata'

- WhatsAppMetadata.signupMode <types/WhatsAppMetadata.html>
Field 'signupMode' was added to object type 'WhatsAppMetadata'

- WhatsAppMetadata.wabaId <types/WhatsAppMetadata.html>
Field 'wabaId' was added to object type 'WhatsAppMetadata'

- WhatsAppMetadata.webhookState <types/WhatsAppMetadata.html>
Field 'webhookState' was added to object type 'WhatsAppMetadata'

- ChannelMetadata <types/ChannelMetadata.html>
Member 'WhatsAppMetadata' was added to Union type 'ChannelMetadata'

### September 21, 2026

### Added

- Feature.directMessage <types/Feature.html>
Enum value 'directMessage' was added to enum 'Feature'

### September 21, 2026

### Added

- ChannelAction.manageChannelSettings <types/ChannelAction.html>
Enum value 'manageChannelSettings' was added to enum 'ChannelAction'

- ChannelAction.scheduleUpdates <types/ChannelAction.html>
Enum value 'scheduleUpdates' was added to enum 'ChannelAction'

### September 17, 2026

### Added

- AnnotationType.bold <types/AnnotationType.html>
Enum value 'bold' was added to enum 'AnnotationType'

- AnnotationType.italic <types/AnnotationType.html>
Enum value 'italic' was added to enum 'AnnotationType'

- AnnotationType.strikethrough <types/AnnotationType.html>
Enum value 'strikethrough' was added to enum 'AnnotationType'

### September 16, 2026

### Added

- Author.urn <types/Author.html>
Field 'urn' was added to object type 'Author'

### September 9, 2026

### Added

- InstagramAudioInput <types/InstagramAudioInput.html> ⚠️ Experimental
Type 'InstagramAudioInput' was added

- InstagramAudioInput.audioId <types/InstagramAudioInput.html>
Input field 'audioId' of type 'String!' was added to input object type 'InstagramAudioInput'

- InstagramAudioInput.channelId <types/InstagramAudioInput.html>
Input field 'channelId' of type 'ChannelId!' was added to input object type 'InstagramAudioInput'

- InstagramAudioPayload <types/InstagramAudioPayload.html> ⚠️ Experimental
Type 'InstagramAudioPayload' was added

- InstagramAudioPayload <types/InstagramAudioPayload.html> ⚠️ Experimental
Member 'InstagramAudioSuccess' was added to Union type 'InstagramAudioPayload'

- InstagramAudioPayload <types/InstagramAudioPayload.html> ⚠️ Experimental
Member 'ChannelRefreshRequired' was added to Union type 'InstagramAudioPayload'

- InstagramAudioSuccess <types/InstagramAudioSuccess.html> ⚠️ Experimental
Type 'InstagramAudioSuccess' was added

- InstagramAudioSuccess.audio <types/InstagramAudioSuccess.html>
Field 'audio' was added to object type 'InstagramAudioSuccess'

- Query.instagramAudio <reference.html#field-instagramAudio> ⚠️ Experimental
Field 'instagramAudio' was added to object type 'Query'

- Query.instagramAudio.input <reference.html#field-instagramAudio> ⚠️ Experimental
Argument 'input: InstagramAudioInput!' added to field 'Query.instagramAudio'

### September 9, 2026

### Added

- ChannelRefreshRequired <types/ChannelRefreshRequired.html> ⚠️ Experimental
Type 'ChannelRefreshRequired' was added

- ChannelRefreshRequired <types/ChannelRefreshRequired.html> ⚠️ Experimental
'ChannelRefreshRequired' object implements 'MutationError' interface

- ChannelRefreshRequired.channelIds <types/ChannelRefreshRequired.html>
Field 'channelIds' was added to object type 'ChannelRefreshRequired'

- ChannelRefreshRequired.message <types/ChannelRefreshRequired.html>
Field 'message' was added to object type 'ChannelRefreshRequired'

- URL <types/URL.html>
Type 'URL' was added

- InstagramAudioType <types/InstagramAudioType.html> ⚠️ Experimental
Type 'InstagramAudioType' was added

- InstagramAudioType.music <types/InstagramAudioType.html>
Enum value 'music' was added to enum 'InstagramAudioType'

- InstagramAudioType.music <types/InstagramAudioType.html>
Description 'Licensed music from Meta\'s audio catalog.' was added to enum value 'InstagramAudioType.music'

- InstagramAudioType.originalSound <types/InstagramAudioType.html>
Enum value 'originalSound' was added to enum 'InstagramAudioType'

- InstagramAudioType.originalSound <types/InstagramAudioType.html>
Description 'Audio created by an Instagram account.' was added to enum value 'InstagramAudioType.originalSound'

- InstagramAudio <types/InstagramAudio.html> ⚠️ Experimental
Type 'InstagramAudio' was added

- InstagramAudio.id <types/InstagramAudio.html>
Field 'id' was added to object type 'InstagramAudio'

- InstagramAudio.coverArtworkUrl <types/InstagramAudio.html>
Field 'coverArtworkUrl' was added to object type 'InstagramAudio'

- InstagramAudio.creatorUsername <types/InstagramAudio.html>
Field 'creatorUsername' was added to object type 'InstagramAudio'

- InstagramAudio.displayArtist <types/InstagramAudio.html>
Field 'displayArtist' was added to object type 'InstagramAudio'

- InstagramAudio.duration <types/InstagramAudio.html>
Field 'duration' was added to object type 'InstagramAudio'

- InstagramAudio.previewUrl <types/InstagramAudio.html>
Field 'previewUrl' was added to object type 'InstagramAudio'

- InstagramAudio.title <types/InstagramAudio.html>
Field 'title' was added to object type 'InstagramAudio'

- InstagramAudio.type <types/InstagramAudio.html>
Field 'type' was added to object type 'InstagramAudio'

- SearchInstagramAudioInput <types/SearchInstagramAudioInput.html> ⚠️ Experimental
Type 'SearchInstagramAudioInput' was added

- SearchInstagramAudioInput.audioType <types/SearchInstagramAudioInput.html>
Input field 'audioType' of type 'InstagramAudioType!' was added to input object type 'SearchInstagramAudioInput'

- SearchInstagramAudioInput.channelId <types/SearchInstagramAudioInput.html>
Input field 'channelId' of type 'ChannelId!' was added to input object type 'SearchInstagramAudioInput'

- SearchInstagramAudioInput.query <types/SearchInstagramAudioInput.html>
Input field 'query' of type 'String!' was added to input object type 'SearchInstagramAudioInput'

- TrendingInstagramAudioInput <types/TrendingInstagramAudioInput.html> ⚠️ Experimental
Type 'TrendingInstagramAudioInput' was added

- TrendingInstagramAudioInput.audioType <types/TrendingInstagramAudioInput.html>
Input field 'audioType' of type 'InstagramAudioType!' was added to input object type 'TrendingInstagramAudioInput'

- TrendingInstagramAudioInput.channelId <types/TrendingInstagramAudioInput.html>
Input field 'channelId' of type 'ChannelId!' was added to input object type 'TrendingInstagramAudioInput'

- SearchInstagramAudioSuccess <types/SearchInstagramAudioSuccess.html> ⚠️ Experimental
Type 'SearchInstagramAudioSuccess' was added

- SearchInstagramAudioSuccess.audio <types/SearchInstagramAudioSuccess.html>
Field 'audio' was added to object type 'SearchInstagramAudioSuccess'

- SearchInstagramAudioPayload <types/SearchInstagramAudioPayload.html> ⚠️ Experimental
Type 'SearchInstagramAudioPayload' was added

- SearchInstagramAudioPayload <types/SearchInstagramAudioPayload.html> ⚠️ Experimental
Member 'SearchInstagramAudioSuccess' was added to Union type 'SearchInstagramAudioPayload'

- SearchInstagramAudioPayload <types/SearchInstagramAudioPayload.html> ⚠️ Experimental
Member 'ChannelRefreshRequired' was added to Union type 'SearchInstagramAudioPayload'

- Service.whatsapp <types/Service.html>
Enum value 'whatsapp' was added to enum 'Service'

- Query.searchInstagramAudio <reference.html#field-searchInstagramAudio> ⚠️ Experimental
Field 'searchInstagramAudio' was added to object type 'Query'

- Query.searchInstagramAudio.input <reference.html#field-searchInstagramAudio> ⚠️ Experimental
Argument 'input: SearchInstagramAudioInput!' added to field 'Query.searchInstagramAudio'

- Query.trendingInstagramAudio <reference.html#field-trendingInstagramAudio> ⚠️ Experimental
Field 'trendingInstagramAudio' was added to object type 'Query'

- Query.trendingInstagramAudio.input <reference.html#field-trendingInstagramAudio> ⚠️ Experimental
Argument 'input: TrendingInstagramAudioInput!' added to field 'Query.trendingInstagramAudio'

### September 9, 2026

### Added

- ReactionType <types/ReactionType.html> ⚠️ Experimental
Type 'ReactionType' was added

- ReactionType.celebrate <types/ReactionType.html>
Enum value 'celebrate' was added to enum 'ReactionType'

- ReactionType.celebrate <types/ReactionType.html>
Description 'A celebrate reaction. Supported only for LinkedIn comments.' was added to enum value 'ReactionType.celebrate'

- ReactionType.external <types/ReactionType.html>
Enum value 'external' was added to enum 'ReactionType'

- ReactionType.external <types/ReactionType.html>
Description 'An external reaction on the comment, using an external link.' was added to enum value 'ReactionType.external'

- ReactionType.funny <types/ReactionType.html>
Enum value 'funny' was added to enum 'ReactionType'

- ReactionType.funny <types/ReactionType.html>
Description 'A funny reaction. Supported only for LinkedIn comments.' was added to enum value 'ReactionType.funny'

- ReactionType.insightful <types/ReactionType.html>
Enum value 'insightful' was added to enum 'ReactionType'

- ReactionType.insightful <types/ReactionType.html>
Description 'An insightful reaction. Supported only for LinkedIn comments.' was added to enum value 'ReactionType.insightful'

- ReactionType.like <types/ReactionType.html>
Enum value 'like' was added to enum 'ReactionType'

- ReactionType.like <types/ReactionType.html>
Description 'A like reaction on the comment.' was added to enum value 'ReactionType.like'

- ReactionType.love <types/ReactionType.html>
Enum value 'love' was added to enum 'ReactionType'

- ReactionType.love <types/ReactionType.html>
Description 'A love reaction. Supported only for LinkedIn comments.' was added to enum value 'ReactionType.love'

- ReactionType.support <types/ReactionType.html>
Enum value 'support' was added to enum 'ReactionType'

- ReactionType.support <types/ReactionType.html>
Description 'A support reaction. Supported only for LinkedIn comments.' was added to enum value 'ReactionType.support'

- ForcedSyncRateLimit <types/ForcedSyncRateLimit.html> ⚠️ Experimental
Type 'ForcedSyncRateLimit' was added

- ForcedSyncRateLimit.allowedAttempts <types/ForcedSyncRateLimit.html>
Field 'allowedAttempts' was added to object type 'ForcedSyncRateLimit'

- ForcedSyncRateLimit.period <types/ForcedSyncRateLimit.html>
Field 'period' was added to object type 'ForcedSyncRateLimit'

- AuthorizationStatus <types/AuthorizationStatus.html> ⚠️ Experimental
Type 'AuthorizationStatus' was added

- AuthorizationStatus.needsRefresh <types/AuthorizationStatus.html>
Enum value 'needsRefresh' was added to enum 'AuthorizationStatus'

- AuthorizationStatus.needsRefresh <types/AuthorizationStatus.html>
Description 'Authorization exists but requires token refresh' was added to enum value 'AuthorizationStatus.needsRefresh'

- AuthorizationStatus.needsUpgrade <types/AuthorizationStatus.html>
Enum value 'needsUpgrade' was added to enum 'AuthorizationStatus'

- AuthorizationStatus.needsUpgrade <types/AuthorizationStatus.html>
Description 'The client version is below the minimum required to access this feature.
The client should prompt the user to upgrade.' was added to enum value 'AuthorizationStatus.needsUpgrade'

- AuthorizationStatus.notEnoughData <types/AuthorizationStatus.html>
Enum value 'notEnoughData' was added to enum 'AuthorizationStatus'

- AuthorizationStatus.notEnoughData <types/AuthorizationStatus.html>
Description 'Insufficient data to determine authorization state.
Typically indicates missing scopes or webhook metadata.' was added to enum value 'AuthorizationStatus.notEnoughData'

- AuthorizationStatus.notEnoughRights <types/AuthorizationStatus.html>
Enum value 'notEnoughRights' was added to enum 'AuthorizationStatus'

- AuthorizationStatus.notEnoughRights <types/AuthorizationStatus.html>
Description 'The connected platform user\'s role/permissions are insufficient for this
feature, so reconnecting with the same user cannot fix it. Clients should
prompt the user to contact an administrator of the platform account (or
have one connect the channel) instead of offering a reconnect.' was added to enum value 'AuthorizationStatus.notEnoughRights'

- AuthorizationStatus.ok <types/AuthorizationStatus.html>
Enum value 'ok' was added to enum 'AuthorizationStatus'

- AuthorizationStatus.ok <types/AuthorizationStatus.html>
Description 'Authorization is valid and the feature can be used.' was added to enum value 'AuthorizationStatus.ok'

- Configuration <types/Configuration.html> ⚠️ Experimental
Type 'Configuration' was added

- Configuration.channels <types/Configuration.html>
Field 'channels' was added to object type 'Configuration'

- Configuration.services <types/Configuration.html>
Field 'services' was added to object type 'Configuration'

- ChannelConfiguration <types/ChannelConfiguration.html> ⚠️ Experimental
Type 'ChannelConfiguration' was added

- ChannelConfiguration.authorizationStatus <types/ChannelConfiguration.html>
Field 'authorizationStatus' was added to object type 'ChannelConfiguration'

- ChannelConfiguration.channelId <types/ChannelConfiguration.html>
Field 'channelId' was added to object type 'ChannelConfiguration'

- ChannelConfiguration.channelType <types/ChannelConfiguration.html>
Field 'channelType' was added to object type 'ChannelConfiguration'

- ChannelConfiguration.content <types/ChannelConfiguration.html>
Field 'content' was added to object type 'ChannelConfiguration'

- ChannelConfiguration.engagement <types/ChannelConfiguration.html>
Field 'engagement' was added to object type 'ChannelConfiguration'

- ChannelConfiguration.service <types/ChannelConfiguration.html>
Field 'service' was added to object type 'ChannelConfiguration'

- ServiceConfiguration <types/ServiceConfiguration.html> ⚠️ Experimental
Type 'ServiceConfiguration' was added

- ServiceConfiguration.channelType <types/ServiceConfiguration.html>
Field 'channelType' was added to object type 'ServiceConfiguration'

- ServiceConfiguration.content <types/ServiceConfiguration.html>
Field 'content' was added to object type 'ServiceConfiguration'

- ServiceConfiguration.engagement <types/ServiceConfiguration.html>
Field 'engagement' was added to object type 'ServiceConfiguration'

- ServiceConfiguration.service <types/ServiceConfiguration.html>
Field 'service' was added to object type 'ServiceConfiguration'

- Feature <types/Feature.html> ⚠️ Experimental
Type 'Feature' was added

- Feature.comment <types/Feature.html>
Enum value 'comment' was added to enum 'Feature'

- Feature.engagementReaction <types/Feature.html>
Enum value 'engagementReaction' was added to enum 'Feature'

- Feature.insights <types/Feature.html>
Enum value 'insights' was added to enum 'Feature'

- Feature.mention <types/Feature.html>
Enum value 'mention' was added to enum 'Feature'

- Feature.posting <types/Feature.html>
Enum value 'posting' was added to enum 'Feature'

- FeatureAuthorizationStatus <types/FeatureAuthorizationStatus.html> ⚠️ Experimental
Type 'FeatureAuthorizationStatus' was added

- FeatureAuthorizationStatus.feature <types/FeatureAuthorizationStatus.html>
Field 'feature' was added to object type 'FeatureAuthorizationStatus'

- FeatureAuthorizationStatus.reason <types/FeatureAuthorizationStatus.html>
Field 'reason' was added to object type 'FeatureAuthorizationStatus'

- FeatureAuthorizationStatus.status <types/FeatureAuthorizationStatus.html>
Field 'status' was added to object type 'FeatureAuthorizationStatus'

- AiFeature <types/AiFeature.html> ⚠️ Experimental
Type 'AiFeature' was added

- AiFeature.insights <types/AiFeature.html>
Enum value 'insights' was added to enum 'AiFeature'

- AiFeature.suggestions <types/AiFeature.html>
Enum value 'suggestions' was added to enum 'AiFeature'

- EngagementTypeConfiguration <types/EngagementTypeConfiguration.html> ⚠️ Experimental
Type 'EngagementTypeConfiguration' was added

- EngagementTypeConfiguration.engagementType <types/EngagementTypeConfiguration.html>
Field 'engagementType' was added to object type 'EngagementTypeConfiguration'

- EngagementTypeConfiguration.media <types/EngagementTypeConfiguration.html>
Field 'media' was added to object type 'EngagementTypeConfiguration'

- EngagementTypeConfiguration.metadata <types/EngagementTypeConfiguration.html>
Field 'metadata' was added to object type 'EngagementTypeConfiguration'

- EngagementTypeConfiguration.reactions <types/EngagementTypeConfiguration.html>
Field 'reactions' was added to object type 'EngagementTypeConfiguration'

- EngagementTypeConfiguration.replying <types/EngagementTypeConfiguration.html>
Field 'replying' was added to object type 'EngagementTypeConfiguration'

- EngagementTypeConfiguration.supportedAiFeatures <types/EngagementTypeConfiguration.html>
Field 'supportedAiFeatures' was added to object type 'EngagementTypeConfiguration'

- EngagementTypeConfiguration.syncData <types/EngagementTypeConfiguration.html>
Field 'syncData' was added to object type 'EngagementTypeConfiguration'

- EngagementMetadata <types/EngagementMetadata.html> ⚠️ Experimental
Type 'EngagementMetadata' was added

- EngagementMetadata <types/EngagementMetadata.html> ⚠️ Experimental
Member 'GoogleBusinessEngagementMetadata' was added to Union type 'EngagementMetadata'

- GoogleBusinessEngagementMetadata <types/GoogleBusinessEngagementMetadata.html> ⚠️ Experimental
Type 'GoogleBusinessEngagementMetadata' was added

- GoogleBusinessEngagementMetadata.hasUserRating <types/GoogleBusinessEngagementMetadata.html>
Field 'hasUserRating' was added to object type 'GoogleBusinessEngagementMetadata'

- GoogleBusinessEngagementMetadata.permanentNote <types/GoogleBusinessEngagementMetadata.html>
Field 'permanentNote' was added to object type 'GoogleBusinessEngagementMetadata'

- SyncDataConfiguration <types/SyncDataConfiguration.html> ⚠️ Experimental
Type 'SyncDataConfiguration' was added

- SyncDataConfiguration.forcedSyncConfiguration <types/SyncDataConfiguration.html>
Field 'forcedSyncConfiguration' was added to object type 'SyncDataConfiguration'

- SyncDataConfiguration.syncDataMechanism <types/SyncDataConfiguration.html>
Field 'syncDataMechanism' was added to object type 'SyncDataConfiguration'

- SyncDataMechanism <types/SyncDataMechanism.html> ⚠️ Experimental
Type 'SyncDataMechanism' was added

- SyncDataMechanism.polling <types/SyncDataMechanism.html>
Enum value 'polling' was added to enum 'SyncDataMechanism'

- SyncDataMechanism.realTime <types/SyncDataMechanism.html>
Enum value 'realTime' was added to enum 'SyncDataMechanism'

- ForcedSyncConfiguration <types/ForcedSyncConfiguration.html> ⚠️ Experimental
Type 'ForcedSyncConfiguration' was added

- ForcedSyncConfiguration.forcedSyncRateLimit <types/ForcedSyncConfiguration.html>
Field 'forcedSyncRateLimit' was added to object type 'ForcedSyncConfiguration'

- ForcedSyncConfiguration.pollInterval <types/ForcedSyncConfiguration.html>
Field 'pollInterval' was added to object type 'ForcedSyncConfiguration'

- ReactionsConfiguration <types/ReactionsConfiguration.html> ⚠️ Experimental
Type 'ReactionsConfiguration' was added

- ReactionsConfiguration.requiresAuthorization <types/ReactionsConfiguration.html>
Field 'requiresAuthorization' was added to object type 'ReactionsConfiguration'

- ReactionsConfiguration.restingIcon <types/ReactionsConfiguration.html>
Field 'restingIcon' was added to object type 'ReactionsConfiguration'

- ReactionsConfiguration.supportedReactions <types/ReactionsConfiguration.html>
Field 'supportedReactions' was added to object type 'ReactionsConfiguration'

- EngagementSupportedReaction <types/EngagementSupportedReaction.html> ⚠️ Experimental
Type 'EngagementSupportedReaction' was added

- EngagementSupportedReaction.reactionType <types/EngagementSupportedReaction.html>
Field 'reactionType' was added to object type 'EngagementSupportedReaction'

- EngagementSupportedReaction.visual <types/EngagementSupportedReaction.html>
Field 'visual' was added to object type 'EngagementSupportedReaction'

- ReactionVisual <types/ReactionVisual.html> ⚠️ Experimental
Type 'ReactionVisual' was added

- ReactionVisual <types/ReactionVisual.html> ⚠️ Experimental
Member 'IconVisual' was added to Union type 'ReactionVisual'

- ReactionVisual <types/ReactionVisual.html> ⚠️ Experimental
Member 'ImageVisual' was added to Union type 'ReactionVisual'

- IconVisual <types/IconVisual.html> ⚠️ Experimental
Type 'IconVisual' was added

- IconVisual.icon <types/IconVisual.html>
Field 'icon' was added to object type 'IconVisual'

- ImageVisual <types/ImageVisual.html> ⚠️ Experimental
Type 'ImageVisual' was added

- ImageVisual.url <types/ImageVisual.html>
Field 'url' was added to object type 'ImageVisual'

- ReactionIcon <types/ReactionIcon.html> ⚠️ Experimental
Type 'ReactionIcon' was added

- ReactionIcon.heart <types/ReactionIcon.html>
Enum value 'heart' was added to enum 'ReactionIcon'

- ReactionIcon.star <types/ReactionIcon.html>
Enum value 'star' was added to enum 'ReactionIcon'

- ReactionIcon.thumbsUp <types/ReactionIcon.html>
Enum value 'thumbsUp' was added to enum 'ReactionIcon'

- ReplyingConfiguration <types/ReplyingConfiguration.html> ⚠️ Experimental
Type 'ReplyingConfiguration' was added

- ReplyingConfiguration.prefixReplyWithMention <types/ReplyingConfiguration.html>
Field 'prefixReplyWithMention' was added to object type 'ReplyingConfiguration'

- ReplyingConfiguration.supportsReplying <types/ReplyingConfiguration.html>
Field 'supportsReplying' was added to object type 'ReplyingConfiguration'

- MediaConfiguration <types/MediaConfiguration.html> ⚠️ Experimental
Type 'MediaConfiguration' was added

- MediaConfiguration.additionalInformation <types/MediaConfiguration.html>
Field 'additionalInformation' was added to object type 'MediaConfiguration'

- MediaConfiguration.disclaimer <types/MediaConfiguration.html>
Field 'disclaimer' was added to object type 'MediaConfiguration'

- MediaConfiguration.supportsMedia <types/MediaConfiguration.html>
Field 'supportsMedia' was added to object type 'MediaConfiguration'

- ContentConfiguration <types/ContentConfiguration.html> ⚠️ Experimental
Type 'ContentConfiguration' was added

- ContentConfiguration.configurationContentTypes <types/ContentConfiguration.html>
Field 'configurationContentTypes' was added to object type 'ContentConfiguration'

- ContentConfiguration.rules <types/ContentConfiguration.html>
Field 'rules' was added to object type 'ContentConfiguration'

- ContentConfiguration.supportedProperties <types/ContentConfiguration.html>
Field 'supportedProperties' was added to object type 'ContentConfiguration'

- ConfigurationContentType <types/ConfigurationContentType.html> ⚠️ Experimental
Type 'ConfigurationContentType' was added

- ConfigurationContentType.comment <types/ConfigurationContentType.html>
Enum value 'comment' was added to enum 'ConfigurationContentType'

- ConfigurationContentType.post <types/ConfigurationContentType.html>
Enum value 'post' was added to enum 'ConfigurationContentType'

- ConfigurationContentType.reel <types/ConfigurationContentType.html>
Enum value 'reel' was added to enum 'ConfigurationContentType'

- ConfigurationContentType.story <types/ConfigurationContentType.html>
Enum value 'story' was added to enum 'ConfigurationContentType'

- ContentProperty <types/ContentProperty.html> ⚠️ Experimental
Type 'ContentProperty' was added

- ContentProperty.board <types/ContentProperty.html>
Enum value 'board' was added to enum 'ContentProperty'

- ContentProperty.document <types/ContentProperty.html>
Enum value 'document' was added to enum 'ContentProperty'

- ContentProperty.firstComment <types/ContentProperty.html>
Enum value 'firstComment' was added to enum 'ContentProperty'

- ContentProperty.gif <types/ContentProperty.html>
Enum value 'gif' was added to enum 'ContentProperty'

- ContentProperty.image <types/ContentProperty.html>
Enum value 'image' was added to enum 'ContentProperty'

- ContentProperty.imageAltText <types/ContentProperty.html>
Enum value 'imageAltText' was added to enum 'ContentProperty'

- ContentProperty.linkAttachment <types/ContentProperty.html>
Enum value 'linkAttachment' was added to enum 'ContentProperty'

- ContentProperty.retweetAttachment <types/ContentProperty.html>
Enum value 'retweetAttachment' was added to enum 'ContentProperty'

- ContentProperty.text <types/ContentProperty.html>
Enum value 'text' was added to enum 'ContentProperty'

- ContentProperty.thread <types/ContentProperty.html>
Enum value 'thread' was added to enum 'ContentProperty'

- ContentProperty.video <types/ContentProperty.html>
Enum value 'video' was added to enum 'ContentProperty'

- MediaFormat <types/MediaFormat.html> ⚠️ Experimental
Type 'MediaFormat' was added

- MediaFormat.gif <types/MediaFormat.html>
Enum value 'gif' was added to enum 'MediaFormat'

- MediaFormat.jpeg <types/MediaFormat.html>
Enum value 'jpeg' was added to enum 'MediaFormat'

- MediaFormat.mov <types/MediaFormat.html>
Enum value 'mov' was added to enum 'MediaFormat'

- MediaFormat.mp4 <types/MediaFormat.html>
Enum value 'mp4' was added to enum 'MediaFormat'

- MediaFormat.pdf <types/MediaFormat.html>
Enum value 'pdf' was added to enum 'MediaFormat'

- MediaFormat.png <types/MediaFormat.html>
Enum value 'png' was added to enum 'MediaFormat'

- MediaFormat.webm <types/MediaFormat.html>
Enum value 'webm' was added to enum 'MediaFormat'

- ValidationRule <types/ValidationRule.html> ⚠️ Experimental
Type 'ValidationRule' was added

- ValidationRule.property <types/ValidationRule.html>
Field 'property' was added to interface 'ValidationRule'

- CountRule <types/CountRule.html> ⚠️ Experimental
Type 'CountRule' was added

- CountRule <types/CountRule.html> ⚠️ Experimental
'CountRule' object implements 'ValidationRule' interface

- CountRule.max <types/CountRule.html>
Field 'max' was added to object type 'CountRule'

- CountRule.min <types/CountRule.html>
Field 'min' was added to object type 'CountRule'

- CountRule.property <types/CountRule.html>
Field 'property' was added to object type 'CountRule'

- LengthRule <types/LengthRule.html> ⚠️ Experimental
Type 'LengthRule' was added

- LengthRule <types/LengthRule.html> ⚠️ Experimental
'LengthRule' object implements 'ValidationRule' interface

- LengthRule.maxLength <types/LengthRule.html>
Field 'maxLength' was added to object type 'LengthRule'

- LengthRule.property <types/LengthRule.html>
Field 'property' was added to object type 'LengthRule'

- ExclusiveRule <types/ExclusiveRule.html> ⚠️ Experimental
Type 'ExclusiveRule' was added

- ExclusiveRule <types/ExclusiveRule.html> ⚠️ Experimental
'ExclusiveRule' object implements 'ValidationRule' interface

- ExclusiveRule.conflictsWith <types/ExclusiveRule.html>
Field 'conflictsWith' was added to object type 'ExclusiveRule'

- ExclusiveRule.property <types/ExclusiveRule.html>
Field 'property' was added to object type 'ExclusiveRule'

- RequiresRule <types/RequiresRule.html> ⚠️ Experimental
Type 'RequiresRule' was added

- RequiresRule <types/RequiresRule.html> ⚠️ Experimental
'RequiresRule' object implements 'ValidationRule' interface

- RequiresRule.property <types/RequiresRule.html>
Field 'property' was added to object type 'RequiresRule'

- RequiresRule.requires <types/RequiresRule.html>
Field 'requires' was added to object type 'RequiresRule'

- FileSizeRule <types/FileSizeRule.html> ⚠️ Experimental
Type 'FileSizeRule' was added

- FileSizeRule <types/FileSizeRule.html> ⚠️ Experimental
'FileSizeRule' object implements 'ValidationRule' interface

- FileSizeRule.maxMegabytes <types/FileSizeRule.html>
Field 'maxMegabytes' was added to object type 'FileSizeRule'

- FileSizeRule.property <types/FileSizeRule.html>
Field 'property' was added to object type 'FileSizeRule'

- DurationRule <types/DurationRule.html> ⚠️ Experimental
Type 'DurationRule' was added

- DurationRule <types/DurationRule.html> ⚠️ Experimental
'DurationRule' object implements 'ValidationRule' interface

- DurationRule.maxDurationSeconds <types/DurationRule.html>
Field 'maxDurationSeconds' was added to object type 'DurationRule'

- DurationRule.property <types/DurationRule.html>
Field 'property' was added to object type 'DurationRule'

- FormatRule <types/FormatRule.html> ⚠️ Experimental
Type 'FormatRule' was added

- FormatRule <types/FormatRule.html> ⚠️ Experimental
'FormatRule' object implements 'ValidationRule' interface

- FormatRule.allowedFormats <types/FormatRule.html>
Field 'allowedFormats' was added to object type 'FormatRule'

- FormatRule.property <types/FormatRule.html>
Field 'property' was added to object type 'FormatRule'

- ConfigurationInput <types/ConfigurationInput.html> ⚠️ Experimental
Type 'ConfigurationInput' was added

- ConfigurationInput.organizationId <types/ConfigurationInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'ConfigurationInput'

- EngagementType <types/EngagementType.html> ⚠️ Experimental
Type 'EngagementType' was added

- EngagementType.comment <types/EngagementType.html>
Enum value 'comment' was added to enum 'EngagementType'

- EngagementType.comment <types/EngagementType.html>
Description 'Fetch comments (direct replies to Buffer-managed posts).' was added to enum value 'EngagementType.comment'

- EngagementType.mention <types/EngagementType.html>
Enum value 'mention' was added to enum 'EngagementType'

- EngagementType.mention <types/EngagementType.html>
Description 'Fetch mentions (references to the account across the network).' was added to enum value 'EngagementType.mention'

- Query.configuration <reference.html#field-configuration> ⚠️ Experimental
Field 'configuration' was added to object type 'Query'

- Query.configuration.input <reference.html#field-configuration> ⚠️ Experimental
Argument 'input: ConfigurationInput!' added to field 'Query.configuration'

### September 9, 2026

### Deprecated

- ContentItemAction.viewContentItem <types/ContentItemAction.html>
Enum value 'viewContentItem' (deprecated) was removed from enum 'ContentItemAction'

### Added

- CreateContentItemDraftInput.correlationId <types/CreateContentItemDraftInput.html>
Input field 'correlationId' of type 'Uuid' was added to input object type 'CreateContentItemDraftInput'

### September 8, 2026

### Deprecated

- ContentItemAction.viewContentItem.@deprecated <types/ContentItemAction.html>
Enum value 'ContentItemAction.viewContentItem' was deprecated with reason 'The API no longer returns this value. A read query returns only a content item the actor may read, so the value was true for every item and drove no affordance. Will be removed once this has rolled out.'

- ContentItemAction.viewContentItem.@deprecated <types/ContentItemAction.html>
Directive 'deprecated' was added to enum value 'ContentItemAction.viewContentItem'

- ContentItemAction.viewContentItem.@deprecated.reason <types/ContentItemAction.html>
Argument 'reason' was added to '@deprecated'

### Changed

- ContentItemAction.viewContentItem <types/ContentItemAction.html>
Description for enum value 'ContentItemAction.viewContentItem' changed from 'The actor can view this content item and its body.' to 'The API does not return this value. Read access is not an action a client
can offer, because the API returns only a content item the actor may read.'

- ContentItemAction <types/ContentItemAction.html> ⚠️ Experimental
Description 'Actions the calling actor can take on a `ContentItem`. The server computes
this set from the same rules the content item mutations enforce. A client
reads it to drive UI affordances instead of deriving the rules itself.' on type 'ContentItemAction' has changed to 'Actions the calling actor can take on a `ContentItem`. The server computes
this set from the same rules the content item mutations enforce. A client
reads it to drive UI affordances instead of deriving the rules itself.

The set carries an action only when a client can offer it on this one item.
An action whose answer is the same for every item in a response drives no
affordance, so it stays out. Read access is one of those: the API returns
only a content item the actor may read.'

### September 7, 2026

### Deprecated

- PostMetricType <types/PostMetricType.html>
Description 'List of possible metrics available for a Post.

Values fall into three groups:
- **Cross-network normalized** (reactions, comments, shares, reposts, reach, impressions, views, clicks, engagementRate): Used wherever a concept maps cleanly across networks. Per-network adapters normalize their native names (e.g., Instagram `likes` → `reactions`, Twitter `retweets` → `reposts`).
- **Network-specific** (saves, follows, quotes, viewers, totalTimeWatched, averageTimeWatched, likes): Real metrics that don\'t have a cross-network equivalent. `likes` is intentionally distinct from `reactions` on Facebook — Facebook\'s Graph API surfaces them separately.
- **Aggregation-only** (postCount): Meaningful only on aggregate endpoints; never emitted per-post.

Deprecated values are pre-normalization legacy or tied to features being removed. They\'re kept in the enum for backwards compatibility until clients migrate.' on type 'PostMetricType' has changed to 'List of possible metrics available for a Post.

Values fall into three groups:
- **Cross-network normalized** (reactions, comments, shares, reposts, reach, impressions, views, clicks, engagementRate): Used wherever a concept maps cleanly across networks. Per-network adapters normalize their native names (e.g., Instagram `likes` → `reactions`, Twitter `retweets` → `reposts`).
- **Network-specific** (saves, follows, quotes, viewers, totalTimeWatched, averageTimeWatched, likes, freeSubscriptions, paidSubscriptions): Real metrics that don\'t have a cross-network equivalent. `likes` is intentionally distinct from `reactions` on Facebook — Facebook\'s Graph API surfaces them separately. `freeSubscriptions` and `paidSubscriptions` are Substack\'s per-Note subscription attribution; no other network reports it.
- **Aggregation-only** (postCount): Meaningful only on aggregate endpoints; never emitted per-post.

Deprecated values are pre-normalization legacy or tied to features being removed. They\'re kept in the enum for backwards compatibility until clients migrate.'

### Added

- SubstackPostMetadata <types/SubstackPostMetadata.html>
Type 'SubstackPostMetadata' was added

- SubstackPostMetadata <types/SubstackPostMetadata.html>
'SubstackPostMetadata' object implements 'CommonPostMetadata' interface

- SubstackPostMetadata.annotations <types/SubstackPostMetadata.html>
Field 'annotations' was added to object type 'SubstackPostMetadata'

- SubstackPostMetadata.linkAttachment <types/SubstackPostMetadata.html>
Field 'linkAttachment' was added to object type 'SubstackPostMetadata'

- SubstackPostMetadata.type <types/SubstackPostMetadata.html>
Field 'type' was added to object type 'SubstackPostMetadata'

- SubstackPostMetadataInput <types/SubstackPostMetadataInput.html>
Type 'SubstackPostMetadataInput' was added

- SubstackPostMetadataInput.linkAttachment <types/SubstackPostMetadataInput.html>
Input field 'linkAttachment' of type 'LinkAttachmentInput' was added to input object type 'SubstackPostMetadataInput'

- PostMetricType.freeSubscriptions <types/PostMetricType.html> ⚠️ Experimental
Enum value 'freeSubscriptions' was added to enum 'PostMetricType'

- PostMetricType.freeSubscriptions <types/PostMetricType.html> ⚠️ Experimental
Description 'The number of free subscriptions Substack attributes to this Note.' was added to enum value 'PostMetricType.freeSubscriptions'

- PostMetricType.paidSubscriptions <types/PostMetricType.html> ⚠️ Experimental
Enum value 'paidSubscriptions' was added to enum 'PostMetricType'

- PostMetricType.paidSubscriptions <types/PostMetricType.html> ⚠️ Experimental
Description 'The number of paid subscriptions Substack attributes to this Note.' was added to enum value 'PostMetricType.paidSubscriptions'

- PostMetadata <types/PostMetadata.html>
Member 'SubstackPostMetadata' was added to Union type 'PostMetadata'

- PostInputMetaData.substack <types/PostInputMetaData.html>
Input field 'substack' of type 'SubstackPostMetadataInput' was added to input object type 'PostInputMetaData'

### September 3, 2026

### Changed

- PostMetricType.averageTimeWatched <types/PostMetricType.html>
Description for enum value 'PostMetricType.averageTimeWatched' changed from 'Average time watched, in seconds, for video-style posts (TikTok).' to 'Average time watched, in seconds, for video-style posts (TikTok, Instagram Reels).'

- PostMetricType.totalTimeWatched <types/PostMetricType.html>
Description for enum value 'PostMetricType.totalTimeWatched' changed from 'Total time watched, in minutes, for video-style posts (LinkedIn, TikTok).' to 'Total time watched, in minutes, for video-style posts (LinkedIn, TikTok, Instagram Reels).'

### September 3, 2026

### Deprecated

- PostMetricType <types/PostMetricType.html>
Description 'List of possible metrics available for a Post.

Values fall into three groups:
- **Cross-network normalized** (reactions, comments, shares, reposts, reach, impressions, views, clicks, engagementRate): Used wherever a concept maps cleanly across networks. Per-network adapters normalize their native names (e.g., Instagram `likes` → `reactions`, Twitter `retweets` → `reposts`).
- **Network-specific** (saves, follows, quotes, viewers, totalTimeWatched, likes): Real metrics that don\'t have a cross-network equivalent. `likes` is intentionally distinct from `reactions` on Facebook — Facebook\'s Graph API surfaces them separately.
- **Aggregation-only** (postCount): Meaningful only on aggregate endpoints; never emitted per-post.

Deprecated values are pre-normalization legacy or tied to features being removed. They\'re kept in the enum for backwards compatibility until clients migrate.' on type 'PostMetricType' has changed to 'List of possible metrics available for a Post.

Values fall into three groups:
- **Cross-network normalized** (reactions, comments, shares, reposts, reach, impressions, views, clicks, engagementRate): Used wherever a concept maps cleanly across networks. Per-network adapters normalize their native names (e.g., Instagram `likes` → `reactions`, Twitter `retweets` → `reposts`).
- **Network-specific** (saves, follows, quotes, viewers, totalTimeWatched, averageTimeWatched, likes): Real metrics that don\'t have a cross-network equivalent. `likes` is intentionally distinct from `reactions` on Facebook — Facebook\'s Graph API surfaces them separately.
- **Aggregation-only** (postCount): Meaningful only on aggregate endpoints; never emitted per-post.

Deprecated values are pre-normalization legacy or tied to features being removed. They\'re kept in the enum for backwards compatibility until clients migrate.'

### Added

- PostMetricType.averageTimeWatched <types/PostMetricType.html>
Enum value 'averageTimeWatched' was added to enum 'PostMetricType'

- PostMetricType.averageTimeWatched <types/PostMetricType.html>
Description 'Average time watched, in seconds, for video-style posts (TikTok).' was added to enum value 'PostMetricType.averageTimeWatched'

### Changed

- PostMetricType.totalTimeWatched <types/PostMetricType.html>
Description for enum value 'PostMetricType.totalTimeWatched' changed from 'Total time watched, in minutes, for video-style posts (LinkedIn).' to 'Total time watched, in minutes, for video-style posts (LinkedIn, TikTok).'

### September 3, 2026

### Added

- Service.substack <types/Service.html>
Enum value 'substack' was added to enum 'Service'

### September 2, 2026

### Removed

- PostGroupId <types/PostGroupId.html>
Type 'PostGroupId' was removed

- OrganizationAction <types/OrganizationAction.html>
Type 'OrganizationAction' was removed

### September 2, 2026

### Added

- ContentItemAction <types/ContentItemAction.html> ⚠️ Experimental
Type 'ContentItemAction' was added

- ContentItemAction.deleteContentItem <types/ContentItemAction.html>
Enum value 'deleteContentItem' was added to enum 'ContentItemAction'

- ContentItemAction.deleteContentItem <types/ContentItemAction.html>
Description 'The actor can delete this content item. An item that holds channel-specific
posts gets a second check. The mutation checks each post, so a delete can
still fail.' was added to enum value 'ContentItemAction.deleteContentItem'

- ContentItemAction.updateContentItem <types/ContentItemAction.html>
Enum value 'updateContentItem' was added to enum 'ContentItemAction'

- ContentItemAction.updateContentItem <types/ContentItemAction.html>
Description 'The actor can change this content item\'s title and target date. The actor
can also change the tags and the draft text while the item holds a
channel-less draft.' was added to enum value 'ContentItemAction.updateContentItem'

- ContentItemAction.viewContentItem <types/ContentItemAction.html>
Enum value 'viewContentItem' was added to enum 'ContentItemAction'

- ContentItemAction.viewContentItem <types/ContentItemAction.html>
Description 'The actor can view this content item and its body.' was added to enum value 'ContentItemAction.viewContentItem'

- ContentItem.allowedActions <types/ContentItem.html>
Field 'allowedActions' was added to object type 'ContentItem'

- OrganizationAction.manageFeeds <types/OrganizationAction.html>
Enum value 'manageFeeds' was added to enum 'OrganizationAction'

- OrganizationAction.manageIdeas <types/OrganizationAction.html>
Enum value 'manageIdeas' was added to enum 'OrganizationAction'

- OrganizationAction.manageSavedReplies <types/OrganizationAction.html>
Enum value 'manageSavedReplies' was added to enum 'OrganizationAction'

- OrganizationAction.manageTemplates <types/OrganizationAction.html>
Enum value 'manageTemplates' was added to enum 'OrganizationAction'

- OrganizationAction.viewFeeds <types/OrganizationAction.html>
Enum value 'viewFeeds' was added to enum 'OrganizationAction'

- OrganizationAction.viewIdeas <types/OrganizationAction.html>
Enum value 'viewIdeas' was added to enum 'OrganizationAction'

- OrganizationAction.viewTemplates <types/OrganizationAction.html>
Enum value 'viewTemplates' was added to enum 'OrganizationAction'

### August 27, 2026

### Added

- ContentItemId <types/ContentItemId.html> ⚠️ Experimental
Type 'ContentItemId' was added

- DraftContentId <types/DraftContentId.html> ⚠️ Experimental
Type 'DraftContentId' was added

- ContentItem <types/ContentItem.html> ⚠️ Experimental
Type 'ContentItem' was added

- ContentItem.id <types/ContentItem.html>
Field 'id' was added to object type 'ContentItem'

- ContentItem.accountId <types/ContentItem.html>
Field 'accountId' was added to object type 'ContentItem'

- ContentItem.author <types/ContentItem.html>
Field 'author' was added to object type 'ContentItem'

- ContentItem.body <types/ContentItem.html>
Field 'body' was added to object type 'ContentItem'

- ContentItem.organizationId <types/ContentItem.html>
Field 'organizationId' was added to object type 'ContentItem'

- ContentItem.tags <types/ContentItem.html>
Field 'tags' was added to object type 'ContentItem'

- ContentItem.targetDate <types/ContentItem.html>
Field 'targetDate' was added to object type 'ContentItem'

- ContentItem.title <types/ContentItem.html>
Field 'title' was added to object type 'ContentItem'

- ContentItem.createdAt <types/ContentItem.html>
Field 'createdAt' was added to object type 'ContentItem'

- DraftContent <types/DraftContent.html> ⚠️ Experimental
Type 'DraftContent' was added

- DraftContent.id <types/DraftContent.html>
Field 'id' was added to object type 'DraftContent'

- DraftContent.aiAssisted <types/DraftContent.html>
Field 'aiAssisted' was added to object type 'DraftContent'

- DraftContent.assets <types/DraftContent.html>
Field 'assets' was added to object type 'DraftContent'

- DraftContent.text <types/DraftContent.html>
Field 'text' was added to object type 'DraftContent'

- PostContent <types/PostContent.html> ⚠️ Experimental
Type 'PostContent' was added

- PostContent.posts <types/PostContent.html>
Field 'posts' was added to object type 'PostContent'

- ContentItemBody <types/ContentItemBody.html> ⚠️ Experimental
Type 'ContentItemBody' was added

- ContentItemBody <types/ContentItemBody.html> ⚠️ Experimental
Member 'DraftContent' was added to Union type 'ContentItemBody'

- ContentItemBody <types/ContentItemBody.html> ⚠️ Experimental
Member 'PostContent' was added to Union type 'ContentItemBody'

- CreateContentItemInput <types/CreateContentItemInput.html> ⚠️ Experimental
Type 'CreateContentItemInput' was added

- CreateContentItemInput.organizationId <types/CreateContentItemInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'CreateContentItemInput'

- CreateContentItemInput.posts <types/CreateContentItemInput.html>
Input field 'posts' of type '[CreatePostInput!]!' was added to input object type 'CreateContentItemInput'

- CreateContentItemInput.tagIds <types/CreateContentItemInput.html>
Input field 'tagIds' of type '[TagId!]' was added to input object type 'CreateContentItemInput'

- CreateContentItemInput.targetDate <types/CreateContentItemInput.html>
Input field 'targetDate' of type 'DateTime' was added to input object type 'CreateContentItemInput'

- CreateContentItemInput.title <types/CreateContentItemInput.html>
Input field 'title' of type 'String' was added to input object type 'CreateContentItemInput'

- CreateContentItemSuccess <types/CreateContentItemSuccess.html> ⚠️ Experimental
Type 'CreateContentItemSuccess' was added

- CreateContentItemSuccess.content <types/CreateContentItemSuccess.html>
Field 'content' was added to object type 'CreateContentItemSuccess'

- CreateContentItemVariantInvalidInputError <types/CreateContentItemVariantInvalidInputError.html> ⚠️ Experimental
Type 'CreateContentItemVariantInvalidInputError' was added

- CreateContentItemVariantInvalidInputError <types/CreateContentItemVariantInvalidInputError.html> ⚠️ Experimental
'CreateContentItemVariantInvalidInputError' object implements 'MutationError' interface

- CreateContentItemVariantInvalidInputError.channelId <types/CreateContentItemVariantInvalidInputError.html>
Field 'channelId' was added to object type 'CreateContentItemVariantInvalidInputError'

- CreateContentItemVariantInvalidInputError.message <types/CreateContentItemVariantInvalidInputError.html>
Field 'message' was added to object type 'CreateContentItemVariantInvalidInputError'

- CreateContentItemVariantLimitReachedError <types/CreateContentItemVariantLimitReachedError.html> ⚠️ Experimental
Type 'CreateContentItemVariantLimitReachedError' was added

- CreateContentItemVariantLimitReachedError <types/CreateContentItemVariantLimitReachedError.html> ⚠️ Experimental
'CreateContentItemVariantLimitReachedError' object implements 'MutationError' interface

- CreateContentItemVariantLimitReachedError.channelId <types/CreateContentItemVariantLimitReachedError.html>
Field 'channelId' was added to object type 'CreateContentItemVariantLimitReachedError'

- CreateContentItemVariantLimitReachedError.message <types/CreateContentItemVariantLimitReachedError.html>
Field 'message' was added to object type 'CreateContentItemVariantLimitReachedError'

- CreateContentItemVariantNotFoundError <types/CreateContentItemVariantNotFoundError.html> ⚠️ Experimental
Type 'CreateContentItemVariantNotFoundError' was added

- CreateContentItemVariantNotFoundError <types/CreateContentItemVariantNotFoundError.html> ⚠️ Experimental
'CreateContentItemVariantNotFoundError' object implements 'MutationError' interface

- CreateContentItemVariantNotFoundError.channelId <types/CreateContentItemVariantNotFoundError.html>
Field 'channelId' was added to object type 'CreateContentItemVariantNotFoundError'

- CreateContentItemVariantNotFoundError.message <types/CreateContentItemVariantNotFoundError.html>
Field 'message' was added to object type 'CreateContentItemVariantNotFoundError'

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Type 'CreateContentItemError' was added

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'CreateContentItemError'

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Member 'NotFoundError' was added to Union type 'CreateContentItemError'

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Member 'LimitReachedError' was added to Union type 'CreateContentItemError'

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Member 'CreateContentItemVariantInvalidInputError' was added to Union type 'CreateContentItemError'

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Member 'CreateContentItemVariantLimitReachedError' was added to Union type 'CreateContentItemError'

- CreateContentItemError <types/CreateContentItemError.html> ⚠️ Experimental
Member 'CreateContentItemVariantNotFoundError' was added to Union type 'CreateContentItemError'

- CreateContentItemFailure <types/CreateContentItemFailure.html> ⚠️ Experimental
Type 'CreateContentItemFailure' was added

- CreateContentItemFailure <types/CreateContentItemFailure.html> ⚠️ Experimental
'CreateContentItemFailure' object implements 'MutationError' interface

- CreateContentItemFailure.errors <types/CreateContentItemFailure.html>
Field 'errors' was added to object type 'CreateContentItemFailure'

- CreateContentItemFailure.message <types/CreateContentItemFailure.html>
Field 'message' was added to object type 'CreateContentItemFailure'

- CreateContentItemPayload <types/CreateContentItemPayload.html> ⚠️ Experimental
Type 'CreateContentItemPayload' was added

- CreateContentItemPayload <types/CreateContentItemPayload.html> ⚠️ Experimental
Member 'CreateContentItemSuccess' was added to Union type 'CreateContentItemPayload'

- CreateContentItemPayload <types/CreateContentItemPayload.html> ⚠️ Experimental
Member 'CreateContentItemFailure' was added to Union type 'CreateContentItemPayload'

- DraftContentInput <types/DraftContentInput.html> ⚠️ Experimental
Type 'DraftContentInput' was added

- DraftContentInput.aiAssisted <types/DraftContentInput.html>
Input field 'aiAssisted' of type 'Boolean!' with default value 'false' was added to input object type 'DraftContentInput'

- DraftContentInput.assets <types/DraftContentInput.html>
Input field 'assets' of type '[AssetInput!]!' with default value '[]' was added to input object type 'DraftContentInput'

- DraftContentInput.text <types/DraftContentInput.html>
Input field 'text' of type 'String!' was added to input object type 'DraftContentInput'

- CreateContentItemDraftInput <types/CreateContentItemDraftInput.html> ⚠️ Experimental
Type 'CreateContentItemDraftInput' was added

- CreateContentItemDraftInput.draft <types/CreateContentItemDraftInput.html>
Input field 'draft' of type 'DraftContentInput!' was added to input object type 'CreateContentItemDraftInput'

- CreateContentItemDraftInput.organizationId <types/CreateContentItemDraftInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'CreateContentItemDraftInput'

- CreateContentItemDraftInput.tagIds <types/CreateContentItemDraftInput.html>
Input field 'tagIds' of type '[TagId!]' was added to input object type 'CreateContentItemDraftInput'

- CreateContentItemDraftInput.targetDate <types/CreateContentItemDraftInput.html>
Input field 'targetDate' of type 'DateTime' was added to input object type 'CreateContentItemDraftInput'

- CreateContentItemDraftInput.title <types/CreateContentItemDraftInput.html>
Input field 'title' of type 'String' was added to input object type 'CreateContentItemDraftInput'

- CreateContentItemDraftSuccess <types/CreateContentItemDraftSuccess.html> ⚠️ Experimental
Type 'CreateContentItemDraftSuccess' was added

- CreateContentItemDraftSuccess.contentItem <types/CreateContentItemDraftSuccess.html>
Field 'contentItem' was added to object type 'CreateContentItemDraftSuccess'

- CreateContentItemDraftFailure <types/CreateContentItemDraftFailure.html> ⚠️ Experimental
Type 'CreateContentItemDraftFailure' was added

- CreateContentItemDraftFailure <types/CreateContentItemDraftFailure.html> ⚠️ Experimental
'CreateContentItemDraftFailure' object implements 'MutationError' interface

- CreateContentItemDraftFailure.errors <types/CreateContentItemDraftFailure.html>
Field 'errors' was added to object type 'CreateContentItemDraftFailure'

- CreateContentItemDraftFailure.message <types/CreateContentItemDraftFailure.html>
Field 'message' was added to object type 'CreateContentItemDraftFailure'

- CreateContentItemDraftPayload <types/CreateContentItemDraftPayload.html> ⚠️ Experimental
Type 'CreateContentItemDraftPayload' was added

- CreateContentItemDraftPayload <types/CreateContentItemDraftPayload.html> ⚠️ Experimental
Member 'CreateContentItemDraftSuccess' was added to Union type 'CreateContentItemDraftPayload'

- CreateContentItemDraftPayload <types/CreateContentItemDraftPayload.html> ⚠️ Experimental
Member 'CreateContentItemDraftFailure' was added to Union type 'CreateContentItemDraftPayload'

- UpdateContentItemInput <types/UpdateContentItemInput.html> ⚠️ Experimental
Type 'UpdateContentItemInput' was added

- UpdateContentItemInput.id <types/UpdateContentItemInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'UpdateContentItemInput'

- UpdateContentItemInput.targetDate <types/UpdateContentItemInput.html>
Input field 'targetDate' of type 'DateTime' was added to input object type 'UpdateContentItemInput'

- UpdateContentItemInput.title <types/UpdateContentItemInput.html>
Input field 'title' of type 'String' was added to input object type 'UpdateContentItemInput'

- UpdateContentItemSuccess <types/UpdateContentItemSuccess.html> ⚠️ Experimental
Type 'UpdateContentItemSuccess' was added

- UpdateContentItemSuccess.contentItem <types/UpdateContentItemSuccess.html>
Field 'contentItem' was added to object type 'UpdateContentItemSuccess'

- UpdateContentItemFailure <types/UpdateContentItemFailure.html> ⚠️ Experimental
Type 'UpdateContentItemFailure' was added

- UpdateContentItemFailure <types/UpdateContentItemFailure.html> ⚠️ Experimental
'UpdateContentItemFailure' object implements 'MutationError' interface

- UpdateContentItemFailure.errors <types/UpdateContentItemFailure.html>
Field 'errors' was added to object type 'UpdateContentItemFailure'

- UpdateContentItemFailure.message <types/UpdateContentItemFailure.html>
Field 'message' was added to object type 'UpdateContentItemFailure'

- UpdateContentItemPayload <types/UpdateContentItemPayload.html> ⚠️ Experimental
Type 'UpdateContentItemPayload' was added

- UpdateContentItemPayload <types/UpdateContentItemPayload.html> ⚠️ Experimental
Member 'UpdateContentItemSuccess' was added to Union type 'UpdateContentItemPayload'

- UpdateContentItemPayload <types/UpdateContentItemPayload.html> ⚠️ Experimental
Member 'UpdateContentItemFailure' was added to Union type 'UpdateContentItemPayload'

- UpdateContentItemDraftInput <types/UpdateContentItemDraftInput.html> ⚠️ Experimental
Type 'UpdateContentItemDraftInput' was added

- UpdateContentItemDraftInput.id <types/UpdateContentItemDraftInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'UpdateContentItemDraftInput'

- UpdateContentItemDraftInput.draft <types/UpdateContentItemDraftInput.html>
Input field 'draft' of type 'DraftContentInput!' was added to input object type 'UpdateContentItemDraftInput'

- UpdateContentItemDraftInput.tagIds <types/UpdateContentItemDraftInput.html>
Input field 'tagIds' of type '[TagId!]' was added to input object type 'UpdateContentItemDraftInput'

- UpdateContentItemDraftInput.targetDate <types/UpdateContentItemDraftInput.html>
Input field 'targetDate' of type 'DateTime' was added to input object type 'UpdateContentItemDraftInput'

- UpdateContentItemDraftSuccess <types/UpdateContentItemDraftSuccess.html> ⚠️ Experimental
Type 'UpdateContentItemDraftSuccess' was added

- UpdateContentItemDraftSuccess.contentItem <types/UpdateContentItemDraftSuccess.html>
Field 'contentItem' was added to object type 'UpdateContentItemDraftSuccess'

- ContentItemStateError <types/ContentItemStateError.html> ⚠️ Experimental
Type 'ContentItemStateError' was added

- ContentItemStateError <types/ContentItemStateError.html> ⚠️ Experimental
'ContentItemStateError' object implements 'MutationError' interface

- ContentItemStateError.message <types/ContentItemStateError.html>
Field 'message' was added to object type 'ContentItemStateError'

- UpdateContentItemDraftError <types/UpdateContentItemDraftError.html> ⚠️ Experimental
Type 'UpdateContentItemDraftError' was added

- UpdateContentItemDraftError <types/UpdateContentItemDraftError.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'UpdateContentItemDraftError'

- UpdateContentItemDraftError <types/UpdateContentItemDraftError.html> ⚠️ Experimental
Member 'ContentItemStateError' was added to Union type 'UpdateContentItemDraftError'

- UpdateContentItemDraftFailure <types/UpdateContentItemDraftFailure.html> ⚠️ Experimental
Type 'UpdateContentItemDraftFailure' was added

- UpdateContentItemDraftFailure <types/UpdateContentItemDraftFailure.html> ⚠️ Experimental
'UpdateContentItemDraftFailure' object implements 'MutationError' interface

- UpdateContentItemDraftFailure.errors <types/UpdateContentItemDraftFailure.html>
Field 'errors' was added to object type 'UpdateContentItemDraftFailure'

- UpdateContentItemDraftFailure.message <types/UpdateContentItemDraftFailure.html>
Field 'message' was added to object type 'UpdateContentItemDraftFailure'

- UpdateContentItemDraftPayload <types/UpdateContentItemDraftPayload.html> ⚠️ Experimental
Type 'UpdateContentItemDraftPayload' was added

- UpdateContentItemDraftPayload <types/UpdateContentItemDraftPayload.html> ⚠️ Experimental
Member 'UpdateContentItemDraftSuccess' was added to Union type 'UpdateContentItemDraftPayload'

- UpdateContentItemDraftPayload <types/UpdateContentItemDraftPayload.html> ⚠️ Experimental
Member 'UpdateContentItemDraftFailure' was added to Union type 'UpdateContentItemDraftPayload'

- PromoteContentItemDraftToPostsInput <types/PromoteContentItemDraftToPostsInput.html> ⚠️ Experimental
Type 'PromoteContentItemDraftToPostsInput' was added

- PromoteContentItemDraftToPostsInput.id <types/PromoteContentItemDraftToPostsInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'PromoteContentItemDraftToPostsInput'

- PromoteContentItemDraftToPostsInput.posts <types/PromoteContentItemDraftToPostsInput.html>
Input field 'posts' of type '[CreatePostInput!]!' was added to input object type 'PromoteContentItemDraftToPostsInput'

- PromoteContentItemDraftToPostsInput.tagIds <types/PromoteContentItemDraftToPostsInput.html>
Input field 'tagIds' of type '[TagId!]' was added to input object type 'PromoteContentItemDraftToPostsInput'

- PromoteContentItemDraftToPostsSuccess <types/PromoteContentItemDraftToPostsSuccess.html> ⚠️ Experimental
Type 'PromoteContentItemDraftToPostsSuccess' was added

- PromoteContentItemDraftToPostsSuccess.contentItem <types/PromoteContentItemDraftToPostsSuccess.html>
Field 'contentItem' was added to object type 'PromoteContentItemDraftToPostsSuccess'

- PostChannelNotFoundError <types/PostChannelNotFoundError.html> ⚠️ Experimental
Type 'PostChannelNotFoundError' was added

- PostChannelNotFoundError <types/PostChannelNotFoundError.html> ⚠️ Experimental
'PostChannelNotFoundError' object implements 'MutationError' interface

- PostChannelNotFoundError.channelId <types/PostChannelNotFoundError.html>
Field 'channelId' was added to object type 'PostChannelNotFoundError'

- PostChannelNotFoundError.message <types/PostChannelNotFoundError.html>
Field 'message' was added to object type 'PostChannelNotFoundError'

- PostInvalidInputError <types/PostInvalidInputError.html> ⚠️ Experimental
Type 'PostInvalidInputError' was added

- PostInvalidInputError <types/PostInvalidInputError.html> ⚠️ Experimental
'PostInvalidInputError' object implements 'MutationError' interface

- PostInvalidInputError.channelId <types/PostInvalidInputError.html>
Field 'channelId' was added to object type 'PostInvalidInputError'

- PostInvalidInputError.message <types/PostInvalidInputError.html>
Field 'message' was added to object type 'PostInvalidInputError'

- PostLimitReachedError <types/PostLimitReachedError.html> ⚠️ Experimental
Type 'PostLimitReachedError' was added

- PostLimitReachedError <types/PostLimitReachedError.html> ⚠️ Experimental
'PostLimitReachedError' object implements 'MutationError' interface

- PostLimitReachedError.channelId <types/PostLimitReachedError.html>
Field 'channelId' was added to object type 'PostLimitReachedError'

- PostLimitReachedError.message <types/PostLimitReachedError.html>
Field 'message' was added to object type 'PostLimitReachedError'

- PromoteContentItemDraftToPostsError <types/PromoteContentItemDraftToPostsError.html> ⚠️ Experimental
Type 'PromoteContentItemDraftToPostsError' was added

- PromoteContentItemDraftToPostsError <types/PromoteContentItemDraftToPostsError.html> ⚠️ Experimental
Member 'ContentItemStateError' was added to Union type 'PromoteContentItemDraftToPostsError'

- PromoteContentItemDraftToPostsError <types/PromoteContentItemDraftToPostsError.html> ⚠️ Experimental
Member 'InvalidInputError' was added to Union type 'PromoteContentItemDraftToPostsError'

- PromoteContentItemDraftToPostsError <types/PromoteContentItemDraftToPostsError.html> ⚠️ Experimental
Member 'PostChannelNotFoundError' was added to Union type 'PromoteContentItemDraftToPostsError'

- PromoteContentItemDraftToPostsError <types/PromoteContentItemDraftToPostsError.html> ⚠️ Experimental
Member 'PostInvalidInputError' was added to Union type 'PromoteContentItemDraftToPostsError'

- PromoteContentItemDraftToPostsError <types/PromoteContentItemDraftToPostsError.html> ⚠️ Experimental
Member 'PostLimitReachedError' was added to Union type 'PromoteContentItemDraftToPostsError'

- PromoteContentItemDraftToPostsFailure <types/PromoteContentItemDraftToPostsFailure.html> ⚠️ Experimental
Type 'PromoteContentItemDraftToPostsFailure' was added

- PromoteContentItemDraftToPostsFailure <types/PromoteContentItemDraftToPostsFailure.html> ⚠️ Experimental
'PromoteContentItemDraftToPostsFailure' object implements 'MutationError' interface

- PromoteContentItemDraftToPostsFailure.errors <types/PromoteContentItemDraftToPostsFailure.html>
Field 'errors' was added to object type 'PromoteContentItemDraftToPostsFailure'

- PromoteContentItemDraftToPostsFailure.message <types/PromoteContentItemDraftToPostsFailure.html>
Field 'message' was added to object type 'PromoteContentItemDraftToPostsFailure'

- PromoteContentItemDraftToPostsPayload <types/PromoteContentItemDraftToPostsPayload.html> ⚠️ Experimental
Type 'PromoteContentItemDraftToPostsPayload' was added

- PromoteContentItemDraftToPostsPayload <types/PromoteContentItemDraftToPostsPayload.html> ⚠️ Experimental
Member 'PromoteContentItemDraftToPostsSuccess' was added to Union type 'PromoteContentItemDraftToPostsPayload'

- PromoteContentItemDraftToPostsPayload <types/PromoteContentItemDraftToPostsPayload.html> ⚠️ Experimental
Member 'PromoteContentItemDraftToPostsFailure' was added to Union type 'PromoteContentItemDraftToPostsPayload'

- DeleteContentItemInput <types/DeleteContentItemInput.html> ⚠️ Experimental
Type 'DeleteContentItemInput' was added

- DeleteContentItemInput.id <types/DeleteContentItemInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'DeleteContentItemInput'

- PostNotDeletableError <types/PostNotDeletableError.html> ⚠️ Experimental
Type 'PostNotDeletableError' was added

- PostNotDeletableError <types/PostNotDeletableError.html> ⚠️ Experimental
'PostNotDeletableError' object implements 'MutationError' interface

- PostNotDeletableError.channelId <types/PostNotDeletableError.html>
Field 'channelId' was added to object type 'PostNotDeletableError'

- PostNotDeletableError.message <types/PostNotDeletableError.html>
Field 'message' was added to object type 'PostNotDeletableError'

- DeleteContentItemFailure <types/DeleteContentItemFailure.html> ⚠️ Experimental
Type 'DeleteContentItemFailure' was added

- DeleteContentItemFailure <types/DeleteContentItemFailure.html> ⚠️ Experimental
'DeleteContentItemFailure' object implements 'MutationError' interface

- DeleteContentItemFailure.errors <types/DeleteContentItemFailure.html>
Field 'errors' was added to object type 'DeleteContentItemFailure'

- DeleteContentItemFailure.message <types/DeleteContentItemFailure.html>
Field 'message' was added to object type 'DeleteContentItemFailure'

- DeleteContentItemPayload <types/DeleteContentItemPayload.html> ⚠️ Experimental
Type 'DeleteContentItemPayload' was added

- DeleteContentItemPayload <types/DeleteContentItemPayload.html> ⚠️ Experimental
Member 'EmptySuccess' was added to Union type 'DeleteContentItemPayload'

- DeleteContentItemPayload <types/DeleteContentItemPayload.html> ⚠️ Experimental
Member 'DeleteContentItemFailure' was added to Union type 'DeleteContentItemPayload'

- ContentItemInput <types/ContentItemInput.html> ⚠️ Experimental
Type 'ContentItemInput' was added

- ContentItemInput.id <types/ContentItemInput.html>
Input field 'id' of type 'ContentItemId!' was added to input object type 'ContentItemInput'

- ContentItemStatus <types/ContentItemStatus.html> ⚠️ Experimental
Type 'ContentItemStatus' was added

- ContentItemStatus.draftContent <types/ContentItemStatus.html>
Enum value 'draftContent' was added to enum 'ContentItemStatus'

- ContentItemStatus.draftContent <types/ContentItemStatus.html>
Description 'The content item holds a channel-less draft.' was added to enum value 'ContentItemStatus.draftContent'

- ContentItemStatus.postContent <types/ContentItemStatus.html>
Enum value 'postContent' was added to enum 'ContentItemStatus'

- ContentItemStatus.postContent <types/ContentItemStatus.html>
Description 'The content item holds channel-specific posts.' was added to enum value 'ContentItemStatus.postContent'

- ContentItemSortableKey <types/ContentItemSortableKey.html> ⚠️ Experimental
Type 'ContentItemSortableKey' was added

- ContentItemSortableKey.targetDate <types/ContentItemSortableKey.html>
Enum value 'targetDate' was added to enum 'ContentItemSortableKey'

- ContentItemSortableKey.targetDate <types/ContentItemSortableKey.html>
Description 'Sort by the content item\'s target date, the date it is planned for. Content
items with no target date sort first in ascending order.' was added to enum value 'ContentItemSortableKey.targetDate'

- ContentItemSortableKey.createdAt <types/ContentItemSortableKey.html>
Enum value 'createdAt' was added to enum 'ContentItemSortableKey'

- ContentItemSortableKey.createdAt <types/ContentItemSortableKey.html>
Description 'Sort by the date the content item was created.' was added to enum value 'ContentItemSortableKey.createdAt'

- ContentItemsSortInput <types/ContentItemsSortInput.html> ⚠️ Experimental
Type 'ContentItemsSortInput' was added

- ContentItemsSortInput.direction <types/ContentItemsSortInput.html>
Input field 'direction' of type 'SortDirection!' was added to input object type 'ContentItemsSortInput'

- ContentItemsSortInput.field <types/ContentItemsSortInput.html>
Input field 'field' of type 'ContentItemSortableKey!' was added to input object type 'ContentItemsSortInput'

- ContentItemsTargetDateFilter <types/ContentItemsTargetDateFilter.html> ⚠️ Experimental
Type 'ContentItemsTargetDateFilter' was added

- ContentItemsTargetDateFilter.presence <types/ContentItemsTargetDateFilter.html>
Input field 'presence' of type 'DateTimePresence' was added to input object type 'ContentItemsTargetDateFilter'

- ContentItemsTargetDateFilter.range <types/ContentItemsTargetDateFilter.html>
Input field 'range' of type 'DateTimeComparator' was added to input object type 'ContentItemsTargetDateFilter'

- ContentItemsTargetDateFilter.@oneOf <types/ContentItemsTargetDateFilter.html>
Directive 'oneOf' was added to input object 'ContentItemsTargetDateFilter'

- ContentItemsFilter <types/ContentItemsFilter.html> ⚠️ Experimental
Type 'ContentItemsFilter' was added

- ContentItemsFilter.contentStatus <types/ContentItemsFilter.html>
Input field 'contentStatus' of type 'ContentItemStatus' was added to input object type 'ContentItemsFilter'

- ContentItemsFilter.tags <types/ContentItemsFilter.html>
Input field 'tags' of type 'TagComparator' was added to input object type 'ContentItemsFilter'

- ContentItemsFilter.targetDate <types/ContentItemsFilter.html>
Input field 'targetDate' of type 'ContentItemsTargetDateFilter' was added to input object type 'ContentItemsFilter'

- ContentItemsInput <types/ContentItemsInput.html> ⚠️ Experimental
Type 'ContentItemsInput' was added

- ContentItemsInput.filter <types/ContentItemsInput.html>
Input field 'filter' of type 'ContentItemsFilter' was added to input object type 'ContentItemsInput'

- ContentItemsInput.organizationId <types/ContentItemsInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'ContentItemsInput'

- ContentItemsInput.sort <types/ContentItemsInput.html>
Input field 'sort' of type '[ContentItemsSortInput!]' was added to input object type 'ContentItemsInput'

- ContentItemEdge <types/ContentItemEdge.html> ⚠️ Experimental
Type 'ContentItemEdge' was added

- ContentItemEdge.cursor <types/ContentItemEdge.html>
Field 'cursor' was added to object type 'ContentItemEdge'

- ContentItemEdge.node <types/ContentItemEdge.html>
Field 'node' was added to object type 'ContentItemEdge'

- ContentItemsConnection <types/ContentItemsConnection.html> ⚠️ Experimental
Type 'ContentItemsConnection' was added

- ContentItemsConnection.edges <types/ContentItemsConnection.html>
Field 'edges' was added to object type 'ContentItemsConnection'

- ContentItemsConnection.pageInfo <types/ContentItemsConnection.html>
Field 'pageInfo' was added to object type 'ContentItemsConnection'

- ContentItemsConnection.totalCount <types/ContentItemsConnection.html>
Field 'totalCount' was added to object type 'ContentItemsConnection'

- Query.contentItem <reference.html#field-contentItem> ⚠️ Experimental
Field 'contentItem' was added to object type 'Query'

- Query.contentItem.input <reference.html#field-contentItem> ⚠️ Experimental
Argument 'input: ContentItemInput!' added to field 'Query.contentItem'

- Query.contentItems <reference.html#field-contentItems> ⚠️ Experimental
Field 'contentItems' was added to object type 'Query'

- Query.contentItems.after <reference.html#field-contentItems> ⚠️ Experimental
Argument 'after: String' added to field 'Query.contentItems'

- Query.contentItems.first <reference.html#field-contentItems> ⚠️ Experimental
Argument 'first: Int' added to field 'Query.contentItems'

- Query.contentItems.input <reference.html#field-contentItems> ⚠️ Experimental
Argument 'input: ContentItemsInput!' added to field 'Query.contentItems'

- Mutation.createContentItem <reference.html#field-createContentItem> ⚠️ Experimental
Field 'createContentItem' was added to object type 'Mutation'

- Mutation.createContentItem.input <reference.html#field-createContentItem> ⚠️ Experimental
Argument 'input: CreateContentItemInput!' added to field 'Mutation.createContentItem'

- Mutation.createContentItemDraft <reference.html#field-createContentItemDraft> ⚠️ Experimental
Field 'createContentItemDraft' was added to object type 'Mutation'

- Mutation.createContentItemDraft.input <reference.html#field-createContentItemDraft> ⚠️ Experimental
Argument 'input: CreateContentItemDraftInput!' added to field 'Mutation.createContentItemDraft'

- Mutation.deleteContentItem <reference.html#field-deleteContentItem> ⚠️ Experimental
Field 'deleteContentItem' was added to object type 'Mutation'

- Mutation.deleteContentItem.input <reference.html#field-deleteContentItem> ⚠️ Experimental
Argument 'input: DeleteContentItemInput!' added to field 'Mutation.deleteContentItem'

- Mutation.promoteContentItemDraftToPosts <reference.html#field-promoteContentItemDraftToPosts> ⚠️ Experimental
Field 'promoteContentItemDraftToPosts' was added to object type 'Mutation'

- Mutation.promoteContentItemDraftToPosts.input <reference.html#field-promoteContentItemDraftToPosts> ⚠️ Experimental
Argument 'input: PromoteContentItemDraftToPostsInput!' added to field 'Mutation.promoteContentItemDraftToPosts'

- Mutation.updateContentItem <reference.html#field-updateContentItem> ⚠️ Experimental
Field 'updateContentItem' was added to object type 'Mutation'

- Mutation.updateContentItem.input <reference.html#field-updateContentItem> ⚠️ Experimental
Argument 'input: UpdateContentItemInput!' added to field 'Mutation.updateContentItem'

- Mutation.updateContentItemDraft <reference.html#field-updateContentItemDraft> ⚠️ Experimental
Field 'updateContentItemDraft' was added to object type 'Mutation'

- Mutation.updateContentItemDraft.input <reference.html#field-updateContentItemDraft> ⚠️ Experimental
Argument 'input: UpdateContentItemDraftInput!' added to field 'Mutation.updateContentItemDraft'

### August 26, 2026

### Added

- ChannelAction.exportInsights <types/ChannelAction.html>
Enum value 'exportInsights' was added to enum 'ChannelAction'

### August 17, 2026

### Deprecated

- AssetInput.link.@deprecated <types/AssetInput.html>
Directive 'deprecated' was added to input field 'link' in input object 'AssetInput'

- AssetInput.link.@deprecated.reason <types/AssetInput.html>
Argument 'reason' was added to '@deprecated'

- ThreadedPost.linkAttachment.@deprecated <types/ThreadedPost.html>
Field 'ThreadedPost.linkAttachment' is deprecated

- ThreadedPost.linkAttachment.@deprecated <types/ThreadedPost.html>
Directive 'deprecated' was added to field 'ThreadedPost.linkAttachment'

- ThreadedPost.linkAttachment.@deprecated.reason <types/ThreadedPost.html>
Argument 'reason' was added to '@deprecated'

### Added

- ThreadItemBlueskyMetadata <types/ThreadItemBlueskyMetadata.html>
Type 'ThreadItemBlueskyMetadata' was added

- ThreadItemBlueskyMetadata.linkAttachment <types/ThreadItemBlueskyMetadata.html>
Field 'linkAttachment' was added to object type 'ThreadItemBlueskyMetadata'

- ThreadItemThreadsMetadata <types/ThreadItemThreadsMetadata.html>
Type 'ThreadItemThreadsMetadata' was added

- ThreadItemThreadsMetadata.linkAttachment <types/ThreadItemThreadsMetadata.html>
Field 'linkAttachment' was added to object type 'ThreadItemThreadsMetadata'

- ThreadItemMetadata <types/ThreadItemMetadata.html>
Type 'ThreadItemMetadata' was added

- ThreadItemMetadata.bluesky <types/ThreadItemMetadata.html>
Field 'bluesky' was added to object type 'ThreadItemMetadata'

- ThreadItemMetadata.threads <types/ThreadItemMetadata.html>
Field 'threads' was added to object type 'ThreadItemMetadata'

- ThreadItemBlueskyMetadataInput <types/ThreadItemBlueskyMetadataInput.html>
Type 'ThreadItemBlueskyMetadataInput' was added

- ThreadItemBlueskyMetadataInput.linkAttachment <types/ThreadItemBlueskyMetadataInput.html>
Input field 'linkAttachment' of type 'LinkAttachmentInput' was added to input object type 'ThreadItemBlueskyMetadataInput'

- ThreadItemThreadsMetadataInput <types/ThreadItemThreadsMetadataInput.html>
Type 'ThreadItemThreadsMetadataInput' was added

- ThreadItemThreadsMetadataInput.linkAttachment <types/ThreadItemThreadsMetadataInput.html>
Input field 'linkAttachment' of type 'LinkAttachmentInput' was added to input object type 'ThreadItemThreadsMetadataInput'

- ThreadItemMetadataInput <types/ThreadItemMetadataInput.html>
Type 'ThreadItemMetadataInput' was added

- ThreadItemMetadataInput.bluesky <types/ThreadItemMetadataInput.html>
Input field 'bluesky' of type 'ThreadItemBlueskyMetadataInput' was added to input object type 'ThreadItemMetadataInput'

- ThreadItemMetadataInput.threads <types/ThreadItemMetadataInput.html>
Input field 'threads' of type 'ThreadItemThreadsMetadataInput' was added to input object type 'ThreadItemMetadataInput'

- ThreadedPost.metadata <types/ThreadedPost.html>
Field 'metadata' was added to object type 'ThreadedPost'

- ThreadedPostInput.metadata <types/ThreadedPostInput.html>
Input field 'metadata' of type 'ThreadItemMetadataInput' was added to input object type 'ThreadedPostInput'

### August 13, 2026

### Added

- PostsFiltersInput.postTypes <types/PostsFiltersInput.html> ⚠️ Experimental
Input field 'postTypes' of type '[PostType!]' was added to input object type 'PostsFiltersInput'

### August 11, 2026

### Added

- LinkAttachmentThumbnailInput <types/LinkAttachmentThumbnailInput.html>
Type 'LinkAttachmentThumbnailInput' was added

- LinkAttachmentThumbnailInput.url <types/LinkAttachmentThumbnailInput.html>
Input field 'url' of type 'String!' was added to input object type 'LinkAttachmentThumbnailInput'

- LinkAttachmentInput.description <types/LinkAttachmentInput.html>
Input field 'description' of type 'String' was added to input object type 'LinkAttachmentInput'

- LinkAttachmentInput.thumbnail <types/LinkAttachmentInput.html>
Input field 'thumbnail' of type 'LinkAttachmentThumbnailInput' was added to input object type 'LinkAttachmentInput'

- LinkAttachmentInput.title <types/LinkAttachmentInput.html>
Input field 'title' of type 'String' was added to input object type 'LinkAttachmentInput'

### August 5, 2026

### Changed

- EditPostInput.schedulingType <types/EditPostInput.html>
Input field 'EditPostInput.schedulingType' changed type from 'SchedulingType!' to 'SchedulingType'

- SchedulingType.automatic <types/SchedulingType.html>
Description for enum value 'SchedulingType.automatic' changed from 'The post was created natively on the social network using automatic publishing' to 'Buffer\'s publishing workers send the post, with nobody having to act'

- SchedulingType.notification <types/SchedulingType.html>
Description for enum value 'SchedulingType.notification' changed from 'The post was created natively on the social network using notification publishing' to 'Buffer reminds someone to publish the post by hand'

### August 4, 2026

### Added

- ConnectedApp.scopes <types/ConnectedApp.html>
Field 'scopes' was added to object type 'ConnectedApp'

### July 28, 2026

### Added

- ConnectedAppCategory <types/ConnectedAppCategory.html>
Type 'ConnectedAppCategory' was added

- ConnectedAppCategory.mcp <types/ConnectedAppCategory.html>
Enum value 'mcp' was added to enum 'ConnectedAppCategory'

- ConnectedAppCategory.mcp <types/ConnectedAppCategory.html>
Description 'An MCP client connection.' was added to enum value 'ConnectedAppCategory.mcp'

- ConnectedApp.category <types/ConnectedApp.html>
Field 'category' was added to object type 'ConnectedApp'

### July 28, 2026

### Added

- PostApprovalChange <types/PostApprovalChange.html>
Type 'PostApprovalChange' was added

- PostApprovalChange.request <types/PostApprovalChange.html>
Enum value 'request' was added to enum 'PostApprovalChange'

- PostApprovalChange.request <types/PostApprovalChange.html>
Description 'Submit the draft for approval.' was added to enum value 'PostApprovalChange.request'

- PostApprovalChange.revert <types/PostApprovalChange.html>
Enum value 'revert' was added to enum 'PostApprovalChange'

- PostApprovalChange.revert <types/PostApprovalChange.html>
Description 'Withdraw a pending approval request, returning the post to a plain draft.' was added to enum value 'PostApprovalChange.revert'

- CreatePostInput.needsApproval <types/CreatePostInput.html>
Input field 'needsApproval' of type 'Boolean!' with default value 'false' was added to input object type 'CreatePostInput'

- EditPostInput.approvalChange <types/EditPostInput.html>
Input field 'approvalChange' of type 'PostApprovalChange' was added to input object type 'EditPostInput'

### July 28, 2026

### Added

- TagColorName <types/TagColorName.html>
Type 'TagColorName' was added

- TagColorName.blue <types/TagColorName.html>
Enum value 'blue' was added to enum 'TagColorName'

- TagColorName.blue <types/TagColorName.html>
Description 'The standard blue palette color.' was added to enum value 'TagColorName.blue'

- TagColorName.blueLight <types/TagColorName.html>
Enum value 'blueLight' was added to enum 'TagColorName'

- TagColorName.blueLight <types/TagColorName.html>
Description 'The lighter blue palette color.' was added to enum value 'TagColorName.blueLight'

- TagColorName.gray <types/TagColorName.html>
Enum value 'gray' was added to enum 'TagColorName'

- TagColorName.gray <types/TagColorName.html>
Description 'The standard gray palette color.' was added to enum value 'TagColorName.gray'

- TagColorName.grayLight <types/TagColorName.html>
Enum value 'grayLight' was added to enum 'TagColorName'

- TagColorName.grayLight <types/TagColorName.html>
Description 'The lighter gray palette color.' was added to enum value 'TagColorName.grayLight'

- TagColorName.green <types/TagColorName.html>
Enum value 'green' was added to enum 'TagColorName'

- TagColorName.green <types/TagColorName.html>
Description 'The standard green palette color.' was added to enum value 'TagColorName.green'

- TagColorName.greenLight <types/TagColorName.html>
Enum value 'greenLight' was added to enum 'TagColorName'

- TagColorName.greenLight <types/TagColorName.html>
Description 'The lighter green palette color.' was added to enum value 'TagColorName.greenLight'

- TagColorName.orange <types/TagColorName.html>
Enum value 'orange' was added to enum 'TagColorName'

- TagColorName.orange <types/TagColorName.html>
Description 'The standard orange palette color.' was added to enum value 'TagColorName.orange'

- TagColorName.orangeLight <types/TagColorName.html>
Enum value 'orangeLight' was added to enum 'TagColorName'

- TagColorName.orangeLight <types/TagColorName.html>
Description 'The lighter orange palette color.' was added to enum value 'TagColorName.orangeLight'

- TagColorName.pink <types/TagColorName.html>
Enum value 'pink' was added to enum 'TagColorName'

- TagColorName.pink <types/TagColorName.html>
Description 'The standard pink palette color.' was added to enum value 'TagColorName.pink'

- TagColorName.pinkLight <types/TagColorName.html>
Enum value 'pinkLight' was added to enum 'TagColorName'

- TagColorName.pinkLight <types/TagColorName.html>
Description 'The lighter pink palette color.' was added to enum value 'TagColorName.pinkLight'

- TagColorName.purple <types/TagColorName.html>
Enum value 'purple' was added to enum 'TagColorName'

- TagColorName.purple <types/TagColorName.html>
Description 'The standard purple palette color.' was added to enum value 'TagColorName.purple'

- TagColorName.purpleLight <types/TagColorName.html>
Enum value 'purpleLight' was added to enum 'TagColorName'

- TagColorName.purpleLight <types/TagColorName.html>
Description 'The lighter purple palette color.' was added to enum value 'TagColorName.purpleLight'

- TagColorName.red <types/TagColorName.html>
Enum value 'red' was added to enum 'TagColorName'

- TagColorName.red <types/TagColorName.html>
Description 'The standard red palette color.' was added to enum value 'TagColorName.red'

- TagColorName.redLight <types/TagColorName.html>
Enum value 'redLight' was added to enum 'TagColorName'

- TagColorName.redLight <types/TagColorName.html>
Description 'The lighter red palette color.' was added to enum value 'TagColorName.redLight'

- TagColorName.teal <types/TagColorName.html>
Enum value 'teal' was added to enum 'TagColorName'

- TagColorName.teal <types/TagColorName.html>
Description 'The standard teal palette color.' was added to enum value 'TagColorName.teal'

- TagColorName.tealLight <types/TagColorName.html>
Enum value 'tealLight' was added to enum 'TagColorName'

- TagColorName.tealLight <types/TagColorName.html>
Description 'The lighter teal palette color.' was added to enum value 'TagColorName.tealLight'

- TagColorName.yellow <types/TagColorName.html>
Enum value 'yellow' was added to enum 'TagColorName'

- TagColorName.yellow <types/TagColorName.html>
Description 'The standard yellow palette color.' was added to enum value 'TagColorName.yellow'

- TagColorName.yellowLight <types/TagColorName.html>
Enum value 'yellowLight' was added to enum 'TagColorName'

- TagColorName.yellowLight <types/TagColorName.html>
Description 'The lighter yellow palette color.' was added to enum value 'TagColorName.yellowLight'

- Tag.colorName <types/Tag.html>
Field 'colorName' was added to object type 'Tag'

- PublishingTag.colorName <types/PublishingTag.html>
Field 'colorName' was added to object type 'PublishingTag'

### Changed

- PublishingTag <types/PublishingTag.html>
Description 'Tag associated with a post' on type 'PublishingTag' has changed to 'Tag snapshot associated with content'

### July 27, 2026

### Deprecated

- ImageMetadataInput.dimensions.@deprecated <types/ImageMetadataInput.html>
Directive 'deprecated' was added to input field 'dimensions' in input object 'ImageMetadataInput'

- ImageMetadataInput.dimensions.@deprecated.reason <types/ImageMetadataInput.html>
Argument 'reason' was added to '@deprecated'

### July 27, 2026

### Changed

- EditPostInput.mode <types/EditPostInput.html>
Input field 'EditPostInput.mode' changed type from 'ShareMode!' to 'ShareMode'

### July 22, 2026

### Added

- Query.ideaGroups.input <reference.html#field-ideaGroups>
Description 'Input for retrieving idea groups.' was added to argument 'input' on field 'Query.ideaGroups'

- Query.postTemplate.input <reference.html#field-postTemplate> 🧪 Preview
Description 'Input for fetching a single post template.' was added to argument 'input' on field 'Query.postTemplate'

- Mutation.deletePost.input <reference.html#field-deletePost>
Description 'Input for the deletePost mutation.' was added to argument 'input' on field 'Mutation.deletePost'

- Mutation.createPostTemplate.input <reference.html#field-createPostTemplate> 🧪 Preview
Description 'Input for creating a post template.' was added to argument 'input' on field 'Mutation.createPostTemplate'

- Mutation.deletePostTemplate.input <reference.html#field-deletePostTemplate> 🧪 Preview
Description 'Input for deleting a post template.' was added to argument 'input' on field 'Mutation.deletePostTemplate'

- Mutation.updatePostTemplate.input <reference.html#field-updatePostTemplate> 🧪 Preview
Description 'Input for updating a post template.' was added to argument 'input' on field 'Mutation.updatePostTemplate'

### Changed

- Query <types/Query.html>
Description 'List of post Query operations' on type 'Query' has changed to 'Root query type for team management operations.'

- Mutation <types/Mutation.html>
Description 'List of post Mutation operations' on type 'Mutation' has changed to 'Root mutation type for team management operations.'

### July 21, 2026

### Added

- MastodonMetadata.maxCharacters <types/MastodonMetadata.html>
Field 'maxCharacters' was added to object type 'MastodonMetadata'

### July 21, 2026

### Added

- OrganizationAction.createPostGroup <types/OrganizationAction.html>
Enum value 'createPostGroup' was added to enum 'OrganizationAction'

### July 18, 2026

### Changed

- CreatePostInput <types/CreatePostInput.html>
Description 'Create post\'s request input.

Note: a video asset in `assets` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.' on type 'CreatePostInput' has changed to 'Create post\'s request input.

Note: `metadata.{service}.linkAttachment` is mutually exclusive with a non-empty `assets`
array. Input providing both is rejected.'

- EditPostInput <types/EditPostInput.html>
Description 'Edit post\'s request input.

Note: a video asset in `assets` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.' on type 'EditPostInput' has changed to 'Edit post\'s request input.

Note: `metadata.{service}.linkAttachment` is mutually exclusive with a non-empty `assets`
array. Input providing both is rejected.'

### July 16, 2026

### Added

- OrganizationAction.readUploads <types/OrganizationAction.html>
Enum value 'readUploads' was added to enum 'OrganizationAction'

- OrganizationAction.manageUploads <types/OrganizationAction.html>
Enum value 'manageUploads' was added to enum 'OrganizationAction'

### July 15, 2026

### Changed

- CreatePostInput <types/CreatePostInput.html>
Description 'Create post\'s request input.

Note: `assets.videos` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.' on type 'CreatePostInput' has changed to 'Create post\'s request input.

Note: a video asset in `assets` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.'

- EditPostInput <types/EditPostInput.html>
Description 'Edit post\'s request input.

Note: `assets.videos` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.' on type 'EditPostInput' has changed to 'Edit post\'s request input.

Note: a video asset in `assets` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.'

### July 14, 2026

### Added

- IdeasGroupFilter <types/IdeasGroupFilter.html>
Type 'IdeasGroupFilter' was added

- IdeasGroupFilter.groups <types/IdeasGroupFilter.html>
Input field 'groups' of type '[ID!]' was added to input object type 'IdeasGroupFilter'

- IdeasGroupFilter.membership <types/IdeasGroupFilter.html>
Input field 'membership' of type 'IdeaGroupMembership' was added to input object type 'IdeasGroupFilter'

- IdeasGroupFilter.@oneOf <types/IdeasGroupFilter.html>
Directive 'oneOf' was added to input object 'IdeasGroupFilter'

- IdeaGroupMembership <types/IdeaGroupMembership.html>
Type 'IdeaGroupMembership' was added

- IdeaGroupMembership.ungrouped <types/IdeaGroupMembership.html>
Enum value 'ungrouped' was added to enum 'IdeaGroupMembership'

- IdeaGroupMembership.ungrouped <types/IdeaGroupMembership.html>
Description 'Only ideas that are not assigned to any group.' was added to enum value 'IdeaGroupMembership.ungrouped'

- IdeaGroupMembership.grouped <types/IdeaGroupMembership.html>
Enum value 'grouped' was added to enum 'IdeaGroupMembership'

- IdeaGroupMembership.grouped <types/IdeaGroupMembership.html>
Description 'Only ideas that are assigned to a group.' was added to enum value 'IdeaGroupMembership.grouped'

- IdeasInput.groupFilter <types/IdeasInput.html>
Input field 'groupFilter' of type 'IdeasGroupFilter' was added to input object type 'IdeasInput'

### July 9, 2026

### Added

- MutationSuccess <types/MutationSuccess.html>
Type 'MutationSuccess' was added

- MutationSuccess._empty <types/MutationSuccess.html>
Field '_empty' was added to interface 'MutationSuccess'

- EmptySuccess <types/EmptySuccess.html>
Type 'EmptySuccess' was added

- EmptySuccess <types/EmptySuccess.html>
'EmptySuccess' object implements 'MutationSuccess' interface

- EmptySuccess._empty <types/EmptySuccess.html>
Field '_empty' was added to object type 'EmptySuccess'

- PostTemplateId <types/PostTemplateId.html>
Type 'PostTemplateId' was added

- CreatePostTemplateInput <types/CreatePostTemplateInput.html>
Type 'CreatePostTemplateInput' was added

- CreatePostTemplateInput.organizationId <types/CreatePostTemplateInput.html> 🧪 Preview
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'CreatePostTemplateInput'

- CreatePostTemplateInput.title <types/CreatePostTemplateInput.html> 🧪 Preview
Input field 'title' of type 'String!' was added to input object type 'CreatePostTemplateInput'

- CreatePostTemplateInput.body <types/CreatePostTemplateInput.html> 🧪 Preview
Input field 'body' of type 'String!' was added to input object type 'CreatePostTemplateInput'

- CreatePostTemplateInput.emoji <types/CreatePostTemplateInput.html> 🧪 Preview
Input field 'emoji' of type 'String' was added to input object type 'CreatePostTemplateInput'

- CreatePostTemplateInput.description <types/CreatePostTemplateInput.html> 🧪 Preview
Input field 'description' of type 'String' was added to input object type 'CreatePostTemplateInput'

- CreatePostTemplateInput.visibility <types/CreatePostTemplateInput.html> 🧪 Preview
Input field 'visibility' of type 'PostTemplateVisibility' was added to input object type 'CreatePostTemplateInput'

- CreatePostTemplateSuccess <types/CreatePostTemplateSuccess.html> 🧪 Preview
Type 'CreatePostTemplateSuccess' was added

- CreatePostTemplateSuccess.postTemplate <types/CreatePostTemplateSuccess.html>
Field 'postTemplate' was added to object type 'CreatePostTemplateSuccess'

- CreatePostTemplatePayload <types/CreatePostTemplatePayload.html> 🧪 Preview
Type 'CreatePostTemplatePayload' was added

- CreatePostTemplatePayload <types/CreatePostTemplatePayload.html> 🧪 Preview
Member 'CreatePostTemplateSuccess' was added to Union type 'CreatePostTemplatePayload'

- CreatePostTemplatePayload <types/CreatePostTemplatePayload.html> 🧪 Preview
Member 'VoidMutationError' was added to Union type 'CreatePostTemplatePayload'

- UpdatePostTemplateInput <types/UpdatePostTemplateInput.html>
Type 'UpdatePostTemplateInput' was added

- UpdatePostTemplateInput.id <types/UpdatePostTemplateInput.html> 🧪 Preview
Input field 'id' of type 'PostTemplateId!' was added to input object type 'UpdatePostTemplateInput'

- UpdatePostTemplateInput.title <types/UpdatePostTemplateInput.html> 🧪 Preview
Input field 'title' of type 'String' was added to input object type 'UpdatePostTemplateInput'

- UpdatePostTemplateInput.body <types/UpdatePostTemplateInput.html> 🧪 Preview
Input field 'body' of type 'String' was added to input object type 'UpdatePostTemplateInput'

- UpdatePostTemplateInput.emoji <types/UpdatePostTemplateInput.html> 🧪 Preview
Input field 'emoji' of type 'String' was added to input object type 'UpdatePostTemplateInput'

- UpdatePostTemplateInput.description <types/UpdatePostTemplateInput.html> 🧪 Preview
Input field 'description' of type 'String' was added to input object type 'UpdatePostTemplateInput'

- UpdatePostTemplateInput.visibility <types/UpdatePostTemplateInput.html> 🧪 Preview
Input field 'visibility' of type 'PostTemplateVisibility' was added to input object type 'UpdatePostTemplateInput'

- UpdatePostTemplateSuccess <types/UpdatePostTemplateSuccess.html> 🧪 Preview
Type 'UpdatePostTemplateSuccess' was added

- UpdatePostTemplateSuccess.postTemplate <types/UpdatePostTemplateSuccess.html>
Field 'postTemplate' was added to object type 'UpdatePostTemplateSuccess'

- UpdatePostTemplatePayload <types/UpdatePostTemplatePayload.html> 🧪 Preview
Type 'UpdatePostTemplatePayload' was added

- UpdatePostTemplatePayload <types/UpdatePostTemplatePayload.html> 🧪 Preview
Member 'UpdatePostTemplateSuccess' was added to Union type 'UpdatePostTemplatePayload'

- UpdatePostTemplatePayload <types/UpdatePostTemplatePayload.html> 🧪 Preview
Member 'VoidMutationError' was added to Union type 'UpdatePostTemplatePayload'

- DeletePostTemplateInput <types/DeletePostTemplateInput.html> 🧪 Preview
Type 'DeletePostTemplateInput' was added

- DeletePostTemplateInput.id <types/DeletePostTemplateInput.html>
Input field 'id' of type 'PostTemplateId!' was added to input object type 'DeletePostTemplateInput'

- DeletePostTemplatePayload <types/DeletePostTemplatePayload.html> 🧪 Preview
Type 'DeletePostTemplatePayload' was added

- DeletePostTemplatePayload <types/DeletePostTemplatePayload.html> 🧪 Preview
Member 'EmptySuccess' was added to Union type 'DeletePostTemplatePayload'

- DeletePostTemplatePayload <types/DeletePostTemplatePayload.html> 🧪 Preview
Member 'VoidMutationError' was added to Union type 'DeletePostTemplatePayload'

- PostTemplateInput <types/PostTemplateInput.html> 🧪 Preview
Type 'PostTemplateInput' was added

- PostTemplateInput.id <types/PostTemplateInput.html>
Input field 'id' of type 'PostTemplateId!' was added to input object type 'PostTemplateInput'

- PostTemplatesInput <types/PostTemplatesInput.html> 🧪 Preview
Type 'PostTemplatesInput' was added

- PostTemplatesInput.organizationId <types/PostTemplatesInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'PostTemplatesInput'

- PostTemplatesInput.filter <types/PostTemplatesInput.html>
Input field 'filter' of type 'PostTemplatesFilterInput' was added to input object type 'PostTemplatesInput'

- PostTemplatesFilterInput <types/PostTemplatesFilterInput.html>
Type 'PostTemplatesFilterInput' was added

- PostTemplatesFilterInput.visibility <types/PostTemplatesFilterInput.html> 🧪 Preview
Input field 'visibility' of type 'PostTemplateVisibility' was added to input object type 'PostTemplatesFilterInput'

- PostTemplateEdge <types/PostTemplateEdge.html> 🧪 Preview
Type 'PostTemplateEdge' was added

- PostTemplateEdge.node <types/PostTemplateEdge.html>
Field 'node' was added to object type 'PostTemplateEdge'

- PostTemplateEdge.cursor <types/PostTemplateEdge.html>
Field 'cursor' was added to object type 'PostTemplateEdge'

- PostTemplatesConnection <types/PostTemplatesConnection.html> 🧪 Preview
Type 'PostTemplatesConnection' was added

- PostTemplatesConnection.edges <types/PostTemplatesConnection.html>
Field 'edges' was added to object type 'PostTemplatesConnection'

- PostTemplatesConnection.pageInfo <types/PostTemplatesConnection.html>
Field 'pageInfo' was added to object type 'PostTemplatesConnection'

- PostTemplatesConnection.totalCount <types/PostTemplatesConnection.html>
Field 'totalCount' was added to object type 'PostTemplatesConnection'

- PostTemplateVisibility <types/PostTemplateVisibility.html> 🧪 Preview
Type 'PostTemplateVisibility' was added

- PostTemplateVisibility.private <types/PostTemplateVisibility.html>
Enum value 'private' was added to enum 'PostTemplateVisibility'

- PostTemplateVisibility.private <types/PostTemplateVisibility.html>
Description 'Only the creator can access this template.' was added to enum value 'PostTemplateVisibility.private'

- PostTemplateVisibility.internal <types/PostTemplateVisibility.html>
Enum value 'internal' was added to enum 'PostTemplateVisibility'

- PostTemplateVisibility.internal <types/PostTemplateVisibility.html>
Description 'All members of the template\'s organization can access this template.' was added to enum value 'PostTemplateVisibility.internal'

- PostTemplateVisibility.public <types/PostTemplateVisibility.html>
Enum value 'public' was added to enum 'PostTemplateVisibility'

- PostTemplateVisibility.public <types/PostTemplateVisibility.html>
Description 'Anyone across all organizations can access this template. Reserved
for Buffer-curated templates — `createPostTemplate` and
`updatePostTemplate` reject this value; setting it is only available
to official Buffer clients. It appears in read results.' was added to enum value 'PostTemplateVisibility.public'

- PostTemplate <types/PostTemplate.html>
Type 'PostTemplate' was added

- PostTemplate.id <types/PostTemplate.html> 🧪 Preview
Field 'id' was added to object type 'PostTemplate'

- PostTemplate.title <types/PostTemplate.html> 🧪 Preview
Field 'title' was added to object type 'PostTemplate'

- PostTemplate.body <types/PostTemplate.html> 🧪 Preview
Field 'body' was added to object type 'PostTemplate'

- PostTemplate.description <types/PostTemplate.html> 🧪 Preview
Field 'description' was added to object type 'PostTemplate'

- PostTemplate.emoji <types/PostTemplate.html> 🧪 Preview
Field 'emoji' was added to object type 'PostTemplate'

- PostTemplate.visibility <types/PostTemplate.html> 🧪 Preview
Field 'visibility' was added to object type 'PostTemplate'

- PostTemplate.organizationId <types/PostTemplate.html> 🧪 Preview
Field 'organizationId' was added to object type 'PostTemplate'

- PostTemplate.createdAt <types/PostTemplate.html> 🧪 Preview
Field 'createdAt' was added to object type 'PostTemplate'

- PostTemplate.updatedAt <types/PostTemplate.html> 🧪 Preview
Field 'updatedAt' was added to object type 'PostTemplate'

- Query.postTemplate <reference.html#field-postTemplate> 🧪 Preview
Field 'postTemplate' was added to object type 'Query'

- Query.postTemplate.input <reference.html#field-postTemplate> 🧪 Preview
Argument 'input: PostTemplateInput!' added to field 'Query.postTemplate'

- Query.postTemplates <reference.html#field-postTemplates> 🧪 Preview
Field 'postTemplates' was added to object type 'Query'

- Query.postTemplates.input <reference.html#field-postTemplates> 🧪 Preview
Argument 'input: PostTemplatesInput!' added to field 'Query.postTemplates'

- Query.postTemplates.first <reference.html#field-postTemplates> 🧪 Preview
Argument 'first: Int' added to field 'Query.postTemplates'

- Query.postTemplates.after <reference.html#field-postTemplates> 🧪 Preview
Argument 'after: String' added to field 'Query.postTemplates'

- Mutation.createPostTemplate <reference.html#field-createPostTemplate> 🧪 Preview
Field 'createPostTemplate' was added to object type 'Mutation'

- Mutation.createPostTemplate.input <reference.html#field-createPostTemplate> 🧪 Preview
Argument 'input: CreatePostTemplateInput!' added to field 'Mutation.createPostTemplate'

- Mutation.updatePostTemplate <reference.html#field-updatePostTemplate> 🧪 Preview
Field 'updatePostTemplate' was added to object type 'Mutation'

- Mutation.updatePostTemplate.input <reference.html#field-updatePostTemplate> 🧪 Preview
Argument 'input: UpdatePostTemplateInput!' added to field 'Mutation.updatePostTemplate'

- Mutation.deletePostTemplate <reference.html#field-deletePostTemplate> 🧪 Preview
Field 'deletePostTemplate' was added to object type 'Mutation'

- Mutation.deletePostTemplate.input <reference.html#field-deletePostTemplate> 🧪 Preview
Argument 'input: DeletePostTemplateInput!' added to field 'Mutation.deletePostTemplate'

### July 8, 2026

### Added

- DateTimePresence <types/DateTimePresence.html>
Type 'DateTimePresence' was added

- DateTimePresence.present <types/DateTimePresence.html>
Enum value 'present' was added to enum 'DateTimePresence'

- DateTimePresence.present <types/DateTimePresence.html>
Description 'Include results where the date field exists and is not null' was added to enum value 'DateTimePresence.present'

- DateTimePresence.absent <types/DateTimePresence.html>
Enum value 'absent' was added to enum 'DateTimePresence'

- DateTimePresence.absent <types/DateTimePresence.html>
Description 'Include results where the date field is missing or null' was added to enum value 'DateTimePresence.absent'

- PostsFiltersInput.dueAtPresence <types/PostsFiltersInput.html>
Input field 'dueAtPresence' of type 'DateTimePresence' was added to input object type 'PostsFiltersInput'

### July 2, 2026

### Added

- QueuePosition <types/QueuePosition.html> ⚠️ Experimental
Type 'QueuePosition' was added

- QueuePosition.top <types/QueuePosition.html>
Enum value 'top' was added to enum 'QueuePosition'

- QueuePosition.top <types/QueuePosition.html>
Description 'Move the post to the top of the queue, taking the next available slot.' was added to enum value 'QueuePosition.top'

- QueuePosition.bottom <types/QueuePosition.html>
Enum value 'bottom' was added to enum 'QueuePosition'

- QueuePosition.bottom <types/QueuePosition.html>
Description 'Move the post to the bottom of the queue, taking the last slot.' was added to enum value 'QueuePosition.bottom'

- MovePostInQueueInput <types/MovePostInQueueInput.html> ⚠️ Experimental
Type 'MovePostInQueueInput' was added

- MovePostInQueueInput.id <types/MovePostInQueueInput.html>
Input field 'id' of type 'PostId!' was added to input object type 'MovePostInQueueInput'

- MovePostInQueueInput.position <types/MovePostInQueueInput.html>
Input field 'position' of type 'QueuePosition!' was added to input object type 'MovePostInQueueInput'

- MovePostInQueuePayload <types/MovePostInQueuePayload.html> ⚠️ Experimental
Type 'MovePostInQueuePayload' was added

- MovePostInQueuePayload <types/MovePostInQueuePayload.html> ⚠️ Experimental
Member 'PostActionSuccess' was added to Union type 'MovePostInQueuePayload'

- MovePostInQueuePayload <types/MovePostInQueuePayload.html> ⚠️ Experimental
Member 'VoidMutationError' was added to Union type 'MovePostInQueuePayload'

- Mutation.movePostInQueue <reference.html#field-movePostInQueue> ⚠️ Experimental
Field 'movePostInQueue' was added to object type 'Mutation'

- Mutation.movePostInQueue.input <reference.html#field-movePostInQueue> ⚠️ Experimental
Argument 'input: MovePostInQueueInput!' added to field 'Mutation.movePostInQueue'

### June 30, 2026

### Added

- VideoMetadata.title <types/VideoMetadata.html>
Field 'title' was added to object type 'VideoMetadata'

- VideoMetadata.thumbnailOffset <types/VideoMetadata.html>
Field 'thumbnailOffset' was added to object type 'VideoMetadata'

- DocumentMetadata.title <types/DocumentMetadata.html>
Field 'title' was added to object type 'DocumentMetadata'

- InstagramPostMetadata.isAiGenerated <types/InstagramPostMetadata.html>
Field 'isAiGenerated' was added to object type 'InstagramPostMetadata'

- InstagramPostMetadataInput.isAiGenerated <types/InstagramPostMetadataInput.html>
Input field 'isAiGenerated' of type 'Boolean' was added to input object type 'InstagramPostMetadataInput'

### June 29, 2026

### Added

- Email <types/Email.html>
Type 'Email' was added

- OrganizationLimits.postTemplates <types/OrganizationLimits.html>
Field 'postTemplates' was added to object type 'OrganizationLimits'

### June 25, 2026

### Deprecated

- ChannelAction.viewUpdates.@deprecated <types/ChannelAction.html>
Enum value 'ChannelAction.viewUpdates' was deprecated with reason 'Renamed to `viewPublish`. Still emitted for backward-compat with clients that gate on `viewUpdates`; use `viewPublish` to gate the Publish UI or `readUpdates` to gate reading post data. Will be removed once no client reads it.'

- ChannelAction.viewUpdates.@deprecated <types/ChannelAction.html>
Directive 'deprecated' was added to enum value 'ChannelAction.viewUpdates'

- ChannelAction.viewUpdates.@deprecated.reason <types/ChannelAction.html>
Argument 'reason' was added to '@deprecated'

### Added

- IdeaGroup <types/IdeaGroup.html>
Type 'IdeaGroup' was added

- IdeaGroup.id <types/IdeaGroup.html>
Field 'id' was added to object type 'IdeaGroup'

- IdeaGroup.name <types/IdeaGroup.html>
Field 'name' was added to object type 'IdeaGroup'

- IdeaGroup.isLocked <types/IdeaGroup.html>
Field 'isLocked' was added to object type 'IdeaGroup'

- IdeaGroupsInput <types/IdeaGroupsInput.html>
Type 'IdeaGroupsInput' was added

- IdeaGroupsInput.organizationId <types/IdeaGroupsInput.html>
Input field 'organizationId' of type 'ID!' was added to input object type 'IdeaGroupsInput'

- Query.ideaGroups <reference.html#field-ideaGroups>
Field 'ideaGroups' was added to object type 'Query'

- Query.ideaGroups.input <reference.html#field-ideaGroups>
Argument 'input: IdeaGroupsInput!' added to field 'Query.ideaGroups'

- ChannelAction.viewPublish <types/ChannelAction.html>
Enum value 'viewPublish' was added to enum 'ChannelAction'

- ChannelAction.readUpdates <types/ChannelAction.html>
Enum value 'readUpdates' was added to enum 'ChannelAction'

### June 23, 2026

### Added

- IdeaEdge <types/IdeaEdge.html>
Type 'IdeaEdge' was added

- IdeaEdge.node <types/IdeaEdge.html>
Field 'node' was added to object type 'IdeaEdge'

- IdeaEdge.cursor <types/IdeaEdge.html>
Field 'cursor' was added to object type 'IdeaEdge'

- IdeasInput <types/IdeasInput.html>
Type 'IdeasInput' was added

- IdeasInput.organizationId <types/IdeasInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'IdeasInput'

- IdeasInput.tagsFilter <types/IdeasInput.html>
Input field 'tagsFilter' of type 'TagComparator' was added to input object type 'IdeasInput'

- IdeasConnection <types/IdeasConnection.html>
Type 'IdeasConnection' was added

- IdeasConnection.edges <types/IdeasConnection.html>
Field 'edges' was added to object type 'IdeasConnection'

- IdeasConnection.pageInfo <types/IdeasConnection.html>
Field 'pageInfo' was added to object type 'IdeasConnection'

- Query.ideas <reference.html#field-ideas>
Field 'ideas' was added to object type 'Query'

- Query.ideas.input <reference.html#field-ideas>
Argument 'input: IdeasInput!' added to field 'Query.ideas'

- Query.ideas.first <reference.html#field-ideas>
Argument 'first: Int' added to field 'Query.ideas'

- Query.ideas.after <reference.html#field-ideas>
Argument 'after: String' added to field 'Query.ideas'

- ChannelAction.manageIntegrations <types/ChannelAction.html>
Enum value 'manageIntegrations' was added to enum 'ChannelAction'

- OrganizationAction.manageIntegrations <types/OrganizationAction.html>
Enum value 'manageIntegrations' was added to enum 'OrganizationAction'

### June 16, 2026

### Deprecated

- PostMetricType.replies <types/PostMetricType.html>
Description for enum value 'PostMetricType.replies' changed from 'Deprecated: not emitted by any per-network definition. Use `comments` instead — replies are normalized into `comments` on the networks that distinguish them (Threads). Will be removed on 2026-07-31.' to 'Deprecated: not emitted by any per-network definition. Use `comments` instead — replies are normalized into `comments` on the networks that distinguish them (Threads). Will be removed on 2026-12-01.'

- PostMetricType.replies.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.replies.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.favorites <types/PostMetricType.html>
Description for enum value 'PostMetricType.favorites' changed from 'Deprecated: not emitted by any per-network definition. Use `reactions` instead — Twitter and Mastodon favorites normalize into `reactions`. Will be removed on 2026-07-31.' to 'Deprecated: not emitted by any per-network definition. Use `reactions` instead — Twitter and Mastodon favorites normalize into `reactions`. Will be removed on 2026-12-01.'

- PostMetricType.favorites.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.favorites.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.reblogs <types/PostMetricType.html>
Description for enum value 'PostMetricType.reblogs' changed from 'Deprecated: not emitted by any per-network definition. Use `reposts` instead — Mastodon reblogs normalize into `reposts`. Will be removed on 2026-07-31.' to 'Deprecated: not emitted by any per-network definition. Use `reposts` instead — Mastodon reblogs normalize into `reposts`. Will be removed on 2026-12-01.'

- PostMetricType.reblogs.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.reblogs.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.retweets <types/PostMetricType.html>
Description for enum value 'PostMetricType.retweets' changed from 'Deprecated: not emitted by any per-network definition. Use `reposts` instead — Twitter retweets normalize into `reposts`. Will be removed on 2026-07-31.' to 'Deprecated: not emitted by any per-network definition. Use `reposts` instead — Twitter retweets normalize into `reposts`. Will be removed on 2026-12-01.'

- PostMetricType.retweets.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.retweets.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.repins <types/PostMetricType.html>
Description for enum value 'PostMetricType.repins' changed from 'Deprecated: not emitted by any per-network definition. Pre-normalization legacy from the Pinterest era. Will be removed on 2026-07-31.' to 'Deprecated: not emitted by any per-network definition. Pre-normalization legacy from the Pinterest era. Will be removed on 2026-12-01.'

- PostMetricType.repins.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.repins.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.link_clicks <types/PostMetricType.html>
Description for enum value 'PostMetricType.link_clicks' changed from 'Deprecated: StartPage link-clicks metric. StartPage is being deprecated as a product. Will be removed on 2026-07-31.' to 'Deprecated: StartPage link-clicks metric. StartPage is being deprecated as a product. Will be removed on 2026-12-01.'

- PostMetricType.link_clicks.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.link_clicks' deprecation reason changed from 'StartPage is being deprecated as a product. Will be removed on 2026-07-31.' to 'StartPage is being deprecated as a product. Will be removed on 2026-12-01.'

- PostMetricType.link_clicks.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.link_clicks.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.other <types/PostMetricType.html>
Description for enum value 'PostMetricType.other' changed from 'Deprecated catch-all from pre-normalization. Never emitted. Will be removed on 2026-07-31.' to 'Deprecated catch-all from pre-normalization. Never emitted. Will be removed on 2026-12-01.'

- PostMetricType.other.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was removed from '@deprecated'

- PostMetricType.other.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

### Added

- ChannelAction.backfillChannel <types/ChannelAction.html>
Enum value 'backfillChannel' was added to enum 'ChannelAction'

- ChannelAction.managePostingSchedule <types/ChannelAction.html>
Enum value 'managePostingSchedule' was added to enum 'ChannelAction'

- OrganizationAction.manageChannelGroups <types/OrganizationAction.html>
Enum value 'manageChannelGroups' was added to enum 'OrganizationAction'

### Changed

- PostMetricType.replies.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.replies' deprecation reason changed from 'Not emitted by any per-network definition; use `comments` instead. Will be removed on 2026-07-31.' to 'Not emitted by any per-network definition; use `comments` instead. Will be removed on 2026-12-01.'

- PostMetricType.favorites.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.favorites' deprecation reason changed from 'Not emitted by any per-network definition; use `reactions` instead. Will be removed on 2026-07-31.' to 'Not emitted by any per-network definition; use `reactions` instead. Will be removed on 2026-12-01.'

- PostMetricType.reblogs.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.reblogs' deprecation reason changed from 'Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-07-31.' to 'Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-12-01.'

- PostMetricType.retweets.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.retweets' deprecation reason changed from 'Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-07-31.' to 'Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-12-01.'

- PostMetricType.repins.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.repins' deprecation reason changed from 'Not emitted by any per-network definition. Will be removed on 2026-07-31.' to 'Not emitted by any per-network definition. Will be removed on 2026-12-01.'

- PostMetricType.other.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.other' deprecation reason changed from 'Catch-all from pre-normalization; never emitted. Will be removed on 2026-07-31.' to 'Catch-all from pre-normalization; never emitted. Will be removed on 2026-12-01.'

- ThreadedPostInput <types/ThreadedPostInput.html>
Description 'A post authored by the user which is posted to a thread.
This is commonly used for long-format twitter and meta threads posts to
allow authored content to span multiple threads.
Threads are represented as a list of replies, each replying to the previous one.' on type 'ThreadedPostInput' has changed to 'A post authored by the user which is posted to a thread.
This is commonly used for long-format twitter and meta threads posts to
allow authored content to span multiple threads.
Threads are represented as a list of replies, each replying to the previous one.
The first item in the list is the root post of the thread and should match the
top-level `text` on the post input; the remaining items are replies.'

### June 11, 2026

### Deprecated

- PostMetric.displayName <types/PostMetric.html>
Field 'displayName' (deprecated) was removed from object type 'PostMetric'

### Removed

- PostMetric.nullableValue <types/PostMetric.html>
Field 'nullableValue' was removed from object type 'PostMetric'

### June 11, 2026

### Added

- AggregatedPostMetricsInput <types/AggregatedPostMetricsInput.html>
Type 'AggregatedPostMetricsInput' was added

- AggregatedPostMetricsInput.organizationId <types/AggregatedPostMetricsInput.html>
Input field 'organizationId' of type 'OrganizationId!' was added to input object type 'AggregatedPostMetricsInput'

- AggregatedPostMetricsInput.startDateTime <types/AggregatedPostMetricsInput.html>
Input field 'startDateTime' of type 'DateTime!' was added to input object type 'AggregatedPostMetricsInput'

- AggregatedPostMetricsInput.endDateTime <types/AggregatedPostMetricsInput.html>
Input field 'endDateTime' of type 'DateTime!' was added to input object type 'AggregatedPostMetricsInput'

- AggregatedPostMetricsInput.channelIds <types/AggregatedPostMetricsInput.html>
Input field 'channelIds' of type '[ChannelId!]' was added to input object type 'AggregatedPostMetricsInput'

- AggregatedPostMetricsInput.tags <types/AggregatedPostMetricsInput.html>
Input field 'tags' of type 'TagComparator' was added to input object type 'AggregatedPostMetricsInput'

- AggregatedPostMetrics <types/AggregatedPostMetrics.html>
Type 'AggregatedPostMetrics' was added

- AggregatedPostMetrics.metrics <types/AggregatedPostMetrics.html>
Field 'metrics' was added to object type 'AggregatedPostMetrics'

- AggregatedPostMetrics.metricsUpdatedAt <types/AggregatedPostMetrics.html>
Field 'metricsUpdatedAt' was added to object type 'AggregatedPostMetrics'

- Query.aggregatedPostMetrics <reference.html#field-aggregatedPostMetrics>
Field 'aggregatedPostMetrics' was added to object type 'Query'

- Query.aggregatedPostMetrics.input <reference.html#field-aggregatedPostMetrics>
Argument 'input: AggregatedPostMetricsInput!' added to field 'Query.aggregatedPostMetrics'

### June 9, 2026

### Deprecated

- PostMetricType.replies <types/PostMetricType.html>
Description 'Deprecated: not emitted by any per-network definition. Use `comments` instead — replies are normalized into `comments` on the networks that distinguish them (Threads). Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.replies'

- PostMetricType.replies.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.replies' was deprecated with reason 'Not emitted by any per-network definition; use `comments` instead. Will be removed on 2026-07-31.'

- PostMetricType.replies.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.replies'

- PostMetricType.replies.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.favorites <types/PostMetricType.html>
Description 'Deprecated: not emitted by any per-network definition. Use `reactions` instead — Twitter and Mastodon favorites normalize into `reactions`. Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.favorites'

- PostMetricType.favorites.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.favorites' was deprecated with reason 'Not emitted by any per-network definition; use `reactions` instead. Will be removed on 2026-07-31.'

- PostMetricType.favorites.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.favorites'

- PostMetricType.favorites.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.reblogs <types/PostMetricType.html>
Description 'Deprecated: not emitted by any per-network definition. Use `reposts` instead — Mastodon reblogs normalize into `reposts`. Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.reblogs'

- PostMetricType.reblogs.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.reblogs' was deprecated with reason 'Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-07-31.'

- PostMetricType.reblogs.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.reblogs'

- PostMetricType.reblogs.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.retweets <types/PostMetricType.html>
Description 'Deprecated: not emitted by any per-network definition. Use `reposts` instead — Twitter retweets normalize into `reposts`. Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.retweets'

- PostMetricType.retweets.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.retweets' was deprecated with reason 'Not emitted by any per-network definition; use `reposts` instead. Will be removed on 2026-07-31.'

- PostMetricType.retweets.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.retweets'

- PostMetricType.retweets.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.repins <types/PostMetricType.html>
Description 'Deprecated: not emitted by any per-network definition. Pre-normalization legacy from the Pinterest era. Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.repins'

- PostMetricType.repins.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.repins' was deprecated with reason 'Not emitted by any per-network definition. Will be removed on 2026-07-31.'

- PostMetricType.repins.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.repins'

- PostMetricType.repins.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.link_clicks <types/PostMetricType.html>
Description 'Deprecated: StartPage link-clicks metric. StartPage is being deprecated as a product. Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.link_clicks'

- PostMetricType.link_clicks.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.link_clicks' was deprecated with reason 'StartPage is being deprecated as a product. Will be removed on 2026-07-31.'

- PostMetricType.link_clicks.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.link_clicks'

- PostMetricType.link_clicks.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetricType.other <types/PostMetricType.html>
Description 'Deprecated catch-all from pre-normalization. Never emitted. Will be removed on 2026-07-31.' was added to enum value 'PostMetricType.other'

- PostMetricType.other.@deprecated <types/PostMetricType.html>
Enum value 'PostMetricType.other' was deprecated with reason 'Catch-all from pre-normalization; never emitted. Will be removed on 2026-07-31.'

- PostMetricType.other.@deprecated <types/PostMetricType.html>
Directive 'deprecated' was added to enum value 'PostMetricType.other'

- PostMetricType.other.@deprecated.reason <types/PostMetricType.html>
Argument 'reason' was added to '@deprecated'

- PostMetric.displayName.@deprecated <types/PostMetric.html>
Field 'PostMetric.displayName' is deprecated

- PostMetric.displayName.@deprecated <types/PostMetric.html>
Directive 'deprecated' was added to field 'PostMetric.displayName'

- PostMetric.displayName.@deprecated.reason <types/PostMetric.html>
Argument 'reason' was added to '@deprecated'

### Added

- PostMetricType <types/PostMetricType.html>
Type 'PostMetricType' was added

- PostMetricType.reactions <types/PostMetricType.html>
Enum value 'reactions' was added to enum 'PostMetricType'

- PostMetricType.reactions <types/PostMetricType.html>
Description 'How many people reacted to your post. Unified across networks: Instagram/Twitter `likes`, Mastodon `favorites`, etc. all map to this value.' was added to enum value 'PostMetricType.reactions'

- PostMetricType.comments <types/PostMetricType.html>
Enum value 'comments' was added to enum 'PostMetricType'

- PostMetricType.comments <types/PostMetricType.html>
Description 'The count of comments and replies on your post. Unified across networks (Threads `replies` maps here).' was added to enum value 'PostMetricType.comments'

- PostMetricType.shares <types/PostMetricType.html>
Enum value 'shares' was added to enum 'PostMetricType'

- PostMetricType.shares <types/PostMetricType.html>
Description 'How many times your post was shared or forwarded by others.' was added to enum value 'PostMetricType.shares'

- PostMetricType.reposts <types/PostMetricType.html>
Enum value 'reposts' was added to enum 'PostMetricType'

- PostMetricType.reposts <types/PostMetricType.html>
Description 'How many times your post was reposted by others. Twitter `retweets`, Mastodon `reblogs`, Threads `reposts` all normalize to this value.' was added to enum value 'PostMetricType.reposts'

- PostMetricType.reach <types/PostMetricType.html>
Enum value 'reach' was added to enum 'PostMetricType'

- PostMetricType.reach <types/PostMetricType.html>
Description 'The number of unique people who saw your post.' was added to enum value 'PostMetricType.reach'

- PostMetricType.impressions <types/PostMetricType.html>
Enum value 'impressions' was added to enum 'PostMetricType'

- PostMetricType.impressions <types/PostMetricType.html>
Description 'How many times your post was shown on screen. May include multiple views by the same person — useful for spotting how often the content gets surfaced.' was added to enum value 'PostMetricType.impressions'

- PostMetricType.views <types/PostMetricType.html>
Enum value 'views' was added to enum 'PostMetricType'

- PostMetricType.views <types/PostMetricType.html>
Description 'How many times your post was viewed. Used for video-style posts and on networks that report views distinctly from impressions.' was added to enum value 'PostMetricType.views'

- PostMetricType.clicks <types/PostMetricType.html>
Enum value 'clicks' was added to enum 'PostMetricType'

- PostMetricType.clicks <types/PostMetricType.html>
Description 'How many times people clicked on your post.' was added to enum value 'PostMetricType.clicks'

- PostMetricType.engagementRate <types/PostMetricType.html>
Enum value 'engagementRate' was added to enum 'PostMetricType'

- PostMetricType.engagementRate <types/PostMetricType.html>
Description 'The percentage of people who interacted with your post compared to how many saw it. Unit: percentage.' was added to enum value 'PostMetricType.engagementRate'

- PostMetricType.saves <types/PostMetricType.html>
Enum value 'saves' was added to enum 'PostMetricType'

- PostMetricType.saves <types/PostMetricType.html>
Description 'How many times people saved your post (Instagram, Pinterest). A strong signal that the content is worth revisiting.' was added to enum value 'PostMetricType.saves'

- PostMetricType.follows <types/PostMetricType.html>
Enum value 'follows' was added to enum 'PostMetricType'

- PostMetricType.follows <types/PostMetricType.html>
Description 'The number of new followers gained from this post (Instagram).' was added to enum value 'PostMetricType.follows'

- PostMetricType.quotes <types/PostMetricType.html>
Enum value 'quotes' was added to enum 'PostMetricType'

- PostMetricType.quotes <types/PostMetricType.html>
Description 'How many times your post was quoted (Threads).' was added to enum value 'PostMetricType.quotes'

- PostMetricType.viewers <types/PostMetricType.html>
Enum value 'viewers' was added to enum 'PostMetricType'

- PostMetricType.viewers <types/PostMetricType.html>
Description 'Unique viewer count for video-style posts (LinkedIn).' was added to enum value 'PostMetricType.viewers'

- PostMetricType.totalTimeWatched <types/PostMetricType.html>
Enum value 'totalTimeWatched' was added to enum 'PostMetricType'

- PostMetricType.totalTimeWatched <types/PostMetricType.html>
Description 'Total time watched, in minutes, for video-style posts (LinkedIn).' was added to enum value 'PostMetricType.totalTimeWatched'

- PostMetricType.likes <types/PostMetricType.html>
Enum value 'likes' was added to enum 'PostMetricType'

- PostMetricType.likes <types/PostMetricType.html>
Description 'The Like-reaction subcount on Facebook. Distinct from `reactions` (which is the total of all reaction types — Like, Love, Care, Haha, Wow, Sad, Angry); Facebook\'s Graph API reports them separately and we mirror that.' was added to enum value 'PostMetricType.likes'

- PostMetricType.postCount <types/PostMetricType.html>
Enum value 'postCount' was added to enum 'PostMetricType'

- PostMetricType.postCount <types/PostMetricType.html>
Description 'The count of posts included in an aggregated response. Only meaningful on aggregate endpoints — never emitted per-post.' was added to enum value 'PostMetricType.postCount'

- PostMetricType.replies <types/PostMetricType.html>
Enum value 'replies' was added to enum 'PostMetricType'

- PostMetricType.favorites <types/PostMetricType.html>
Enum value 'favorites' was added to enum 'PostMetricType'

- PostMetricType.reblogs <types/PostMetricType.html>
Enum value 'reblogs' was added to enum 'PostMetricType'

- PostMetricType.retweets <types/PostMetricType.html>
Enum value 'retweets' was added to enum 'PostMetricType'

- PostMetricType.repins <types/PostMetricType.html>
Enum value 'repins' was added to enum 'PostMetricType'

- PostMetricType.link_clicks <types/PostMetricType.html>
Enum value 'link_clicks' was added to enum 'PostMetricType'

- PostMetricType.other <types/PostMetricType.html>
Enum value 'other' was added to enum 'PostMetricType'

- PostMetricUnit <types/PostMetricUnit.html>
Type 'PostMetricUnit' was added

- PostMetricUnit.count <types/PostMetricUnit.html>
Enum value 'count' was added to enum 'PostMetricUnit'

- PostMetricUnit.count <types/PostMetricUnit.html>
Description 'An integer count (e.g. number of reactions, impressions, reach).' was added to enum value 'PostMetricUnit.count'

- PostMetricUnit.percentage <types/PostMetricUnit.html>
Enum value 'percentage' was added to enum 'PostMetricUnit'

- PostMetricUnit.percentage <types/PostMetricUnit.html>
Description 'A percentage value between 0 and 100 (e.g. engagement rate).' was added to enum value 'PostMetricUnit.percentage'

- PostMetric <types/PostMetric.html>
Type 'PostMetric' was added

- PostMetric.type <types/PostMetric.html>
Field 'type' was added to object type 'PostMetric'

- PostMetric.name <types/PostMetric.html>
Field 'name' was added to object type 'PostMetric'

- PostMetric.displayName <types/PostMetric.html>
Field 'displayName' was added to object type 'PostMetric'

- PostMetric.description <types/PostMetric.html>
Field 'description' was added to object type 'PostMetric'

- PostMetric.value <types/PostMetric.html>
Field 'value' was added to object type 'PostMetric'

- PostMetric.nullableValue <types/PostMetric.html>
Field 'nullableValue' was added to object type 'PostMetric'

- PostMetric.unit <types/PostMetric.html>
Field 'unit' was added to object type 'PostMetric'

- Post.metrics <types/Post.html>
Field 'metrics' was added to object type 'Post'

- Post.metricsUpdatedAt <types/Post.html>
Field 'metricsUpdatedAt' was added to object type 'Post'

### June 9, 2026

### Added

- TwitterPostMetadata.isAiGenerated <types/TwitterPostMetadata.html>
Field 'isAiGenerated' was added to object type 'TwitterPostMetadata'

- YoutubePostMetadata.isAiGenerated <types/YoutubePostMetadata.html>
Field 'isAiGenerated' was added to object type 'YoutubePostMetadata'

- TiktokPostMetadata.isAiGenerated <types/TiktokPostMetadata.html>
Field 'isAiGenerated' was added to object type 'TiktokPostMetadata'

- TwitterPostMetadataInput.isAiGenerated <types/TwitterPostMetadataInput.html>
Input field 'isAiGenerated' of type 'Boolean' was added to input object type 'TwitterPostMetadataInput'

- YoutubePostMetadataInput.isAiGenerated <types/YoutubePostMetadataInput.html>
Input field 'isAiGenerated' of type 'Boolean' was added to input object type 'YoutubePostMetadataInput'

- TikTokPostMetadataInput.isAiGenerated <types/TikTokPostMetadataInput.html>
Input field 'isAiGenerated' of type 'Boolean' was added to input object type 'TikTokPostMetadataInput'

### Removed

- ShareMode.recommendedTime <types/ShareMode.html>
Enum value 'recommendedTime' was removed from enum 'ShareMode'

### June 9, 2026

### Added

- ChannelAction.viewCapabilities <types/ChannelAction.html>
Enum value 'viewCapabilities' was added to enum 'ChannelAction'

- ChannelAction.manageCapabilities <types/ChannelAction.html>
Enum value 'manageCapabilities' was added to enum 'ChannelAction'

- OrganizationAction.createPostTemplate <types/OrganizationAction.html>
Enum value 'createPostTemplate' was added to enum 'OrganizationAction'

### Removed

- ChannelAction.viewVerifiedSkills <types/ChannelAction.html>
Enum value 'viewVerifiedSkills' was removed from enum 'ChannelAction'

- ChannelAction.manageVerifiedSkills <types/ChannelAction.html>
Enum value 'manageVerifiedSkills' was removed from enum 'ChannelAction'

### June 8, 2026

### Added

- InvitationId <types/InvitationId.html>
Type 'InvitationId' was added

- ChannelAction.viewVerifiedSkills <types/ChannelAction.html>
Enum value 'viewVerifiedSkills' was added to enum 'ChannelAction'

- ChannelAction.manageVerifiedSkills <types/ChannelAction.html>
Enum value 'manageVerifiedSkills' was added to enum 'ChannelAction'

### May 26, 2026

### Removed

- StartPagePostMetadata <types/StartPagePostMetadata.html>
Type 'StartPagePostMetadata' was removed

- StartPagePostMetadataInput <types/StartPagePostMetadataInput.html>
Type 'StartPagePostMetadataInput' was removed

- PostMetadata <types/PostMetadata.html>
Member 'StartPagePostMetadata' was removed from Union type 'PostMetadata'

- PostInputMetaData.startPage <types/PostInputMetaData.html>
Input field 'startPage' was removed from input object type 'PostInputMetaData'

### May 19, 2026

### Added

- ChannelAction.viewChannel <types/ChannelAction.html>
Enum value 'viewChannel' was added to enum 'ChannelAction'

- EditPostInput.ideaId <types/EditPostInput.html>
Input field 'ideaId' of type 'IdeaId' was added to input object type 'EditPostInput'

- EditPostInput.draftId <types/EditPostInput.html>
Input field 'draftId' of type 'DraftId' was added to input object type 'EditPostInput'

- EditPostInput.source <types/EditPostInput.html>
Input field 'source' of type 'String' was added to input object type 'EditPostInput'

### May 15, 2026

### Added

- PostGroupId <types/PostGroupId.html>
Type 'PostGroupId' was added

- Uuid <types/Uuid.html>
Type 'Uuid' was added

- ChannelAction.manageUpdates <types/ChannelAction.html>
Enum value 'manageUpdates' was added to enum 'ChannelAction'

- Organization.shouldEnforce2FASetup <types/Organization.html>
Field 'shouldEnforce2FASetup' was added to object type 'Organization'

- OrganizationAction.manageSecurityTFAEnforcement <types/OrganizationAction.html>
Enum value 'manageSecurityTFAEnforcement' was added to enum 'OrganizationAction'

- OrganizationAction.manageTrustedPartnerStatus <types/OrganizationAction.html>
Enum value 'manageTrustedPartnerStatus' was added to enum 'OrganizationAction'

### May 12, 2026

### Added

- RetweetMetadataInput.comment <types/RetweetMetadataInput.html>
Input field 'comment' of type 'String' was added to input object type 'RetweetMetadataInput'

### May 12, 2026

### Added

- AssetInput <types/AssetInput.html>
Type 'AssetInput' was added

- AssetInput.image <types/AssetInput.html>
Input field 'image' of type 'ImageAssetInput' was added to input object type 'AssetInput'

- AssetInput.video <types/AssetInput.html>
Input field 'video' of type 'VideoAssetInput' was added to input object type 'AssetInput'

- AssetInput.document <types/AssetInput.html>
Input field 'document' of type 'DocumentAssetInput' was added to input object type 'AssetInput'

- AssetInput.link <types/AssetInput.html>
Input field 'link' of type 'LinkAssetInput' was added to input object type 'AssetInput'

- AssetInput.@oneOf <types/AssetInput.html>
Directive 'oneOf' was added to input object 'AssetInput'

### Removed

- AssetsInput <types/AssetsInput.html>
Type 'AssetsInput' was removed

### Changed

- CreatePostInput.assets <types/CreatePostInput.html>
Input field 'CreatePostInput.assets' default value changed from 'undefined' to '[]'

- CreatePostInput.assets <types/CreatePostInput.html>
Input field 'CreatePostInput.assets' changed type from 'AssetsInput' to '[AssetInput!]!'

- EditPostInput.assets <types/EditPostInput.html>
Input field 'EditPostInput.assets' changed type from 'AssetsInput' to '[AssetInput!]'

- ThreadedPostInput.assets <types/ThreadedPostInput.html>
Input field 'ThreadedPostInput.assets' default value changed from 'undefined' to '[]'

- ThreadedPostInput.assets <types/ThreadedPostInput.html>
Input field 'ThreadedPostInput.assets' changed type from 'AssetsInput' to '[AssetInput!]!'

### May 8, 2026

### Added

- ChannelAction.viewInsights <types/ChannelAction.html>
Enum value 'viewInsights' was added to enum 'ChannelAction'

- ChannelAction.viewUpdates <types/ChannelAction.html>
Enum value 'viewUpdates' was added to enum 'ChannelAction'

- ChannelAction.viewComments <types/ChannelAction.html>
Enum value 'viewComments' was added to enum 'ChannelAction'

- ChannelAction.manageComments <types/ChannelAction.html>
Enum value 'manageComments' was added to enum 'ChannelAction'

### May 6, 2026

### Added

- ChannelAction.reconnectChannel <types/ChannelAction.html>
Enum value 'reconnectChannel' was added to enum 'ChannelAction'

- ChannelAction.removeChannel <types/ChannelAction.html>
Enum value 'removeChannel' was added to enum 'ChannelAction'

### Changed

- GoogleBusinessWhatsNewMetaDataInput.button <types/GoogleBusinessWhatsNewMetaDataInput.html>
Input field 'GoogleBusinessWhatsNewMetaDataInput.button' changed type from 'GoogleBusinessPostActionType!' to 'GoogleBusinessPostActionType'

- GoogleBusinessOfferMetaDataInput.title <types/GoogleBusinessOfferMetaDataInput.html>
Input field 'GoogleBusinessOfferMetaDataInput.title' changed type from 'String!' to 'String'

- GoogleBusinessOfferMetaDataInput.startDate <types/GoogleBusinessOfferMetaDataInput.html>
Input field 'GoogleBusinessOfferMetaDataInput.startDate' changed type from 'DateTime!' to 'DateTime'

- GoogleBusinessOfferMetaDataInput.endDate <types/GoogleBusinessOfferMetaDataInput.html>
Input field 'GoogleBusinessOfferMetaDataInput.endDate' changed type from 'DateTime!' to 'DateTime'

- GoogleBusinessEventMetaDataInput.title <types/GoogleBusinessEventMetaDataInput.html>
Input field 'GoogleBusinessEventMetaDataInput.title' changed type from 'String!' to 'String'

- GoogleBusinessEventMetaDataInput.startDate <types/GoogleBusinessEventMetaDataInput.html>
Input field 'GoogleBusinessEventMetaDataInput.startDate' changed type from 'DateTime!' to 'DateTime'

- GoogleBusinessEventMetaDataInput.endDate <types/GoogleBusinessEventMetaDataInput.html>
Input field 'GoogleBusinessEventMetaDataInput.endDate' changed type from 'DateTime!' to 'DateTime'

- GoogleBusinessEventMetaDataInput.button <types/GoogleBusinessEventMetaDataInput.html>
Input field 'GoogleBusinessEventMetaDataInput.button' changed type from 'GoogleBusinessPostActionType!' to 'GoogleBusinessPostActionType'

- PinterestPostMetadataInput.boardServiceId <types/PinterestPostMetadataInput.html>
Input field 'PinterestPostMetadataInput.boardServiceId' changed type from 'String!' to 'String'

- YoutubePostMetadataInput.title <types/YoutubePostMetadataInput.html>
Input field 'YoutubePostMetadataInput.title' changed type from 'String!' to 'String'

- YoutubePostMetadataInput.categoryId <types/YoutubePostMetadataInput.html>
Input field 'YoutubePostMetadataInput.categoryId' changed type from 'String!' to 'String'

### April 22, 2026

### Added

- EditPostInput <types/EditPostInput.html>
Type 'EditPostInput' was added

- EditPostInput.id <types/EditPostInput.html>
Input field 'id' of type 'PostId!' was added to input object type 'EditPostInput'

- EditPostInput.schedulingType <types/EditPostInput.html>
Input field 'schedulingType' of type 'SchedulingType!' was added to input object type 'EditPostInput'

- EditPostInput.dueAt <types/EditPostInput.html>
Input field 'dueAt' of type 'DateTime' was added to input object type 'EditPostInput'

- EditPostInput.text <types/EditPostInput.html>
Input field 'text' of type 'String' was added to input object type 'EditPostInput'

- EditPostInput.metadata <types/EditPostInput.html>
Input field 'metadata' of type 'PostInputMetaData' was added to input object type 'EditPostInput'

- EditPostInput.tagIds <types/EditPostInput.html>
Input field 'tagIds' of type '[TagId!]' was added to input object type 'EditPostInput'

- EditPostInput.assets <types/EditPostInput.html>
Input field 'assets' of type 'AssetsInput' was added to input object type 'EditPostInput'

- EditPostInput.mode <types/EditPostInput.html>
Input field 'mode' of type 'ShareMode!' was added to input object type 'EditPostInput'

- EditPostInput.aiAssisted <types/EditPostInput.html>
Input field 'aiAssisted' of type 'Boolean' was added to input object type 'EditPostInput'

- EditPostInput.saveToDraft <types/EditPostInput.html>
Input field 'saveToDraft' of type 'Boolean' was added to input object type 'EditPostInput'

- Mutation.editPost <reference.html#field-editPost>
Field 'editPost' was added to object type 'Mutation'

- Mutation.editPost.input <reference.html#field-editPost>
Argument 'input: EditPostInput!' added to field 'Mutation.editPost'

### April 9, 2026

### Changed

- CreatePostInput <types/CreatePostInput.html>
Description 'Create post\'s request input.' on type 'CreatePostInput' has changed to 'Create post\'s request input.

Note: `assets.videos` and `metadata.{service}.linkAttachment` are mutually exclusive.
If both are provided, the video is ignored.'

### March 16, 2026

### Added

- DailyPostingLimitStatus <types/DailyPostingLimitStatus.html>
Type 'DailyPostingLimitStatus' was added

- DailyPostingLimitStatus.channelId <types/DailyPostingLimitStatus.html>
Field 'channelId' was added to object type 'DailyPostingLimitStatus'

- DailyPostingLimitStatus.sent <types/DailyPostingLimitStatus.html>
Field 'sent' was added to object type 'DailyPostingLimitStatus'

- DailyPostingLimitStatus.scheduled <types/DailyPostingLimitStatus.html>
Field 'scheduled' was added to object type 'DailyPostingLimitStatus'

- DailyPostingLimitStatus.limit <types/DailyPostingLimitStatus.html>
Field 'limit' was added to object type 'DailyPostingLimitStatus'

- DailyPostingLimitStatus.isAtLimit <types/DailyPostingLimitStatus.html>
Field 'isAtLimit' was added to object type 'DailyPostingLimitStatus'

- DailyPostingLimitsInput <types/DailyPostingLimitsInput.html>
Type 'DailyPostingLimitsInput' was added

- DailyPostingLimitsInput.channelIds <types/DailyPostingLimitsInput.html>
Input field 'channelIds' of type '[ChannelId!]!' was added to input object type 'DailyPostingLimitsInput'

- DailyPostingLimitsInput.date <types/DailyPostingLimitsInput.html>
Input field 'date' of type 'DateTime' was added to input object type 'DailyPostingLimitsInput'

- DeletePostInput <types/DeletePostInput.html>
Type 'DeletePostInput' was added

- DeletePostInput.id <types/DeletePostInput.html>
Input field 'id' of type 'PostId!' was added to input object type 'DeletePostInput'

- DeletePostPayload <types/DeletePostPayload.html>
Type 'DeletePostPayload' was added

- DeletePostPayload <types/DeletePostPayload.html>
Member 'DeletePostSuccess' was added to Union type 'DeletePostPayload'

- DeletePostPayload <types/DeletePostPayload.html>
Member 'VoidMutationError' was added to Union type 'DeletePostPayload'

- DeletePostSuccess <types/DeletePostSuccess.html>
Type 'DeletePostSuccess' was added

- DeletePostSuccess.id <types/DeletePostSuccess.html>
Field 'id' was added to object type 'DeletePostSuccess'

- Query.dailyPostingLimits <reference.html#field-dailyPostingLimits>
Field 'dailyPostingLimits' was added to object type 'Query'

- Query.dailyPostingLimits.input <reference.html#field-dailyPostingLimits>
Argument 'input: DailyPostingLimitsInput!' added to field 'Query.dailyPostingLimits'

- Mutation.deletePost <reference.html#field-deletePost>
Field 'deletePost' was added to object type 'Mutation'

- Mutation.deletePost.input <reference.html#field-deletePost>
Argument 'input: DeletePostInput!' added to field 'Mutation.deletePost'

### March 4, 2026

### Added

- PostAction.createPostRecurrence <types/PostAction.html>
Enum value 'createPostRecurrence' was added to enum 'PostAction'

- PostAction.editPostRecurrence <types/PostAction.html>
Enum value 'editPostRecurrence' was added to enum 'PostAction'

- PostAction.cancelPostRecurrence <types/PostAction.html>
Enum value 'cancelPostRecurrence' was added to enum 'PostAction'

### February 19, 2026

### Added

- InstagramPostMetadata.firstComment <types/InstagramPostMetadata.html>
Field 'firstComment' was added to object type 'InstagramPostMetadata'

- FacebookPostMetadata.firstComment <types/FacebookPostMetadata.html>
Field 'firstComment' was added to object type 'FacebookPostMetadata'

- LinkedInPostMetadata.firstComment <types/LinkedInPostMetadata.html>
Field 'firstComment' was added to object type 'LinkedInPostMetadata'

- TiktokPostMetadata.title <types/TiktokPostMetadata.html>
Field 'title' was added to object type 'TiktokPostMetadata'

- InstagramPostMetadataInput.firstComment <types/InstagramPostMetadataInput.html>
Input field 'firstComment' of type 'String' was added to input object type 'InstagramPostMetadataInput'

- FacebookPostMetadataInput.firstComment <types/FacebookPostMetadataInput.html>
Input field 'firstComment' of type 'String' was added to input object type 'FacebookPostMetadataInput'

- LinkedInPostMetadataInput.firstComment <types/LinkedInPostMetadataInput.html>
Input field 'firstComment' of type 'String' was added to input object type 'LinkedInPostMetadataInput'

### February 17, 2026

### Deprecated

- PostsFiltersInput.tagIds.@deprecated <types/PostsFiltersInput.html>
Directive 'deprecated' was added to input field 'tagIds' in input object 'PostsFiltersInput'

- PostsFiltersInput.tagIds.@deprecated.reason <types/PostsFiltersInput.html>
Argument 'reason' was added to '@deprecated'

### Added

- TagComparator <types/TagComparator.html>
Type 'TagComparator' was added

- TagComparator.in <types/TagComparator.html>
Input field 'in' of type '[TagId!]!' was added to input object type 'TagComparator'

- TagComparator.isEmpty <types/TagComparator.html>
Input field 'isEmpty' of type 'Boolean!' with default value 'false' was added to input object type 'TagComparator'

- PostsFiltersInput.tags <types/PostsFiltersInput.html>
Input field 'tags' of type 'TagComparator' was added to input object type 'PostsFiltersInput'

### February 9, 2026

### Removed

- PublishUserId <types/PublishUserId.html>
Type 'PublishUserId' was removed

### February 4, 2026

### Removed

- AccountOrganization <types/AccountOrganization.html>
Type 'AccountOrganization' was removed

- Organization <types/Organization.html>
'Organization' object type no longer implements 'AccountOrganization' interface

### February 3, 2026

### Added

- Organization <types/Organization.html>
'Organization' object implements 'AccountOrganization' interface

### Changed

- Account.organizations <types/Account.html>
Field 'Account.organizations' changed type from '[AccountOrganization!]!' to '[Organization!]!'

- AccountOrganization <types/AccountOrganization.html>
'AccountOrganization' kind changed from 'ObjectTypeDefinition' to 'InterfaceTypeDefinition'

- OrganizationFilterInput <types/OrganizationFilterInput.html>
Description 'Allow retrieving a specific AccountOrganization' on type 'OrganizationFilterInput' has changed to 'Allow retrieving a specific Organization'

### January 28, 2026

### Added

- TikTokPostMetadataInput <types/TikTokPostMetadataInput.html>
Type 'TikTokPostMetadataInput' was added

- TikTokPostMetadataInput.title <types/TikTokPostMetadataInput.html>
Input field 'title' of type 'String' was added to input object type 'TikTokPostMetadataInput'

- AccountOrganization.channelCount <types/AccountOrganization.html>
Field 'channelCount' was added to object type 'AccountOrganization'

- PostInputMetaData.tiktok <types/PostInputMetaData.html>
Input field 'tiktok' of type 'TikTokPostMetadataInput' was added to input object type 'PostInputMetaData'

### Removed

- Organization.allowedActions <types/Organization.html>
Field 'allowedActions' was removed from object type 'Organization'
