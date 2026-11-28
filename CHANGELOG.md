# Changelog

## 1.19.0 (2026-11-28)

### Added

- Post > Create: **Platform Specific (JSON)** lists `instagram.audio`, music on an Instagram Reel (post type `reel` or `feed_video`): `{"audioId": "123456", "audioVolume": 80, "videoVolume": 50}`. `audioId` is required; the volumes are whole numbers from 0 to 100; `title` and `artist` are display only. Only Instagram accounts connected through Facebook can add music. For any other Instagram account the field is accepted and the Reel posts without music. Music works once connecting Instagram through Facebook is available on your account.
- Channel > Get Options has **Options Filters**: **Search** (Instagram music search, empty for trending tracks; Threads place search) and **Audio Type** (`music` or `original_sound`, Instagram only). On an Instagram channel the result is `{ type: "audio", items: [{ id, title, artist, ... }] }`; pass an item's `id` as `audioId`. An Instagram channel not connected through Facebook answers `unavailable: "facebook_required"`.


## 1.18.3 (2026-11-24)

### Changed

- Thread Parts help text: a part may carry a poll (`{"options": [...], "durationMinutes": 1440}`). X and Threads post it on that part, Mastodon only on the first part, Bluesky not at all; a part with a poll cannot have media. The JSON was already passed through as written.


## 1.18.2 (2026-11-19)

### Added

- Post > Create: **Platform Specific (JSON)** lists `instagram.isAiGenerated` and `threads.isAiGenerated`. Set either to `true` to show that network's "AI info" label on the post. Only `true` is sent; leaving it out adds no label.

## 1.18.1 (2026-11-19)

### Fixed

- Post > Create: **Platform Specific (JSON)** listed the TikTok privacy values as `SELF_ONLY/PUBLIC/FRIENDS`; `PUBLIC` and `FRIENDS` are refused. It now lists `PUBLIC_TO_EVERYONE`, `MUTUAL_FOLLOW_FRIENDS`, `FOLLOWER_OF_CREATOR` and `SELF_ONLY`, and says that leaving it out publishes the post as `PUBLIC_TO_EVERYONE`.

## 1.18.0 (2026-11-16)

### Added
- Post > Create has a **Platform Media File IDs (JSON)** field: choose which of the attached media each platform publishes, e.g. `{"instagram": [12, 14], "x": [12], "linkedin": []}`. A platform that is not listed gets all of the media, as before; an empty list posts it without media. Every ID must also be in Media File IDs.

## 1.17.2 (2026-11-09)

### Changed
- Platform Specific (JSON) now lists the Snapchat Story and Spotlight options: `link`, `linkStickerText`, `linkStickerPosition`, `overlayText`, `overlayPosition`, and `storyDurationDays` for Stories (1, 2, 3 or 7 days). `saveToProfile` is no longer listed: Snapchat ignores it now, and BulkPublish accepts it without sending it.

## 1.17.1 (2026-11-01)

### Changed
- Bulk Operations takes at most 100 post IDs per run, matching the API, which now refuses more with a 400. The node stops with a clear message before sending a larger list, or an empty one; split a larger selection across several items.

## 1.17.0 (2026-10-09)

### Added
- Platform Specific (JSON) now documents the new post options: X polls, quotes and communities; Bluesky reply controls, quotes, languages and content labels; Mastodon polls, sensitive media and quotes; Threads reply control, polls and link cards; Instagram people tags, Reel feed sharing and locations; Facebook coloured text backgrounds; TikTok drafts, photo cover and music; the YouTube disclosure, license, language and visibility settings; Pinterest board sections and video cover frame; Telegram and Discord notification, button, poll and pin settings; Tumblr state, slug and reblog settings.
- LinkedIn post types `document`, `poll` and `reshare`, with `documentTitle`, `poll`, `reshareId`, `thumbnailUrl`, `visibility` and `disableReshare`.
- Media upload accepts PDF, Word and PowerPoint files (up to 100MB). A document can only be published to LinkedIn, as a `document` post.

### Changed
- X `replySettings` now also applies to the first post of a thread.

## 1.16.0 (2026-10-09)

### Removed
- Reddit platform support. **Breaking:** `reddit` is no longer a valid platform
  value, and the Reddit options are gone from the Platform Specific field.

## 1.15.0 (2026-10-07)

Passes n8n's community-node verification scan, which 1.14.3 failed.

### Added
- The node can be used as a tool by n8n AI agents.
- Each output item is linked to the input item that produced it, so expressions
  that reach back to earlier nodes resolve correctly.
- The credential shows the BulkPublish icon.

### Changed
- **Post → List**: Limit defaults to 50 (was 20) and must be at least 1.
- Label colors use a color picker.
- Dropdown options are listed alphabetically.
- **Media → Upload** builds its form upload without the deprecated request helper.
  Same request on the wire: the file in a `file` field.
- Failed large-file uploads report a standard n8n error.

## 1.14.3 (2026-10-03)

### Changed
- Published from GitHub Actions with an npm provenance attestation, so the package on
  npm can be traced to the exact commit and workflow run that built it. Same node
  code as 1.14.2, which never reached npm.

## 1.14.2 (2026-09-26)

### Fixed
- **Media → Upload** now sends the file as a form upload in a `file` field, which is
  the only format the upload endpoint accepts. Earlier versions sent the raw bytes
  and every upload failed with 400 "Expected multipart/form-data". Upload Large File
  was not affected.

## 1.14.1 (2026-09-24)

### Added
- **Post → Approve** and **Post → Reject** have an optional **If Unmodified Since**
  field: pass the post's `updatedAt` from an earlier step. It is sent as
  `ifUnmodifiedSince` only when set; if the post changed since then, nothing is
  changed and the step fails with 409.

### Changed
- The 409 wording now reads: the post changed since you loaded it (checked when
  If Unmodified Since is set) or is no longer awaiting approval. A moved
  scheduled time is not a cause of 409. Approve and Reject both turn
  Publish When Approved off.

## 1.14.0 (2026-09-24)

### Added
- **Post → Approve** has an optional **If Late** option (`publish` / `hold`), sent as
  `whenLate` only when chosen. It matters only when the scheduled time passed more than
  15 minutes ago: `publish` publishes now, `hold` approves but returns the post to draft
  so the author picks a new time. Unset, the post's own `publishWhenApproved` decides.
- **Post → Create** has **Publish When Approved** (shown with Request Approval), and
  **Post → Update** has a Leave Unchanged / Yes / No choice for it: a post approved
  after its scheduled time publishes straight away instead of returning to draft.
  Post responses now carry `publishWhenApproved`.

## 1.13.1 (2026-09-24)

### Changed

- **Approve and Reject describe their outcomes.** Approve says that a post
  approved more than 15 minutes after its scheduled time is approved but not
  published: it comes back as a `draft` (approval `approved`, time unchanged)
  and the author is asked to pick a new time, so check the returned status. Both
  now say they fail with **409** when the post changed while you were reviewing
  it (someone else approved, rejected or withdrew it, or, on approve, its
  scheduled time moved).
- **Request Approval says it applies only to scheduled posts.** A post created
  as a draft ignores it. Held posts, and the approval filter on List, are
  described as "do not publish" until approved.

## 1.13.0 (2026-09-24)

### Added

- **Timezone filter on Analytics** (Summary and Engagement). An IANA zone such as
  `Asia/Karachi` sets where each day of the range starts and ends; empty keeps UTC,
  so existing workflows return what they did. Use the same zone on both operations:
  Engagement used to count UTC days while Summary could count local ones, so an
  early-morning post on the first day appeared in one and not the other.

## 1.12.0 (2026-09-13)

### Added

- **`articleImage` on an RSS feed's `fieldMapping`** (`when_needed` default / `always` / `never`).
  A feed item with no picture of its own can borrow one from the article it links to,
  so a text-only news or blog feed finally works on Instagram, Pinterest and Snapchat
  instead of skipping those channels on every item. `when_needed` only does this when a
  channel on the feed is on a platform that cannot publish without an image, because the
  picture attaches to the post and therefore reaches every channel of that feed.

## 1.11.0 (2026-09-10)

### Added

- **Post: List** takes an **Assigned To** filter — a user ID, `me`, or
  `unassigned`. Assignment is a separate axis from status, so a post can be
  scheduled and assigned at the same time.
- Posts returned by every operation now carry `author`, `approver` and
  `assignee` (each `{ id, name, image }`), plus `assignedUserId`, `assignedAt`
  and `rejectedBy`.

## 1.10.2 (2026-09-10)

### Changed

- The API now enforces team roles on every write, so what a workflow can do
  depends on the role behind its key. A viewer key gets 403 on every create,
  update and delete. A contributor key can no longer connect or disconnect a
  channel, and a recurring schedule it creates or updates is held for team
  approval whatever the request asks for. Documented in the README and on the
  Schedule resource.

## 1.10.1 (2026-09-09)

### Changed

- Thread Parts (JSON) help text now says every part is checked against the
  character limit of every platform the post targets, so an over-long part 2
  fails the whole request rather than failing mid-thread with part 1 already
  published.

## 1.10.0 (2026-09-03)

### Added

- **Analytics → Filters** collection on both Summary and Engagement: Channel IDs,
  Platforms, Label IDs, Post Format (single / thread), Media Type (text / image /
  video) and Compare to Previous Period. Same parameter names as the API
  (`channelIds`, `platforms`, `labelIds`, `postFormat`, `mediaType`, `compare=1`).
- **Engagement → Sort By** gains Reach, Engagements, Engagement Rate, Saves, Clicks
  and Video Views, matching the server's extended `sort` enum.


## 1.9.3 (2026-08-31)

### Changed

- `homepage` now points at https://www.bulkpublish.com rather than the GitHub repo, so the npm
  listing leads with the product. `repository` still points at GitHub.


## 1.9.2 (2026-08-26)

### Changed

- Headline platform count is now 15, matching every other BulkPublish
  integration. The node still accepts `reddit` and grandfathered Reddit
  channels keep publishing, but new Reddit connections are paused pending
  Reddit API approval, so advertising 16 promised something a new user cannot
  get. The Supported Platforms list says so explicitly now.

## 1.9.1 (2026-08-22)

### Changed

- npm package description said "11 social media platforms" while the node's own
  description already listed 16 (Snapchat included). Corrected to 16 so the npm
  listing matches the node. No functional change.

## 1.9.0 (2026-08-19)

### Added

- **Snapchat support (16th platform).** Platform lists updated everywhere they
  appear. Post types: `story` (default), `saved_story`, `spotlight`. Every
  Snapchat post requires exactly ONE media file (jpg/png image or mp4 video;
  Spotlight is video-only, 6-60s); plain stories carry no text — the caption is
  only used as the Spotlight description (160 chars) and as a saved-story title
  fallback. Platform Specific help now covers `snapchat.title` (saved-story
  title, 45 chars), `snapchat.locale` (Spotlight, default `en_US`) and
  `snapchat.saveToProfile` (Spotlight, default true) — flat or keyed by channel
  ID. Metric matrix: Snapchat reports impressions, reach, likes, comments,
  shares, clicks and video views; never saves. No first comments.
- Node description and README had drifted to 14 platforms and were missing
  Tumblr; both now state the full 16-platform list.

## 1.8.0 (2026-08-15)

### Added

- **Retry: new "Republish Unconfirmed Platforms" toggle** (default off) — maps
  to the API's new optional `{ "republish": true }` body on
  `POST /api/posts/{id}/retry`. Platforms can now end in status `unconfirmed`
  (the publish request may have reached the platform but its response was
  lost — the post may already be live); they are never auto-retried. Without
  the toggle, a post with unconfirmed platforms and no failed ones returns a
  400 with code `UNCONFIRMED_REQUIRES_REPUBLISH`. Enabling it may DUPLICATE
  the post — only after checking the account and confirming the post is not
  live.

## 1.7.3 (2026-08-15)

### Changed

- **Metric support matrix re-synced with the server's docs audit.** Reddit now
  reports likes (score), comments and shares (crossposts); Discord reports
  likes (reaction counts) and comments (thread replies); X now reports `saves`
  (bookmarks). The "reports nothing" row shrank to Google Business, Telegram
  and Tumblr. Doc-only — no node behaviour change.

## 1.7.2 (2026-08-08)

### Changed

- **Platform Specific (JSON) now documents Reddit, Discord, Telegram and Tumblr.** The field description listed options for eight platforms only, so nothing told you Reddit needs `subreddit` or Discord needs `channelId` — a post targeting either failed server-side with no hint from the node. Added their required and optional fields, noted that Telegram takes no options, and documented that `reddit`, `discord` and `tumblr` nest options under the **BulkPublish channel ID** (`{"reddit":{"12":{"subreddit":"webdev"}}}`), with a flat object applying to every channel of that platform.
- **`reddit.thumbnailUrl` is flagged as REQUIRED on video posts**, explicitly contrasted with `pinterest.coverImageUrl`, which does fall back to a poster frame. Reddit has no such fallback and fails the publish without it.

## 1.7.1 (2026-08-08)

### Changed

- **Documented `pinterest.coverImageUrl` in the Platform Specific (JSON) help.** Cover image for Pinterest video pins — optional, since the server now falls back to an attached image, then the video's auto-extracted poster frame. Previously video pins could not carry a cover at all and always failed.

## 1.7.0 (2026-08-01)

### Added

- **Link Tracking on `Post -> Create` and `Post -> Update`.** Per-post override for bulkpubli.sh link tracking: "On" shortens the links in the post and counts their clicks, "Off" publishes them as written, and "Inherit Organization Setting" follows the org-level Link Tracking toggle. Update also offers "Leave Unchanged" (the default) — picking "Inherit" there sends an explicit `null` to *clear* a previously-set override, which omitting the field would not do.
- **Sort By / Sort Order on `Analytics -> Engagement`.** Sorts the `allPosts` breakdown by `date` (default), `impressions`, `likes`, `comments`, `shares` or `linkClicks`. Only sent for Engagement — the Summary endpoint has no such parameters.
- **`linkClicks` / `totalLinkClicks` documented on Engagement.** Clicks on bulkpubli.sh short links, measured by BulkPublish rather than reported by the platform, so they are available even for platforms that report no per-post metrics at all.

### Notes

`linkClicks` is deliberately **not** part of `totalClicks` — the platform's own click figure and ours can both register the same visit, so adding them double-counts. Shortening is skipped for any channel where the rewritten text would exceed that platform's character limit (a short URL is 28 characters and can be longer than the link it replaces); the post still publishes, with its original links, and `linkClicks` stays 0 for that channel.

## 1.6.0 (2026-07-28)

### Added

- **Per-metric platform support surfaced on Metrics and Engagement.** `Post -> Metrics` entries carry `metricsSupported` and `supportedMetrics`; `Analytics -> Engagement` adds `metricSupport`, `supportedTotals`, `partialTotals`, `conditionalMetrics` and `metricsDisabledChannels`. Both operations now describe the rule in the node UI, and the README gains a "Reading metrics safely" section with the full per-platform table.

### Fixed

- **A `0` was indistinguishable from "this platform has no such metric".** Every metric column is stored as an integer defaulting to 0, so a workflow branching on `clicks` for an X post saw a confident `0` forever — X has no clicks field. Branch on `supportedMetrics` / `supportedTotals` instead of the number.
- Server-side, three platforms were under-reporting: Pinterest pins always returned 0 likes and 0 comments, Threads posts returned no metrics at all, and Bluesky returned no saves. All three are fixed and start populating with no workflow changes.

## 1.5.0 (2026-07-24)

### Added

- **Post → Approve / Reject** — new operations for the team-approval flow. Approve (`POST /api/posts/{id}/approve`, no body) publishes immediately if the post's `scheduledAt` has already passed; Reject (`POST /api/posts/{id}/reject`) takes an optional **Reason** (max 2000 chars) and returns the post to draft with the reason. Both require a role with `post:approve` (owner/admin/approver) and return 400 if the post isn't pending.
- **Post → Create/Update: Request Approval** boolean (default false) — holds a scheduled post as pending team approval; the scheduler skips pending/rejected posts. The server forces this on for API keys of roles without `post:publish` (contributors).
- **Post → List: Approval Status** filter (`none` / `pending` / `approved` / `rejected`). Post objects now include `approvalStatus`, `approvedBy`, `approvedAt`, and `rejectionReason` (returned as-is, orthogonal to post status).
- Note: Publish and Retry now return 403 `APPROVAL_REQUIRED` for roles without `post:publish`.

## 1.4.1 (2026-07-18)

### Changed

- **RSS Feed field-mapping help text**: Documented that a feed item's own extra leaf fields (namespaced or not) can be used as `{fieldName}` caption tokens in addition to the standard set — the webapp editor surfaces a feed's real fields as pills after a preview. Docs/prose only; the `template` string is forwarded unchanged.

## 1.4.0 (2026-07-18)

### Added

- **RSS Feed: Field Mapping (JSON)** on Create and Update — the new `fieldMapping` API field controlling how each feed item becomes a post: caption `template` (tokens `{title} {link} {description} {content} {author} {categories} {feedName}`), `mediaField` (`none` default / `image` / `video` / `auto`; the enclosure is re-hosted to the media library and media-required platforms are skipped for items without a usable one), `stripHtml` (default true), `truncate` (`smart` default / `hard` / `skip`), `hashtags`, and per-channel text `channelOverrides` keyed by channel ID. On Update, pass the literal JSON `null` to clear the mapping back to the server default; leave empty to keep current.

## 1.3.0 (2026-07-17)

### Added

- **New resource: Channel Set** — Create / List / Update / Delete saved channel groups (`/api/channel-sets`). Max 50 sets per organization; names are unique per org (duplicates return 409 `DUPLICATE_NAME`). Update requires at least one of name/channel IDs.
- **New resource: RSS Feed** — Create / List / Update / Delete RSS autopost feeds (`/api/rss-feeds`). Feeds are polled every 15 minutes; new items become posts. `mode` defaults to **draft** (items land as draft posts for review) — set publish to auto-publish. Max 20 feeds per organization. Changing a feed's URL re-baselines it: only items newer than the change are posted.
- **Media → Upload Large File** — chunked multipart upload (`/api/media/multipart/create|complete|abort`) for videos up to 1GB and images up to 100MB. Files are sent in 10MB parts; on any failure the upload is aborted server-side so stored parts are freed. Note: n8n buffers the whole binary in memory before upload.

## 1.2.0 (2026-07-16)

### Fixed

- **Schedule → Create/Update rewritten to the API's real model.** The node sent `cronExpression` + `content`, but the BulkPublish API uses `frequency` (daily/weekly/biweekly/monthly), `timeOfDay` (HH:MM), `dayOfWeek`/`dayOfMonth`, and `contentTemplate`. Schedule creation previously failed with a 400 every time; updates silently ignored the content/cron changes. New fields: **Frequency**, **Time of Day**, **Day of Week** (weekly/biweekly), **Day of Month** (monthly).
- **Post → Queue Slot** now takes a **Timezone** instead of a Channel ID. The queue slot is organization-wide; the API ignored the channel ID that the node was sending.
- **Post → Create** now sends label IDs under `labels` (the field the API reads). Labels were silently dropped before.

### Added

- **Post → Bulk Operations** gained the **Reschedule** action (with a Scheduled At field) alongside Delete and Retry.
- Reddit, Discord, and Telegram documented as supported platforms (14 total).
- **Post → List** status filter now includes Publishing, Processing, and Partial.

## 1.1.3 (2026-05-21)

### Changed

- Removed the stale "LinkedIn organizations" reference from the **Get Options** action. LinkedIn company pages are now connected in the BulkPublish dashboard (OAuth), so Get Options returns only Pinterest boards and YouTube playlists. Listing and posting to connected LinkedIn personal profiles and company pages works unchanged.
