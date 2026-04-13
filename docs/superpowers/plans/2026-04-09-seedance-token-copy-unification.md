# Seedance Token Copy Unification Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove stale placeholder token copy from compose-side UI and unify frontend token/pricing wording so only result cards expose task-level token consumption.

**Architecture:** Keep the existing data model intact. Compose-side components display model unit pricing only, while result cards remain the single canonical surface for task-level token usage. Prompt-stream metadata is simplified to request descriptors only.

**Tech Stack:** React, TypeScript, Vite, Vitest

---

### Task 1: Lock the expected copy behavior with failing tests

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/App.integration.test.tsx`

- [ ] Add/adjust a failing composer-level assertion so compose-side UI shows model pricing copy instead of raw token-count placeholder text.
- [ ] Add/adjust a failing prompt/result assertion so prompt bubbles no longer render token usage metadata.
- [ ] Add/adjust a failing result-card assertion so token consumption is hidden when both actual and estimated values are absent.
- [ ] Run only the affected frontend tests and verify they fail for the old copy behavior.

### Task 2: Implement the minimal copy unification

**Files:**
- Modify: `web/src/components/composer/PromptComposer.tsx`
- Modify: `web/src/components/results/PromptMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Reference: `web/src/components/chatbox/ControlRail.tsx`

- [ ] Update the composer footer to stop rendering raw token-count placeholder copy.
- [ ] Remove token usage metadata from the prompt bubble.
- [ ] Tighten result-card token rendering so the token block only appears when task token data exists.
- [ ] Keep control-rail pricing copy unchanged as the compose-side pricing reference.

### Task 3: Verify regressions

**Files:**
- Verify: `web/src/components/chatbox/Chatbox.test.tsx`
- Verify: `web/src/components/results/ResultMessage.test.tsx`
- Verify: `web/src/App.integration.test.tsx`

- [ ] Re-run the targeted frontend tests and verify they pass.
- [ ] Build the frontend bundle with `cd web && npm run build`.
- [ ] Run one browser-level verification against `http://127.0.0.1:8080` to confirm the compose area no longer shows stale `120 Tokens`-style copy.
