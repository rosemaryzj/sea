# Seedance Backend Capability Source Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 Seedance 模型能力配置集中到后端接口，并让前端优先消费后端能力表、失败时回退到本地兜底配置。

**Architecture:** 后端新增只读 capability provider 和 `GET /api/v1/models/capabilities` handler，由 router 暴露统一能力源；前端在 `AppPage` 初始化时拉取能力表，成功时驱动模型下拉、默认参数和参数纠偏，失败时继续使用现有本地 fallback helper。现有请求过滤逻辑保留，但改为读取运行时 capability 数据，避免继续暴露不支持的参数。

**Tech Stack:** Go, Gin, React, Vite, TypeScript, Vitest

---

### Task 1: Add failing backend tests for the capability endpoint

**Files:**
- Create: `internal/http/handler/model_capability_handler_test.go`
- Modify: `internal/router/router_test.go`
- Reference: `internal/http/handler/video_task_handler.go`
- Reference: `internal/model/api.go`

- [ ] **Step 1: Write the failing handler test**

```go
resp := httptest.NewRecorder()
router := gin.New()
router.GET("/api/v1/models/capabilities", NewModelCapabilityHandler(fakeProvider).List)

router.ServeHTTP(resp, httptest.NewRequest(http.MethodGet, "/api/v1/models/capabilities", nil))

if resp.Code != http.StatusOK {
    t.Fatalf("status = %d", resp.Code)
}
```

- [ ] **Step 2: Write the failing router registration test**

```go
req := httptest.NewRequest(http.MethodGet, "/api/v1/models/capabilities", nil)
resp := httptest.NewRecorder()
r.ServeHTTP(resp, req)
if resp.Code != http.StatusOK {
    t.Fatalf("status = %d", resp.Code)
}
```

- [ ] **Step 3: Run the focused backend tests to verify RED**

Run:
- `go test ./internal/http/handler -run ModelCapability`
- `go test ./internal/router -run Capabilities`

Expected: FAIL because the capability handler, provider contract, and route do not exist yet.

### Task 2: Implement the backend capability source and route

**Files:**
- Create: `internal/service/model_capability_service.go`
- Create: `internal/http/handler/model_capability_handler.go`
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`
- Test: `internal/http/handler/model_capability_handler_test.go`

- [ ] **Step 1: Define capability response structs and a provider interface in a focused service file**
- [ ] **Step 2: Hardcode the current supported model matrix in one backend source of truth**
- [ ] **Step 3: Add a Gin handler that returns `model.Response{Code: 0, Message: "ok"}` with `models` data**
- [ ] **Step 4: Register `GET /api/v1/models/capabilities` on the unprotected `/api/v1` group**
- [ ] **Step 5: Re-run the focused backend tests to verify GREEN**

Run:
- `go test ./internal/http/handler -run ModelCapability`
- `go test ./internal/router -run Capabilities`

Expected: PASS

### Task 3: Add failing frontend tests for backend-driven capabilities and fallback

**Files:**
- Modify: `web/src/pages/AppPage.test.tsx`
- Modify: `web/src/App.integration.test.tsx`
- Reference: `web/src/lib/modelCapabilities.ts`
- Reference: `web/src/lib/api.ts`

- [ ] **Step 1: Write the failing test for capability fetch success**

```tsx
expect(fetchMock).toHaveBeenCalledWith(
  "/api/v1/models/capabilities",
  expect.objectContaining({ method: "GET", credentials: "include" })
);
expect(screen.getByText("Doubao-Seedance-2.0-fast")).toBeInTheDocument();
```

- [ ] **Step 2: Write the failing test for capability fetch fallback**

```tsx
fetchMock.mockRejectedValueOnce(new Error("offline"))
expect(screen.getByRole("button", { name: /Logout/i })).toBeInTheDocument();
expect(screen.getByText("开始新的生成")).toBeInTheDocument();
```

- [ ] **Step 3: Run the focused frontend tests to verify RED**

Run:
- `cd web && npx vitest run src/pages/AppPage.test.tsx`
- `cd web && npx vitest run src/App.integration.test.tsx`

Expected: FAIL because the frontend does not request `/models/capabilities` and cannot switch to server-driven model metadata yet.

### Task 4: Implement frontend capability fetch and runtime normalization

**Files:**
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/lib/modelCapabilities.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Test: `web/src/pages/AppPage.test.tsx`
- Test: `web/src/App.integration.test.tsx`

- [ ] **Step 1: Add API types and a `getModelCapabilities()` client helper**
- [ ] **Step 2: Extend capability helpers so they can build a runtime map from backend payload while preserving the existing local fallback**
- [ ] **Step 3: Load capability data on app init, bind `TopBar` and `ParameterDrawer` to runtime model options, and normalize selected params when capability data arrives or model changes**
- [ ] **Step 4: Keep request payload filtering on the current runtime capability data, but fall back to the local static map if the capability request fails**
- [ ] **Step 5: Re-run the focused frontend tests to verify GREEN**

Run:
- `cd web && npx vitest run src/pages/AppPage.test.tsx`
- `cd web && npx vitest run src/App.integration.test.tsx`

Expected: PASS

### Task 5: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run the backend test suite**

Run: `go test ./...`
Expected: PASS

- [ ] **Step 2: Run the frontend test suite**

Run: `cd web && npm test`
Expected: PASS

- [ ] **Step 3: Run the frontend production build**

Run: `cd web && npm run build`
Expected: PASS with output in `web/dist`
