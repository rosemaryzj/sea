# Seedance Typography Hierarchy Refinement Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tighten the login page and result-card typography hierarchy so the UI reads as one refined product surface rather than a collection of mismatched components.

**Architecture:** Keep the current React structure and data flow intact. Concentrate changes in shared CSS typography tokens and a few component class adjustments so the refinement is isolated, reversible, and low-risk.

**Tech Stack:** React 18, TypeScript, PrimeReact, Vite, Vitest, CSS

---

### Task 1: Record the current typography touchpoints

**Files:**
- Inspect: `web/src/components/auth/LoginForm.tsx`
- Inspect: `web/src/components/results/PromptMessage.tsx`
- Inspect: `web/src/components/results/ResultMessage.tsx`
- Inspect: `web/src/styles/layout.css`

- [ ] **Step 1: Locate the login/result typography classes**

Run: `rg -n "login-page__|prompt-message__|result-message__" web/src/components web/src/styles/layout.css`
Expected: See the classes that control title/body/tag/action text.

- [ ] **Step 2: Identify duplicated or conflicting type rules**

Look for multiple font-size/font-weight/letter-spacing rules that target the same semantic level.

- [ ] **Step 3: Write down the target semantic layers**

Use three levels only:
- Title / key status
- Body / main copy
- Secondary / metadata / actions

### Task 2: Refine login-page type styling

**Files:**
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/pages/LoginPage.test.tsx`

- [ ] **Step 1: Write or update a focused login-page assertion if needed**

Check whether the test already covers the login form structure. Add a light assertion only if new semantic classes are introduced.

- [ ] **Step 2: Adjust the login title and supporting copy classes**

Keep the current structure, but ensure the title remains the only serif/editorial-feeling element.

- [ ] **Step 3: Unify label / input / error / button text rhythm in CSS**

Implement a stable product-UI scale so the title is distinct, while the rest of the form feels calm and consistent.

- [ ] **Step 4: Run login-page tests**

Run: `cd web && npm run test -- src/pages/LoginPage.test.tsx`
Expected: PASS

### Task 3: Refine prompt-message and result-message hierarchy

**Files:**
- Modify: `web/src/components/results/PromptMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/results/PromptMessage.test.tsx`
- Test: `web/src/components/results/ResultMessage.test.tsx`
- Test: `web/src/components/results/ResultList.test.tsx`

- [ ] **Step 1: Add or update narrow tests only if class hooks change**

Prefer preserving DOM shape; only touch tests if semantic classes or visible copy wrappers move.

- [ ] **Step 2: Rebalance result title, metadata, prompt body, and token rows**

Make `视频结果` and key status the top layer, prompt copy the second layer, and metadata/actions the third layer.

- [ ] **Step 3: Normalize action text styling**

Ensure `下载` / `收藏` / `重新编辑` / `重新生成` / `删除` / `操作` all inherit one secondary-text system.

- [ ] **Step 4: Tone down metadata chip emphasis**

Reduce visual weight through font size, opacity, spacing, and border contrast instead of changing structure.

- [ ] **Step 5: Run focused result tests**

Run: `cd web && npm run test -- src/components/results/PromptMessage.test.tsx src/components/results/ResultMessage.test.tsx src/components/results/ResultList.test.tsx`
Expected: PASS

### Task 4: Verify the full frontend build

**Files:**
- Verify: `web/src/styles/layout.css`
- Verify: `web/src/components/auth/LoginForm.tsx`
- Verify: `web/src/components/results/PromptMessage.tsx`
- Verify: `web/src/components/results/ResultMessage.tsx`

- [ ] **Step 1: Run production build**

Run: `cd web && npm run build`
Expected: Vite build succeeds with exit code 0.

- [ ] **Step 2: Sanity-check the impacted areas visually**

Confirm:
- login title is the only editorial accent
- result title/body/secondary info read in a stable hierarchy
- action text no longer feels disconnected from the rest of the card

- [ ] **Step 3: Prepare deployment only after verification passes**

If the user asks to deploy, rebuild the release package and publish the frontend as usual.
