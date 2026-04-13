# Seedance Mode-Scoped Capability Matrix Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 Seedance 能力源升级为“按模型 + 生成方式”配置，并让前端上传、参数抽屉、默认值和请求过滤全部只读取当前模型 / 当前模式的能力块。

**Architecture:** 后端保持一个模型一条记录，但在每个模型下新增 `modes.reference` 和 `modes.frame` 两个模式级能力块；前端 capability helper 重构为按模型 / 模式读取能力，并在切模型或切模式时直接整包重置到对应默认参数。参数抽屉、上传区和请求构造不再读取单层模型能力，而是统一读取当前模式能力。

**Tech Stack:** Go, Gin, React, TypeScript, Vitest

---

### Task 1: Add failing backend tests for mode-scoped capability payload

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/model_capability_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/router/router_test.go`
- Reference: `/Users/evil.zhang/Desktop/seedance/internal/service/model_capability_service.go`

- [ ] **Step 1: Write the failing handler test**

```go
if _, ok := body.Data.Models[0].Modes["reference"]; !ok {
	t.Fatal("reference mode missing")
}
if body.Data.Models[0].Modes["frame"].MaxCount != 1 {
	t.Fatalf("frame max_count = %d", body.Data.Models[0].Modes["frame"].MaxCount)
}
```

- [ ] **Step 2: Run the focused handler test to verify RED**

Run: `go test ./internal/http/handler -run ModelCapability`
Expected: FAIL because the response still uses flat capability fields.

- [ ] **Step 3: Keep the router coverage focused on the unchanged route contract**

Run: `go test ./internal/router -run Capabilities`
Expected: PASS or stay green while the payload contract is being upgraded.

### Task 2: Implement backend mode-scoped capability source

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/model_capability_service.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/model_capability_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/router/router_test.go`

- [ ] **Step 1: Replace flat capability structs with model-level metadata plus a mode map**

```go
type ModeCapability struct {
	DefaultResolution string         `json:"default_resolution"`
	SupportedDurations []int64       `json:"supported_durations"`
	MaxCount          int            `json:"max_count"`
	AssetLimits       map[string]int `json:"asset_limits"`
}

type ModelCapability struct {
	Value string                    `json:"value"`
	Modes map[string]ModeCapability `json:"modes"`
}
```

- [ ] **Step 2: Hardcode the current model / mode capability matrix in one backend source**
- [ ] **Step 3: Re-run the focused backend tests**

Run:
- `go test ./internal/http/handler -run ModelCapability`
- `go test ./internal/router -run Capabilities`

Expected: PASS

### Task 3: Add failing frontend helper tests for mode-scoped capability lookup

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.test.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.test.ts`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.ts`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.ts`

- [ ] **Step 1: Write the failing capability helper test**

```ts
expect(getModeCapability("Doubao-Seedance-2.0", "reference").supportedDurations).toEqual([4, 5, 8]);
expect(getModeCapability("Doubao-Seedance-2.0", "frame").maxCount).toBe(1);
expect(createDefaultParamsForModelAndMode("Doubao-Seedance-2.0-fast", "frame").mode).toBe("frame");
```

- [ ] **Step 2: Write the failing request filter test**

```ts
expect(payload).not.toHaveProperty("image_urls");
expect(payload).toHaveProperty("first_frame_url");
expect(payload).not.toHaveProperty("camera_fixed");
```

- [ ] **Step 3: Run the focused frontend helper tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/modelCapabilities.test.ts`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/taskRequest.test.ts`

Expected: FAIL because helpers still use flat model capability data.

### Task 4: Implement frontend mode-scoped capability helpers

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/api.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/modelCapabilities.test.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.test.ts`

- [ ] **Step 1: Extend API types to represent `modes.reference` and `modes.frame`**
- [ ] **Step 2: Replace single-layer capability helpers with model / mode lookup helpers**
- [ ] **Step 3: Add `createDefaultParamsForModelAndMode()` and normalize against the active mode**
- [ ] **Step 4: Make request payload filtering depend on active mode capability**
- [ ] **Step 5: Re-run the focused frontend helper tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/modelCapabilities.test.ts`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/lib/taskRequest.test.ts`

Expected: PASS

### Task 5: Add failing UI tests for mode-scoped reset and upload behavior

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/App.integration.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.test.tsx`

- [ ] **Step 1: Write the failing page test for model / mode reset**

```tsx
await user.click(screen.getByRole("button", { name: "首尾帧" }));
expect(screen.getByText("16:9 · 720p · 5秒 · 1条")).toBeInTheDocument();
```

- [ ] **Step 2: Write the failing chatbox / drawer tests for mode-scoped slot and option rendering**

```tsx
expect(screen.queryByText("音频")).not.toBeInTheDocument();
expect(screen.queryByLabelText("固定镜头")).not.toBeInTheDocument();
expect(screen.getByText("首帧")).toBeInTheDocument();
```

- [ ] **Step 3: Run the focused UI tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/chatbox/Chatbox.test.tsx`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/pages/AppPage.test.tsx src/App.integration.test.tsx`

Expected: FAIL because the UI still renders single-layer capabilities and preserves old defaults.

### Task 6: Implement UI wiring for current mode capability

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/App.integration.test.tsx`

- [ ] **Step 1: Derive the active mode capability in `AppPage`**
- [ ] **Step 2: Reset params to target defaults when model or mode changes**
- [ ] **Step 3: Pass current mode asset limits into upload slot rendering and validation**
- [ ] **Step 4: Restrict drawer options and output control toggles to active mode capability**
- [ ] **Step 5: Re-run the focused UI tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/chatbox/Chatbox.test.tsx`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/pages/AppPage.test.tsx src/App.integration.test.tsx`

Expected: PASS

### Task 7: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run the full backend suite**

Run: `cd /Users/evil.zhang/Desktop/seedance && go test ./...`
Expected: PASS

- [ ] **Step 2: Run the full frontend suite**

Run: `cd /Users/evil.zhang/Desktop/seedance/web && npm test`
Expected: PASS

- [ ] **Step 3: Run the frontend production build**

Run: `cd /Users/evil.zhang/Desktop/seedance/web && npm run build`
Expected: PASS
