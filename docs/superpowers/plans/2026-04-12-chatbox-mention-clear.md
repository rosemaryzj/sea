# Chatbox Mention Trigger + Clear-All Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an official-style `@` asset-reference trigger and a localized `全部清空 / Clear all` action to the composer without resetting the selected mode or generation parameters.

**Architecture:** Keep the mention popup logic in `Chatbox.tsx`, extend `ControlRail.tsx` to render the new actions, and keep composer-state reset logic in `AppPage.tsx`. Reuse the existing mention-candidate flow and local i18n dictionary so the new behavior stays narrow, testable, and consistent with the current component boundaries.

**Tech Stack:** React, TypeScript, Vite, Vitest, Testing Library, existing lightweight i18n provider.

---

## File Map

- Modify: `web/src/components/chatbox/Chatbox.tsx`
  - Compute mention-trigger visibility from insertable candidates.
  - Pass new action props into `ControlRail`.
  - Close mention panel when clear-all is triggered from the rail.
- Modify: `web/src/components/chatbox/ControlRail.tsx`
  - Render `@` trigger only when visible.
  - Render localized `全部清空 / Clear all` action.
- Modify: `web/src/pages/AppPage.tsx`
  - Implement composer-only clear-all handler.
  - Preserve mode and generation params.
- Modify: `web/src/i18n/messages.ts`
  - Add zh/en strings for the new actions.
- Test: `web/src/components/chatbox/Chatbox.test.tsx`
  - Cover `@` visibility/open behavior and locale copy.
- Test: `web/src/pages/AppPage.test.tsx`
  - Cover clear-all state reset and parameter preservation.

### Task 1: Add localized rail actions and mention trigger wiring

**Files:**
- Modify: `web/src/i18n/messages.ts`
- Modify: `web/src/components/chatbox/ControlRail.tsx`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Test: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write the failing tests**
- Add a test that renders `Chatbox` with no mention candidates and expects the `@` trigger to be absent.
- Add a test that renders `Chatbox` with an unmentioned uploaded asset and expects the `@` trigger to be visible.
- Add a test that clicks the `@` trigger and expects the existing mention panel to open.
- Add a test that sets locale to `en` and expects the rail action copy to show `Clear all`.

- [ ] **Step 2: Run the focused chatbox tests to verify failure**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because the rail does not yet expose the `@` trigger or `Clear all` action.

- [ ] **Step 3: Write the minimal implementation**
- Add new i18n keys in `web/src/i18n/messages.ts`:
  - `chatbox.rail.mention`
  - `chatbox.rail.clearAll`
- Extend `ControlRail` props with:
  - `showMentionTrigger: boolean`
  - `onMentionTrigger: () => void`
  - `showClearAll: boolean`
  - `onClearAll: () => void`
- Render the `@` button only when `showMentionTrigger` is true.
- Render the localized clear-all button on the right side of the rail.
- In `Chatbox.tsx`, derive trigger visibility from `mentionCandidates.length > 0`.
- In `Chatbox.tsx`, derive clear-all visibility from prompt/assets/base video/non-generate operation/open mention panel state.
- In `Chatbox.tsx`, forward `openMentionPanel` and a new local clear wrapper into `ControlRail`.
- The local clear wrapper should close the mention panel before delegating to the parent clear handler.

- [ ] **Step 4: Run the focused chatbox tests to verify pass**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS.

### Task 2: Implement composer-only clear-all behavior in AppPage

**Files:**
- Modify: `web/src/pages/AppPage.tsx`
- Test: `web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Write the failing tests**
- Add a test that creates composer state with:
  - prompt text
  - uploaded assets
  - mentioned asset ids
  - edit or extend operation
  - base video asset
- Trigger `全部清空 / Clear all` and assert:
  - prompt is empty
  - uploaded assets are gone
  - mention chips disappear
  - operation returns to `generate`
  - base video state is cleared
- Add a regression assertion that selected mode and generation parameter summary remain unchanged.

- [ ] **Step 2: Run the focused app-page tests to verify failure**

Run: `cd web && npm run test -- src/pages/AppPage.test.tsx`
Expected: FAIL because no clear-all action exists and composer reset behavior is missing.

- [ ] **Step 3: Write the minimal implementation**
- Add `handleClearComposer()` in `web/src/pages/AppPage.tsx`.
- Reset only composer-scoped state:
  - `promptBody`
  - `uploadedAssets`
  - `mentionedAssetIDs`
  - `composerOperation` => `generate`
  - `baseVideoAsset` => `null`
- Do not mutate:
  - `params`
  - `selectedModel`
  - `taskFilters`
  - `mode`
- Pass the new callback into `Chatbox`.

- [ ] **Step 4: Run the focused app-page tests to verify pass**

Run: `cd web && npm run test -- src/pages/AppPage.test.tsx`
Expected: PASS.

### Task 3: Final verification

**Files:**
- No new files beyond prior tasks.

- [ ] **Step 1: Run targeted verification**

Run:
- `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx src/pages/AppPage.test.tsx`
Expected: PASS.

- [ ] **Step 2: Run full frontend verification**

Run:
- `cd web && npm run test`
- `cd web && npm run build`
Expected: PASS.

- [ ] **Step 3: Deploy verified frontend to production**
- Create a new release directory under `/opt/seedance/releases/` on `115.190.239.73`.
- Copy the current production `seedance-server` and `config.yaml` into the new release.
- Sync the rebuilt `web/dist` into the new release.
- Repoint `/opt/seedance/current` to the new release.
- Restart `seedance` via systemd.

- [ ] **Step 4: Smoke-check production**

Run on or against production:
- `systemctl is-active seedance`
- `curl -I http://115.190.239.73:8080/`
Expected:
- service is `active`
- HTTP returns `200 OK`

## Notes

- This repo is not using a live git workflow in the current environment, so commit steps are intentionally omitted.
- Keep the implementation narrow: no redesign of the mention panel or upload strip in this task.
