# Seedance Embedded Upload And Result Note Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Embed the reference/frame upload slots into the chat input container to reduce vertical height, and move the playback stability note out of the video overlay so it no longer collides with the native progress bar.

**Architecture:** Keep the existing chatbox and result-message component boundaries. Recompose the chatbox DOM so upload slots live inside the editor surface above the helper/input stack, and shift the result-note semantics from media overlay footer into the preview metadata row below the video while preserving the existing status and persist logic.

**Tech Stack:** React 18, TypeScript, PrimeReact, Vitest, CSS in `web/src/styles/layout.css`

---

### Task 1: Recompose Chatbox Upload Layout

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx` and verify the new assertions fail for the expected missing layout hooks**
- [ ] **Step 3: Move the upload slot container into the editor/input composition and add minimal layout hooks for the embedded treatment**
- [ ] **Step 4: Update CSS to remove the standalone upload row treatment and tighten the editor spacing around embedded slots**
- [ ] **Step 5: Re-run `cd web && npx vitest run src/components/chatbox/Chatbox.test.tsx` and verify it passes**

### Task 2: Move Playback Stability Note Out Of Video Overlay

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run `cd web && npx vitest run src/components/results/ResultMessage.test.tsx` and verify the new assertions fail for the expected missing metadata placement hooks**
- [ ] **Step 3: Remove the overlay footer note from the media layer and render the same meaning in the preview metadata section below the player**
- [ ] **Step 4: Update CSS so the overlay no longer reserves bottom space and the new note sits cleanly with preview chip/token without competing with the native controls**
- [ ] **Step 5: Re-run `cd web && npx vitest run src/components/results/ResultMessage.test.tsx` and verify it passes**

### Task 3: Full Frontend Verification

**Files:**
- Verify only: `web/src/components/chatbox/Chatbox.test.tsx`
- Verify only: `web/src/components/results/ResultMessage.test.tsx`
- Verify only: `web/src/styles/layout.css`

- [ ] **Step 1: Run `cd web && npx vitest run`**
- [ ] **Step 2: Run `cd web && npm run build`**
- [ ] **Step 3: Confirm there are no regressions in upload entry points, result actions, or token/persist messaging**
