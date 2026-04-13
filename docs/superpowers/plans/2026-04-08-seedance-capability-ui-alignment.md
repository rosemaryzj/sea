# Seedance Capability And UI Alignment Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把前端参数面板收敛到当前官方支持的能力集合，并同步完成 Logout、登录框、提示词输入区的本轮 UI 调整。

**Architecture:** 新增一层前端静态 capability 配置，集中管理模型默认值、支持分辨率、支持比例和可用开关；`AppPage` 在切换模型和构造请求时统一使用这层配置，`ParameterDrawer` 只渲染当前模型允许的选项。UI 改动集中在 `TopBar`、`LoginForm`、`Chatbox` 和 `layout.css`，不改任务轮询和历史逻辑。

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest

---

### Task 1: Add failing tests for capability-driven behavior

**Files:**
- Create: `web/src/lib/modelCapabilities.test.ts`
- Create: `web/src/lib/taskRequest.test.ts`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing tests**

```tsx
expect(getModelCapability("Doubao-Seedance-2.0").resolutions).toEqual(["480p", "720p"]);
expect(normalizeParamsForModel("Doubao-Seedance-2.0-fast", params).ratio).toBe("adaptive");
expect(buildTaskRequestPayload(...)).not.toHaveProperty("watermark");
expect(screen.getByRole("button", { name: /logout/i })).toBeInTheDocument();
expect(document.querySelector(".chatbox-shell__input-stage-collapsible")).toBeTruthy();
```

- [ ] **Step 2: Run tests to verify they fail**

Run:
- `cd web && npx vitest run src/lib/modelCapabilities.test.ts`
- `cd web && npx vitest run src/lib/taskRequest.test.ts`
- `cd web && npx vitest run src/components/topbar/TopBar.test.tsx src/components/chatbox/Chatbox.test.tsx src/components/drawer/ParameterDrawer.test.tsx`

Expected: FAIL because the capability layer, request filtering, logout copy, and collapsible input hooks do not exist yet.

### Task 2: Implement capability map and request filtering

**Files:**
- Create: `web/src/lib/modelCapabilities.ts`
- Create: `web/src/lib/taskRequest.ts`
- Modify: `web/src/types/app.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/lib/estimate.ts`

- [ ] **Step 1: Write the minimal capability config**
- [ ] **Step 2: Add helpers to normalize params on model switch and expose supported options**
- [ ] **Step 3: Move request body construction into a testable helper that only sends supported fields**
- [ ] **Step 4: Re-run the focused capability and request tests**

Run:
- `cd web && npx vitest run src/lib/modelCapabilities.test.ts`
- `cd web && npx vitest run src/lib/taskRequest.test.ts`

Expected: PASS

### Task 3: Implement parameter drawer and local-estimate copy changes

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`

- [ ] **Step 1: Render ratio and resolution options from capability data**
- [ ] **Step 2: Replace “费用预估” with local-estimate copy and helper note**
- [ ] **Step 3: Re-run the drawer-focused test**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS

### Task 4: Implement Logout, login sizing, and collapsible prompt input

**Files:**
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Update the topbar action to a red `Logout` icon-text button**
- [ ] **Step 2: Increase login card and input dimensions**
- [ ] **Step 3: Add collapsed / hover / focus expansion hooks to the chatbox input shell**
- [ ] **Step 4: Re-run the focused UI tests**

Run:
- `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
- `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx`

Expected: PASS

### Task 5: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run the full frontend test suite**

Run: `cd web && npm test`
Expected: PASS with 0 failing tests

- [ ] **Step 2: Run the production build**

Run: `cd web && npm run build`
Expected: PASS with output in `web/dist`
