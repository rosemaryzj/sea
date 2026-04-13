# Seedance Extend Slider Visibility Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the extend-video duration control visually obvious and clearly draggable while keeping current capability-driven default/range logic.

**Architecture:** Replace the weak inline slider presentation in the chatbox operation strip with the same native range-control language used by the parameter drawer, then tighten the surrounding labels/value badge styling so the control reads as interactive instead of static text. Keep all behavior local to the chatbox UI.

**Tech Stack:** React, Vite, CSS, Vitest

---

### Task 1: Lock the extend-slider UI contract in tests

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing test**
Add assertions that extend mode renders the refined range shell/value badge classes rather than only the old generic slider hook.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because the refined extend-slider UI hooks are missing.

- [ ] **Step 3: Keep test selectors focused**
Use explicit extend-slider classes so the test proves the UI contract without over-coupling to implementation internals.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS.

### Task 2: Rebuild the extend control presentation

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Replace the weak slider presentation**
Switch the extend control to a native range input styled like the official parameter slider.

- [ ] **Step 2: Improve visual affordance**
Add a visible track, active fill, clearer thumb, and a right-side value badge.

- [ ] **Step 3: Preserve existing behavior**
Keep capability-driven min/max/default behavior and existing callback wiring intact.

### Task 3: Verify the change

**Files:**
- Test: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Run focused test**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS.

- [ ] **Step 2: Run broader regression tests**
Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/pages/AppPage.test.tsx`
Expected: PASS.

- [ ] **Step 3: Run production build**
Run: `cd web && npm run build`
Expected: PASS.
