# Seedance Chatbox Replay And Topbar Refine Design

## Goal

Refine the app workspace interaction model so topbar typography is unified at 12px, the parameter drawer opens from the left, generated tasks always carry a seed value with clear reproducibility guidance, attachments auto-insert and auto-remove `@` references in the prompt, result cards expose fuller task metadata, and history supports both editable replay and direct regenerate with restored assets.

## Scope

This design covers the existing web app under `web/src` plus a backwards-compatible request contract extension to the current Gin create-task handler so replay metadata can be preserved. It does not introduce new server endpoints or new persistence schema changes. The intent is to reuse the current task payloads and history API, while improving the frontend state model so tasks can be replayed cleanly.

## Current Context

The current app already has:
- a custom `TopBar` with model/history filter panels
- a `ParameterDrawer` rendered from `AppPage`
- a `Chatbox` that renders upload slots and chips
- task creation through existing `/api/v1/video-tasks`
- task history cards with regenerate behavior that currently restores prompt and params only

The main gap is that prompt text, uploaded assets, and replay behavior are not modeled as a single source of truth. That makes attachment references fragile and prevents reliable history editing.

## Proposed Approach

Introduce a frontend-only replay snapshot layer that normalizes a task into:
- editable prompt body
- current generation mode
- normalized generation params
- replayable assets list
- seed provenance metadata

The snapshot becomes the source of truth for both `重新编辑` and `重新生成` flows. Attachments are represented as either local uploads (`File`) or restored remote assets (`url`-backed history items). Prompt display is derived from user text plus a system-maintained attachment reference suffix, so the UI can show `@图片1`-style references while still guaranteeing that upload/delete operations stay synchronized.

This avoids backend contract churn and keeps changes focused in the React app.

## Interaction Design

### 1. Topbar Typography

Unify all topbar trigger text, value text, and dropdown item text to `12px`, including:
- model selector trigger and popup items
- history model filter trigger and popup items
- date filter trigger and popup items
- bookmark/favorite chip
- logout control label

Only typography and spacing are adjusted; no information architecture changes are introduced.

### 2. Left-Side Parameter Drawer

The model parameter drawer keeps its current content and behavior but changes slide direction from right-origin to left-origin. This preserves muscle memory while aligning the entry point closer to the left-side workspace structure.

### 3. Seed Behavior

Task creation always sends a seed value.

Rules:
- if the user enters a seed manually, trim whitespace and require a base-10 integer in the inclusive range `1..2147483647`
- reject `0`, negative numbers, decimals, and non-numeric input
- if the user leaves seed empty after trimming whitespace, generate a random integer in the inclusive range `1..2147483647` in the frontend and send it
- show helper copy: `固定值可复现相同结果，留空则每次随机`
- invalid seed input shows an inline field error and disables submit until the value is corrected or cleared
- trimming is applied on blur and on submit; typing is not reformatted on each keystroke

Replay rules:
- `重新编辑` restores the original seed and whether it was manual vs auto-generated
- `重新生成` uses hybrid behavior:
  - if the original seed was manually set, reuse it
  - if the original seed was auto-generated, generate a fresh random seed

This keeps reproducibility explicit while preserving the user's expectation that “direct regenerate” can explore new variants when the original run was random.

Seed provenance source of truth:
- app-layer property names are `seed` and `seedOrigin`
- JSON request field names are `seed` and `seed_origin`
- for newly created tasks in this version, the frontend sends `seed_origin` as an optional top-level field in the existing `POST /api/v1/video-tasks` request, alongside `seed`
- the backend create-task handler persists both `seed` and `seed_origin` into the existing task metadata JSON already stored in `raw_provider_response_json` for that task
- `raw_provider_response_json` is treated in this project as the task metadata JSON container, not a provider-response-only blob
- persistence rule for new tasks:
  - start from the existing metadata object already being written for task params
  - preserve all existing keys already present in that object
  - then set/overwrite top-level `seed` and `seed_origin` with the normalized request values for the current task
- merge precedence is therefore: current normalized request metadata wins for `seed` and `seed_origin`; all unrelated existing metadata keys are preserved
- `seed_origin` is one of `manual` or `auto`
- when reconstructing history:
  - prefer `raw_provider_response_json.seed_origin`
  - if absent but `raw_provider_response_json.seed` exists, treat legacy tasks conservatively as `auto`
  - if both are absent, the restored editor shows the seed field empty and submit regenerates a fresh auto seed

This keeps the rule deterministic without requiring a new endpoint or database column.

Current API compatibility note:
- the existing history APIs already return `raw_provider_response_json`, `mode`, `image_urls_json`, `video_urls_json`, `audio_urls_json`, `first_frame_url`, and `last_frame_url`
- the current frontend already reads `raw_provider_response_json` as the source of normalized task metadata in `AppPage.resolveTaskParameters`
- in this codebase, `raw_provider_response_json` is already used as the persisted task metadata container returned by history, despite the name suggesting provider response storage
- adding `seed_origin` extends that same existing metadata JSON object; it does not require the provider to return `seed_origin`

Concrete examples:
- user enters `28351` manually -> submit uses `seed=28351`, `seed_origin=manual`; `重新编辑` restores `28351`; `重新生成` also uses `28351`
- user leaves seed empty -> submit may use `seed=148203761`, `seed_origin=auto`; `重新编辑` restores `148203761`; `重新生成` generates a fresh random value such as `92814402`
- legacy history task with `seed=42` but no `seed_origin` -> restored as `seedOrigin=auto`; `重新生成` uses a fresh random seed, while `重新编辑` still shows `42`

Create-task request example:
```json
{
  "model": "Doubao-Seedance-2.0",
  "prompt": "赛博朋克女孩在雨夜街头奔跑\n\n@图片1 @视频1",
  "resolution": "720p",
  "ratio": "9:16",
  "duration": 5,
  "generate_audio": true,
  "seed": 28351,
  "seed_origin": "manual",
  "image_urls": ["https://example.com/image.png"],
  "video_urls": ["https://example.com/video.mp4"]
}
```

Persisted metadata example in `raw_provider_response_json`:
```json
{
  "mode": "reference",
  "ratio": "9:16",
  "resolution": "720p",
  "duration": 5,
  "count": 1,
  "generate_audio": true,
  "seed": 28351,
  "seed_origin": "manual"
}
```

### 4. Auto-Managed Attachment References

Prompt references are system-managed, not user-authored.

Model:
- store `promptBody` as the user-editable text only
- derive `attachmentMentions` from current assets in display order
- render the textarea value as `promptBody + attachmentMentions`
- on upload success, append the corresponding mention token automatically
- on attachment removal, remove the matching token automatically

Canonical mention scheme:
- reference mode
  - image: `@图片1`, `@图片2`, ...
  - video: `@视频1`, `@视频2`, ...
  - audio: `@音频1`, `@音频2`, ...
- frame mode
  - first frame: `@首帧1`
  - last frame: `@尾帧1`
- mentions are appended as a single suffix separated from `promptBody` by one blank line
- mentions inside the suffix are separated by a single space
- mention labels are generated only from actual assets in the current composer state
- tests and UI copy must use these concrete labels, not generic `@附件`

Canonical prompt serialization rule:
- if there are no assets, submitted `prompt` is `trimRight(promptBody)`
- if there are assets, submitted `prompt` is `trimRight(promptBody) + "\n\n" + managedMentionSuffix`
- `managedMentionSuffix` is the canonical mention token list joined by a single space
- `trimRight` removes only trailing spaces, tabs, and newlines; it does not change internal whitespace
- if `trimRight(promptBody)` is empty, submitted `prompt` is only `managedMentionSuffix`

User constraint:
- users may edit the visible textarea, but before submit the app re-derives the attachment mention portion from current assets so invalid manual `@图片1` edits never become authoritative

This keeps the input visually aligned with the requirement that attachments appear as inline `@` text, while guaranteeing consistency.

Textarea edge-case rules:
- the system-managed mention suffix always lives at the end of the textarea value
- on each prompt change, the app strips only the exact previously generated managed suffix string before storing `promptBody`
- any newly typed content after the managed suffix is folded back into `promptBody` and the suffix is regenerated at the end
- pasted text containing `@图片1`-style strings is treated as normal user text unless there is a matching current asset; submit still rebuilds the managed suffix from actual assets only
- deleting part of the suffix in the textarea does not delete the underlying asset; the next render restores the suffix from asset state
- removing an asset through its chip or slot control removes that asset and regenerates the suffix without the matching token
- history replay uses the same exact suffix-generation function as submit; it never tries to infer a mention suffix from loose `@图片1`-like text
- textarea updates should preserve cursor stability as much as practical by only rewriting the derived suffix region, not reformatting the user-authored body on every keystroke

### 5. Richer Result Metadata

Each result card should show a complete concise summary, including:
- resolution
- ratio
- duration
- count
- audio on/off
- seed value
- camera fixed yes/no where supported
- watermark on/off where supported
- attachment previews or compact asset badges

The summary should live near the existing result metadata area and reuse the current compact visual language.

Field sources:
- resolution, ratio, duration, count, seed, generate audio, camera fixed, and watermark all come from normalized `task.parameters`
- if `cameraFixed` or `watermark` is unsupported for the current model/mode, hide that field
- if a supported field is missing from normalized params, hide it rather than guessing

### 6. History Replay Actions

Two separate actions are supported:

#### 重新编辑
Restore into the current composer without submitting:
- prompt body
- mode
- params
- restored assets
- seed value and seed provenance

This lets the user inspect and change anything before submitting.

#### 重新生成
Immediately submit a replay request using:
- original prompt body
- original assets
- original mode
- original params
- seed policy described above

This gives one-click replay while still respecting random-seed exploration.

## Data Model Changes

## Replayable Asset Type

Extend the existing composer asset model to support two sources:
- local upload asset: backed by `File`
- history-restored asset: backed by stable remote `url`

Recommended shape:
- `id`
- `slot`
- `kind`
- `label`
- `source: "local" | "history"`
- `file?: File`
- `url?: string`
- `previewUrl?: string`

This preserves the current upload flow while allowing history recovery without forcing the user to re-upload.

Slot and ordering rules:
- valid slots remain exactly:
  - reference mode: `image`, `video`, `audio`
  - frame mode: `first_frame`, `last_frame`
- restored assets must keep the same slot semantics as live assets so all existing upload/remove logic can be reused
- ordering is deterministic and mode-specific:
  - reference mode mention order is all images, then all videos, then all audios, each preserving the order returned from stored task metadata
  - frame mode order is always `first_frame`, then `last_frame`
- `label` numbering is regenerated from the restored ordered list, not trusted from historical UI text

## Replay Snapshot Type

Introduce a normalized task snapshot in the app layer:
- `promptBody`
- `params`
- `mode`
- `assets`
- `seedOrigin: "manual" | "auto"`

The snapshot is reconstructed from task history using existing task fields:
- `raw_provider_response_json` for stored param metadata when present
- `image_urls_json`
- `video_urls_json`
- `audio_urls_json`
- `first_frame_url`
- `last_frame_url`

When metadata is incomplete, the reconstruction should degrade conservatively rather than failing.

History task JSON shape used by replay:
- `mode` resolution order is: `raw_provider_response_json.mode` -> top-level `mode` -> infer from frame URLs
- request metadata from `raw_provider_response_json`
- attachment URLs from `image_urls_json`, `video_urls_json`, `audio_urls_json`, `first_frame_url`, `last_frame_url`
- persisted task prompt from top-level `prompt`

Example current history item fields used by replay:
```json
{
  "mode": "reference",
  "prompt": "赛博朋克女孩在雨夜街头奔跑\n\n@图片1 @视频1",
  "image_urls_json": "[\"https://example.com/image.png\"]",
  "video_urls_json": "[\"https://example.com/video.mp4\"]",
  "audio_urls_json": "[]",
  "first_frame_url": "",
  "last_frame_url": "",
  "raw_provider_response_json": "{\"mode\":\"reference\",\"ratio\":\"9:16\",\"resolution\":\"720p\",\"duration\":5,\"count\":1,\"generate_audio\":true,\"seed\":28351,\"seed_origin\":\"manual\"}"
}
```

History reconstruction rules:
- `mode` resolution order is: `raw_provider_response_json.mode` -> top-level `mode` -> infer `frame` if either frame URL exists, else `reference`
- `assets` are rebuilt from the persisted URL fields using the slot and ordering rules above
- `promptBody` is reconstructed by rebuilding the exact expected suffix string from the restored asset list
- strip that suffix only if the stored prompt ends with either:
  - `"\n\n" + expectedSuffix`, or
  - `expectedSuffix` when the prompt is suffix-only
- if the stored prompt does not end with one of those exact strings, leave it unchanged and treat it as user-authored text
- `params` come from `raw_provider_response_json` first; for any missing key, fall back to top-level task fields plus model/mode defaults through the existing param normalization flow
- result metadata display prefers normalized `task.parameters`; if a field is unavailable, hide that field rather than showing a guessed value

## Component Responsibilities

### `AppPage`

Becomes the orchestration layer for:
- current replay snapshot state
- seed generation helper
- history-to-snapshot mapping
- edit vs regenerate branching

### `Chatbox`

Receives:
- replayable assets instead of file-only assets
- derived prompt display value
- prompt body change callback
- remove/upload callbacks that keep mentions synchronized

### `ParameterDrawer`

Receives the same params contract, but changes drawer side and seed helper copy.

### `ResultMessage`

Renders:
- fuller metadata summary
- asset preview strip
- separate `重新编辑` and `重新生成` actions

## Data Flow

### New Submit Flow

1. User edits prompt body and attachments.
2. App derives display mentions from current assets.
3. App resolves seed:
   - manual value if present
   - otherwise generated random seed
4. App uploads any local assets that do not yet have remote URLs.
5. App builds the existing task request payload.
6. The `prompt` sent to the backend is the full textarea value, meaning `promptBody` plus the managed mention suffix.
7. Example submitted prompt:
   - `赛博朋克女孩在雨夜街头奔跑`
   - blank line
   - `@图片1 @视频1`
8. App submits using the existing endpoint, with the backwards-compatible additional field `seed_origin`.

### Re-Edit Flow

1. User clicks `重新编辑`.
2. App maps history task to replay snapshot.
3. Composer state is fully replaced with that snapshot.
4. No submit occurs.

### Regenerate Flow

1. User clicks `重新生成`.
2. App maps history task to replay snapshot.
3. Seed is resolved with hybrid rule.
4. Existing remote asset URLs are reused directly.
5. Submit occurs immediately.

## Error Handling

- If a history task cannot fully reconstruct some attachment metadata, show the asset as a generic restored badge and still allow replay using the saved URL.
- If a stored prompt contains trailing `@图片1`-style text that does not match the exact canonical suffix for the restored asset list, preserve that text as part of `promptBody`; the editor still renders a fresh canonical managed suffix from actual assets.
- If seed parsing fails from legacy metadata, treat it as empty and generate a new auto seed for submit while showing no stale value in the editor.

## Testing Strategy

Frontend tests should cover:
- topbar typography class/prop expectations where practical
- parameter drawer side change
- auto-seed generation when seed input is empty
- helper copy for seed reproducibility
- upload appends canonical references automatically, such as `@图片1`, `@视频1`, `@音频1`, `@首帧1`, `@尾帧1`
- delete removes the matching canonical reference automatically
- history `重新编辑` restores prompt, mode, params, and assets
- history `重新生成` reuses manual seeds but rotates auto seeds
- result cards render full metadata summary and asset preview badges

Backend tests should cover:
- create-task request binding accepts optional `seed_origin`
- persisted task metadata includes `seed_origin` for newly created tasks

No new endpoint-level integration surface is introduced beyond the optional create-task field.

## Tradeoffs

### Why not make prompt text itself the single source of truth?
Because history editing and attachment deletion become brittle. The same `@图片1` token can drift away from the actual asset list, and replay becomes hard to trust.

### Why not add a new backend replay endpoint?
Because the existing task payload already contains enough data to reconstruct a replay snapshot. Adding a replay endpoint would increase scope without clear benefit for this round.

### Why not hide `@` references and only show chips?
Because the requirement explicitly wants uploaded attachments to auto-appear as `@` references in the conversation box.

## Implementation Boundaries

In scope:
- React state model updates
- component prop updates
- local helper utilities for replay snapshots and seeds
- minimal backend pass-through for optional `seed_origin`
- tests for new replay and prompt-reference behavior

Out of scope:
- new backend endpoints
- database schema changes
- redesign of the overall layout
- replacing current uploader transport or storage format
