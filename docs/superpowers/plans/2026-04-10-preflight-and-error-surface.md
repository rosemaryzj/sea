# Preflight And Error Surface Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add generation preflight validation, replace raw SDK/provider errors with product-safe generic errors, and tighten upload-slot typography to 10px regular weight.

**Architecture:** Add a backend preflight path in the video-task service/handler so the frontend can validate session/model/input before creating a task. Normalize provider failures into stable business-safe copy on the backend, then surface them in a side notification on the frontend while task cards only show generic fallback copy.

**Tech Stack:** Go, Gin, React, Vite, Vitest

---

### Task 1: Backend preflight contract

**Files:**
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/model/api.go`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/lib/api.ts`
- Test: `internal/http/handler/video_task_handler_test.go`

- [ ] **Step 1: Write the failing handler tests**
- [ ] **Step 2: Run handler tests to verify they fail**
- [ ] **Step 3: Add a `POST /video-tasks/preflight` handler and request/response types**
- [ ] **Step 4: Add frontend API client/types for preflight**
- [ ] **Step 5: Run handler tests to verify they pass**

### Task 2: Backend validation and sanitized error mapping

**Files:**
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/provider/volc/client.go`
- Test: `internal/service/video_task_service_test.go`
- Test: `internal/provider/volc/client_test.go`

- [ ] **Step 1: Write failing service/provider tests for preflight validation and sanitized create errors**
- [ ] **Step 2: Run targeted Go tests to verify they fail**
- [ ] **Step 3: Add provider preflight capability (`ValidateAPIKey` reuse via service-facing preflight)**
- [ ] **Step 4: Add service-level preflight validation for operation/mode/assets/model/session readiness**
- [ ] **Step 5: Replace raw provider create errors with generic user-facing task creation errors while preserving classification internally**
- [ ] **Step 6: Run targeted Go tests to verify they pass**

### Task 3: Frontend submission flow and side alert

**Files:**
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/pages/AppPage.test.tsx`
- Modify: `web/src/App.integration.test.tsx`
- Possibly create: `web/src/components/feedback/SideNotice.tsx`
- Possibly modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing frontend tests for preflight-before-create, generic task error copy, and side alert rendering**
- [ ] **Step 2: Run targeted Vitest tests to verify they fail**
- [ ] **Step 3: Call preflight before any create/edit/extend request**
- [ ] **Step 4: Show preflight/create failures in a side notification UI using sanitized copy**
- [ ] **Step 5: Ensure failed draft/result items keep generic fallback copy instead of provider text**
- [ ] **Step 6: Run targeted Vitest tests to verify they pass**

### Task 4: Upload slot typography refinement

**Files:**
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Add or extend a test asserting the refined upload-slot typography hook/classes if needed**
- [ ] **Step 2: Set upload-slot label/hint typography to 10px regular weight for both reference and frame upload entries**
- [ ] **Step 3: Run the related frontend test suite**

### Task 5: Full verification and deployment

**Files:**
- Modify: release packaging outputs only if build artifacts change

- [ ] **Step 1: Run targeted Go tests**
- [ ] **Step 2: Run targeted Vitest suites**
- [ ] **Step 3: Run `npm run build`**
- [ ] **Step 4: Package and deploy to production server `115.190.239.73`**
- [ ] **Step 5: Restart `seedance` systemd service and verify `HTTP 200` on `http://115.190.239.73:8080/`**
