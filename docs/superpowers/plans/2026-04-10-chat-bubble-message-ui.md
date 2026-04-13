# Chat Bubble Message UI Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle prompt and result entries into a restrained two-sided chat bubble layout with subtle tails.

**Architecture:** Keep the existing message stream structure and media/player logic intact. Add explicit bubble-side hooks in React components, then refine `layout.css` so prompt messages render as right-side user bubbles and result messages render as left-side assistant bubbles with small integrated tails.

**Tech Stack:** React, TypeScript, PrimeReact, Vite, Vitest, CSS

---

### Task 1: Add failing tests for bubble-side hooks

**Files:**
- Modify: `web/src/components/results/ResultMessage.test.tsx`
- Modify: `web/src/components/message-stream/PromptMessage.test.tsx`

- [ ] Step 1: Write the failing tests for right/left bubble classes and tail hooks.
- [ ] Step 2: Run targeted tests to verify they fail for the expected missing classes.
- [ ] Step 3: Implement the minimal component markup changes.
- [ ] Step 4: Run targeted tests to verify they pass.

### Task 2: Implement bubble shell styling

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/components/message-stream/PromptMessage.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] Step 1: Add structural class hooks for prompt/result bubble side wrappers.
- [ ] Step 2: Add subtle CSS tails, alignment, width constraints, and restrained shadow/color changes.
- [ ] Step 3: Preserve current player/actions layout inside the new left bubble shell.
- [ ] Step 4: Refine spacing so the message stream still reads as a stable vertical conversation.

### Task 3: Verify

**Files:**
- Test: `web/src/components/message-stream/PromptMessage.test.tsx`
- Test: `web/src/components/results/ResultMessage.test.tsx`

- [ ] Step 1: Run targeted tests.
- [ ] Step 2: Run `cd web && npm run build`.
