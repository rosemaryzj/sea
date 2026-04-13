# Seedance App Rebuild Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Seedance into a two-route app with cookie-backed auth, a standalone login page, and a compact official-style generation workspace.

**Architecture:** Replace the single-page modal-login flow with `react-router-dom`, a protected `/app` route, and a backend session probe powered by `HttpOnly` cookies. Recompose the frontend into a thin toolbar, scrollable prompt/video message stream, and a fixed low-profile chatbox that switches between `参考生成` and `首尾帧` layouts.

**Tech Stack:** Go, Gin, in-memory session store, React 18, TypeScript, Vite, React Router, PrimeReact, Vitest, React Testing Library.

> Workspace note: this directory is not a git repository, so normal commit steps are intentionally omitted from execution.

---

## File Map

### Backend
- Modify: `internal/http/handler/auth_handler.go`
- Modify: `internal/http/handler/auth_handler_test.go`
- Modify: `internal/http/middleware/auth.go`
- Modify: `internal/http/middleware/auth_test.go`
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`
- Modify: `internal/model/api.go`

### Frontend app shell and auth
- Modify: `web/package.json`
- Modify: `web/src/main.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/types/app.ts`
- Create: `web/src/pages/LoginPage.tsx`
- Create: `web/src/pages/AppPage.tsx`
- Create: `web/src/components/auth/ProtectedRoute.tsx`
- Create: `web/src/components/auth/PublicRoute.tsx`
- Create: `web/src/components/auth/LoginForm.tsx`
- Create: `web/src/hooks/useSession.ts`

### Frontend workspace UI
- Create: `web/src/components/chatbox/Chatbox.tsx`
- Create: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Create: `web/src/components/chatbox/ControlRail.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Create: `web/src/components/results/MessageStream.tsx`
- Create: `web/src/components/results/PromptMessage.tsx`
- Create: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/hooks/useTaskPolling.ts`
- Modify: `web/src/styles/theme.css`
- Modify: `web/src/styles/layout.css`

### Frontend tests
- Modify: `web/src/App.test.tsx`
- Modify: `web/src/App.integration.test.tsx`
- Create: `web/src/pages/LoginPage.test.tsx`
- Create: `web/src/pages/AppPage.test.tsx`
- Create: `web/src/components/chatbox/Chatbox.test.tsx`
- Create: `web/src/components/results/MessageStream.test.tsx`
- Modify: `web/src/test/setup.ts`

### Reference docs
- Reference: `docs/superpowers/specs/2026-04-07-seedance-app-rebuild-design.md`

---

### Task 1: Convert backend auth from bearer token headers to cookie-backed sessions

**Files:**
- Modify: `internal/http/handler/auth_handler.go`
- Modify: `internal/http/handler/auth_handler_test.go`
- Modify: `internal/http/middleware/auth.go`
- Modify: `internal/http/middleware/auth_test.go`
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`
- Modify: `internal/model/api.go`

- [ ] **Step 1: Write the failing backend tests for cookie auth and session probe**
  - Add auth-handler tests that expect `POST /api/v1/auth/login` to set a session cookie and `GET /api/v1/auth/session` to return an authenticated payload.
  - Add middleware tests that send only a cookie, not an `Authorization` header, and expect access to succeed.
  - Add router tests that expect `/api/v1/auth/session` to exist as a protected route.

- [ ] **Step 2: Run the focused backend tests and confirm they fail for the missing cookie/session behavior**
  - Run: `go test ./internal/http/handler ./internal/http/middleware ./internal/router -v`
  - Expected: FAIL on missing `Set-Cookie`, missing session endpoint, or cookie auth rejection.

- [ ] **Step 3: Implement cookie auth and session probe with the smallest complete backend change**
  - In `internal/http/handler/auth_handler.go`, set an `HttpOnly` cookie on login, clear it on logout, and add a `Session` handler that returns a minimal authenticated payload.
  - In `internal/http/middleware/auth.go`, read the session token from the cookie first and reject when the cookie is absent or invalid.
  - In `internal/router/router.go`, register `GET /api/v1/auth/session` on the protected group.

- [ ] **Step 4: Re-run the focused backend tests and confirm they pass**
  - Run: `go test ./internal/http/handler ./internal/http/middleware ./internal/router -v`
  - Expected: PASS for cookie login, cookie logout, session probe, and cookie-backed middleware.

### Task 2: Expose latest-task history semantics for app restore

**Files:**
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`

- [ ] **Step 1: Write the failing task-list test for latest-10 restore behavior**
  - Add a handler test that requests `GET /api/v1/video-tasks?limit=10` and expects the service to receive a page-size equivalent of 10.

- [ ] **Step 2: Run the focused task-handler test and confirm it fails**
  - Run: `go test ./internal/http/handler -run TestVideoTaskHandler_List -v`
  - Expected: FAIL because `limit` is ignored.

- [ ] **Step 3: Implement compact limit parsing without broadening the API surface**
  - In `internal/http/handler/video_task_handler.go`, accept `limit` as a high-priority alias for `page_size`, clamp invalid values, and preserve existing pagination behavior.

- [ ] **Step 4: Re-run the focused task-handler test and confirm it passes**
  - Run: `go test ./internal/http/handler -run TestVideoTaskHandler_List -v`
  - Expected: PASS with `limit=10` respected.

### Task 3: Replace the frontend shell with routed login and protected app pages

**Files:**
- Modify: `web/package.json`
- Modify: `web/src/main.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/types/app.ts`
- Create: `web/src/pages/LoginPage.tsx`
- Create: `web/src/pages/AppPage.tsx`
- Create: `web/src/components/auth/ProtectedRoute.tsx`
- Create: `web/src/components/auth/PublicRoute.tsx`
- Create: `web/src/components/auth/LoginForm.tsx`
- Create: `web/src/hooks/useSession.ts`
- Modify: `web/src/App.test.tsx`
- Create: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/test/setup.ts`

- [ ] **Step 1: Write the failing route-shell tests first**
  - Update `web/src/App.test.tsx` to assert `/login` renders the standalone login page and `/app` redirects or gates when no session exists.
  - Add `web/src/pages/LoginPage.test.tsx` to assert the dedicated login card renders inline, not as a dialog.

- [ ] **Step 2: Run the focused frontend tests and confirm they fail**
  - Run: `cd web && npm test -- App.test.tsx src/pages/LoginPage.test.tsx`
  - Expected: FAIL because routing, route guards, and login page do not exist yet.

- [ ] **Step 3: Implement the routed auth shell minimally**
  - Add `react-router-dom` in `web/package.json`.
  - Wrap the app with a router in `web/src/main.tsx`.
  - Replace `web/src/App.tsx` with route definitions for `/login` and `/app`.
  - Move login UI into `web/src/pages/LoginPage.tsx` plus `web/src/components/auth/LoginForm.tsx`.
  - Add `useSession` to call the new session probe endpoint using `credentials: "include"`.
  - Update `web/src/lib/api.ts` so all authenticated requests use cookies instead of a bearer token.

- [ ] **Step 4: Re-run the focused frontend tests and confirm they pass**
  - Run: `cd web && npm test -- App.test.tsx src/pages/LoginPage.test.tsx`
  - Expected: PASS for route selection and dedicated login rendering.

### Task 4: Rebuild the `/app` workspace layout around a fixed top bar, message stream, and fixed bottom chatbox

**Files:**
- Create: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Create: `web/src/components/chatbox/Chatbox.tsx`
- Create: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Create: `web/src/components/chatbox/ControlRail.tsx`
- Modify: `web/src/styles/theme.css`
- Modify: `web/src/styles/layout.css`
- Create: `web/src/pages/AppPage.test.tsx`
- Create: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing workspace-layout tests**
  - Add `web/src/pages/AppPage.test.tsx` to assert the app page renders a thin top bar, a scrollable result region, and a fixed bottom chatbox shell.
  - Add `web/src/components/chatbox/Chatbox.test.tsx` to assert `参考生成` shows 3 upload slots and `首尾帧` shows 2 upload slots plus a connector.

- [ ] **Step 2: Run the focused workspace tests and confirm they fail**
  - Run: `cd web && npm test -- src/pages/AppPage.test.tsx src/components/chatbox/Chatbox.test.tsx`
  - Expected: FAIL because the new workspace structure and mode-specific chatbox do not exist.

- [ ] **Step 3: Implement the compact official-style workspace**
  - Build `AppPage` as the workspace container.
  - Refactor `TopBar` into the thin product toolbar with model selector, parameter button, and logout action.
  - Replace the old large composer with `Chatbox`, `ModeUploadSlots`, and `ControlRail`.
  - Restyle the page to remove the oversized hero and heavy glass treatment.

- [ ] **Step 4: Re-run the focused workspace tests and confirm they pass**
  - Run: `cd web && npm test -- src/pages/AppPage.test.tsx src/components/chatbox/Chatbox.test.tsx`
  - Expected: PASS for layout shell and both chatbox modes.

### Task 5: Rebuild the result presentation as a prompt/video message stream with restore and append behavior

**Files:**
- Create: `web/src/components/results/MessageStream.tsx`
- Create: `web/src/components/results/PromptMessage.tsx`
- Create: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/hooks/useTaskPolling.ts`
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/types/app.ts`
- Modify: `web/src/App.integration.test.tsx`
- Create: `web/src/components/results/MessageStream.test.tsx`

- [ ] **Step 1: Write the failing message-stream tests**
  - Add `MessageStream.test.tsx` to assert each task renders as a prompt message followed by a result message.
  - Update `App.integration.test.tsx` to assert app bootstrap restores up to 10 tasks and submit appends a new prompt/result pair at the bottom.

- [ ] **Step 2: Run the focused message-stream tests and confirm they fail**
  - Run: `cd web && npm test -- src/components/results/MessageStream.test.tsx App.integration.test.tsx`
  - Expected: FAIL because the app still uses card-list rendering and no restore-to-stream mapping.

- [ ] **Step 3: Implement the message-stream data flow minimally**
  - Map task history into chronological prompt/result message pairs.
  - Update polling to mutate only the matching result message state.
  - Fetch `GET /api/v1/video-tasks?limit=10` on `/app` mount.
  - Append new submissions at the bottom and scroll the results pane to the latest record.

- [ ] **Step 4: Re-run the focused message-stream tests and confirm they pass**
  - Run: `cd web && npm test -- src/components/results/MessageStream.test.tsx App.integration.test.tsx`
  - Expected: PASS for restore, append, and prompt/result pairing behavior.

### Task 6: Final verification for the rebuilt product shell

**Files:**
- Verify only; no new files required unless prior tasks reveal gaps.

- [ ] **Step 1: Run all frontend tests**
  - Run: `cd web && npm test`
  - Expected: PASS with all routed-auth, chatbox, and message-stream tests green.

- [ ] **Step 2: Run the frontend production build**
  - Run: `cd web && npm run build`
  - Expected: PASS and emit updated `web/dist` assets.

- [ ] **Step 3: Run the full backend test suite**
  - Run: `go test ./... -v`
  - Expected: PASS with cookie-auth coverage included.

- [ ] **Step 4: Smoke-test the integrated server build**
  - Run: `go run ./cmd/server`
  - In a second shell run: `curl -I http://127.0.0.1:8080/login`
  - Expected: `HTTP/1.1 200 OK` and the SPA served for routed frontend paths.
