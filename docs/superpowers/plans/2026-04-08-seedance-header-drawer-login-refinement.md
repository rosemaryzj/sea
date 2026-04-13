# Seedance Header Drawer Login Refinement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把顶部模型选择、退出按钮、参数抽屉头部和登录按钮状态收口成更轻薄的官方感样式，并保证登录按钮只在 API Key 本地校验通过时可点击。

**Architecture:** 仅修改前端组件和样式，不改现有路由与会话数据流。`TopBar` 和 `ParameterDrawer` 通过结构收敛与 CSS 压薄实现视觉变化；登录按钮 gating 通过复用现有 `validateApiKey` 结果派生 `disabled` 状态实现。

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest

---

### Task 1: Simplify topbar trigger and logout affordance

**Files:**
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**

```tsx
test("renders the reduced topbar model trigger without legacy mark or meta", () => {
  expect(document.querySelector(".workspace-topbar__model-caption")).toBeFalsy();
  expect(document.querySelector(".workspace-topbar__model-meta")).toBeFalsy();
  expect(document.querySelector(".workspace-topbar__model-mark")).toBeFalsy();
  expect(document.querySelector(".workspace-topbar__logout-pill")).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
Expected: FAIL because legacy elements still exist and new logout shell does not.

- [ ] **Step 3: Write minimal implementation**

```tsx
<span className="workspace-topbar__model-copy-main">
  <span className="workspace-topbar__model-name">...</span>
</span>
<div className="workspace-topbar__logout-pill">
  <button type="button" className="workspace-topbar__logout">退出</button>
</div>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
Expected: PASS

### Task 2: Thin the parameter drawer header

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**

```tsx
test("renders a compact drawer header without the legacy divider", () => {
  expect(document.querySelector(".parameter-drawer__header-divider")).toBeFalsy();
  expect(document.querySelector(".parameter-drawer__header-title-tight")).toBeTruthy();
  expect(document.querySelector(".parameter-drawer__icon-button-thin")).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: FAIL because divider still exists and thin header hooks do not.

- [ ] **Step 3: Write minimal implementation**

```tsx
<h2 className="parameter-drawer__header-title-tight">模型参数</h2>
<Button className="parameter-drawer__icon-button-compact parameter-drawer__icon-button-thin" ... />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS

### Task 3: Gate login submit by local validation

**Files:**
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/App.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**

```tsx
test("disables login while api key is empty or malformed", async () => {
  expect(screen.getByRole("button", { name: "确认登录" })).toBeDisabled();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run src/pages/LoginPage.test.tsx src/App.test.tsx`
Expected: FAIL because the button is currently enabled when not submitting.

- [ ] **Step 3: Write minimal implementation**

```tsx
const validationError = validateApiKey(apiKey);
const canSubmit = !validationError && !submitting;
<Button disabled={!canSubmit} ... />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx vitest run src/pages/LoginPage.test.tsx src/App.test.tsx`
Expected: PASS

### Task 4: Full verification and browser visual pass

**Files:**
- No code changes expected

- [ ] **Step 1: Run `cd web && npm test`**
- [ ] **Step 2: Run `cd web && npm run build`**
- [ ] **Step 3: Launch the app locally and do a browser pass over login, topbar, model dropdown, and drawer header**
