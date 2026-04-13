# Seedance Frontend Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a React + Vite + PrimeReact single-page Seedance frontend, serve the built assets from Gin, and connect it to the existing session-based backend APIs.

**Architecture:** The frontend lives under `web/` as a standalone Vite app and is compiled into static assets that Gin serves in production. The UI is a single-page composition of a fixed top bar, centered composer card, right-side parameter drawer, and a vertical result flow, with all backend communication centralized in a small API client layer that uses the in-memory session token.

**Tech Stack:** React 18, TypeScript, Vite, PrimeReact, PrimeIcons, React Testing Library, Vitest, Gin static file serving.

---

## File Map

- Create: `web/package.json`
- Create: `web/tsconfig.json`
- Create: `web/tsconfig.node.json`
- Create: `web/vite.config.ts`
- Create: `web/index.html`
- Create: `web/src/main.tsx`
- Create: `web/src/App.tsx`
- Create: `web/src/styles/reset.css`
- Create: `web/src/styles/theme.css`
- Create: `web/src/styles/layout.css`
- Create: `web/src/lib/api.ts`
- Create: `web/src/lib/session.ts`
- Create: `web/src/types/api.ts`
- Create: `web/src/hooks/useTaskPolling.ts`
- Create: `web/src/components/topbar/TopBar.tsx`
- Create: `web/src/components/auth/LoginDialog.tsx`
- Create: `web/src/components/composer/UploadStrip.tsx`
- Create: `web/src/components/composer/PromptComposer.tsx`
- Create: `web/src/components/drawer/ParameterDrawer.tsx`
- Create: `web/src/components/results/ResultList.tsx`
- Create: `web/src/components/results/ResultCardSkeleton.tsx`
- Create: `web/src/components/results/ResultCard.tsx`
- Create: `web/src/test/setup.ts`
- Create: `web/src/components/auth/LoginDialog.test.tsx`
- Create: `web/src/components/composer/PromptComposer.test.tsx`
- Create: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Create: `web/src/components/results/ResultList.test.tsx`
- Modify: `cmd/server/main.go`

## Implementation Notes

- This workspace is not a git repository, so plan steps that normally end with commits should stop at verification.
- Keep the first version intentionally narrow:
  - one page
  - no router
  - no template/material/avatar sections
  - no browser-side API-key persistence
- Use PrimeReact for primitives, but override its default look with custom CSS to stay close to the approved wireframe.

### Task 1: Scaffold the Vite app and test harness

**Files:**
- Create: `web/package.json`
- Create: `web/tsconfig.json`
- Create: `web/tsconfig.node.json`
- Create: `web/vite.config.ts`
- Create: `web/index.html`
- Create: `web/src/main.tsx`
- Create: `web/src/App.tsx`
- Create: `web/src/test/setup.ts`

- [ ] **Step 1: Write the failing app smoke test**

Create `web/src/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders top level product heading", () => {
  render(<App />);
  expect(screen.getByText("体验视频生成，让创意摇动")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the frontend test to verify it fails**

Run:

```bash
cd web && npm test -- App.test.tsx
```

Expected: FAIL because the Vite app and test tooling do not exist yet.

- [ ] **Step 3: Create the minimal app and toolchain**

Requirements:
- set up `vite`, `react`, `react-dom`, `typescript`
- add `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`
- add `primereact`, `primeicons`
- define scripts:
  - `dev`
  - `build`
  - `preview`
  - `test`

Minimal `App.tsx` for now:

```tsx
export default function App() {
  return <div>体验视频生成，让创意摇动</div>;
}
```

- [ ] **Step 4: Run the frontend smoke test again**

Run:

```bash
cd web && npm test -- App.test.tsx
```

Expected: PASS.

### Task 2: Build the application shell and global styling

**Files:**
- Modify: `web/src/App.tsx`
- Create: `web/src/styles/reset.css`
- Create: `web/src/styles/theme.css`
- Create: `web/src/styles/layout.css`
- Create: `web/src/components/topbar/TopBar.tsx`

- [ ] **Step 1: Write the failing shell test**

Add `web/src/components/topbar/TopBar.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import App from "../../App";

test("renders model selector, parameter trigger, and login button", () => {
  render(<App />);
  expect(screen.getByText(/Doubao-Seedance/i)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "模型参数" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "登录" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the shell test to verify it fails**

Run:

```bash
cd web && npm test -- TopBar.test.tsx
```

Expected: FAIL because the shell is not built yet.

- [ ] **Step 3: Implement the page shell**

Requirements:
- fixed top bar
- model label/select trigger on the left
- `模型参数` button
- `登录` button on the right
- centered headline
- page-level container matching the approved lightweight layout

CSS requirements:
- white/light gray surfaces
- soft gray borders
- subtle shadows
- restrained violet accent

- [ ] **Step 4: Run the shell test again**

Run:

```bash
cd web && npm test -- TopBar.test.tsx
```

Expected: PASS.

### Task 3: Implement login dialog and session-token state

**Files:**
- Create: `web/src/lib/session.ts`
- Create: `web/src/lib/api.ts`
- Create: `web/src/types/api.ts`
- Create: `web/src/components/auth/LoginDialog.tsx`
- Create: `web/src/components/auth/LoginDialog.test.tsx`
- Modify: `web/src/App.tsx`
- Modify: `web/src/components/topbar/TopBar.tsx`

- [ ] **Step 1: Write the failing login dialog test**

```tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginDialog from "./LoginDialog";

test("submits api key and reports validation errors inline", async () => {
  const user = userEvent.setup();
  render(<LoginDialog open onClose={() => {}} onSuccess={() => {}} />);
  await user.click(screen.getByRole("button", { name: "确认" }));
  expect(screen.getByText("请输入 API Key")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the login dialog test to verify it fails**

Run:

```bash
cd web && npm test -- LoginDialog.test.tsx
```

Expected: FAIL because the dialog and session layer do not exist yet.

- [ ] **Step 3: Implement login/logout**

Requirements:
- login dialog with API key input
- inline non-empty validation
- call `POST /api/v1/auth/login`
- store `session_token` in React memory state only
- change top-right button from `登录` to `退出` when authenticated
- on logout:
  - call `POST /api/v1/auth/logout`
  - clear session token
  - clear prompt
  - clear uploaded assets
  - clear result flow

`api.ts` should centralize request helpers:

```ts
export async function login(apiKey: string) { /* ... */ }
export async function logout(sessionToken: string) { /* ... */ }
```

- [ ] **Step 4: Run the login dialog test again**

Run:

```bash
cd web && npm test -- LoginDialog.test.tsx
```

Expected: PASS.

### Task 4: Build the central composer and upload strip

**Files:**
- Create: `web/src/components/composer/UploadStrip.tsx`
- Create: `web/src/components/composer/PromptComposer.tsx`
- Create: `web/src/components/composer/PromptComposer.test.tsx`
- Modify: `web/src/App.tsx`

- [ ] **Step 1: Write the failing composer test**

```tsx
import { render, screen } from "@testing-library/react";
import PromptComposer from "./PromptComposer";

test("renders image video and audio upload entry points", () => {
  render(<PromptComposer disabled={false} />);
  expect(screen.getByText("图片")).toBeInTheDocument();
  expect(screen.getByText("视频")).toBeInTheDocument();
  expect(screen.getByText("音频")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the composer test to verify it fails**

Run:

```bash
cd web && npm test -- PromptComposer.test.tsx
```

Expected: FAIL because the composer does not exist yet.

- [ ] **Step 3: Implement the composer**

Requirements:
- three upload entry points in the upper-left of the composer
- large prompt input area
- compact submit button in lower-right
- cost estimate near the submit area
- disabled state when logged out
- hover or tooltip guidance when submit is disabled

Upload behavior for first release:
- use hidden file inputs behind the three entry tiles
- store selected files in component/app state
- keep UI simple; no full media manager

- [ ] **Step 4: Run the composer test again**

Run:

```bash
cd web && npm test -- PromptComposer.test.tsx
```

Expected: PASS.

### Task 5: Add the parameter drawer

**Files:**
- Create: `web/src/components/drawer/ParameterDrawer.tsx`
- Create: `web/src/components/drawer/ParameterDrawer.test.tsx`
- Modify: `web/src/App.tsx`

- [ ] **Step 1: Write the failing drawer test**

```tsx
import { render, screen } from "@testing-library/react";
import ParameterDrawer from "./ParameterDrawer";

test("renders cost estimate, mode toggle, and ratio options", () => {
  render(<ParameterDrawer open onHide={() => {}} />);
  expect(screen.getByText("模型参数")).toBeInTheDocument();
  expect(screen.getByText("费用预估")).toBeInTheDocument();
  expect(screen.getByText("参考生成")).toBeInTheDocument();
  expect(screen.getByText("16:9")).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the drawer test to verify it fails**

Run:

```bash
cd web && npm test -- ParameterDrawer.test.tsx
```

Expected: FAIL because the drawer is not implemented yet.

- [ ] **Step 3: Implement the parameter drawer**

Requirements:
- right-side overlay/panel
- sections for:
  - cost estimate
  - generation mode
  - ratio
  - resolution
  - duration
  - count
  - output audio
  - seed
- controls should visually resemble the approved reference:
  - segmented pills
  - light surfaces
  - clear spacing

For first release, parameter state can live in `App.tsx` and be passed down.

- [ ] **Step 4: Run the drawer test again**

Run:

```bash
cd web && npm test -- ParameterDrawer.test.tsx
```

Expected: PASS.

### Task 6: Connect asset upload and task creation

**Files:**
- Modify: `web/src/lib/api.ts`
- Modify: `web/src/types/api.ts`
- Modify: `web/src/components/composer/PromptComposer.tsx`
- Modify: `web/src/App.tsx`

- [ ] **Step 1: Write the failing task creation test**

Create `web/src/App.integration.test.tsx`:

```tsx
test("creates a task and prepends a loading item to the result flow", async () => {
  // mock login state and create-task API
  // submit prompt
  // expect result flow to show a loading skeleton
});
```

- [ ] **Step 2: Run the integration test to verify it fails**

Run:

```bash
cd web && npm test -- App.integration.test.tsx
```

Expected: FAIL because composer submission is not wired yet.

- [ ] **Step 3: Implement upload and task creation flow**

Requirements:
- asset uploads call `POST /api/v1/assets`
- task submission calls `POST /api/v1/video-tasks`
- send `Authorization: Bearer <session_token>`
- map uploaded assets into the backend request shape
- prepend a new in-flight task item to result flow

Keep the request builder small and explicit; do not over-generalize the first version.

- [ ] **Step 4: Run the integration test again**

Run:

```bash
cd web && npm test -- App.integration.test.tsx
```

Expected: PASS.

### Task 7: Build the result flow and task polling

**Files:**
- Create: `web/src/hooks/useTaskPolling.ts`
- Create: `web/src/components/results/ResultList.tsx`
- Create: `web/src/components/results/ResultCardSkeleton.tsx`
- Create: `web/src/components/results/ResultCard.tsx`
- Create: `web/src/components/results/ResultList.test.tsx`
- Modify: `web/src/App.tsx`

- [ ] **Step 1: Write the failing result flow test**

```tsx
import { render, screen } from "@testing-library/react";
import ResultList from "./ResultList";

test("renders skeleton card for processing task and compact card for completed task", () => {
  render(<ResultList tasks={[/* processing + completed */]} onRegenerate={() => {}} />);
  expect(screen.getByTestId("result-skeleton-card")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "重新生成" })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run the result flow test to verify it fails**

Run:

```bash
cd web && npm test -- ResultList.test.tsx
```

Expected: FAIL because the result components do not exist yet.

- [ ] **Step 3: Implement result flow and polling**

Requirements:
- vertical result flow under the composer
- newest task first
- skeleton card for unfinished tasks
- minimal completed card:
  - player
  - parameter tags
  - `重新生成`
- polling hook that refreshes unfinished tasks with `GET /api/v1/video-tasks/:id`
- stop polling after `succeeded` or `failed`

- [ ] **Step 4: Run the result flow test again**

Run:

```bash
cd web && npm test -- ResultList.test.tsx
```

Expected: PASS.

### Task 8: Support re-generate and final styling pass

**Files:**
- Modify: `web/src/App.tsx`
- Modify: `web/src/components/results/ResultCard.tsx`
- Modify: `web/src/styles/theme.css`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write the failing regenerate test**

```tsx
test("repopulate composer state when clicking regenerate", async () => {
  // render completed task
  // click 重新生成
  // expect model and prompt state to be restored
});
```

- [ ] **Step 2: Run the regenerate test to verify it fails**

Run:

```bash
cd web && npm test -- App.integration.test.tsx
```

Expected: FAIL because regenerate is not wired yet.

- [ ] **Step 3: Implement regenerate and visual polish**

Requirements:
- clicking `重新生成` restores:
  - requested model
  - prompt
  - parameter values available in frontend state
- refine spacing, borders, radii, and shadows to match the approved official-style abstraction
- keep card density low and avoid default PrimeReact visual clutter

- [ ] **Step 4: Run the regenerate test again**

Run:

```bash
cd web && npm test -- App.integration.test.tsx
```

Expected: PASS.

### Task 9: Serve built frontend assets from Gin

**Files:**
- Modify: `cmd/server/main.go`

- [ ] **Step 1: Write the failing static-serving check**

Manual first-check target:
- Gin should serve frontend build assets when `web/dist` exists
- API routes should remain under `/api/v1/*`

- [ ] **Step 2: Build the frontend once to create `web/dist`**

Run:

```bash
cd web && npm install && npm run build
```

Expected: `web/dist` is created successfully.

- [ ] **Step 3: Update Gin bootstrap to serve static assets**

Requirements:
- if `web/dist` exists, serve it from `/`
- keep API routes untouched
- support SPA fallback to `index.html` for non-API routes

- [ ] **Step 4: Verify static serving manually**

Run:

```bash
go run ./cmd/server
open http://127.0.0.1:8080
```

Expected:
- frontend page loads from Gin
- API routes still respond normally

### Task 10: Final verification

**Files:**
- Modify: none

- [ ] **Step 1: Run backend tests**

Run:

```bash
go test ./... -v
```

Expected: PASS.

- [ ] **Step 2: Run frontend tests**

Run:

```bash
cd web && npm test
```

Expected: PASS.

- [ ] **Step 3: Run frontend production build**

Run:

```bash
cd web && npm run build
```

Expected: PASS.

- [ ] **Step 4: Run full local smoke check**

Verify:
- login works
- uploads work
- task creation works
- processing skeleton appears
- result card appears
- regenerate restores composer state
- logout clears state

---

Plan complete and saved to `docs/superpowers/plans/2026-04-07-seedance-frontend.md`. Ready to execute?
