# Visual Refinement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the login input, topbar triggers, result action copy, and parameter drawer header to better match the referenced official Seedance UI.

**Architecture:** Keep the current React + PrimeReact structure and only tighten visual language in existing focused components. Drive the change through small TDD slices so each UI behavior change is locked by tests before CSS and markup updates.

**Tech Stack:** React, Vite, Vitest, Testing Library, PrimeReact, CSS

---

### Task 1: Lock the login field refinement with tests

**Files:**
- Modify: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**
Add assertions for a single-line login input shell and focused visual hook classes.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd web && npm test -- src/pages/LoginPage.test.tsx`
Expected: FAIL because the new login input hook classes do not exist yet.

- [ ] **Step 3: Write minimal implementation**
Replace the textarea with a single-line input, add the refinement hook classes, and update CSS for the light violet focus state.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd web && npm test -- src/pages/LoginPage.test.tsx`
Expected: PASS.

### Task 2: Refine the topbar trigger and parameter button

**Files:**
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**
Add assertions for the compact trigger subtitle, hover-style wrapper hooks, and the lean parameter button structure.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd web && npm test -- src/components/topbar/TopBar.test.tsx`
Expected: FAIL because the new trigger structure is not rendered yet.

- [ ] **Step 3: Write minimal implementation**
Adjust topbar markup so the model trigger matches the official compact layout, preserves `260128` as subtitle text, and makes the parameter button share the same light shell language.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd web && npm test -- src/components/topbar/TopBar.test.tsx`
Expected: PASS.

### Task 3: Tighten the result action copy and parameter drawer header

**Files:**
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing tests**
Change assertions from `重新生成` to `退出` and add drawer header hook assertions for the lean official-style header row and estimate row.

- [ ] **Step 2: Run tests to verify they fail**
Run: `cd web && npm test -- src/components/results/ResultMessage.test.tsx`
Run: `cd web && npm test -- src/components/drawer/ParameterDrawer.test.tsx`
Expected: FAIL because the copy and drawer structure have not changed yet.

- [ ] **Step 3: Write minimal implementation**
Update the result action copy, simplify the drawer header, and restyle the estimate row and control area to a smaller, more official look.

- [ ] **Step 4: Run tests to verify they pass**
Run: `cd web && npm test -- src/components/results/ResultMessage.test.tsx`
Run: `cd web && npm test -- src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS.

### Task 4: Run full verification

**Files:**
- Modify: `web/src/styles/layout.css`
- Modify: `web/src/styles/theme.css` (only if needed to neutralize PrimeReact defaults)

- [ ] **Step 1: Run the full frontend test suite**
Run: `cd web && npm test`
Expected: PASS.

- [ ] **Step 2: Run the production build**
Run: `cd web && npm run build`
Expected: PASS.
