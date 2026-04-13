# Seedance App Rebuild Design

## Goal

Rebuild the frontend and session model so the product behaves like a real two-page application instead of a single-page demo. The new experience should be visually much closer to the official Seedance layout: compact, restrained, and precise.

## Confirmed Product Decisions

- routing uses two standalone pages:
  - `/login`
  - `/app`
- login persistence uses `HttpOnly Cookie`
- top-right logout remains available on `/app`
- `/app` layout is split into:
  - fixed light top bar
  - scrollable result stream above
  - fixed compact chatbox at the bottom
- result stream displays message-style pairs:
  - prompt message
  - matching video result message
- result history restores the latest 10 tasks after refresh
- visual target is as close as practical to the official reference, not the prior glass-heavy redesign

## UX Objectives

### 1. Product shape
The product should stop feeling like a landing page. The user lands on a focused login page, then enters a dedicated work area. The main generation page should feel like a compact tool surface rather than a marketing shell.

### 2. Visual language
The visual direction is refined, small-scale, and quiet:
- light background
- mostly solid white surfaces
- very subtle borders and shadows
- minimal glass effects, only where they help layering
- tighter spacing and lower component heights
- typography with a more polished Chinese-friendly UI tone

### 3. Official-layout alignment
The bottom generator should follow the official Seedance mental model:
- a low horizontal input card
- upload slots anchored on the left
- prompt input occupying the main horizontal space
- compact control rail at the bottom
- separate visual arrangements for `参考生成` and `首尾帧`

## Information Architecture

### `/login`
A dedicated login page with one narrow centered card. No generation UI, no modal, no route mixing.

Primary elements:
- compact brand marker
- title `登录`
- short helper copy
- API Key field
- submit button
- inline validation / error message

Behavior:
- if an active cookie-backed session already exists, visiting `/login` redirects to `/app`
- successful login redirects to `/app`

### `/app`
A dedicated work area.

Primary elements:
- fixed top toolbar
- scrollable results area
- fixed bottom chatbox
- parameter drawer launched from toolbar

Behavior:
- unauthenticated access redirects to `/login`
- on load, fetch current session and latest 10 tasks
- on submit, append a new prompt/result pair to the result stream and scroll to the bottom

## Session and Auth Design

### Cookie model
The frontend should no longer read or store a bearer token. Session state becomes server-managed.

Required backend behavior:
- `POST /api/v1/auth/login`
  - validates API key
  - creates server session
  - writes an `HttpOnly` cookie
- `POST /api/v1/auth/logout`
  - invalidates the server session
  - clears the cookie
- `GET /api/v1/auth/session`
  - returns whether the current cookie maps to an active session
  - provides minimal session metadata needed by the frontend

### Frontend session flow
- all authenticated requests use `credentials: "include"`
- app bootstrap checks session before rendering protected content
- protected route logic decides whether to show `/login` or `/app`
- refresh does not drop auth state because the browser keeps the cookie

## `/login` Page Design

### Layout
- full-height page
- centered card at approximately 420px-460px width
- optional minimal brand row above or inside the card
- no large hero copy or oversized illustration

### Styling
- white or near-white card background
- subtle 1px border
- light shadow
- rounded corners in the 20px-24px range
- compact field and button heights
- restrained accent color for the primary button

### Interaction
- empty / malformed API key keeps focus on the form and shows inline error text
- submit enters loading state
- success transitions to `/app`

## `/app` Page Design

### Top toolbar
The toolbar should visually align with the reference: thin, horizontal, and understated.

Contents:
- product name and model selector on the left
- `模型参数` button near the selector
- `退出登录` action on the right

Visual rules:
- avoid thick glass shells
- keep height low
- use small paddings, subtle separators, and quiet hover states

### Main scroll area
The center of the page is reserved for the result stream, not a hero section.

Rules:
- independent vertical scrolling
- newest messages appear at the bottom
- restored history loads in chronological order so the latest naturally sits near the input area
- empty state is text-only and minimal

### Bottom chatbox
The chatbox is a fixed compact workbench that mirrors the official reference more closely.

Shared structure:
- low horizontal card
- upper area: upload region + prompt region
- lower rail: mode switch, compact parameter summary, audio toggle, token text, submit button

#### Reference mode (`参考生成`)
Upper area:
- three upload slots: image, video, audio
- prompt region to the right

Lower rail:
- mode selector showing `参考生成`
- parameter summary chip/button
- audio toggle button
- token text on the right
- submit button at the far right

#### Start/end frame mode (`首尾帧`)
Upper area:
- two upload slots: first frame, last frame
- connector icon between them
- prompt region to the right with mode-specific placeholder copy

Lower rail:
- mode selector showing `首尾帧`
- parameter summary chip/button
- audio toggle button
- token text on the right
- submit button at the far right

### Attachment presentation
Uploaded assets should remain compact and integrated into the workbench.

Rules:
- use thumbnail/icon states inside the slots
- avoid large chip piles under the input
- keep `@图片1` / `@视频1` / `@音频1` style references supported in the prompt text

## Result Stream Design

### Record structure
Each generation record is represented by two tightly grouped messages:

1. Prompt message
- lightweight card/bubble
- prompt text
- one metadata row: mode, resolution, duration, count, created time

2. Result message
- sits immediately below the prompt message
- contains video player or loading/failure state
- may include fallback execution model note
- includes `重新生成`

### Message ordering
- history loads in chronological order
- new submissions append to the bottom
- successful submit scrolls the results container to the latest message

### States
- empty: one short text hint
- creating / processing: prompt message plus compact loading result card
- success: prompt message plus playable video result
- failure: prompt message plus compact error result card

## Data Flow

### App bootstrap
1. router initializes
2. session query runs
3. if no session: send user to `/login`
4. if session exists: render `/app`
5. `/app` requests latest 10 tasks and maps them into prompt/result message pairs

### Submit flow
1. user fills chatbox
2. attachments upload if needed
3. task create request is sent
4. prompt message is appended immediately
5. result placeholder is appended immediately after it
6. polling updates only the matching result message
7. result stream scrolls to latest message when a new record is created

### Logout flow
1. user clicks `退出登录`
2. logout API clears cookie
3. frontend clears view state
4. route changes to `/login`

## Backend Changes

### Required API changes
- update login handler to set session cookie
- update logout handler to clear session cookie
- add session probe endpoint
- allow auth middleware to read session from cookie
- keep task list endpoint able to return the latest 10 items via `limit`

### Security behavior
The browser should not receive or persist the raw provider API key or session token in JavaScript-visible storage. Cookie auth also reduces accidental exposure during refresh and route transitions.

## Frontend File Decomposition

### New or reworked responsibilities
- routing shell handles public/protected navigation
- auth page owns login form lifecycle
- app page owns toolbar, results pane, and fixed composer layout
- chatbox components split by mode-specific upload layout
- session utilities own probe/login/logout behavior
- result-stream components render prompt/result message pairs cleanly

## Testing Strategy

### Frontend
- route tests for `/login` and `/app`
- protected-route redirect tests
- login success and session-restore tests
- chatbox layout tests for both modes
- result stream history restore test with latest 10 tasks
- submit flow tests that append prompt + loading result pair

### Backend
- login sets cookie
- logout clears cookie
- session probe returns authenticated state
- middleware accepts cookie-backed sessions
- task listing respects `limit`

## Non-Goals

- no attempt to preserve the previous glass-heavy single-page presentation
- no direct frontend calls to provider APIs
- no extra dashboard views beyond `/login` and `/app`
- no separate history page
