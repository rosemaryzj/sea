# Seedance Frontend Visual Refresh Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the existing Seedance frontend into a cleaner, more premium interface with restrained frosted-glass styling and an official-like workbench layout.

**Architecture:** Keep the current SPA state/data flow intact and focus changes on component structure and CSS. The main adjustments are a more refined shell, a lower/wider composer, a better isolated login modal, and a media-first result presentation.

**Tech Stack:** React 18, TypeScript, Vite, PrimeReact, custom CSS, Vitest, React Testing Library.

---

## File Map

- Modify: `web/src/App.tsx`
- Modify: `web/src/components/auth/LoginDialog.tsx`
- Modify: `web/src/components/composer/UploadStrip.tsx`
- Modify: `web/src/components/composer/PromptComposer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/results/ResultCard.tsx`
- Modify: `web/src/components/results/ResultCardSkeleton.tsx`
- Modify: `web/src/components/results/ResultList.tsx`
- Modify: `web/src/styles/theme.css`
- Modify: `web/src/styles/layout.css`
- Modify: `web/src/App.test.tsx`
- Modify: `web/src/App.integration.test.tsx`

### Task 1: Lock the refined shell structure with tests
- [ ] **Step 1: Write a failing shell test** asserting the page exposes a `glass-topbar`, a `workbench-shell`, and a `result-flow` container.
- [ ] **Step 2: Run** `cd web && npm test -- App.test.tsx` and confirm it fails.
- [ ] **Step 3: Implement minimal structural hooks** in `web/src/App.tsx` and related components.
- [ ] **Step 4: Run** `cd web && npm test -- App.test.tsx` and confirm it passes.

### Task 2: Redesign the login modal and composer surface
- [ ] **Step 1: Write a failing integration assertion** that the login modal renders as an isolated premium card and the composer uses a dedicated editor panel class.
- [ ] **Step 2: Run** `cd web && npm test -- App.integration.test.tsx` and confirm it fails.
- [ ] **Step 3: Implement the modal/workbench visual structure and CSS refresh** across `LoginDialog.tsx`, `UploadStrip.tsx`, `PromptComposer.tsx`, `theme.css`, and `layout.css`.
- [ ] **Step 4: Run** `cd web && npm test -- App.integration.test.tsx` and confirm it passes.

### Task 3: Redesign result cards toward an official-like gallery feel
- [ ] **Step 1: Write a failing result-list test** asserting finished cards expose a gallery card shell and footer action region.
- [ ] **Step 2: Run** `cd web && npm test -- ResultList.test.tsx` and confirm it fails.
- [ ] **Step 3: Implement the refined finished/skeleton card layout and CSS polish** in result components and shared styles.
- [ ] **Step 4: Run** `cd web && npm test -- ResultList.test.tsx` and confirm it passes.

### Task 4: Verify the full frontend after the visual pass
- [ ] **Step 1: Run** `cd web && npm test`.
- [ ] **Step 2: Run** `cd web && npm run build`.
- [ ] **Step 3: If both pass, keep the built assets ready for Gin static serving verification.
