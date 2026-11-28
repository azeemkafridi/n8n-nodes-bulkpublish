import {
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  JsonObject,
  NodeApiError,
  NodeConnectionTypes,
  NodeOperationError,
} from 'n8n-workflow';

const BASE_URL = 'https://app.bulkpublish.com';

export class BulkPublish implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'BulkPublish',
    name: 'bulkPublish',
    icon: 'file:icon.svg',
    group: ['output'],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description: 'Publish to 15 social media platforms — Facebook, Instagram, X, TikTok, YouTube, Threads, Bluesky, Pinterest, LinkedIn, Mastodon, Google Business Profile, Discord, Telegram, Tumblr, Snapchat',
    defaults: { name: 'BulkPublish' },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: 'bulkPublishApi', required: true }],
    properties: [
      // ── Resource ─────────────────────────────────────────────
      {
        displayName: 'Resource',
        name: 'resource',
        type: 'options',
        noDataExpression: true,
        options: [
          { name: 'Analytics', value: 'analytics' },
          { name: 'Channel', value: 'channel' },
          { name: 'Channel Set', value: 'channelSet' },
          { name: 'Label', value: 'label' },
          { name: 'Media', value: 'media' },
          { name: 'Post', value: 'post' },
          { name: 'Quota', value: 'quota' },
          { name: 'RSS Feed', value: 'rssFeed' },
          { name: 'Schedule', value: 'schedule' },
        ],
        default: 'post',
      },

      // ── Post Operations ──────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['post'] } },
        options: [
          {
            name: 'Approve',
            value: 'approve',
            action: 'Approve a pending post',
            description:
              'Requires a role with post:approve (owner, admin, approver). The post publishes at its scheduled time, or right away if that time passed less than 15 minutes ago. Approved later than that, If Late decides: publish now, or approve but return it to status "draft" (approvalStatus "approved", scheduledAt unchanged) with the author notified to choose a new time. Left unset, the post\'s own publishWhenApproved decides (publish if true, otherwise draft), so check the returned status. Approving turns Publish When Approved off. Fails with 409 if the post changed since you loaded it (checked when If Unmodified Since is set) or is no longer awaiting approval: get it again and review what is there now.',
          },
          { name: 'Bulk Operations', value: 'bulk', action: 'Bulk delete, retry or reschedule posts' },
          { name: 'Create', value: 'create', action: 'Create a post' },
          { name: 'Delete', value: 'delete', action: 'Delete a post' },
          { name: 'Get', value: 'get', action: 'Get a post' },
          { name: 'List', value: 'list', action: 'List posts' },
          {
            name: 'Metrics',
            value: 'metrics',
            action: 'Get post metrics',
            description:
              'Engagement metrics per platform. Each platform entry carries supportedMetrics — any metric key not in that list is stored as 0 because the platform has no such field, so do not treat it as a measurement. X reports no reach/saves/clicks/video views, Bluesky and Mastodon no impressions, Pinterest no reach, YouTube no shares or reach.',
          },
          { name: 'Publish', value: 'publish', action: 'Publish a draft immediately' },
          { name: 'Queue Slot', value: 'queueSlot', action: 'Get the next queue slot' },
          {
            name: 'Reject',
            value: 'reject',
            action: 'Reject a pending post',
            description:
              'Requires a role with post:approve. The post returns to draft with approvalStatus "rejected" and the optional reason, and the author is notified. Rejecting turns Publish When Approved off. Fails with 409 if the post changed since you loaded it (checked when If Unmodified Since is set) or is no longer awaiting approval.',
          },
          { name: 'Retry', value: 'retry', action: 'Retry failed platforms' },
          { name: 'Story Publish', value: 'storyPublish', action: 'Publish a story' },
          { name: 'Update', value: 'update', action: 'Update a post' },
        ],
        default: 'create',
      },

      // Post: Create fields
      {
        displayName: 'Content',
        name: 'content',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'The post text content',
      },
      {
        displayName: 'Channels (JSON)',
        name: 'channels',
        type: 'string',
        default: '[{"channelId": 1, "platform": "facebook"}]',
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'JSON array of channels: [{"channelId": number, "platform": string}]. Get IDs from the Channel > List operation.',
      },
      {
        displayName: 'Status',
        name: 'status',
        type: 'options',
        options: [
          { name: 'Draft', value: 'draft' },
          { name: 'Scheduled', value: 'scheduled' },
        ],
        default: 'draft',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
      },
      {
        displayName: 'Scheduled At',
        name: 'scheduledAt',
        type: 'dateTime',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'], status: ['scheduled'] } },
        description: 'When to publish (ISO 8601)',
      },
      {
        displayName: 'Timezone',
        name: 'timezone',
        type: 'string',
        default: 'UTC',
        displayOptions: { show: { resource: ['post'], operation: ['create'], status: ['scheduled'] } },
        description: 'IANA timezone (e.g. America/New_York)',
      },
      {
        displayName: 'Media File IDs',
        name: 'mediaFiles',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Comma-separated media file IDs (from Media > Upload)',
      },
      {
        displayName: 'Label IDs',
        name: 'labelIds',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Comma-separated label IDs',
      },
      {
        displayName: 'Platform Content (JSON)',
        name: 'platformContent',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Per-platform text overrides: {"x": "Short", "linkedin": "Long version"}',
      },
      {
        displayName: 'Platform Media File IDs (JSON)',
        name: 'platformMediaFileIds',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Which of the Media File IDs each platform publishes: {"instagram": [12, 14], "x": [12], "linkedin": []}. A platform that is not listed gets all of the media, in order; an empty list posts it without media. Every ID must also be in Media File IDs. Ignored for threads.',
      },
      {
        displayName: 'Post Format',
        name: 'postFormat',
        type: 'options',
        options: [
          { name: 'Post', value: 'post' },
          { name: 'Thread', value: 'thread' },
        ],
        default: 'post',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Post format. Use "thread" for multi-part thread posts on X, Threads, Bluesky, Mastodon.',
      },
      {
        displayName: 'Post Type Overrides (JSON)',
        name: 'postTypeOverrides',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Per-platform post type. Instagram: feed_photo, feed_video, reel, story, carousel. Facebook: post, reel, story. TikTok: video, photo_slideshow. YouTube: video, short. LinkedIn: post, multi_image, pdf_carousel, article, document (one PDF, Word or PowerPoint file; title from linkedin.documentTitle), poll (linkedin.poll; needs text, no media), reshare (linkedin.reshareId; text optional, no media). Pinterest: pin, video_pin, carousel. Threads: text, image, video, carousel. GMB: standard, event, offer. Snapchat: story (default), saved_story, spotlight — every Snapchat post needs exactly ONE media file (jpg/png image or mp4 video; spotlight is video-only, 6-60s) and plain stories carry no text. IMPORTANT: YouTube/TikTok require video files. Instagram defaults to feed_photo — set reel or feed_video for video.',
      },
      {
        displayName: 'Platform Specific (JSON)',
        name: 'platformSpecific',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Platform-specific options. Required: youtube.title (1-100 chars), pinterest.title (1-100 chars), discord.channelId. Optional: x.poll/quoteId/communityId/shareWithFollowers, bluesky.replyAllow/allowQuotes/quoteId/langs/contentLabel, mastodon.poll/sensitive/quoteId, threads.replyControl/pollOptions/linkAttachment/isAiGenerated, instagram.userTags/shareToFeed/locationId/isAiGenerated, instagram.audio (music on a Reel, post type reel or feed_video only: {"audioId":"123456","audioVolume":80,"videoVolume":50}; audioId is required, volumes are whole numbers 0-100, title/artist are display only; find a track ID with Channel > Get Options on the Instagram channel. Only Instagram accounts connected through Facebook can add music; for any other Instagram account the Reel posts without music), facebook.textFormatPresetId, tiktok.sendToDrafts/photoCoverIndex/autoAddMusic, youtube.containsSyntheticMedia/notifySubscribers/license/embeddable/publicStatsViewable/defaultLanguage/defaultAudioLanguage/recordingDate, pinterest.boardSectionId/coverKeyFrameTime, linkedin.documentTitle/poll/reshareId/thumbnailUrl/visibility/disableReshare, tumblr.state/slug/reblogInteraction/reblogUrl, discord.silent/buttons/startThread/threadName/embed/poll/pin/tags, youtube.privacyStatus, youtube.categoryId, youtube.tags, pinterest.boardId, pinterest.link, pinterest.coverImageUrl (video pins — omitted: falls back to the video\'s auto-extracted poster frame), tiktok.privacyLevel (PUBLIC_TO_EVERYONE, MUTUAL_FOLLOW_FRIENDS, FOLLOWER_OF_CREATOR or SELF_ONLY; omitted means PUBLIC_TO_EVERYONE), instagram.collaborators, the LinkedIn article link, gmb.ctaType, mastodon.visibility, tumblr.blogName/title/tags/link/sourceUrl, snapchat.title (saved-story title, 45 chars)/locale (spotlight, default en_US)/link/linkStickerText (40 chars)/linkStickerPosition (top, middle, bottom)/overlayText (on-screen text, 250 chars, no emoji)/overlayPosition (story and spotlight; a video with a link or on-screen text must be vertical 9:16)/storyDurationDays (story only: 1, 2, 3 or 7). Telegram accepts silent, protectContent, pin, threadId, buttons, spoiler, disablePreview and poll. telegram, discord and tumblr nest their options under the BulkPublish channel ID, e.g. {"discord":{"12":{"channelId":"123456789"}}}; a flat object applies to every channel of that platform; snapchat accepts either form.',
        hint: 'The LinkedIn article link goes in linkedin.url',
      },
      {
        displayName: 'Thread Parts (JSON)',
        name: 'threadParts',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Thread parts array: [{"content": "Part 1"}, {"content": "Part 2", "poll": {"options": ["Yes", "No"], "durationMinutes": 1440}}]. Required when Post Format is "thread". Every part is checked against the character limit of every platform the post targets, so an over-long part 2 fails the whole request rather than failing mid-thread with part 1 already public. A part may carry a poll (2-4 choices of 1-25 characters, 5-10080 minutes): X and Threads post it on that part, Mastodon only on the first part, Bluesky not at all; a part with a poll cannot have media.',
      },
      {
        displayName: 'Request Approval',
        name: 'requestApproval',
        type: 'boolean',
        default: false,
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Whether to hold the scheduled post as pending team approval — it does not publish until someone with the post:approve permission (owner/admin/approver) approves it. Applies only when Status is scheduled: a draft ignores it. Defaults to false. NOTE: for API keys of roles without post:publish (contributors) the server forces this to true on scheduled posts, regardless of what is sent.',
      },
      {
        displayName: 'Publish When Approved',
        name: 'publishWhenApproved',
        type: 'boolean',
        default: false,
        displayOptions: { show: { resource: ['post'], operation: ['create'], requestApproval: [true] } },
        description: 'Whether to publish the post straight away if it is approved after its scheduled time. Off (the default), a late approval returns the post to draft so the author picks a new time.',
      },
      {
        displayName: 'Link Tracking',
        name: 'linkTrackingOverride',
        type: 'options',
        options: [
          { name: 'Inherit Organization Setting', value: 'inherit' },
          { name: 'On', value: 'on' },
          { name: 'Off', value: 'off' },
        ],
        default: 'inherit',
        displayOptions: { show: { resource: ['post'], operation: ['create'] } },
        description: 'Per-post override for link tracking (bulkpubli.sh). "On" shortens the links in this post and counts their clicks, "Off" publishes them as written, and "Inherit" (the default) follows the organization Link Tracking setting. Links are rewritten at publish time, per channel, so two accounts on the same platform get separate codes. Shortening is skipped for a channel when the rewrite would push the post past that platform character limit — a short URL is 28 characters and can be longer than the link it replaces.',
      },

      // Post: Get/Update/Delete/Publish/Retry — ID
      {
        displayName: 'Post ID',
        name: 'postId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['get', 'update', 'delete', 'publish', 'retry', 'metrics', 'storyPublish', 'approve', 'reject'] } },
      },

      // Post: Retry fields
      {
        displayName: 'Republish Unconfirmed Platforms',
        name: 'republish',
        type: 'boolean',
        default: false,
        description:
          "Whether to also retry platforms in status 'unconfirmed' (the publish request may have reached the platform but its response was lost — the post may already be live). May DUPLICATE the post — enable only after checking the account and confirming the post is not live. Without it, a post with unconfirmed platforms and no failed ones returns a 400 with code UNCONFIRMED_REQUIRES_REPUBLISH.",
        displayOptions: { show: { resource: ['post'], operation: ['retry'] } },
      },

      // Post: Reject fields
      {
        displayName: 'Reason',
        name: 'rejectionReason',
        type: 'string',
        typeOptions: { rows: 2 },
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['reject'] } },
        description: 'Optional rejection reason (max 2000 chars), stored on the post and shown to the author. Rejecting returns the post to draft.',
      },

      {
        displayName: 'If Late',
        name: 'whenLate',
        type: 'options',
        options: [
          { name: "Follow the Post's Setting", value: '' },
          { name: 'Publish Now', value: 'publish' },
          { name: 'Return to Draft for a New Time', value: 'hold' },
        ],
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['approve'] } },
        description: "Only matters when the scheduled time passed more than 15 minutes ago. Publish Now publishes it immediately; Return to Draft approves it but sends it back to draft so the author picks a new time. Follow the Post's Setting publishes only if the post has Publish When Approved on.",
      },

      {
        displayName: 'If Unmodified Since',
        name: 'ifUnmodifiedSince',
        type: 'string',
        default: '',
        placeholder: '={{ $json.updatedAt }}',
        displayOptions: { show: { resource: ['post'], operation: ['approve', 'reject'] } },
        description: "Optional. The post's updatedAt from an earlier step (ISO timestamp). If the post changed since then, nothing is changed and the step fails with 409 so you can review the current version. Leave empty to skip the check.",
      },

      // Post: Update fields
      {
        displayName: 'Content',
        name: 'updateContent',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['update'] } },
        description: 'New post content (leave empty to keep current)',
      },
      {
        displayName: 'Request Approval',
        name: 'updateRequestApproval',
        type: 'boolean',
        default: false,
        displayOptions: { show: { resource: ['post'], operation: ['update'] } },
        description: 'Whether to hold the scheduled post as pending team approval (see the Create option). Only sent when enabled.',
      },
      {
        displayName: 'Publish When Approved',
        name: 'updatePublishWhenApproved',
        type: 'options',
        options: [
          { name: 'Leave Unchanged', value: 'unchanged' },
          { name: 'Yes', value: 'yes' },
          { name: 'No', value: 'no' },
        ],
        default: 'unchanged',
        displayOptions: { show: { resource: ['post'], operation: ['update'] } },
        description: 'For a post awaiting approval: whether to publish it straight away if it is approved after its scheduled time, instead of returning it to draft for a new time',
      },
      {
        displayName: 'Link Tracking',
        name: 'updateLinkTrackingOverride',
        type: 'options',
        options: [
          { name: 'Leave Unchanged', value: 'unchanged' },
          { name: 'Inherit Organization Setting', value: 'inherit' },
          { name: 'On', value: 'on' },
          { name: 'Off', value: 'off' },
        ],
        default: 'unchanged',
        displayOptions: { show: { resource: ['post'], operation: ['update'] } },
        description: 'Per-post override for link tracking (bulkpubli.sh). "On" shortens the links in this post and counts their clicks, "Off" publishes them as written, and "Inherit" clears the override so the post follows the organization Link Tracking setting again. "Leave Unchanged" (the default) sends nothing.',
      },

      // Post: List filters
      {
        displayName: 'Status Filter',
        name: 'statusFilter',
        type: 'options',
        options: [
          { name: 'All', value: '' },
          { name: 'Draft', value: 'draft' },
          { name: 'Failed', value: 'failed' },
          { name: 'Partial', value: 'partial' },
          { name: 'Processing', value: 'processing' },
          { name: 'Published', value: 'published' },
          { name: 'Publishing', value: 'publishing' },
          { name: 'Scheduled', value: 'scheduled' },
        ],
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['list'] } },
      },
      {
        displayName: 'Approval Status',
        name: 'approvalStatusFilter',
        type: 'options',
        options: [
          { name: 'All', value: '' },
          { name: 'Approved', value: 'approved' },
          { name: 'None', value: 'none' },
          { name: 'Pending', value: 'pending' },
          { name: 'Rejected', value: 'rejected' },
        ],
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['list'] } },
        description: 'Filter by team-approval state. Approval is orthogonal to post status — pending and rejected posts do not publish.',
      },
      {
        displayName: 'Assigned To',
        name: 'assignedToFilter',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['post'], operation: ['list'] } },
        description:
          'Filter by who the post is assigned to: a user ID, "me" for the owner of this API key, or "unassigned". Orthogonal to status \u2014 a post can be scheduled and assigned at the same time.',
      },
      {
        displayName: 'Limit',
        name: 'limit',
        type: 'number',
        typeOptions: { minValue: 1 },
        default: 50,
        description: 'Max number of results to return',
        displayOptions: { show: { resource: ['post'], operation: ['list'] } },
      },

      // Post: Story Publish fields
      {
        displayName: 'Story Platform',
        name: 'storyPlatform',
        type: 'options',
        options: [
          { name: 'Facebook', value: 'facebook' },
          { name: 'Instagram', value: 'instagram' },
        ],
        default: 'instagram',
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['storyPublish'] } },
        description: 'Platform to publish the story on',
      },

      // Post: Bulk Operations fields
      {
        displayName: 'Bulk Action',
        name: 'bulkAction',
        type: 'options',
        options: [
          { name: 'Delete', value: 'delete' },
          { name: 'Retry', value: 'retry' },
          { name: 'Reschedule', value: 'reschedule' },
        ],
        default: 'delete',
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['bulk'] } },
      },
      {
        displayName: 'Post IDs',
        name: 'bulkPostIds',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['bulk'] } },
        description: 'Comma-separated post IDs to act on, at most 100 per run. Split a larger selection across several items.',
      },
      {
        displayName: 'Scheduled At',
        name: 'bulkScheduledAt',
        type: 'dateTime',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['post'], operation: ['bulk'], bulkAction: ['reschedule'] } },
        description: 'New publish time (ISO 8601) — required when action is Reschedule',
      },

      // Post: Queue Slot fields
      {
        displayName: 'Timezone',
        name: 'queueTimezone',
        type: 'string',
        default: 'UTC',
        displayOptions: { show: { resource: ['post'], operation: ['queueSlot'] } },
        description: 'IANA timezone for the slot calculation (e.g. America/New_York). Defaults to UTC. The queue slot is org-wide, not per-channel.',
      },

      // ── Channel Operations ───────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['channel'] } },
        options: [
          { name: 'Get', value: 'get', action: 'Get a channel' },
          { name: 'Get Options', value: 'options', action: 'Get platform options such as boards and playlists' },
          { name: 'Health Check', value: 'health', action: 'Check channel health' },
          { name: 'List', value: 'list', action: 'List channels' },
          { name: 'Mentions Search', value: 'mentions', action: 'Search mentions for a channel' },
        ],
        default: 'list',
      },
      {
        displayName: 'Channel ID',
        name: 'channelId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['channel'], operation: ['get', 'health', 'options', 'mentions'] } },
      },
      {
        displayName: 'Search Query',
        name: 'mentionQuery',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['channel'], operation: ['mentions'] } },
        description: 'Search query for mentions',
      },
      {
        displayName: 'Options Filters',
        name: 'optionsFilters',
        type: 'collection',
        placeholder: 'Add Filter',
        default: {},
        displayOptions: { show: { resource: ['channel'], operation: ['options'] } },
        options: [
          {
            displayName: 'Search',
            name: 'q',
            type: 'string',
            default: '',
            description: 'Instagram: search music for instagram.audio (leave empty for trending tracks; pass a result\'s ID as audioId). Threads: search places for threads.locationId. Music needs an Instagram account connected through Facebook; other Instagram channels answer with unavailable: "facebook_required".',
          },
          {
            displayName: 'Audio Type',
            name: 'audioType',
            type: 'options',
            options: [
              { name: 'Music', value: 'music' },
              { name: 'Original Sound', value: 'original_sound' },
            ],
            default: 'music',
            description: 'Instagram only: search licensed music or original sounds',
          },
        ],
      },

      // ── Channel Set Operations ───────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['channelSet'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create a channel set' },
          { name: 'List', value: 'list', action: 'List channel sets' },
          { name: 'Update', value: 'update', action: 'Update a channel set' },
          { name: 'Delete', value: 'delete', action: 'Delete a channel set' },
        ],
        default: 'list',
      },
      {
        displayName: 'Set Name',
        name: 'channelSetName',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['channelSet'], operation: ['create'] } },
        description: 'Name of the channel set (max 100 chars, unique per organization — a duplicate name returns a 409 DUPLICATE_NAME error)',
      },
      {
        displayName: 'Channel IDs',
        name: 'channelSetChannelIds',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['channelSet'], operation: ['create'] } },
        description: 'Comma-separated channel IDs in this set (at least one, must belong to your organization). An organization can have at most 50 channel sets.',
      },
      {
        displayName: 'Channel Set ID',
        name: 'channelSetId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['channelSet'], operation: ['update', 'delete'] } },
      },
      {
        displayName: 'Set Name',
        name: 'updateChannelSetName',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['channelSet'], operation: ['update'] } },
        description: 'New name (leave empty to keep current). Unique per organization — a duplicate name returns a 409 DUPLICATE_NAME error.',
      },
      {
        displayName: 'Channel IDs',
        name: 'updateChannelSetChannelIds',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['channelSet'], operation: ['update'] } },
        description: 'New comma-separated channel IDs (leave empty to keep current). At least one of Name or Channel IDs must be provided.',
      },

      // ── RSS Feed Operations ──────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['rssFeed'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create an RSS autopost feed' },
          { name: 'List', value: 'list', action: 'List RSS feeds' },
          { name: 'Update', value: 'update', action: 'Update an RSS feed' },
          { name: 'Delete', value: 'delete', action: 'Delete an RSS feed' },
        ],
        default: 'list',
      },
      {
        displayName: 'Feed Name',
        name: 'rssFeedName',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['rssFeed'], operation: ['create'] } },
        description: 'Name of the feed (max 100 chars)',
      },
      {
        displayName: 'Feed URL',
        name: 'rssFeedUrl',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['rssFeed'], operation: ['create'] } },
        description: 'Public http(s) RSS 2.0 or Atom feed URL. The server validates that the feed is reachable. Feeds are polled every 15 minutes; new items become posts. An organization can have at most 20 feeds.',
      },
      {
        displayName: 'Channel IDs',
        name: 'rssFeedChannelIds',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['rssFeed'], operation: ['create'] } },
        description: 'Comma-separated channel IDs new items are posted to (at least one, must belong to your organization)',
      },
      {
        displayName: 'Mode',
        name: 'rssFeedMode',
        type: 'options',
        options: [
          { name: 'Draft', value: 'draft' },
          { name: 'Publish', value: 'publish' },
        ],
        default: 'draft',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['create'] } },
        description: 'Draft (the default): new feed items land as draft posts for review. Publish: new items are auto-published.',
      },
      {
        displayName: 'Field Mapping (JSON)',
        name: 'rssFeedFieldMapping',
        type: 'json',
        default: '',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['create'] } },
        description: 'How each feed item becomes a post, as a JSON object — e.g. {"template": "{title}\\n\\n{link}", "mediaField": "auto", "hashtags": "#blog", "channelOverrides": {"2": {"template": "{title} {link}"}}}. Fields: template (tokens {title} {link} {description} {content} {author} {categories} {feedName}, plus any extra field on the feed item as {fieldName}), mediaField (none/image/video/auto), articleImage (when_needed default/always/never — when the item has no picture of its own, take one from the article it links to; when_needed does so only if a channel on the feed is on a platform that cannot publish without an image, and the picture attaches to the post so every channel gets it), stripHtml (default true), truncate (smart/hard/skip), hashtags, channelOverrides (per-channel text overrides keyed by channel ID). Leave empty for the server default ({title} then the link, no enclosure attached, and an article image taken when a channel needs one).',
      },
      {
        displayName: 'RSS Feed ID',
        name: 'rssFeedId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update', 'delete'] } },
      },
      {
        displayName: 'Feed Name',
        name: 'updateRssFeedName',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update'] } },
        description: 'New name (leave empty to keep current)',
      },
      {
        displayName: 'Feed URL',
        name: 'updateRssFeedUrl',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update'] } },
        description: 'New feed URL (leave empty to keep current). NOTE: changing the URL re-baselines the feed — only items published after the change are posted, the backlog is not flooded.',
      },
      {
        displayName: 'Channel IDs',
        name: 'updateRssFeedChannelIds',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update'] } },
        description: 'New comma-separated channel IDs (leave empty to keep current)',
      },
      {
        displayName: 'Mode',
        name: 'updateRssFeedMode',
        type: 'options',
        options: [
          { name: 'Keep Current', value: '' },
          { name: 'Draft', value: 'draft' },
          { name: 'Publish', value: 'publish' },
        ],
        default: '',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update'] } },
        description: 'Draft: new items land as draft posts for review. Publish: auto-published.',
      },
      {
        displayName: 'Field Mapping (JSON)',
        name: 'updateRssFeedFieldMapping',
        type: 'json',
        default: '',
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update'] } },
        description: 'How each feed item becomes a post, as a JSON object — e.g. {"template": "{title}\\n\\n{link}", "mediaField": "auto", "hashtags": "#blog", "channelOverrides": {"2": {"template": "{title} {link}"}}}. Fields: template (tokens {title} {link} {description} {content} {author} {categories} {feedName}, plus any extra field on the feed item as {fieldName}), mediaField (none/image/video/auto), articleImage (when_needed default/always/never — when the item has no picture of its own, take one from the article it links to; when_needed does so only if a channel on the feed is on a platform that cannot publish without an image, and the picture attaches to the post so every channel gets it), stripHtml (default true), truncate (smart/hard/skip), hashtags, channelOverrides (per-channel text overrides keyed by channel ID). Leave empty for the server default ({title} then the link, no enclosure attached, and an article image taken when a channel needs one). Pass the literal value null to clear the mapping back to the server default. Leave empty to keep current.',
      },
      {
        displayName: 'Enabled',
        name: 'rssFeedEnabled',
        type: 'boolean',
        default: true,
        displayOptions: { show: { resource: ['rssFeed'], operation: ['update'] } },
        description: 'Whether the feed is polled',
      },

      // ── Media Operations ─────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['media'] } },
        options: [
          { name: 'Delete', value: 'delete', action: 'Delete a media file' },
          { name: 'Get', value: 'get', action: 'Get a media file' },
          { name: 'List', value: 'list', action: 'List media files' },
          { name: 'Upload', value: 'upload', action: 'Upload a media file' },
          { name: 'Upload Large File', value: 'uploadLarge', action: 'Upload a large file via chunked multipart upload' },
        ],
        default: 'upload',
      },
      {
        displayName: 'Binary Property',
        name: 'binaryProperty',
        type: 'string',
        default: 'data',
        required: true,
        displayOptions: { show: { resource: ['media'], operation: ['upload'] } },
        description: 'Name of the binary property containing the file to upload. Images, videos, and PDF, Word and PowerPoint documents (up to 100MB) are accepted; a document can only be published to LinkedIn, as a document post.',
      },
      {
        displayName: 'Binary Property',
        name: 'largeBinaryProperty',
        type: 'string',
        default: 'data',
        required: true,
        displayOptions: { show: { resource: ['media'], operation: ['uploadLarge'] } },
        description: 'Name of the binary property containing the file. Uses the chunked multipart flow (10MB parts, each part retried independently) — videos up to 1GB, images up to 100MB.',
      },
      {
        displayName: 'Media ID',
        name: 'mediaId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['media'], operation: ['get', 'delete'] } },
      },

      // ── Label Operations ─────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['label'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create a label' },
          { name: 'List', value: 'list', action: 'List labels' },
          { name: 'Update', value: 'update', action: 'Update a label' },
          { name: 'Delete', value: 'delete', action: 'Delete a label' },
        ],
        default: 'list',
      },
      {
        displayName: 'Label Name',
        name: 'labelName',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['label'], operation: ['create'] } },
      },
      {
        displayName: 'Label Color',
        name: 'labelColor',
        type: 'color',
        default: '#6366f1',
        displayOptions: { show: { resource: ['label'], operation: ['create'] } },
        description: 'Hex color code',
      },
      {
        displayName: 'Label ID',
        name: 'labelId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['label'], operation: ['update', 'delete'] } },
      },
      {
        displayName: 'Label Name',
        name: 'updateLabelName',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['label'], operation: ['update'] } },
        description: 'New label name (leave empty to keep current)',
      },
      {
        displayName: 'Label Color',
        name: 'updateLabelColor',
        type: 'color',
        default: '',
        displayOptions: { show: { resource: ['label'], operation: ['update'] } },
        description: 'New hex color code (leave empty to keep current)',
      },

      // ── Analytics Operations ─────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['analytics'] } },
        options: [
          { name: 'Summary', value: 'summary', action: 'Get analytics summary' },
          {
            name: 'Engagement',
            value: 'engagement',
            action: 'Get engagement data',
            description:
              'Totals plus per-post breakdown. Read supportedTotals before using a total* field: a key missing from it is not reported by ANY platform in the window and is 0 only because the column defaults to 0. metricSupport gives the per-platform lists, partialTotals names platforms excluded from an otherwise-real total, and metricsDisabledChannels lists channels whose sync is off (X only — its reads are billed, so sync is opt-in per channel and at most weekly). linkClicks and totalLinkClicks count clicks on bulkpubli.sh short links, measured by BulkPublish rather than the platform — available on every platform including the unmeasurable ones, and deliberately NOT part of totalClicks, so never add the two together.',
          },
        ],
        default: 'summary',
      },
      {
        displayName: 'From',
        name: 'from',
        type: 'dateTime',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['analytics'] } },
      },
      {
        displayName: 'To',
        name: 'to',
        type: 'dateTime',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['analytics'] } },
      },
      {
        displayName: 'Sort By',
        name: 'analyticsSort',
        type: 'options',
        options: [
          { name: 'Clicks', value: 'clicks' },
          { name: 'Comments', value: 'comments' },
          { name: 'Date', value: 'date' },
          { name: 'Engagement Rate', value: 'engagementRate' },
          { name: 'Engagements', value: 'engagements' },
          { name: 'Impressions', value: 'impressions' },
          { name: 'Likes', value: 'likes' },
          { name: 'Link Clicks', value: 'linkClicks' },
          { name: 'Reach', value: 'reach' },
          { name: 'Saves', value: 'saves' },
          { name: 'Shares', value: 'shares' },
          { name: 'Video Views', value: 'videoViews' },
        ],
        default: 'date',
        displayOptions: { show: { resource: ['analytics'], operation: ['engagement'] } },
        description: 'Sort field for the allPosts breakdown. "Engagements" is likes + comments + shares + clicks; "Link Clicks" sorts by bulkpubli.sh short-link click count.',
      },
      {
        displayName: 'Filters',
        name: 'analyticsFilters',
        type: 'collection',
        placeholder: 'Add Filter',
        default: {},
        displayOptions: { show: { resource: ['analytics'] } },
        description: 'Narrow every figure to matching posts. A post must match every filter that is set.',
        options: [
          {
            displayName: 'Channel IDs',
            name: 'channelIds',
            type: 'string',
            default: '',
            description: 'Comma-separated channel IDs, e.g. 12,15. Only rows on these channels count.',
          },
          {
            displayName: 'Compare to Previous Period',
            name: 'compare',
            type: 'boolean',
            default: false,
            description: 'Whether to also return the equal-length window before From as "previous" / "previousWindow". Available for windows of 15 days or fewer (30-day statistics-retention cap).',
          },
          {
            displayName: 'Label IDs',
            name: 'labelIds',
            type: 'string',
            default: '',
            description: 'Comma-separated label IDs. A post matches when it carries ANY of them.',
          },
          {
            displayName: 'Media Type',
            name: 'mediaType',
            type: 'options',
            options: [
              { name: 'Any', value: '' },
              { name: 'Image', value: 'image' },
              { name: 'Text Only', value: 'text' },
              { name: 'Video', value: 'video' },
            ],
            default: '',
            description: 'Decided by the post\'s first media file',
          },
          {
            displayName: 'Platforms',
            name: 'platforms',
            type: 'string',
            default: '',
            description: 'Comma-separated platform keys, e.g. x,linkedin',
          },
          {
            displayName: 'Post Format',
            name: 'postFormat',
            type: 'options',
            options: [
              { name: 'Any', value: '' },
              { name: 'Single Post', value: 'post' },
              { name: 'Thread', value: 'thread' },
            ],
            default: '',
          },
          {
            displayName: 'Timezone',
            name: 'tz',
            type: 'string',
            default: '',
            placeholder: 'Asia/Karachi',
            description: 'IANA timezone that sets where each day of the range starts and ends. Empty means UTC. Use the same zone for Summary and Engagement so their days agree.',
          },
        ],
      },
      {
        displayName: 'Sort Order',
        name: 'analyticsOrder',
        type: 'options',
        options: [
          { name: 'Descending', value: 'desc' },
          { name: 'Ascending', value: 'asc' },
        ],
        default: 'desc',
        displayOptions: { show: { resource: ['analytics'], operation: ['engagement'] } },
        description: 'Sort direction for the allPosts breakdown',
      },

      // ── Schedule Operations ──────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['schedule'] } },
        options: [
          { name: 'Create', value: 'create', action: 'Create a recurring schedule' },
          { name: 'List', value: 'list', action: 'List recurring schedules' },
          { name: 'Update', value: 'update', action: 'Update a schedule' },
          { name: 'Delete', value: 'delete', action: 'Delete a schedule' },
        ],
        default: 'list',
        // A schedule created or edited with a key whose role cannot publish
        // (contributor) is held for approval server-side: every occurrence it
        // generates lands pending, whatever the request asked for.
      },
      {
        displayName: 'Schedule ID',
        name: 'scheduleId',
        type: 'number',
        default: 0,
        required: true,
        displayOptions: { show: { resource: ['schedule'], operation: ['update', 'delete'] } },
      },
      // Schedule: Create fields
      {
        displayName: 'Schedule Name',
        name: 'scheduleName',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['schedule'], operation: ['create'] } },
      },
      {
        displayName: 'Channel IDs',
        name: 'scheduleChannelIds',
        type: 'string',
        default: '',
        required: true,
        displayOptions: { show: { resource: ['schedule'], operation: ['create'] } },
        description: 'Comma-separated channel IDs for this schedule',
      },
      {
        displayName: 'Content Template',
        name: 'scheduleContent',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        displayOptions: { show: { resource: ['schedule'], operation: ['create'] } },
        description: 'Post content template used for every generated post',
      },
      {
        displayName: 'Frequency',
        name: 'scheduleFrequency',
        type: 'options',
        options: [
          { name: 'Daily', value: 'daily' },
          { name: 'Weekly', value: 'weekly' },
          { name: 'Biweekly', value: 'biweekly' },
          { name: 'Monthly', value: 'monthly' },
        ],
        default: 'daily',
        required: true,
        displayOptions: { show: { resource: ['schedule'], operation: ['create'] } },
        description: 'How often the schedule runs',
      },
      {
        displayName: 'Time of Day',
        name: 'scheduleTimeOfDay',
        type: 'string',
        default: '09:00',
        required: true,
        displayOptions: { show: { resource: ['schedule'], operation: ['create'] } },
        description: '24-hour time to post, "HH:MM" (e.g. 09:00)',
      },
      {
        displayName: 'Day of Week',
        name: 'scheduleDayOfWeek',
        type: 'number',
        default: 1,
        displayOptions: { show: { resource: ['schedule'], operation: ['create'], scheduleFrequency: ['weekly', 'biweekly'] } },
        description: 'Day of week (0 = Sunday … 6 = Saturday). Required for weekly/biweekly.',
      },
      {
        displayName: 'Day of Month',
        name: 'scheduleDayOfMonth',
        type: 'number',
        default: 1,
        displayOptions: { show: { resource: ['schedule'], operation: ['create'], scheduleFrequency: ['monthly'] } },
        description: 'Day of month (1–31). Required for monthly.',
      },
      {
        displayName: 'Timezone',
        name: 'scheduleTimezone',
        type: 'string',
        default: 'UTC',
        displayOptions: { show: { resource: ['schedule'], operation: ['create'] } },
        description: 'IANA timezone (e.g. America/New_York)',
      },
      // Schedule: Update fields
      {
        displayName: 'Schedule Name',
        name: 'updateScheduleName',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['schedule'], operation: ['update'] } },
        description: 'New schedule name (leave empty to keep current)',
      },
      {
        displayName: 'Content Template',
        name: 'updateScheduleContent',
        type: 'string',
        typeOptions: { rows: 4 },
        default: '',
        displayOptions: { show: { resource: ['schedule'], operation: ['update'] } },
        description: 'New content template (leave empty to keep current)',
      },
      {
        displayName: 'Frequency',
        name: 'updateScheduleFrequency',
        type: 'options',
        options: [
          { name: 'Biweekly', value: 'biweekly' },
          { name: 'Daily', value: 'daily' },
          { name: 'Keep Current', value: '' },
          { name: 'Monthly', value: 'monthly' },
          { name: 'Weekly', value: 'weekly' },
        ],
        default: '',
        displayOptions: { show: { resource: ['schedule'], operation: ['update'] } },
        description: 'New frequency (leave as Keep Current to not change)',
      },
      {
        displayName: 'Time of Day',
        name: 'updateScheduleTimeOfDay',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['schedule'], operation: ['update'] } },
        description: 'New 24-hour time "HH:MM" (leave empty to keep current)',
      },
      {
        displayName: 'Day of Week',
        name: 'updateScheduleDayOfWeek',
        type: 'number',
        default: -1,
        displayOptions: { show: { resource: ['schedule'], operation: ['update'], updateScheduleFrequency: ['weekly', 'biweekly'] } },
        description: 'New day of week (0 = Sunday … 6 = Saturday). Use -1 to keep current.',
      },
      {
        displayName: 'Day of Month',
        name: 'updateScheduleDayOfMonth',
        type: 'number',
        default: -1,
        displayOptions: { show: { resource: ['schedule'], operation: ['update'], updateScheduleFrequency: ['monthly'] } },
        description: 'New day of month (1–31). Use -1 to keep current.',
      },
      {
        displayName: 'Timezone',
        name: 'updateScheduleTimezone',
        type: 'string',
        default: '',
        displayOptions: { show: { resource: ['schedule'], operation: ['update'] } },
        description: 'New IANA timezone (leave empty to keep current)',
      },
      {
        displayName: 'Is Active',
        name: 'isActive',
        type: 'boolean',
        default: true,
        displayOptions: { show: { resource: ['schedule'], operation: ['update'] } },
        description: 'Whether the schedule is active',
      },

      // ── Quota Operations ─────────────────────────────────────
      {
        displayName: 'Operation',
        name: 'operation',
        type: 'options',
        noDataExpression: true,
        displayOptions: { show: { resource: ['quota'] } },
        options: [
          { name: 'Get Usage', value: 'usage', action: 'Get quota usage' },
        ],
        default: 'usage',
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];
    const resource = this.getNodeParameter('resource', 0) as string;
    const operation = this.getNodeParameter('operation', 0) as string;
    const credName = 'bulkPublishApi';

    for (let i = 0; i < items.length; i++) {
      let responseData: any;

      // ── Posts ───────────────────────────────────────────────
      if (resource === 'post') {
        if (operation === 'create') {
          const channelsJson = this.getNodeParameter('channels', i) as string;
          const body: any = {
            content: this.getNodeParameter('content', i) as string,
            channels: JSON.parse(channelsJson),
            status: this.getNodeParameter('status', i) as string,
          };
          const scheduledAt = this.getNodeParameter('scheduledAt', i, '') as string;
          if (scheduledAt) body.scheduledAt = scheduledAt;
          const timezone = this.getNodeParameter('timezone', i, 'UTC') as string;
          if (timezone) body.timezone = timezone;
          const mediaStr = this.getNodeParameter('mediaFiles', i, '') as string;
          if (mediaStr) body.mediaFiles = mediaStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean);
          const labelStr = this.getNodeParameter('labelIds', i, '') as string;
          if (labelStr) body.labels = labelStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean);
          const pcStr = this.getNodeParameter('platformContent', i, '') as string;
          if (pcStr) body.platformContent = JSON.parse(pcStr);
          const pmStr = this.getNodeParameter('platformMediaFileIds', i, '') as string;
          if (pmStr) {
            try { body.platformMediaFileIds = JSON.parse(pmStr); } catch {
              throw new NodeOperationError(this.getNode(), 'Platform Media File IDs must be valid JSON', { itemIndex: i });
            }
          }
          const postFormat = this.getNodeParameter('postFormat', i, 'post') as string;
          if (postFormat !== 'post') body.postFormat = postFormat;
          const postTypeOverrides = this.getNodeParameter('postTypeOverrides', i, '') as string;
          if (postTypeOverrides) {
            try { body.postTypeOverrides = JSON.parse(postTypeOverrides); } catch {
              throw new NodeOperationError(this.getNode(), 'Post Type Overrides must be valid JSON', { itemIndex: i });
            }
          }
          const platformSpecific = this.getNodeParameter('platformSpecific', i, '') as string;
          if (platformSpecific) {
            try { body.platformSpecific = JSON.parse(platformSpecific); } catch {
              throw new NodeOperationError(this.getNode(), 'Platform Specific must be valid JSON', { itemIndex: i });
            }
          }
          const threadPartsStr = this.getNodeParameter('threadParts', i, '') as string;
          if (threadPartsStr) {
            try { body.threadParts = JSON.parse(threadPartsStr); } catch {
              throw new NodeOperationError(this.getNode(), 'Thread Parts must be valid JSON', { itemIndex: i });
            }
          }

          const requestApproval = this.getNodeParameter('requestApproval', i, false) as boolean;
          if (requestApproval) body.requestApproval = true;
          if (requestApproval && (this.getNodeParameter('publishWhenApproved', i, false) as boolean)) {
            body.publishWhenApproved = true;
          }

          // 'inherit' is the server default (null), so it is sent as null rather
          // than omitted — either way the post follows the organization setting.
          const linkTracking = this.getNodeParameter('linkTrackingOverride', i, 'inherit') as string;
          if (linkTracking === 'on') body.linkTrackingOverride = true;
          else if (linkTracking === 'off') body.linkTrackingOverride = false;

          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts`, body, json: true,
          });
        } else if (operation === 'get') {
          const id = this.getNodeParameter('postId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/posts/${id}`, json: true,
          });
        } else if (operation === 'list') {
          const qs: any = { limit: this.getNodeParameter('limit', i) };
          const status = this.getNodeParameter('statusFilter', i, '') as string;
          if (status) qs.status = status;
          const approvalStatus = this.getNodeParameter('approvalStatusFilter', i, '') as string;
          if (approvalStatus) qs.approvalStatus = approvalStatus;
          const assignedTo = this.getNodeParameter('assignedToFilter', i, '') as string;
          if (assignedTo) qs.assignedTo = assignedTo;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/posts`, qs, json: true,
          });
        } else if (operation === 'update') {
          const id = this.getNodeParameter('postId', i) as number;
          const body: any = {};
          const content = this.getNodeParameter('updateContent', i, '') as string;
          if (content) body.content = content;
          const updateRequestApproval = this.getNodeParameter('updateRequestApproval', i, false) as boolean;
          if (updateRequestApproval) body.requestApproval = true;
          const updatePwa = this.getNodeParameter('updatePublishWhenApproved', i, 'unchanged') as string;
          if (updatePwa === 'yes') body.publishWhenApproved = true;
          else if (updatePwa === 'no') body.publishWhenApproved = false;

          // Here 'inherit' must send an explicit null: omitting it would leave a
          // previously-set override in place instead of clearing it.
          const updateLinkTracking = this.getNodeParameter('updateLinkTrackingOverride', i, 'unchanged') as string;
          if (updateLinkTracking === 'on') body.linkTrackingOverride = true;
          else if (updateLinkTracking === 'off') body.linkTrackingOverride = false;
          else if (updateLinkTracking === 'inherit') body.linkTrackingOverride = null;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'PUT', url: `${BASE_URL}/api/posts/${id}`, body, json: true,
          });
        } else if (operation === 'delete') {
          const id = this.getNodeParameter('postId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'DELETE', url: `${BASE_URL}/api/posts/${id}`, json: true,
          });
        } else if (operation === 'publish') {
          const id = this.getNodeParameter('postId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts/${id}/publish`, json: true,
          });
        } else if (operation === 'retry') {
          const id = this.getNodeParameter('postId', i) as number;
          const republish = this.getNodeParameter('republish', i, false) as boolean;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts/${id}/retry`, json: true,
            ...(republish ? { body: { republish: true } } : {}),
          });
        } else if (operation === 'approve') {
          const id = this.getNodeParameter('postId', i) as number;
          const whenLate = this.getNodeParameter('whenLate', i, '') as string;
          const ifUnmodifiedSince = (this.getNodeParameter('ifUnmodifiedSince', i, '') as string).trim();
          const body: Record<string, unknown> = {};
          if (whenLate === 'publish' || whenLate === 'hold') body.whenLate = whenLate;
          if (ifUnmodifiedSince) body.ifUnmodifiedSince = ifUnmodifiedSince;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts/${id}/approve`, json: true,
            ...(Object.keys(body).length ? { body } : {}),
          });
        } else if (operation === 'reject') {
          const id = this.getNodeParameter('postId', i) as number;
          const reason = this.getNodeParameter('rejectionReason', i, '') as string;
          const ifUnmodifiedSince = (this.getNodeParameter('ifUnmodifiedSince', i, '') as string).trim();
          const body: Record<string, unknown> = {};
          if (reason) body.reason = reason;
          if (ifUnmodifiedSince) body.ifUnmodifiedSince = ifUnmodifiedSince;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts/${id}/reject`, json: true,
            body,
          });
        } else if (operation === 'metrics') {
          const id = this.getNodeParameter('postId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/posts/${id}/metrics`, json: true,
          });
        } else if (operation === 'storyPublish') {
          const id = this.getNodeParameter('postId', i) as number;
          const platform = this.getNodeParameter('storyPlatform', i) as string;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts/${id}/story`, json: true,
            body: { platform },
          });
        } else if (operation === 'bulk') {
          const action = this.getNodeParameter('bulkAction', i) as string;
          const idsStr = this.getNodeParameter('bulkPostIds', i) as string;
          const postIds = idsStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean);
          // The endpoint takes 1 to 100 posts per request and refuses more with a 400.
          if (postIds.length === 0) {
            throw new NodeOperationError(this.getNode(), 'Post IDs must contain at least one post ID', { itemIndex: i });
          }
          if (postIds.length > 100) {
            throw new NodeOperationError(this.getNode(), `Post IDs can hold at most 100 posts per run (got ${postIds.length}); split them across several items`, { itemIndex: i });
          }
          const bulkBody: any = { action, postIds };
          if (action === 'reschedule') {
            bulkBody.scheduledAt = this.getNodeParameter('bulkScheduledAt', i) as string;
          }
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/posts/bulk`, json: true,
            body: bulkBody,
          });
        } else if (operation === 'queueSlot') {
          const timezone = this.getNodeParameter('queueTimezone', i, 'UTC') as string;
          const qs: any = {};
          if (timezone) qs.timezone = timezone;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/posts/queue-slot`, qs, json: true,
          });
        }
      }

      // ── Channels ───────────────────────────────────────────
      else if (resource === 'channel') {
        if (operation === 'list') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/channels`, json: true,
          });
        } else if (operation === 'get') {
          const id = this.getNodeParameter('channelId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/channels/${id}`, json: true,
          });
        } else if (operation === 'health') {
          const id = this.getNodeParameter('channelId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/channels/${id}/health`, json: true,
          });
        } else if (operation === 'options') {
          const id = this.getNodeParameter('channelId', i) as number;
          const filters = this.getNodeParameter('optionsFilters', i, {}) as { q?: string; audioType?: string };
          const optionsQs: Record<string, string> = {};
          if (filters.q) optionsQs.q = filters.q;
          if (filters.audioType) optionsQs.audioType = filters.audioType;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/channels/${id}/options`, json: true,
            qs: optionsQs,
          });
        } else if (operation === 'mentions') {
          const id = this.getNodeParameter('channelId', i) as number;
          const q = this.getNodeParameter('mentionQuery', i) as string;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/channels/${id}/mentions`, qs: { q }, json: true,
          });
        }
      }

      // ── Media ──────────────────────────────────────────────
      else if (resource === 'media') {
        if (operation === 'upload') {
          const binaryProperty = this.getNodeParameter('binaryProperty', i) as string;
          const binaryData = this.helpers.assertBinaryData(i, binaryProperty);
          const buffer = await this.helpers.getBinaryDataBuffer(i, binaryProperty);
          // The endpoint accepts multipart/form-data with the file in a "file" field only.
          // Built by hand so the request does not depend on how the host serializes form objects.
          const boundary = `----BulkPublish${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
          const fileName = (binaryData.fileName || 'upload').replace(/["\r\n]/g, '_');
          const body = Buffer.concat([
            Buffer.from(
              `--${boundary}\r\n` +
              `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
              `Content-Type: ${binaryData.mimeType || 'application/octet-stream'}\r\n\r\n`,
            ),
            buffer,
            Buffer.from(`\r\n--${boundary}--\r\n`),
          ]);
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST',
            url: `${BASE_URL}/api/media`,
            body,
            headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
          });
          if (typeof responseData === 'string') responseData = JSON.parse(responseData);
        } else if (operation === 'uploadLarge') {
          // Chunked multipart upload — videos up to 1GB, images up to 100MB.
          // 10MB parts; a failed part can be retried alone without restarting the file.
          const binaryProperty = this.getNodeParameter('largeBinaryProperty', i) as string;
          const binaryData = this.helpers.assertBinaryData(i, binaryProperty);
          const buffer = await this.helpers.getBinaryDataBuffer(i, binaryProperty);

          const createRes = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/media/multipart/create`, json: true,
            body: { contentType: binaryData.mimeType, sizeBytes: buffer.length },
          });
          const { r2Key, uploadId, partSize, partUrls } = createRes as {
            r2Key: string; uploadId: string; partSize: number; partUrls: string[];
          };

          try {
            const parts: Array<{ partNumber: number; etag: string }> = [];
            for (let p = 0; p < partUrls.length; p++) {
              const slice = buffer.subarray(p * partSize, Math.min((p + 1) * partSize, buffer.length));
              const putRes = await this.helpers.httpRequest({
                method: 'PUT', url: partUrls[p], body: slice,
                headers: { 'Content-Type': 'application/octet-stream' },
                returnFullResponse: true,
              });
              const etag = (putRes.headers?.etag || putRes.headers?.ETag || '') as string;
              if (!etag) {
                throw new NodeOperationError(this.getNode(), `Multipart upload: no ETag returned for part ${p + 1}`, { itemIndex: i });
              }
              parts.push({ partNumber: p + 1, etag });
            }

            responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
              method: 'POST', url: `${BASE_URL}/api/media/multipart/complete`, json: true,
              body: {
                r2Key, uploadId, parts,
                fileName: binaryData.fileName || 'upload',
                mimeType: binaryData.mimeType,
                sizeBytes: buffer.length,
              },
            });
          } catch (error) {
            // Best-effort abort so stored parts are freed
            try {
              await this.helpers.httpRequestWithAuthentication.call(this, credName, {
                method: 'POST', url: `${BASE_URL}/api/media/multipart/abort`, json: true,
                body: { r2Key, uploadId },
              });
            } catch { /* ignore abort failures */ }
            if (error instanceof NodeOperationError) {
              throw new NodeOperationError(this.getNode(), error.message, { itemIndex: i });
            }
            throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
          }
        } else if (operation === 'list') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/media`, json: true,
          });
        } else if (operation === 'get') {
          const id = this.getNodeParameter('mediaId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/media/${id}`, json: true,
          });
        } else if (operation === 'delete') {
          const id = this.getNodeParameter('mediaId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'DELETE', url: `${BASE_URL}/api/media/${id}`, json: true,
          });
        }
      }

      // ── Labels ─────────────────────────────────────────────
      else if (resource === 'label') {
        if (operation === 'create') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/labels`, json: true,
            body: {
              name: this.getNodeParameter('labelName', i) as string,
              color: this.getNodeParameter('labelColor', i) as string,
            },
          });
        } else if (operation === 'list') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/labels`, json: true,
          });
        } else if (operation === 'update') {
          const id = this.getNodeParameter('labelId', i) as number;
          const body: any = {};
          const name = this.getNodeParameter('updateLabelName', i, '') as string;
          if (name) body.name = name;
          const color = this.getNodeParameter('updateLabelColor', i, '') as string;
          if (color) body.color = color;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'PUT', url: `${BASE_URL}/api/labels/${id}`, body, json: true,
          });
        } else if (operation === 'delete') {
          const id = this.getNodeParameter('labelId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'DELETE', url: `${BASE_URL}/api/labels/${id}`, json: true,
          });
        }
      }

      // ── Channel Sets ───────────────────────────────────────
      else if (resource === 'channelSet') {
        if (operation === 'create') {
          const idsStr = this.getNodeParameter('channelSetChannelIds', i) as string;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/channel-sets`, json: true,
            body: {
              name: this.getNodeParameter('channelSetName', i) as string,
              channelIds: idsStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean),
            },
          });
        } else if (operation === 'list') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/channel-sets`, json: true,
          });
        } else if (operation === 'update') {
          const id = this.getNodeParameter('channelSetId', i) as number;
          const body: any = {};
          const name = this.getNodeParameter('updateChannelSetName', i, '') as string;
          if (name) body.name = name;
          const idsStr = this.getNodeParameter('updateChannelSetChannelIds', i, '') as string;
          if (idsStr) body.channelIds = idsStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean);
          if (Object.keys(body).length === 0) {
            throw new NodeOperationError(this.getNode(), 'Provide a new Set Name and/or Channel IDs to update', { itemIndex: i });
          }
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'PUT', url: `${BASE_URL}/api/channel-sets/${id}`, body, json: true,
          });
        } else if (operation === 'delete') {
          const id = this.getNodeParameter('channelSetId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'DELETE', url: `${BASE_URL}/api/channel-sets/${id}`, json: true,
          });
        }
      }

      // ── RSS Feeds ──────────────────────────────────────────
      else if (resource === 'rssFeed') {
        if (operation === 'create') {
          const idsStr = this.getNodeParameter('rssFeedChannelIds', i) as string;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/rss-feeds`, json: true,
            body: {
              name: this.getNodeParameter('rssFeedName', i) as string,
              feedUrl: this.getNodeParameter('rssFeedUrl', i) as string,
              channelIds: idsStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean),
              mode: this.getNodeParameter('rssFeedMode', i, 'draft') as string,
              ...(() => {
                const raw = this.getNodeParameter('rssFeedFieldMapping', i, '') as string | object;
                if (!raw) return {};
                const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
                return parsed ? { fieldMapping: parsed } : {};
              })(),
            },
          });
        } else if (operation === 'list') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/rss-feeds`, json: true,
          });
        } else if (operation === 'update') {
          const id = this.getNodeParameter('rssFeedId', i) as number;
          const body: any = {};
          const name = this.getNodeParameter('updateRssFeedName', i, '') as string;
          if (name) body.name = name;
          const feedUrl = this.getNodeParameter('updateRssFeedUrl', i, '') as string;
          if (feedUrl) body.feedUrl = feedUrl;
          const idsStr = this.getNodeParameter('updateRssFeedChannelIds', i, '') as string;
          if (idsStr) body.channelIds = idsStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean);
          const mode = this.getNodeParameter('updateRssFeedMode', i, '') as string;
          if (mode) body.mode = mode;
          const rawMapping = this.getNodeParameter('updateRssFeedFieldMapping', i, '') as string | object;
          if (rawMapping !== '' && rawMapping !== undefined) {
            // The literal string "null" (or JSON null) clears the mapping back to the server default.
            body.fieldMapping = typeof rawMapping === 'string' ? JSON.parse(rawMapping) : rawMapping;
          }
          body.enabled = this.getNodeParameter('rssFeedEnabled', i, true) as boolean;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'PUT', url: `${BASE_URL}/api/rss-feeds/${id}`, body, json: true,
          });
        } else if (operation === 'delete') {
          const id = this.getNodeParameter('rssFeedId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'DELETE', url: `${BASE_URL}/api/rss-feeds/${id}`, json: true,
          });
        }
      }

      // ── Analytics ──────────────────────────────────────────
      else if (resource === 'analytics') {
        const from = this.getNodeParameter('from', i) as string;
        const to = this.getNodeParameter('to', i) as string;
        const endpoint = operation === 'engagement' ? 'engagement' : 'summary';
        const qs: any = { from, to };
        // sort/order apply to allPosts and only exist on the engagement endpoint;
        // sending them to summary would be silently ignored, so scope them.
        if (operation === 'engagement') {
          const sort = this.getNodeParameter('analyticsSort', i, 'date') as string;
          const order = this.getNodeParameter('analyticsOrder', i, 'desc') as string;
          if (sort !== 'date') qs.sort = sort;
          if (order !== 'desc') qs.order = order;
        }
        // Shared filters — accepted by both endpoints (same parameter names).
        const filters = this.getNodeParameter('analyticsFilters', i, {}) as Record<string, any>;
        for (const key of ['channelIds', 'platforms', 'labelIds', 'postFormat', 'mediaType', 'tz']) {
          if (filters[key]) qs[key] = filters[key];
        }
        if (filters.compare) qs.compare = '1';
        responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
          method: 'GET', url: `${BASE_URL}/api/analytics/${endpoint}`,
          qs, json: true,
        });
      }

      // ── Schedules ──────────────────────────────────────────
      else if (resource === 'schedule') {
        if (operation === 'create') {
          const channelIdsStr = this.getNodeParameter('scheduleChannelIds', i) as string;
          const channelIds = channelIdsStr.split(',').map((s: string) => parseInt(s.trim(), 10)).filter(Boolean);
          const frequency = this.getNodeParameter('scheduleFrequency', i) as string;
          const body: any = {
            name: this.getNodeParameter('scheduleName', i) as string,
            channelIds,
            frequency,
            timeOfDay: this.getNodeParameter('scheduleTimeOfDay', i) as string,
            contentTemplate: this.getNodeParameter('scheduleContent', i, '') as string,
            timezone: this.getNodeParameter('scheduleTimezone', i, 'UTC') as string,
          };
          if (frequency === 'weekly' || frequency === 'biweekly') {
            body.dayOfWeek = this.getNodeParameter('scheduleDayOfWeek', i, 1) as number;
          } else if (frequency === 'monthly') {
            body.dayOfMonth = this.getNodeParameter('scheduleDayOfMonth', i, 1) as number;
          }
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'POST', url: `${BASE_URL}/api/schedules`, body, json: true,
          });
        } else if (operation === 'list') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/schedules`, json: true,
          });
        } else if (operation === 'update') {
          const id = this.getNodeParameter('scheduleId', i) as number;
          const body: any = {};
          const name = this.getNodeParameter('updateScheduleName', i, '') as string;
          if (name) body.name = name;
          const content = this.getNodeParameter('updateScheduleContent', i, '') as string;
          if (content) body.contentTemplate = content;
          const frequency = this.getNodeParameter('updateScheduleFrequency', i, '') as string;
          if (frequency) {
            body.frequency = frequency;
            if (frequency === 'weekly' || frequency === 'biweekly') {
              const dow = this.getNodeParameter('updateScheduleDayOfWeek', i, -1) as number;
              if (dow >= 0) body.dayOfWeek = dow;
            } else if (frequency === 'monthly') {
              const dom = this.getNodeParameter('updateScheduleDayOfMonth', i, -1) as number;
              if (dom >= 1) body.dayOfMonth = dom;
            }
          }
          const timeOfDay = this.getNodeParameter('updateScheduleTimeOfDay', i, '') as string;
          if (timeOfDay) body.timeOfDay = timeOfDay;
          const updateTz = this.getNodeParameter('updateScheduleTimezone', i, '') as string;
          if (updateTz) body.timezone = updateTz;
          body.isActive = this.getNodeParameter('isActive', i, true) as boolean;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'PUT', url: `${BASE_URL}/api/schedules/${id}`, body, json: true,
          });
        } else if (operation === 'delete') {
          const id = this.getNodeParameter('scheduleId', i) as number;
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'DELETE', url: `${BASE_URL}/api/schedules/${id}`, json: true,
          });
        }
      }

      // ── Quotas ─────────────────────────────────────────────
      else if (resource === 'quota') {
        if (operation === 'usage') {
          responseData = await this.helpers.httpRequestWithAuthentication.call(this, credName, {
            method: 'GET', url: `${BASE_URL}/api/quotas/usage`, json: true,
          });
        }
      }

      const items = Array.isArray(responseData) ? responseData : [responseData];
      for (const item of items) {
        returnData.push({ json: item, pairedItem: { item: i } });
      }
    }

    return [returnData];
  }
}
