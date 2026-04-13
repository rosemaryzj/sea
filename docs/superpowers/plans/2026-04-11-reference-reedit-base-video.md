# Reference Re-Edit Base Video Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `重新编辑` on succeeded reference-generation results restore the generated result video as the base video preview and switch the composer into edit mode.

**Architecture:** Fix the restore path in the frontend only. Keep existing replay metadata and regenerate behavior unchanged, but make the restore action detect successful reference results and override the restored operation to `edit` when a result video is available.

**Tech Stack:** React, TypeScript, Vitest, Testing Library

---

### Task 1: Lock the replay regression with failing tests

**Files:**
- Modify: `web/src/App.integration.test.tsx`
- Modify: `web/src/pages/AppPage.test.tsx` (only if a smaller unit-level assertion is useful)

- [ ] **Step 1: Add a failing integration test**
Cover the case where a succeeded reference-generation task with `result_video_url` is restored via `重新编辑` and should surface the base-video preview.

- [ ] **Step 2: Verify the test fails for the expected reason**
Run: `cd web && npm run test -- App.integration.test.tsx`
Expected: FAIL because the current restore path keeps operation as `generate` and does not rebuild `baseVideoAsset`.

### Task 2: Implement the restore-path fix

**Files:**
- Modify: `web/src/pages/AppPage.tsx`
- Test: `web/src/App.integration.test.tsx`

- [ ] **Step 1: Implement minimal restore logic change**
When the user restores a succeeded reference-generation result with a non-empty `resultVideoUrl`, convert the restore operation to `edit` and construct `baseVideoAsset` from that result URL.

- [ ] **Step 2: Preserve existing replay state**
Keep replay prompt, replay assets, params, seed origin, and regenerate behavior unchanged.

- [ ] **Step 3: Run the targeted test again**
Run: `cd web && npm run test -- App.integration.test.tsx`
Expected: PASS

### Task 3: Verify frontend regression safety

**Files:**
- Modify: none unless verification reveals an issue

- [ ] **Step 1: Run focused frontend tests**
Run: `cd web && npm run test -- App.integration.test.tsx AppPage.test.tsx Chatbox.test.tsx`
Expected: PASS

- [ ] **Step 2: Run full frontend suite if focused tests pass**
Run: `cd web && npm run test`
Expected: PASS

- [ ] **Step 3: Build frontend**
Run: `cd web && npm run build`
Expected: PASS
