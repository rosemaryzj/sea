# Composer Official Alignment Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the frontend composer so reference mode and first/last-frame mode match the official Seedance upload + asset-strip + bottom-toolbar structure without changing backend behavior.

**Architecture:** Keep the current business logic and callback flow intact, but refactor the composer DOM into three visual layers owned by `Chatbox`: upload area, uploaded asset strip, and a compact toolbar. `ModeUploadSlots` remains responsible for upload affordances, `ControlRail` becomes a flatter toolbar, and `layout.css` carries the new official-like visual system.

**Tech Stack:** React, TypeScript, Vite, Vitest, PrimeIcons, CSS

---

### Task 1: Lock the target structure in tests

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing test**

Add assertions that the composer renders:
- a dedicated upload region,
- a dedicated asset strip region,
- a compact toolbar region,
- different upload layouts for `reference` and `frame`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because the new structural hooks do not exist yet.

- [ ] **Step 3: Write minimal implementation**

Add the new structural class names and DOM wrappers in `Chatbox.tsx` only as needed to satisfy the test.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

If git is available:
`git add web/src/components/chatbox/Chatbox.test.tsx web/src/components/chatbox/Chatbox.tsx && git commit -m "test: lock composer official alignment structure"`

### Task 2: Rebuild the upload area layout

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing test**

Add assertions that:
- reference mode shows one unified upload entry in the upload region;
- frame mode shows two equal-sized frame upload cards;
- switching modes changes upload layout, not just input sizing.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL on the new layout assertions.

- [ ] **Step 3: Write minimal implementation**

Refactor upload wrappers in `Chatbox.tsx` and `ModeUploadSlots.tsx`, then add the corresponding CSS for official-like upload cards.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

If git is available:
`git add web/src/components/chatbox/Chatbox.tsx web/src/components/chatbox/ModeUploadSlots.tsx web/src/styles/layout.css web/src/components/chatbox/Chatbox.test.tsx && git commit -m "feat: align composer upload area with official layout"`

### Task 3: Introduce a dedicated compact uploaded-asset strip

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing test**

Add assertions that uploaded assets render in a compact strip with thumbnail-based items below the upload area.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because the asset strip does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Render a distinct asset-strip region and restyle existing asset cards into a tighter horizontal strip.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

If git is available:
`git add web/src/components/chatbox/Chatbox.tsx web/src/components/chatbox/ModeUploadSlots.tsx web/src/styles/layout.css web/src/components/chatbox/Chatbox.test.tsx && git commit -m "feat: add compact uploaded asset strip"`

### Task 4: Refactor the bottom toolbar to match the official control rhythm

**Files:**
- Modify: `web/src/components/chatbox/ControlRail.tsx`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing test**

Add assertions for:
- compact mode trigger,
- compact summary pill,
- audio pill,
- mention button,
- clear-all button,
- price text,
- send button sharing a single toolbar row.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL on the new toolbar hooks.

- [ ] **Step 3: Write minimal implementation**

Flatten `ControlRail.tsx` into a single compact toolbar and add the official-like icon/spacing treatment in CSS.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

If git is available:
`git add web/src/components/chatbox/ControlRail.tsx web/src/components/chatbox/Chatbox.tsx web/src/styles/layout.css web/src/components/chatbox/Chatbox.test.tsx && git commit -m "feat: align composer toolbar with official layout"`

### Task 5: Verify full composer behavior after the visual refactor

**Files:**
- Test: `web/src/components/chatbox/Chatbox.test.tsx`
- Test: `web/src/components/chatbox/editor/PromptEditor.test.tsx`
- Test: `web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Run focused component tests**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/components/chatbox/editor/PromptEditor.test.tsx src/pages/AppPage.test.tsx`
Expected: PASS

- [ ] **Step 2: Run full frontend build**

Run: `cd web && npm run build`
Expected: build succeeds

- [ ] **Step 3: If any regression appears, fix the smallest failing area**

Modify only the component or CSS needed to restore the tested behavior.

- [ ] **Step 4: Re-run verification**

Run:
- `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/components/chatbox/editor/PromptEditor.test.tsx src/pages/AppPage.test.tsx`
- `cd web && npm run build`
Expected: all pass

- [ ] **Step 5: Commit**

If git is available:
`git add web/src/components/chatbox web/src/styles/layout.css web/src/pages/AppPage.test.tsx && git commit -m "feat: finalize official composer alignment"`
