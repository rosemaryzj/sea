# Seedance Right Drawer And Capability Matrix Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把模型参数抽屉改为右侧无遮罩展示，并把 `watermark`、`camera_fixed`、`web_search`、`execution_expires_after` 纳入前后端统一能力矩阵和请求映射，做到字段始终展示、按模型/模式决定可用或置灰。

**Architecture:** 后端继续作为能力与请求兜底层：`ModelCapabilityService` 暴露扩展后的模型/模式能力块，`VideoTaskHandler -> VideoTaskService -> volc.Client` 依次接收并透传 `web_search` 与 `execution_expires_after`。前端以 `modelCapabilities.ts` 为单一能力来源，`ParameterDrawer` 固定渲染完整字段组，用 capability 控制默认值、置灰态和是否进入请求 payload；`AppPage` 继续在模型/模式切换时做参数归一化。

**Tech Stack:** Go, Gin, React, TypeScript, Vitest, Vite

---

### Task 1: Add failing backend tests for the new capability and request fields

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/model_capability_service.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/video_task_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/provider/volc/client_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/model_capability_handler_test.go`

- [ ] **Step 1: Extend the capability handler test to expect the new mode-scoped fields**

```go
reference := body.Data.Models[0].Modes["reference"]
if !reference.SupportsExecutionTimeout {
	t.Fatal("supports_execution_timeout = false")
}
if len(reference.SupportedExecutionTimeouts) == 0 {
	t.Fatal("supported_execution_timeouts missing")
}
```

- [ ] **Step 2: Add a failing create-task handler test that posts `web_search` and `execution_expires_after`**

```go
"web_search": true,
"execution_expires_after": 172800,
```

and assert the service input carries those values.

- [ ] **Step 3: Add a failing provider test for `tools=[{type:web_search}]` and `execution_expires_after`**

```go
if req.Tools == nil || len(req.Tools) != 1 || req.Tools[0].Type != arkmodel.ToolTypeWebSearch {
	t.Fatalf("tools = %#v", req.Tools)
}
if req.ExecutionExpiresAfter == nil || *req.ExecutionExpiresAfter != 172800 {
	t.Fatalf("execution_expires_after = %#v", req.ExecutionExpiresAfter)
}
```

- [ ] **Step 4: Run focused backend tests to verify RED**

Run:
- `go test ./internal/http/handler -run 'ModelCapability|Create'`
- `go test ./internal/provider/volc -run CreateVideoTask`

Expected: FAIL because the capability payload and request chain do not support the new fields yet.

### Task 2: Implement backend capability matrix and provider request mapping

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/model_capability_service.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/video_task_handler.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/video_task_service.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/provider/volc/client.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/model_capability_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/video_task_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/provider/volc/client_test.go`

- [ ] **Step 1: Extend `ModeCapability` with timeout and web-search support fields**

```go
SupportsWebSearch         bool    `json:"supports_web_search"`
SupportsExecutionTimeout  bool    `json:"supports_execution_timeout"`
DefaultExecutionTimeout   int64   `json:"default_execution_timeout"`
SupportedExecutionTimeouts []int64 `json:"supported_execution_timeouts"`
```

- [ ] **Step 2: Fill the backend capability matrix with explicit values per model/mode**
- [ ] **Step 3: Extend `createVideoTaskRequest` with `web_search` and `execution_expires_after`**
- [ ] **Step 4: Extend `service.CreateVideoTaskInput` and `toProviderCreateVideoTaskInput()` with the same fields**
- [ ] **Step 5: Extend `volc.CreateVideoTaskInput` and map the values into SDK request fields**
- [ ] **Step 6: When `WebSearch` is true, set**

```go
req.Tools = []*arkmodel.ContentGenerationTool{{Type: arkmodel.ToolTypeWebSearch}}
```

- [ ] **Step 7: Re-run the focused backend tests**

Run:
- `go test ./internal/http/handler -run 'ModelCapability|Create'`
- `go test ./internal/provider/volc -run CreateVideoTask`

Expected: PASS.

### Task 3: Add failing frontend helper tests for new capability fields and payload filtering

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.test.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.test.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/app.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/api.ts`

- [ ] **Step 1: Add a failing capability test for timeout/web-search defaults**

```ts
const capability = getModeCapability("Doubao-Seedance-2.0", "reference", FALLBACK_MODEL_CAPABILITIES);
expect(capability.supportsWebSearch).toBe(true);
expect(capability.defaultExecutionTimeout).toBe(172800);
expect(capability.supportedExecutionTimeouts).toContain(259200);
```

- [ ] **Step 2: Add a failing capability test for unsupported combinations staying visible-but-unsupported later**

At helper level, assert `Doubao-Seedance-2.0-fast` reference mode does not support web search and does not support watermark if that is the decided matrix value.

- [ ] **Step 3: Add a failing payload test that expects `web_search` and `execution_expires_after` to be included only when supported**

```ts
expect(payload.web_search).toBe(true);
expect(payload.execution_expires_after).toBe(172800);
expect(unsupportedPayload).not.toHaveProperty("web_search");
```

- [ ] **Step 4: Run focused frontend helper tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/modelCapabilities.test.ts`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/taskRequest.test.ts`

Expected: FAIL because types, fallback capabilities, and request filtering are not updated yet.

### Task 4: Implement frontend types, defaults, and request mapping for the new fields

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/app.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/api.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.test.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.test.ts`

- [ ] **Step 1: Extend `GenerationParams` with `webSearch` and `timeout`**
- [ ] **Step 2: Extend API payload types with `supports_web_search`, `supports_execution_timeout`, `default_execution_timeout`, `supported_execution_timeouts`, `web_search`, and `execution_expires_after`**
- [ ] **Step 3: Extend `ModeCapability` and fallback capability data with the new fields**
- [ ] **Step 4: Update `createDefaultParamsForModelAndMode()` so timeout gets a model/mode default and unsupported toggles reset to `false`**
- [ ] **Step 5: Update `normalizeParamsForModelAndMode()` so unsupported `webSearch` is forced `false`, and unsupported timeout snaps to the default timeout**
- [ ] **Step 6: Update `buildTaskRequestPayload()` so it conditionally emits `web_search` and `execution_expires_after`**
- [ ] **Step 7: Re-run the focused frontend helper tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/modelCapabilities.test.ts`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/taskRequest.test.ts`

Expected: PASS.

### Task 5: Add failing drawer tests for right-side, no-mask, and capability-driven disabled fields

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.test.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/styles/layout.css`

- [ ] **Step 1: Change the existing drawer test to expect the right-side class and no backdrop element**

```ts
expect(document.querySelector(".parameter-drawer.parameter-drawer--right.is-open")).toBeTruthy();
expect(document.querySelector(".drawer-backdrop")).toBeFalsy();
```

- [ ] **Step 2: Add a failing drawer test for supported fields being visible with their hint text**

Assert `添加水印`、`固定镜头`、`联网搜索`、`超时时间` all render with explanatory copy.

- [ ] **Step 3: Add a failing drawer test for unsupported fields staying visible but disabled**

Render with a model/mode that does not support `联网搜索` or `固定镜头`, then assert the corresponding control has a disabled class / `disabled` attribute and the “当前模型/模式不支持” hint.

- [ ] **Step 4: Add a failing page-level test to ensure model/mode normalization keeps the new params valid on model switch**

- [ ] **Step 5: Run focused drawer/page tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/pages/AppPage.test.tsx`

Expected: FAIL because the drawer is still left-side with mask and does not render the full field matrix.

### Task 6: Implement the right-side drawer and full field matrix UI

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/styles/layout.css`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Remove the backdrop node from `ParameterDrawer` and switch to `parameter-drawer--right`**
- [ ] **Step 2: Update drawer CSS so the panel anchors on the right and does not require a mask state**
- [ ] **Step 3: Introduce a small helper inside `ParameterDrawer` to render capability-aware controls**

```tsx
const supported = capability.supportsWebSearch;
const disabled = !supported;
```

- [ ] **Step 4: Render the full output-control field set in fixed order**
- [ ] **Step 5: For unsupported fields, render disabled controls plus `当前模型/模式不支持` hint text**
- [ ] **Step 6: For timeout, render a select / segmented options sourced from `supportedExecutionTimeouts`**
- [ ] **Step 7: Keep seed editing behavior unchanged: raw while typing, trim on blur**
- [ ] **Step 8: Re-run the focused drawer/page tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/pages/AppPage.test.tsx`

Expected: PASS.

### Task 7: Run integrated verification for frontend and backend

**Files:**
- No new files expected

- [ ] **Step 1: Run the full frontend suite**

Run: `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run`
Expected: PASS.

- [ ] **Step 2: Run the frontend production build**

Run: `cd /Users/evil.zhang/Desktop/seedance/web && npm run build`
Expected: PASS.

- [ ] **Step 3: Run the full backend suite**

Run: `cd /Users/evil.zhang/Desktop/seedance && go test ./...`
Expected: PASS.

- [ ] **Step 4: Summarize residual non-blocking warnings, if any**

Document any remaining known `act(...)` warnings from the frontend tests without broadening scope into unrelated refactors.
