# Seedance Session SSE Refresh Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a session-scoped SSE transport for pending task updates, keep polling as an automatic fallback, and route both transports through the same single-task patch path.

**Architecture:** Add a protected backend `GET /api/v1/video-tasks/stream` SSE endpoint that emits event-typed task snapshots and heartbeats for the current session's pending tasks. On the frontend, introduce a live transport layer that opens SSE only when pending tasks exist, prefers SSE when healthy, and falls back to the existing adaptive polling path on error or disconnect.

**Tech Stack:** Go, Gin, React, Vite, Vitest

---

### Task 1: Lock backend SSE contract in tests

**Files:**
- Modify: `internal/http/handler/video_task_handler_test.go`
- Modify: `internal/router/router_test.go`
- Possibly modify: backend test fakes supporting stream behavior
- Test: `internal/http/handler/video_task_handler_test.go`
- Test: `internal/router/router_test.go`

- [ ] **Step 1: Add a failing handler test proving authenticated `GET /video-tasks/stream` returns SSE headers and emits an initial `task.updated` event for a pending task**
- [ ] **Step 2: Add a failing test proving the stream never emits tasks from another session owner**
- [ ] **Step 3: Add a failing router/auth test proving unauthenticated stream requests are rejected by the existing session middleware**
- [ ] **Step 4: Run `go test ./internal/http/handler ./internal/router -run 'TestVideoTaskHandler|TestRouter'` and verify the new SSE assertions fail for the expected reasons**

### Task 2: Implement the backend session stream

**Files:**
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/router/router.go`
- Modify: `internal/service/video_task_service.go`
- Possibly modify: `internal/model/api.go`
- Possibly create: `internal/service/video_task_stream.go`
- Test: `internal/http/handler/video_task_handler_test.go`
- Test: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Add a service-facing stream method or helper that enumerates the current session's pending tasks and yields changed snapshots only**
- [ ] **Step 2: Implement `GET /api/v1/video-tasks/stream` as a protected SSE endpoint using `text/event-stream`, no-cache, flushing, and request-context cancellation**
- [ ] **Step 3: Emit event names `task.updated`, `task.completed`, `task.failed`, and `heartbeat`, each carrying JSON payloads**
- [ ] **Step 4: Reuse the current task refresh path so emitted snapshots keep the same task shape, including `polled_at` and `refresh_hint` when present**
- [ ] **Step 5: Ensure only session-owned pending tasks are included in initial sync and subsequent updates**
- [ ] **Step 6: Run `go test ./internal/http/handler ./internal/service ./internal/router -run 'TestVideoTaskHandler|TestVideoTaskService|TestRouter'` and verify the backend SSE suites pass**

### Task 3: Lock frontend SSE transport behavior in tests

**Files:**
- Possibly create: `web/src/hooks/useTaskStream.test.tsx`
- Modify: `web/src/pages/AppPage.test.tsx`
- Modify: `web/src/App.integration.test.tsx`

- [ ] **Step 1: Add a failing hook or transport test proving no EventSource is opened when there are no pending tasks**
- [ ] **Step 2: Add a failing test proving pending tasks trigger a session-scoped SSE connection attempt**
- [ ] **Step 3: Add a failing test proving incoming `task.updated` SSE payloads patch only the matching task**
- [ ] **Step 4: Add a failing test proving SSE error/close switches transport state to polling fallback**
- [ ] **Step 5: Add a failing test proving heartbeat events do not mutate task data**
- [ ] **Step 6: Run `cd web && npm run test -- <targeted SSE-related suites>` and verify the new assertions fail**

### Task 4: Implement frontend live transport with polling fallback

**Files:**
- Possibly create: `web/src/hooks/useTaskStream.ts`
- Modify: `web/src/hooks/useTaskPolling.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/types/app.ts`
- Possibly modify: `web/src/lib/api.ts`
- Test: `web/src/hooks/useTaskStream.test.tsx`
- Test: `web/src/pages/AppPage.test.tsx`
- Test: `web/src/App.integration.test.tsx`

- [ ] **Step 1: Add an SSE transport hook that opens `/api/v1/video-tasks/stream` only when authenticated pending tasks exist**
- [ ] **Step 2: Parse event-typed payloads and route task snapshots through the existing `mapTask` + `mergeTaskUpdate` path**
- [ ] **Step 3: Track transport state as `idle`, `connecting`, `sse`, or `polling` for logic and tests**
- [ ] **Step 4: Disable polling when SSE is healthy and re-enable it automatically on SSE error/close**
- [ ] **Step 5: Close the EventSource when pending task count drops to zero**
- [ ] **Step 6: Run `cd web && npm run test -- <targeted SSE-related suites>` and verify the frontend transport suites pass**

### Task 5: Full verification

**Files:**
- Modify: none unless fixes are required from verification

- [ ] **Step 1: Run `go test ./...`**
- [ ] **Step 2: Run `cd web && npm run test`**
- [ ] **Step 3: Run `cd web && npm run build`**
- [ ] **Step 4: Manually verify the app uses SSE for pending tasks and falls back to polling when the stream is interrupted**
- [ ] **Step 5: If the user requests deployment, package and deploy only after all checks are green**
