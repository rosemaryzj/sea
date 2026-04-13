# Seedance Mention Assets Design

## Goal

Add official-style `@` asset mention behavior to the chatbox while keeping the input implementation stable: users upload assets first, assets are persisted to TOS and MySQL, users insert explicit `@图片1` / `@视频1` / `@音频1` / `@首帧1` / `@尾帧1` references through an autocomplete panel, and deleting a mention removes the matching asset card from the current composer state.

## Confirmed Product Decisions

### Input model

- Keep a real `textarea` as the editing primitive.
- Do not switch to a rich text editor or `contenteditable`.
- Add an overlay/highlight layer for visual mention styling only.

### Mention behavior

- Typing `@` opens a mention suggestion panel.
- Clicking the composer-side `@` trigger opens the same panel.
- Each uploaded asset can be referenced at most once in the input.
- Deleting `@图片1` from the text removes the linked asset card from the current composer state.
- Deleting the asset card removes the matching mention token from the text.

### Upload behavior

- Selecting files immediately uploads them through the backend.
- Backend stores files in TOS and persists asset metadata in MySQL.
- Frontend uses the persisted asset record returned by the upload API.
- Removing a mention or card only detaches the asset from the current composer state; it does not delete the source file from TOS.

### Current-session scope

- This feature must work for both `reference` and `frame` modes.
- This round must support history replay restoration for tasks.
- Cross-refresh draft restoration is explicitly deferred.

## Current State

## Backend

Today `/api/v1/assets` uploads directly to TOS and returns a transient asset payload. There is no dedicated MySQL asset table and no asset repository. Uploaded files therefore have no first-class persisted metadata record outside the task payloads that later store plain URLs.

## Frontend

The current composer model is not explicit mention-driven. `buildManagedPrompt()` appends all uploaded assets to the end of the prompt automatically, which conflicts with the desired official behavior where users reference assets intentionally through `@` tokens. The upload strip currently shows slot counts, not asset cards with stable preview-backed identities.

## Target UX

## Reference mode

1. User uploads images / videos / audio.
2. Each file uploads immediately and returns a persisted asset record.
3. Composer shows asset thumbnail cards near the upload area.
4. User types `@` or clicks the `@` button.
5. Suggestion panel lists valid uploaded assets with thumbnail + label.
6. Selecting one inserts the mention token at the cursor.
7. Mention token is styled like a soft linked reference.
8. Deleting the mention removes the linked card from the current composer state.

## Frame mode

The same flow applies, but the selectable assets are constrained to `首帧1` and `尾帧1`. Each frame asset remains single-file and single-reference.

## Architecture

## Backend model

Introduce a dedicated persisted asset entity. Each uploaded asset row must include:

- stable asset id
- api key owner hash
- usage (`reference`, `first-frame`, `last-frame`)
- media kind (`image`, `video`, `audio`)
- original filename
- content type
- size
- object key
- public/stable url
- preview url
- created / updated timestamps

The preview URL should initially be the same as the asset URL for images. For video/audio, preview may start as the same URL or a server-generated fallback thumbnail/icon URL field, but the contract should reserve explicit preview semantics so the frontend does not need to guess.

## Upload API contract

Extend the upload response to return enough metadata for composer rendering and replay restoration:

- `asset_id`
- `kind`
- `usage`
- `filename`
- `content_type`
- `size`
- `object_key`
- `url`
- `preview_url`

This lets the frontend keep stable asset identities instead of treating uploads as plain files or raw URLs.

## Frontend composer state

Split the current implicit model into two explicit layers:

1. `uploadedAssets`: persisted asset records available to the current composer session
2. `referencedAssets`: the subset currently present in the text as mention tokens

The text itself becomes the source of truth for which assets are referenced. A parser derives the referenced asset set by scanning for known mention labels.

## Mention parsing model

Use canonical labels derived from slot order:

- `图片1..n`
- `视频1..n`
- `音频1..n`
- `首帧1`
- `尾帧1`

After each text change:

1. scan the text for valid mention tokens
2. reconcile tokens against the current uploaded asset pool
3. remove any assets whose token is no longer present
4. keep one mention per asset only

This replaces the old `buildManagedPrompt()` suffix-appending behavior.

## Input rendering strategy

Keep `textarea` as the actual control and add a synchronized visual layer behind or above it that highlights recognized mention tokens. This layer is display-only and mirrors line breaks, padding, scroll position, and text wrapping. The user still edits plain text, but visually sees linked `@图片1`-style mentions.

## Suggestion panel

The suggestion panel is driven by the current mode and uploaded asset pool.

### Triggering

- open when the user types `@`
- open when the user clicks the `@` button
- close on `Esc`, blur, outside click, or successful insert

### Contents

Each row includes:

- thumbnail or media icon
- asset label
- optional secondary kind marker

### Interaction

- keyboard up/down moves active row
- `Enter` inserts selected mention
- mouse click inserts selected mention
- already referenced assets are disabled or hidden to enforce single-use references

## Thumbnail card behavior

Referenced assets render as visual cards near the composer upload area. These cards are not merely status chips:

- image assets show actual thumbnail
- video assets show thumbnail when available, otherwise media poster/icon treatment
- audio assets show audio-style media tile
- each card includes visible label text
- removing the card removes the text mention too

## History replay

Task replay must restore:

- prompt body
- referenced assets with preview data
- mode-specific labels
- seed origin and generation parameters

To support this, replay payload construction should eventually prefer persisted asset metadata when available, not only raw media URLs stored on tasks.

## Data Flow

1. User picks local files.
2. Frontend uploads each file immediately via `/api/v1/assets`.
3. Backend stores binary in TOS and inserts asset row in MySQL.
4. Backend returns persisted asset payload.
5. Frontend normalizes labels and stores assets in composer state.
6. User inserts explicit mentions through autocomplete.
7. Text parser derives current referenced assets from the prompt.
8. Task submission maps referenced assets back into `image_urls`, `video_urls`, `audio_urls`, `first_frame_url`, `last_frame_url`.
9. History replay reconstructs the same asset cards and mention labels.

## Files Likely Affected

### Backend

- `internal/model/asset.go`
- `internal/service/asset_service.go`
- `internal/http/handler/asset_handler.go`
- new MySQL asset repository files under `internal/storage/mysql/`
- migration files for the new asset table
- asset tests in handler/service/repo layers

### Frontend

- `web/src/pages/AppPage.tsx`
- `web/src/lib/api.ts`
- `web/src/types/api.ts`
- `web/src/types/app.ts`
- `web/src/lib/replay.ts`
- `web/src/components/chatbox/Chatbox.tsx`
- `web/src/components/chatbox/ModeUploadSlots.tsx`
- new composer mention helpers / hooks / presentational components as needed
- related tests in `App.integration.test.tsx`, chatbox tests, replay tests, and API helper tests

## Testing Strategy

### Backend

- upload API returns persisted asset metadata with preview fields
- asset rows are written to MySQL
- owner scoping uses api key hash
- invalid usage / content-type rules remain enforced

### Frontend

- typing `@` opens the suggestion panel
- clicking the `@` trigger opens the same panel
- selecting a suggestion inserts one explicit mention token
- duplicate mention insertion is prevented
- deleting the mention removes the linked asset card
- removing the card removes the linked mention text
- reference and frame modes both honor asset constraints
- submission payload only includes explicitly referenced assets
- replay restores asset cards and mention-ready state

### Runtime acceptance

Browser verification should confirm:

- visible upload-to-card transition
- visible suggestion panel with thumbnails
- mention insertion at cursor
- mention highlight style
- mention deletion unlinking the asset card

## Non-Goals

- full rich text editor migration
- cross-refresh draft persistence in this round
- destructive asset deletion from TOS when a mention is removed
- asynchronous media processing pipeline beyond minimal preview support required for thumbnails
