# Seedance Polling, Player, And Pricing Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert task polling to task-level partial refresh, refine the succeeded-video player container without replacing native controls, and replace the token-only estimate copy with model-priced RMB estimate copy in both the rail and parameter drawer.

**Architecture:** Keep the current `AppPage -> useTaskPolling -> MessageStream/ResultMessage` structure, but make polling preserve object identity for untouched tasks and memoize result rows so only updated tasks rerender. Centralize model pricing in a shared estimate helper used by the control rail and drawer, then adjust the result/player shell styling and copy without changing backend API contracts.

**Tech Stack:** React 18, TypeScript, Vitest, PrimeReact, CSS in `web/src/styles/layout.css`

---

### Task 1: Partial Polling Refresh

**Files:**
- Modify: `web/src/hooks/useTaskPolling.ts`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/MessageStream.tsx`
- Test: `web/src/hooks/useTaskPolling.test.ts`
- Test: `web/src/components/results/MessageStream.test.tsx`

- [ ] **Step 1: Write the failing tests**
- [ ] **Step 2: Run `cd web && npx vitest run src/hooks/useTaskPolling.test.ts src/components/results/MessageStream.test.tsx` and verify they fail for the expected refresh behavior gaps**
- [ ] **Step 3: Implement task-level polling updates that preserve untouched task references and skip no-op updates**
- [ ] **Step 4: Memoize result rows / message sections so only changed tasks rerender during polling**
- [ ] **Step 5: Re-run `cd web && npx vitest run src/hooks/useTaskPolling.test.ts src/components/results/MessageStream.test.tsx` and verify it passes**

### Task 2: Player Container Refinement

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing tests**
- [ ] **Step 2: Run `cd web && npx vitest run src/components/results/ResultMessage.test.tsx` and verify they fail for the expected player hooks/copy**
- [ ] **Step 3: Add the refined player shell structure while keeping native `video controls`**
- [ ] **Step 4: Update CSS for a more polished media shell, top overlay rhythm, and lower information density around the player**
- [ ] **Step 5: Re-run `cd web && npx vitest run src/components/results/ResultMessage.test.tsx` and verify it passes**

### Task 3: Model Pricing Estimate Sync

**Files:**
- Modify: `web/src/lib/estimate.ts`
- Modify: `web/src/components/chatbox/ControlRail.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/pages/AppPage.tsx`
- Test: `web/src/lib/estimate.test.ts`
- Test: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Test: `web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Write the failing tests**
- [ ] **Step 2: Run `cd web && npx vitest run src/lib/estimate.test.ts src/components/drawer/ParameterDrawer.test.tsx src/pages/AppPage.test.tsx` and verify they fail for the missing pricing output**
- [ ] **Step 3: Add shared model pricing helpers for tokens and RMB estimate output**
- [ ] **Step 4: Replace `本地预估` / `非官方计费` copy with model-priced estimate copy in the rail and drawer**
- [ ] **Step 5: Re-run `cd web && npx vitest run src/lib/estimate.test.ts src/components/drawer/ParameterDrawer.test.tsx src/pages/AppPage.test.tsx` and verify it passes**

### Task 4: Full Frontend Verification

**Files:**
- Verify only: `web/src/hooks/useTaskPolling.ts`
- Verify only: `web/src/components/results/ResultMessage.tsx`
- Verify only: `web/src/lib/estimate.ts`

- [ ] **Step 1: Run `cd web && npx vitest run`**
- [ ] **Step 2: Run `cd web && npm run build`**
- [ ] **Step 3: Confirm polling no longer triggers whole-list refresh, pricing copy matches model rates, and the player still uses native controls**
