# Return Last Frame And Tail Reuse Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose the `return_last_frame` control in the parameter drawer, keep `camera_fixed` capability-gated, and let users reuse a generated tail frame as the next task's first frame.

**Architecture:** Reuse the existing capability-driven parameter drawer and task replay pipeline instead of introducing new API shapes. Add one explicit result-card action that converts the returned `last_frame_url` into a history-backed `first_frame` composer asset, so normal “重新编辑/重新生成” behavior stays unchanged.

**Tech Stack:** React, Vite, PrimeReact, Vitest, existing Go/Gin API contract

---

### Task 1: Expose `return_last_frame` in the drawer

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`

- [ ] **Step 1: Write the failing test**
- [ ] **Step 2: Run `npm run test -- src/components/drawer/ParameterDrawer.test.tsx` and confirm the new assertion fails**
- [ ] **Step 3: Render the toggle only when `supportsReturnLastFrame` is true, using the existing toggle row styling**
- [ ] **Step 4: Re-run the drawer test and confirm it passes**

### Task 2: Add explicit tail-frame reuse from a succeeded result

**Files:**
- Modify: `web/src/types/app.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/App.integration.test.tsx`

- [ ] **Step 1: Write failing tests for the new result action and app-level composer update**
- [ ] **Step 2: Run the targeted Vitest files and confirm the failures are for the missing action/behavior**
- [ ] **Step 3: Add `lastFrameUrl` to mapped task state and wire a `复用尾帧` action that resets the composer into frame mode with the returned tail frame loaded as `首帧1`**
- [ ] **Step 4: Re-run the targeted tests and confirm they pass**

### Task 3: Verify capability-gated camera behavior remains intact

**Files:**
- Modify: `web/src/pages/AppPage.test.tsx` (only if assertions need updates)
- Modify: `web/src/lib/taskRequest.test.ts` (only if assertions need updates)

- [ ] **Step 1: Run the affected request/replay tests to ensure `camera_fixed` remains hidden/omitted when capability is false**
- [ ] **Step 2: Adjust tests only if the new drawer/result behavior changes surrounding expectations**
- [ ] **Step 3: Re-run the same tests and confirm they pass**

### Task 4: Final verification

**Files:**
- No production code expected

- [ ] **Step 1: Run `cd web && npm run test -- src/components/drawer/ParameterDrawer.test.tsx src/components/results/ResultMessage.test.tsx src/App.integration.test.tsx src/pages/AppPage.test.tsx src/lib/taskRequest.test.ts`**
- [ ] **Step 2: Run `cd web && npm run build`**
- [ ] **Step 3: Report the exact user-visible behavior: where the toggle appears, when camera-fixed stays hidden, and what `复用尾帧` does**
