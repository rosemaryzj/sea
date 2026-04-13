# Seedance Video Actions Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为历史结果补齐转存/删除能力，并同步完成本轮登录页、顶部栏、参数抽屉的细节精修。

**Architecture:** 前端在现有结果卡片上新增动作按钮并调用新接口；后端在 `video task service` 中增加转存和删除能力，复用现有 repo/provider/tos client 结构。持久化状态由数据库记录保存，前端只消费统一任务模型。

**Tech Stack:** React, Vite, PrimeReact, Gin, Go, MySQL, TOS SDK, Vitest, Go testing

---

### Task 1: Extend backend task model and repository

**Files:**
- Modify: `internal/model/task.go`
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/storage/mysql/video_task_repo.go`
- Modify: `internal/storage/mysql/video_task_repo_test.go`
- Create: `migrations/003_add_video_persistence_fields.sql`

- [ ] **Step 1: Write the failing repository tests**
- [ ] **Step 2: Run `go test ./internal/storage/mysql -run VideoTaskRepo` and verify the new cases fail**
- [ ] **Step 3: Add persistence fields and repo methods for update/delete**
- [ ] **Step 4: Re-run `go test ./internal/storage/mysql -run VideoTaskRepo` and verify green**

### Task 2: Add TOS persist/delete service behavior

**Files:**
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/service/video_task_service_test.go`
- Modify: `internal/storage/tos/client.go`
- Modify: `internal/storage/tos/client_test.go`

- [ ] **Step 1: Write failing service tests for persist success, persist idempotent, delete success, delete blocked on TOS failure**
- [ ] **Step 2: Run `go test ./internal/service -run VideoTaskService` and verify the new cases fail**
- [ ] **Step 3: Implement minimal persist/delete logic and TOS helpers**
- [ ] **Step 4: Re-run `go test ./internal/service -run VideoTaskService` and verify green**

### Task 3: Expose backend APIs

**Files:**
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`
- Modify: `cmd/server/main.go`

- [ ] **Step 1: Write failing handler/router tests for `POST /api/v1/video-tasks/:id/persist` and `DELETE /api/v1/video-tasks/:id`**
- [ ] **Step 2: Run `go test ./internal/http/handler ./internal/router` and verify the new cases fail**
- [ ] **Step 3: Implement the endpoints and wire service dependencies**
- [ ] **Step 4: Re-run `go test ./internal/http/handler ./internal/router` and verify green**

### Task 4: Add frontend result actions

**Files:**
- Modify: `web/src/types/api.ts`
- Modify: `web/src/types/app.ts`
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/components/results/MessageStream.test.tsx`

- [ ] **Step 1: Write failing tests for `转存` / `删除` button rendering and state transitions**
- [ ] **Step 2: Run `cd web && npm test -- ResultMessage MessageStream` and verify the new cases fail**
- [ ] **Step 3: Implement API calls and optimistic/local state updates**
- [ ] **Step 4: Re-run `cd web && npm test -- ResultMessage MessageStream` and verify green**

### Task 5: Polish login/topbar/drawer details

**Files:**
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing UI tests for `退出` 文案、登录页背景/输入框 class、抽屉数量控件 compact 结构**
- [ ] **Step 2: Run `cd web && npm test -- LoginPage TopBar ParameterDrawer` and verify the new cases fail**
- [ ] **Step 3: Implement minimal markup/style changes**
- [ ] **Step 4: Re-run `cd web && npm test -- LoginPage TopBar ParameterDrawer` and verify green**

### Task 6: Final verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run `go test ./...`**
- [ ] **Step 2: Run `cd web && npm test`**
- [ ] **Step 3: Run `cd web && npm run build`**
- [ ] **Step 4: Manually verify the login page and result-card actions if the local server is available**
