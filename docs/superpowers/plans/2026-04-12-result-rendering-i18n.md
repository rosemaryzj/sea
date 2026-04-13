# Result Rendering + I18n Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the missing `渲染` status tag to result cards and introduce a first-pass zh/en frontend i18n layer for core UI, result metadata/status text, and generic frontend notices.

**Architecture:** Keep the change frontend-only. Add a lightweight app-level i18n provider with a typed message dictionary and a `t()` helper, persist language in `localStorage`, then wire existing UI text through the dictionary incrementally. Reuse the existing `serviceTier`/`service_tier` data path and expose it in result metadata alongside the other compact tags.

**Tech Stack:** React, TypeScript, Vite, existing Vitest + Testing Library test suite.

---

### Task 1: Add the missing rendering tag to result metadata

**Files:**
- Modify: `web/src/components/results/ResultMessage.tsx`
- Test: `web/src/components/results/ResultMessage.test.tsx`

- [ ] **Step 1: Write the failing test**
- Add a result-card test that renders a task with `parameters.serviceTier = true` and expects the rendering tag to appear.

- [ ] **Step 2: Run test to verify it fails**
Run: `cd web && npm run test -- src/components/results/ResultMessage.test.tsx`
Expected: FAIL because `渲染 开` / translated equivalent is not rendered.

- [ ] **Step 3: Write minimal implementation**
- Extend `compactMetadata` construction to include `serviceTier` when present.
- Route the text through the new i18n helper once Task 2 lands.

- [ ] **Step 4: Run test to verify it passes**
Run: `cd web && npm run test -- src/components/results/ResultMessage.test.tsx`
Expected: PASS.

### Task 2: Introduce a minimal zh/en i18n layer

**Files:**
- Create: `web/src/i18n/messages.ts`
- Create: `web/src/i18n/provider.tsx`
- Modify: `web/src/main.tsx`
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/components/results/MessageStream.tsx`
- Modify: `web/src/components/results/PromptMessage.tsx`
- Modify: `web/src/components/results/ResultMessage.tsx`
- Modify: `web/src/lib/errorCopy.ts`
- Tests: `web/src/components/topbar/TopBar.test.tsx`, `web/src/components/drawer/ParameterDrawer.test.tsx`, `web/src/components/results/ResultMessage.test.tsx`, `web/src/pages/AppPage.test.tsx`

- [ ] **Step 1: Write the failing tests**
- Add focused tests for:
  - language toggle persistence / switching visible UI copy
  - result metadata/status text changing with locale
  - generic notice copy lookup staying in the selected language

- [ ] **Step 2: Run tests to verify they fail**
Run the narrow test files one by one.
Expected: FAIL because no provider/dictionary exists yet.

- [ ] **Step 3: Write minimal implementation**
- Add `I18nProvider`, `useI18n()`, `setLocale()`, and `t()`.
- Persist locale in `localStorage`.
- Add a light topbar locale switch.
- Convert core strings in the approved scope from hardcoded copy to dictionary keys.

- [ ] **Step 4: Run tests to verify they pass**
Run the touched test files.
Expected: PASS.

### Task 3: Verification

**Files:**
- No new files required beyond Task 1/2 changes.

- [ ] **Step 1: Run targeted tests**
Run:
- `cd web && npm run test -- src/components/results/ResultMessage.test.tsx`
- `cd web && npm run test -- src/components/topbar/TopBar.test.tsx`
- `cd web && npm run test -- src/components/drawer/ParameterDrawer.test.tsx`
- `cd web && npm run test -- src/pages/AppPage.test.tsx`

- [ ] **Step 2: Run production build**
Run: `cd web && npm run build`
Expected: PASS.

- [ ] **Step 3: Deploy after verification**
- Rebuild frontend assets and deploy using the existing release workflow.
- Verify `systemctl is-active seedance` and `curl -I http://115.190.239.73:8080/`.
