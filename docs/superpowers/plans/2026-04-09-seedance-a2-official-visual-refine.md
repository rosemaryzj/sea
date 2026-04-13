# Seedance A2 Official Visual Refine Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the current Seedance workspace UI toward the official visual language by tightening the topbar, chatbox, and result cards without changing behavior.

**Architecture:** Keep the current React component tree and task flows intact, but retune the outer shell structure and CSS token system so the topbar, chatbox, and result cards share one compact visual language. Favor CSS-led refinement plus small JSX hook changes over behavioral restructuring.

**Tech Stack:** React, TypeScript, PrimeReact, Vitest, Vite

---

## File Structure

### Primary files to modify
- `web/src/components/topbar/TopBar.tsx` — keep behavior, add/refine lightweight structural hooks for thinner official-style controls and panels.
- `web/src/components/chatbox/Chatbox.tsx` — keep submit/upload logic, adjust shell structure hooks so uploads, prompt body, and control rail can be visually compressed.
- `web/src/components/results/ResultMessage.tsx` — keep replay/favorite/delete semantics, refine preview/action shell structure and metadata grouping hooks.
- `web/src/styles/layout.css` — apply the shared A2 visual token pass across topbar, chatbox, and result card surfaces.

### Likely test files to modify
- `web/src/components/topbar/TopBar.test.tsx`
- `web/src/components/chatbox/Chatbox.test.tsx`
- `web/src/components/results/ResultMessage.test.tsx`

### Notes
- No backend files should change in this round.
- No git steps are included because this workspace is not operating as a git repository.

---

### Task 1: Refine topbar shell and dropdown surfaces

**Files:**
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing topbar tests for the new official-shell hooks**

Add DOM assertions for:
- a thinner topbar shell class on the main header
- a lighter model trigger shell class
- a quieter dropdown panel/item class family shared by the history/date panels
- a thinner logout action shell class

Suggested assertions:

```ts
expect(document.querySelector(".workspace-topbar--a2")).toBeTruthy();
expect(document.querySelector(".workspace-topbar__model-trigger--a2")).toBeTruthy();
expect(document.querySelector(".workspace-topbar__filter-panel--a2")).toBeTruthy();
expect(document.querySelector(".workspace-topbar__logout--a2")).toBeTruthy();
```

- [ ] **Step 2: Run the topbar test file to verify the new assertions fail**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
Expected: FAIL because the new A2 hook classes are not present yet.

- [ ] **Step 3: Add minimal JSX hooks for the A2 topbar shell**

Update `TopBar.tsx` only enough to expose the classes needed for styling:
- add `workspace-topbar--a2` to the header
- add `workspace-topbar__model-trigger--a2` to the model trigger
- add `workspace-topbar__filter-panel--a2` to history/date dropdown panels
- add `workspace-topbar__logout--a2` to the logout button
- add any minimal item/trigger hook classes needed by CSS, without changing behavior

- [ ] **Step 4: Apply the A2 topbar CSS pass**

In `web/src/styles/layout.css`, update only topbar-related selectors so that:
- control heights are closer together
- text remains 12px dominant
- borders and shadows are lower contrast
- dropdown panels and items feel flatter and thinner
- hover states are subtle and short-travel

Avoid changing event handling, ARIA attributes, or state classes.

- [ ] **Step 5: Run the topbar test file again**

Run: `cd web && npx vitest run src/components/topbar/TopBar.test.tsx`
Expected: PASS.

---

### Task 2: Compress the chatbox into a lower-profile composer

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing chatbox tests for the refined shell hooks**

Add assertions for:
- a compact A2 chatbox shell class
- a flatter input frame class
- a lower-profile rail class
- an embedded upload strip class that confirms the compressed structure remains present

Suggested assertions:

```ts
expect(document.querySelector(".chatbox-shell--a2")).toBeTruthy();
expect(document.querySelector(".chatbox-shell__input-frame--a2")).toBeTruthy();
expect(document.querySelector(".chatbox-rail--a2")).toBeTruthy();
expect(document.querySelector(".chatbox-shell__upload-shell--a2")).toBeTruthy();
```

- [ ] **Step 2: Run the chatbox test file to verify the new assertions fail**

Run: `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because the new A2 classes do not exist yet.

- [ ] **Step 3: Add minimal JSX hooks for the A2 chatbox shell**

Update `Chatbox.tsx` only enough to expose stable styling hooks:
- `chatbox-shell--a2`
- `chatbox-shell__upload-shell--a2`
- `chatbox-shell__input-frame--a2`
- `chatbox-rail--a2` on the control rail wrapper or its host path if needed

Do not change prompt parsing, submit behavior, IME handling, upload logic, or mention management.

- [ ] **Step 4: Apply the A2 chatbox CSS pass**

In `web/src/styles/layout.css`, compress and quiet the composer by:
- reducing shell padding and outer frame weight
- lowering textarea frame height and visual thickness
- reducing upload slot/chip padding and empty vertical space
- making the control rail feel lighter than the prompt area

Keep the current interaction order and hit targets intact.

- [ ] **Step 5: Run the chatbox test file again**

Run: `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx`
Expected: PASS.

---

### Task 3: Tighten result cards, player shell, and action rail

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing result-card tests for the refined A2 hooks**

Add assertions for:
- an A2 result card shell class
- a lighter preview shell class
- a refined action rail class
- a denser metadata grouping class

Suggested assertions:

```ts
expect(document.querySelector(".result-message--a2")).toBeTruthy();
expect(document.querySelector(".result-message__player-shell--a2")).toBeTruthy();
expect(document.querySelector(".result-message__actions-panel--a2")).toBeTruthy();
expect(document.querySelector(".result-message__compact-metadata--a2")).toBeTruthy();
```

- [ ] **Step 2: Run the result-message test file to verify the new assertions fail**

Run: `cd web && npx vitest run src/components/results/ResultMessage.test.tsx`
Expected: FAIL because the A2 classes are not present yet.

- [ ] **Step 3: Add minimal JSX hooks for the A2 result shell**

Update `ResultMessage.tsx` with styling hooks only:
- `result-message--a2`
- `result-message__player-shell--a2`
- `result-message__actions-panel--a2`
- `result-message__compact-metadata--a2`

Preserve all existing button actions, pending-state behavior, and failure handling.

- [ ] **Step 4: Apply the A2 result-card CSS pass**

In `web/src/styles/layout.css`, make result cards denser and calmer by:
- reducing outer padding and border pressure
- shrinking preview shell framing
- tightening metadata spacing and action spacing
- aligning action typography and quiet-state styling with the topbar/chatbox system

Do not change video controls, refresh/favorite/delete/replay semantics, or pending-state indicators.

- [ ] **Step 5: Run the result-message test file again**

Run: `cd web && npx vitest run src/components/results/ResultMessage.test.tsx`
Expected: PASS.

---

### Task 4: Run integrated frontend verification

**Files:**
- Verify only; no new files expected

- [ ] **Step 1: Run the full frontend test suite**

Run: `cd web && npx vitest run`
Expected: PASS.

- [ ] **Step 2: Run the production build**

Run: `cd web && npm run build`
Expected: PASS.

- [ ] **Step 3: Summarize any residual non-blocking warnings**

Document any remaining known warnings, such as existing non-blocking `act(...)` warnings from PrimeReact integration tests, without broadening scope into unrelated refactors.
