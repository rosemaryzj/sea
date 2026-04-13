# Seedance Fine-Grained Refresh Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor task refresh into per-task adaptive polling with stable single-card updates so in-progress generation feels responsive without causing list-wide flicker.

**Architecture:** Keep the existing `GET /api/v1/video-tasks/:id` detail endpoint as the source of truth, refactor the frontend polling hook into a task-local scheduler with backoff and in-flight dedupe, and optionally extend the task detail payload with lightweight refresh hints that remain fully backwards-compatible. Update the app state merge path so only the changed task is patched, preserving card identity and reducing visual churn.

**Tech Stack:** Go, Gin, React, Vite, Vitest

---

### Task 1: Lock the desired polling behavior in frontend tests

**Files:**
- Modify: `web/src/hooks/useTaskPolling.test.tsx`
- Test: `web/src/hooks/useTaskPolling.test.tsx`

- [ ] **Step 1: Add a failing test proving `submitted` tasks are scheduled for polling**
- [ ] **Step 2: Add a failing test proving completed tasks stop further polling after a terminal response**
- [ ] **Step 3: Add a failing test proving the same task is not polled concurrently while a previous request is still in flight**
- [ ] **Step 4: Add a failing test proving task cadence backs off across repeated non-terminal polls**
- [ ] **Step 5: Add a failing test proving removing a task from the list cleans up its pending timer**
- [ ] **Step 6: Run `cd web && npm run test -- src/hooks/useTaskPolling.test.tsx` and verify the new assertions fail for the expected reasons**

### Task 2: Refactor the polling hook to per-task schedulers

**Files:**
- Modify: `web/src/hooks/useTaskPolling.ts`
- Test: `web/src/hooks/useTaskPolling.test.tsx`

- [ ] **Step 1: Replace the shared interval model with a per-task scheduler registry keyed by `task.id`**
- [ ] **Step 2: Expand pending eligibility from only `processing` to both `submitted` and `processing`**
- [ ] **Step 3: Add in-flight request dedupe so one task cannot stack overlapping polls**
- [ ] **Step 4: Implement deterministic backoff tiers for repeated non-terminal polls**
- [ ] **Step 5: Stop and dispose each scheduler immediately on `succeeded` or `failed`**
- [ ] **Step 6: Run `cd web && npm run test -- src/hooks/useTaskPolling.test.tsx` and verify the hook suite passes**

### Task 3: Stabilize app-level task merging and manual refresh behavior

**Files:**
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/pages/AppPage.test.tsx`
- Modify: `web/src/App.integration.test.tsx`
- Test: `web/src/pages/AppPage.test.tsx`
- Test: `web/src/App.integration.test.tsx`

- [ ] **Step 1: Add a failing app/page test proving a single task update patches only that task instead of rebuilding unrelated task entries**
- [ ] **Step 2: Add a failing integration test proving manual refresh targets only pending tasks and does not trigger a whole-list reload**
- [ ] **Step 3: Refactor task update handling in `AppPage` to merge by `task.id` while preserving existing order and keys**
- [ ] **Step 4: Ensure manual refresh reuses the same single-task update path used by polling**
- [ ] **Step 5: Keep processing-card animation state local so network updates do not remount result cards**
- [ ] **Step 6: Run `cd web && npm run test -- src/pages/AppPage.test.tsx src/App.integration.test.tsx` and verify the targeted suites pass**

### Task 4: Add optional backend refresh hints without changing existing semantics

**Files:**
- Modify: `internal/model/api.go`
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`
- Possibly modify: `internal/service/video_task_service.go`
- Possibly modify: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Add a failing handler test proving the task detail response can include optional `polled_at` and `refresh_hint.next_poll_after_ms` fields without breaking existing fields**
- [ ] **Step 2: Run `go test ./internal/http/handler -run TestVideoTaskHandler` and verify the new handler assertion fails**
- [ ] **Step 3: Add backwards-compatible response fields for `polled_at` and `refresh_hint` in the API model/handler layer**
- [ ] **Step 4: Source refresh-hint values from current task status with a safe fallback schedule; avoid fabricating numeric progress**
- [ ] **Step 5: Run `go test ./internal/http/handler ./internal/service -run 'TestVideoTaskHandler|TestVideoTaskService'` and verify the targeted backend tests pass**

### Task 5: Teach the frontend to consume refresh hints as advisory input

**Files:**
- Modify: `web/src/types/api.ts`
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/hooks/useTaskPolling.ts`
- Modify: `web/src/hooks/useTaskPolling.test.tsx`

- [ ] **Step 1: Add a failing hook test proving backend-provided `next_poll_after_ms` overrides the default backoff tier for that task**
- [ ] **Step 2: Extend the API types to carry optional `polled_at` and `refresh_hint` fields**
- [ ] **Step 3: Update the polling hook to prefer hint-based cadence when present and fall back to the deterministic local schedule otherwise**
- [ ] **Step 4: Run `cd web && npm run test -- src/hooks/useTaskPolling.test.tsx` and verify the hint-aware cases pass**

### Task 6: Full verification

**Files:**
- Modify: none unless fixes are required from verification

- [ ] **Step 1: Run `go test ./...`**
- [ ] **Step 2: Run `cd web && npm run test`**
- [ ] **Step 3: Run `cd web && npm run build`**
- [ ] **Step 4: Manually verify one `submitted` task and one `processing` task refresh locally without list-wide flicker**
- [ ] **Step 5: If the user requests deployment, package and deploy only after all checks are green**
