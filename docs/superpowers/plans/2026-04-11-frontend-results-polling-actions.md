# Frontend Results Polling And Actions Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Increase result player footprint slightly, keep timer-driven local refresh for processing tasks, and expose result-card actions inline without hover-only controls.

**Architecture:** Keep the work entirely in the React frontend. Update the polling hook so pending tasks continue scheduling targeted refreshes, simplify the result card action layout so controls are always rendered, and tune the result player shell dimensions/styles without changing task/card data flow.

**Tech Stack:** React, TypeScript, Vite, PrimeReact, Vitest, Testing Library

---

### Task 1: Lock current polling and action behavior with tests

**Files:**
- Modify: `web/src/hooks/useTaskPolling.test.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`

- [ ] **Step 1: Write failing polling tests**
Add a test proving a `processing` task keeps scheduling `getVideoTask` refreshes on a timer and stops after the task becomes `succeeded`.

- [ ] **Step 2: Run polling test to verify it fails**
Run: `cd web && npm run test -- useTaskPolling.test.tsx`
Expected: FAIL because the current behavior does not cover the desired local refresh assertions.

- [ ] **Step 3: Write failing action-layout tests**
Add a test proving `下载` / `收藏` / `重新编辑` / `延长视频` / `删除` / `重新生成` render inline without requiring a hover trigger, and that persisted tasks omit `收藏`.

- [ ] **Step 4: Run action test to verify it fails**
Run: `cd web && npm run test -- ResultMessage.test.tsx`
Expected: FAIL because the current DOM still renders hover-trigger scaffolding.

- [ ] **Step 5: Commit**
```bash
git add web/src/hooks/useTaskPolling.test.tsx web/src/components/results/ResultMessage.test.tsx
# commit after implementation, not yet
```

### Task 2: Implement timer-based local refresh for pending tasks

**Files:**
- Modify: `web/src/hooks/useTaskPolling.ts`
- Modify: `web/src/pages/AppPage.tsx` (only if the hook enablement/inputs are suppressing polling)
- Test: `web/src/hooks/useTaskPolling.test.tsx`

- [ ] **Step 1: Make the minimal polling change**
Ensure pending tasks (`submitted` / `processing`) always keep a per-task timeout scheduler active while they remain pending, and only update the affected task when data changes.

- [ ] **Step 2: Run the targeted polling test**
Run: `cd web && npm run test -- useTaskPolling.test.tsx`
Expected: PASS

- [ ] **Step 3: Refactor only if needed**
Keep scheduler cleanup and retry behavior small and deterministic.

- [ ] **Step 4: Commit**
```bash
git add web/src/hooks/useTaskPolling.ts web/src/pages/AppPage.tsx web/src/hooks/useTaskPolling.test.tsx
# commit after implementation, not yet
```

### Task 3: Flatten result-card actions and enlarge player shell

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultVideoPlayer.tsx`
- Modify: `web/src/styles/layout.css`
- Test: `web/src/components/results/ResultMessage.test.tsx`
- Test: `web/src/components/results/ResultVideoPlayer.test.tsx`

- [ ] **Step 1: Make the action DOM match the desired layout**
Remove hover-trigger-only action scaffolding and render the action buttons directly in the footer row.

- [ ] **Step 2: Adjust player shell sizing**
Increase the visible player footprint modestly while preserving `object-fit: contain`, usable controls, and compact card layout.

- [ ] **Step 3: Add or update player/UI tests if needed**
Validate the player still renders and the result card exposes the expected buttons.

- [ ] **Step 4: Run targeted component tests**
Run: `cd web && npm run test -- ResultMessage.test.tsx ResultVideoPlayer.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add web/src/components/results/ResultMessage.tsx web/src/components/results/ResultVideoPlayer.tsx web/src/styles/layout.css web/src/components/results/ResultMessage.test.tsx web/src/components/results/ResultVideoPlayer.test.tsx
# commit after implementation, not yet
```

### Task 4: Verify and prepare deployment

**Files:**
- Modify: none unless verification reveals an issue

- [ ] **Step 1: Run frontend test suite**
Run: `cd web && npm run test`
Expected: PASS

- [ ] **Step 2: Build frontend bundle**
Run: `cd web && npm run build`
Expected: PASS and updated `web/dist`

- [ ] **Step 3: Deploy updated release to production**
Build release package, upload to `115.190.239.73`, switch `/opt/seedance/current`, restart `seedance`, and verify `http://115.190.239.73:8080/` responds.

- [ ] **Step 4: Commit**
```bash
# Repo is currently not a git repository; skip commit unless repo control changes.
```
