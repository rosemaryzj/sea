# Seedance Mention Assets Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement explicit `@` asset mentions with autocomplete, upload-time asset persistence, linked thumbnail cards, and mention/card deletion sync for both reference and frame modes.

**Architecture:** Replace the old implicit suffix-managed prompt model with an explicit mention-driven composer. Uploaded files become persisted asset records returned by the backend, and the frontend derives current referenced assets from the textarea content. Backend adds a dedicated asset table and repository so uploads have stable identity, owner scoping, and preview metadata.

**Tech Stack:** Go, Gin, MySQL, React, TypeScript, Vite, Vitest

---

### Task 1: Persist uploaded assets in the backend

**Files:**
- Modify: `internal/model/asset.go`
- Modify: `internal/service/asset_service.go`
- Modify: `internal/http/handler/asset_handler.go`
- Create: `internal/storage/mysql/asset_repo.go`
- Create: `internal/storage/mysql/asset_repo_test.go`
- Modify: `cmd/server/main.go`
- Modify: `internal/http/handler/asset_handler_test.go`
- Modify: `internal/service/asset_service_test.go`
- Create or modify: migration file(s) for persisted assets

- [ ] Write a failing repository test for creating and reading a persisted asset row scoped by api key hash.
- [ ] Run the repository test and verify it fails because the asset table/repo does not exist yet.
- [ ] Add the asset table migration with owner scoping, preview metadata, object key, and timestamps.
- [ ] Implement the MySQL asset repository with create/get methods.
- [ ] Re-run the repository test and verify it passes.
- [ ] Write a failing service/handler test asserting `/api/v1/assets` returns persisted asset metadata including preview fields and owner scoping.
- [ ] Run the targeted service/handler tests and verify they fail for the current transient upload behavior.
- [ ] Implement minimal asset-service changes: infer media kind, upload to TOS, persist the asset record, and return the stored metadata.
- [ ] Wire the new repository into `cmd/server/main.go` and the asset service.
- [ ] Re-run the targeted backend tests and verify they pass.

### Task 2: Replace implicit managed-suffix prompt behavior with explicit mention state

**Files:**
- Modify: `web/src/lib/replay.ts`
- Modify: `web/src/types/app.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/lib/taskRequest.ts`
- Modify: existing replay/request tests as needed

- [ ] Write a failing frontend test showing that task submission includes only explicitly referenced assets rather than every uploaded asset.
- [ ] Run the targeted test and verify it fails with the current suffix-appending prompt model.
- [ ] Introduce explicit asset metadata needed by the composer state (`assetId`, `previewUrl`, optional `objectKey`, persisted source markers).
- [ ] Replace `buildManagedPrompt()`-style automatic suffix appending in the active composer flow with explicit prompt text plus referenced-asset reconciliation.
- [ ] Ensure task request building maps only referenced assets back into `image_urls`, `video_urls`, `audio_urls`, `first_frame_url`, and `last_frame_url`.
- [ ] Re-run the targeted tests and verify they pass.

### Task 3: Add mention parsing, autocomplete, and input/card sync

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Create: focused mention helper files under `web/src/components/chatbox/` or `web/src/lib/`
- Create or modify: related tests in `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/App.integration.test.tsx`

- [ ] Write failing tests for the following behaviors: typing `@` opens suggestions, clicking the `@` trigger opens suggestions, selecting a suggestion inserts one token, duplicate insertion is prevented, and deleting the token removes the linked asset card.
- [ ] Run the targeted chatbox/integration tests and verify they fail.
- [ ] Implement a mention parser that scans textarea content for valid labels in the current uploaded asset pool.
- [ ] Implement the suggestion panel with keyboard + mouse support.
- [ ] Insert mentions at the cursor with trailing spacing.
- [ ] Reconcile textarea text to asset cards so token deletion removes the linked asset from current composer state.
- [ ] Re-run the targeted tests and verify they pass.

### Task 4: Add highlight styling and thumbnail card presentation

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `web/src/styles/layout.css`
- Modify: visual component tests if they assert DOM structure/classes

- [ ] Write a failing test for mention-highlight DOM hooks and thumbnail-card rendering in both reference and frame modes.
- [ ] Run the targeted tests and verify they fail.
- [ ] Add the textarea overlay/highlight layer for linked-style mention styling.
- [ ] Replace count-only slot rendering with thumbnail-backed cards for referenced assets.
- [ ] Ensure video/audio fall back to media icon cards when no true thumbnail is available.
- [ ] Re-run the targeted tests and verify they pass.

### Task 5: Restore persisted assets during replay

**Files:**
- Modify: `web/src/lib/replay.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: replay/history tests in `web/src/lib/replay.test.ts`, `web/src/pages/AppPage.test.tsx`, and/or `web/src/App.integration.test.tsx`

- [ ] Write a failing replay test asserting historical tasks restore mention-ready asset cards with stable labels and previews.
- [ ] Run the targeted replay/history tests and verify they fail.
- [ ] Update replay rebuilding logic to prefer persisted asset metadata where available and keep label semantics consistent with the new mention flow.
- [ ] Re-run the targeted replay/history tests and verify they pass.

### Task 6: Full verification

**Files:**
- Verify: backend asset tests
- Verify: frontend chatbox/replay/integration tests

- [ ] Run the targeted backend tests for asset repo, service, and handler.
- [ ] Run the targeted frontend tests for chatbox, replay, task request, page, and app integration.
- [ ] Build the frontend bundle with `cd web && npm run build`.
- [ ] Run browser-level verification for upload, mention suggestion, mention insertion, mention deletion, and thumbnail-card sync.
