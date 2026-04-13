# Service Tier Parameter Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose `service_tier` as a user-controlled model parameter named `渲染`, wire it through task creation and replay, and preserve the existing drawer visual style.

**Architecture:** Add `serviceTier` to shared frontend generation params and API request types, render a new toggle with helper copy in the parameter drawer, and forward the selected value through the HTTP handler and service layer into the Volc provider input. Replace backend auto-selection with explicit passthrough so the UI controls the behavior. Replay/default logic will read and write the same field to keep edit/regenerate flows consistent.

**Tech Stack:** React, TypeScript, Vitest, Go, Gin.

---

### Task 1: Add failing tests for service tier UI and payloads

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/lib/taskRequest.test.ts`
- Modify: `internal/http/handler/video_task_handler_test.go`
- Modify: `internal/service/video_task_service_test.go`

- [ ] Write failing tests for the drawer toggle + helper copy.
- [ ] Write failing tests for request payload serialization.
- [ ] Write failing tests for HTTP binding and service passthrough.
- [ ] Run targeted tests and confirm failure.

### Task 2: Implement service tier wiring

**Files:**
- Modify: `web/src/types/app.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/lib/modelCapabilities.ts`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/lib/taskRequest.ts`
- Modify: `web/src/lib/replay.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/service/video_task_service.go`

- [ ] Add `serviceTier` to shared types/defaults/normalization.
- [ ] Add the `渲染` toggle and helper copy to the drawer.
- [ ] Forward `service_tier: high` only when enabled.
- [ ] Persist/replay the field from task metadata.
- [ ] Remove backend forced auto-high behavior and use explicit passthrough.

### Task 3: Verify and deploy

**Files:**
- Reuse prior task files only.

- [ ] Run targeted frontend/backend tests.
- [ ] Run full `go test ./...` and `cd web && npm run build`.
- [ ] Build Linux binary and deploy to production.
- [ ] Verify service health after restart.
