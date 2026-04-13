# Seedance Auth UI Polish Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tighten the header and model chooser UI, remove non-essential login and drawer copy, and reject invalid API keys through real server-backed login validation.

**Architecture:** Keep the existing login/session flow and page routing intact. Refine the topbar, login page, and parameter drawer markup/CSS in place, while making login success depend on the backend `/api/v1/auth/login` response instead of permissive local format checks alone.

**Tech Stack:** React, Vite, PrimeReact, Vitest, Testing Library, existing backend auth API.

---

## File Map

- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/App.test.tsx`
- Modify: `web/src/lib/session.ts`
- Modify: `web/src/hooks/useSession.tsx`
- Modify: `web/src/lib/api.ts` (only if needed for auth error shaping)
- Modify: `web/src/styles/layout.css`

### Task 1: Lock the login path to real auth success

**Files:**
- Modify: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/App.test.tsx`
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/lib/session.ts`
- Modify: `web/src/hooks/useSession.tsx`

- [ ] **Step 1: Write the failing tests**

Add tests that prove:
```tsx
// invalid-looking key still shows format error
// backend login failure keeps user on /login and shows error
// login page only renders the minimal login shell
```

- [ ] **Step 2: Run targeted login tests to verify failure**

Run: `cd web && npm test -- src/pages/LoginPage.test.tsx src/App.test.tsx`
Expected: FAIL because the old copy is still present and the current validator is too permissive.

- [ ] **Step 3: Implement minimal auth validation tightening**

Direction:
```ts
// lib/session.ts
// use a stricter UUID-like API key pattern for local precheck
const API_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
```

Behavior:
- still trim input locally
- reject obvious malformed strings before request
- trust `/api/v1/auth/login` as the final gate
- keep user on login page when backend rejects key

- [ ] **Step 4: Run targeted login tests again**

Run: `cd web && npm test -- src/pages/LoginPage.test.tsx src/App.test.tsx`
Expected: PASS.

### Task 2: Remove non-essential login copy

**Files:**
- Modify: `web/src/components/auth/LoginForm.tsx`
- Modify: `web/src/pages/LoginPage.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing login UI assertions**

Assert that removed copy is absent:
```tsx
expect(screen.queryByText("服务端代理请求")).not.toBeInTheDocument();
expect(screen.queryByText("隐藏客户端标识")).not.toBeInTheDocument();
```

- [ ] **Step 2: Run login UI test to verify failure**

Run: `cd web && npm test -- src/pages/LoginPage.test.tsx`
Expected: FAIL because the old tips/copy still render.

- [ ] **Step 3: Implement the minimal login card**

Keep only:
- title
- API key label/input
- error line
- submit button

- [ ] **Step 4: Run login UI test again**

Run: `cd web && npm test -- src/pages/LoginPage.test.tsx`
Expected: PASS.

### Task 3: Remove non-essential drawer copy

**Files:**
- Modify: `web/src/components/drawer/ParameterDrawer.tsx`
- Modify: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing drawer test**

Assert that the drawer still contains controls but not the hero-note/group explanatory paragraphs.

- [ ] **Step 2: Run drawer test to verify failure**

Run: `cd web && npm test -- src/components/drawer/ParameterDrawer.test.tsx`
Expected: FAIL because the extra copy is still rendered.

- [ ] **Step 3: Implement the tighter drawer**

Remove or reduce:
- `parameter-drawer__hero-note`
- section descriptive paragraphs that do not change behavior

Keep:
- current config summary
- token estimate
- all actual controls

- [ ] **Step 4: Run drawer test again**

Run: `cd web && npm test -- src/components/drawer/ParameterDrawer.test.tsx`
Expected: PASS.

### Task 4: Refine the header and model dropdown

**Files:**
- Modify: `web/src/components/topbar/TopBar.tsx`
- Modify: `web/src/components/topbar/TopBar.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing topbar test**

Add assertions for the refined shells/hooks and remove any assumptions about oversized title styling.

- [ ] **Step 2: Run topbar test to verify failure**

Run: `cd web && npm test -- src/components/topbar/TopBar.test.tsx`
Expected: FAIL because the refined shells/visual hooks do not exist yet.

- [ ] **Step 3: Implement the refined header**

Direction:
- reduce topbar/control heights slightly again
- make model trigger typography smaller and sharper
- simplify dropdown head spacing
- make model list items slimmer and more uniform
- keep logout subtle

- [ ] **Step 4: Run topbar test again**

Run: `cd web && npm test -- src/components/topbar/TopBar.test.tsx`
Expected: PASS.

### Task 5: Full verification

**Files:**
- No new source files

- [ ] **Step 1: Run focused tests**

Run:
```bash
cd web && npm test -- src/pages/LoginPage.test.tsx src/App.test.tsx src/components/drawer/ParameterDrawer.test.tsx src/components/topbar/TopBar.test.tsx
```
Expected: PASS.

- [ ] **Step 2: Run full frontend suite**

Run: `cd web && npm test`
Expected: PASS.

- [ ] **Step 3: Run production build**

Run: `cd web && npm run build`
Expected: PASS.
