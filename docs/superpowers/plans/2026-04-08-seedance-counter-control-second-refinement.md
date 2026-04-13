# Seedance Counter Control Second Refinement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 继续压薄参数抽屉里的生成数量加减器，让它保留可点击感，但更接近官方的轻工具控件。

**Architecture:** 只修改 `ParameterDrawer` 里的 count 控件现有 hook 和 `layout.css` 中对应的 refined counter 样式，不调整交互、边界条件或其它控件。通过更轻的 step 按钮、value 芯片和 container 视觉层级统一，降低默认组件感。

**Tech Stack:** React, Vite, PrimeReact, CSS, Vitest

---

### Task 1: Add a failing test for the next refined counter state

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Test: `web/src/components/drawer/ParameterDrawer.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
expect(document.querySelector(".counter-control__step-refined")).toBeTruthy();
expect(document.querySelector(".counter-control__step-icon-refined")).toBeTruthy();
expect(document.querySelector(".counter-control__value-refined")).toBeTruthy();
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: FAIL because the new refined counter step icon hook does not exist yet.

### Task 2: Implement thinner counter visuals

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/drawer/ParameterDrawer.test.tsx`

- [ ] **Step 1: Write the minimal implementation**

```tsx
<Button
  className="counter-control__step counter-control__step-refined"
  icon="pi pi-minus counter-control__step-icon-refined"
/>
```

- [ ] **Step 2: Update CSS for lighter container, buttons, hover, and value cell**

```css
.counter-control-refined { ... }
.counter-control__step-refined { ... }
.counter-control__step-icon-refined { ... }
.counter-control__value-refined { ... }
```

- [ ] **Step 3: Re-run the focused test**

Run: `cd web && npx vitest run src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS

### Task 3: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run the full frontend test suite**

Run: `cd web && npm test`
Expected: PASS with 0 failing tests

- [ ] **Step 2: Run the production build**

Run: `cd web && npm run build`
Expected: PASS with build output in `web/dist`
