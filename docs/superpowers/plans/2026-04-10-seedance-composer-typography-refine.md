# Seedance Composer Typography Refine Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify the composer typography scale and increase the input area height so long prompts remain elegant and readable.

**Architecture:** Keep the change local to the chat composer shell by tightening the shared CSS tokens that drive placeholder, helper, chips, and prompt text, then adjust the textarea/frame spacing in the existing chatbox layout. Verification stays in focused React tests plus a production build.

**Tech Stack:** React, Vite, PrimeReact, Vitest, CSS

---

### Task 1: Lock the visual contract in tests

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Write failing tests**
Add assertions that the composer root keeps the unified type class and that the prompt textarea keeps the refined roomy modifier used for the taller editor.

- [ ] **Step 2: Run tests to verify they fail**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/pages/AppPage.test.tsx`
Expected: FAIL because the current contract does not yet assert the refined sizing/typography hooks.

- [ ] **Step 3: Implement the minimal test-facing UI hooks**
Use existing chatbox class names or add one focused modifier if needed so the tests can target the refined composer state without coupling to brittle DOM structure.

- [ ] **Step 4: Run tests to verify they pass**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/pages/AppPage.test.tsx`
Expected: PASS.

### Task 2: Refine the type scale and input sizing

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Adjust shared type tokens**
Tune the three composer typography variables so placeholder, helper, pills, and正文 stay visually consistent.

- [ ] **Step 2: Increase base editor height**
Raise the textarea minimum height and frame/body spacing for both reference and frame modes so longer prompts feel less cramped.

- [ ] **Step 3: Keep the style restrained**
Use one refined text color family and consistent line-height/letter-spacing rather than piecemeal font-size overrides.

- [ ] **Step 4: Verify no condensed-state regressions**
Keep the condensed variant functional, but subordinate it to the normal roomy composer state.

### Task 3: Verify the result

**Files:**
- Modify: `web/src/styles/layout.css`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`
- Test: `web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Run focused tests**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/pages/AppPage.test.tsx`
Expected: PASS.

- [ ] **Step 2: Run production build**
Run: `cd web && npm run build`
Expected: Vite build succeeds with no new warnings from this change.
