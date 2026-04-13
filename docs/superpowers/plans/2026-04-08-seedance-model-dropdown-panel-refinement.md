# Seedance Model Dropdown Panel Refinement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把模型下拉面板压成更接近官方的轻薄列表感，同时保留当前模型选择行为不变。

**Architecture:** 只修改 `TopBar` 下拉面板相关结构 hook 和 CSS，不改状态管理与事件流。通过新增更明确的轻量 class，将面板容器、item、badge、check 的视觉层级整体压薄。

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest

---

### Task 1: Refine dropdown panel structure hooks

**Files:**
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**

```tsx
test("renders the refined dropdown panel with compact item hooks", async () => {
  expect(document.querySelector(".workspace-model-panel__shell-light")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-compact")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-badge-light")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-check-light")).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
Expected: FAIL because the new lightweight hooks do not exist yet.

- [ ] **Step 3: Write minimal implementation**

```tsx
<div className="workspace-model-panel workspace-model-panel__shell-light">
  <button className="workspace-model-panel__item workspace-model-panel__item-compact">
    <span className="workspace-model-panel__item-badge workspace-model-panel__item-badge-light" />
    <i className="pi pi-check workspace-model-panel__item-check workspace-model-panel__item-check-light" />
  </button>
</div>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
Expected: PASS

### Task 2: Apply compact visual styling

**Files:**
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the minimal CSS for panel, item, badge, rail, and check**
- [ ] **Step 2: Re-run `cd web && npx vitest run src/components/topbar/TopBar.test.tsx` and verify green**

### Task 3: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run `cd web && npm test`**
- [ ] **Step 2: Run `cd web && npm run build`**
