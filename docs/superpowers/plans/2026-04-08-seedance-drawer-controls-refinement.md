# Seedance Drawer Controls Refinement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把参数抽屉中的开关和数量加减器压成更接近官方的轻薄控件，同时保持当前参数交互逻辑不变。

**Architecture:** 只修改 `ParameterDrawer` 的轻量结构 hook 和 `layout.css` 中控件样式，不改参数状态、按钮行为和文案。通过给 toggle 和 counter 添加更明确的 refined class，定向压缩这两类控件的视觉存在感。

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest

---

### Task 1: Add refined hooks for drawer controls

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**

```tsx
test("renders refined drawer toggles and counter controls", () => {
  expect(document.querySelector('.toggle-pill-refined')).toBeTruthy();
  expect(document.querySelector('.counter-control-refined')).toBeTruthy();
  expect(document.querySelector('.counter-control__step-refined')).toBeTruthy();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: FAIL because the refined hooks do not exist yet.

- [ ] **Step 3: Write minimal implementation**

```tsx
<div className="counter-control counter-control-compact counter-control-refined">
  <Button className="counter-control__step counter-control__step-refined" ... />
</div>
<button className="toggle-pill toggle-pill-compact toggle-pill-refined" ... />
```

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS

### Task 2: Apply refined compact styling

**Files:**
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Implement the minimal refined CSS for toggle and counter controls**
- [ ] **Step 2: Re-run `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx` and verify green**

### Task 3: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run `cd web && npm test`**
- [ ] **Step 2: Run `cd web && npm run build`**
