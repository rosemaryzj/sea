# Seedance Frontend Design

## Background

The backend now provides:
- session-based login/logout for user API keys
- protected asset upload and video-task APIs
- support for `Doubao-Seedance-2.0` / `Doubao-Seedance-2.0-fast` only, without legacy model fallback

The next step is a frontend single-page application that is visually close to the official Seedance page, but intentionally narrower in scope and simpler in structure.

Confirmed frontend constraints:
- use `React + Vite`
- use `PrimeReact`
- frontend build output is hosted by the Gin server
- overall style should be simple, clean, and light
- page structure should follow the official “input on top, results below, parameter drawer on the right” layout

## Product Goal

Build a single-page AI video generation workspace for the existing backend.

The page should feel like a lightweight creation studio:
- minimal top bar
- centered creation area
- right-side parameter drawer
- result cards stacked below the input area

It should avoid dashboard-style density, heavy side navigation, and visually noisy component libraries.

## Scope

### In scope
- one SPA page
- login/logout modal in the top-right corner
- session-token-based interaction with the backend
- model selection in the top bar
- parameter drawer on the right
- upload entry points for image / video / audio
- support for prompt input
- support for result cards in a vertical flow
- support for “re-generate” from a result card
- loading skeleton for in-flight generation
- frontend served by Gin in production

### Out of scope for first frontend release
- template library
- material library
- virtual avatar library
- complicated history filters
- multiple routes
- browser-side API-key persistence
- full asset management center

## Experience Principles

### 1. Keep the page visually quiet
- white and very light gray surfaces
- subtle borders instead of strong color blocks
- low, soft shadow only on main surfaces
- generous whitespace
- one accent color family, close to light violet / indigo

### 2. Keep interaction focused
- the main job is “upload, describe, generate”
- the parameter drawer is secondary
- the results should not compete with the input area

### 3. Keep the code aligned with the backend that already exists
- use current session login APIs
- use current asset upload and task polling APIs
- use backend task metadata instead of inferring model execution on the frontend

## Layout

## Overall Structure

The page uses a single-screen content flow:

1. top toolbar
2. centered creation card
3. result flow under the creation card
4. right-side parameter drawer overlay/panel

No left navigation, no separate results page, no route changes.

## Top Toolbar

Left side:
- model selector
- parameter button

Right side:
- `登录` / `退出`

Style:
- fixed top bar
- white background
- thin bottom border
- model selector visually similar to the official Seedance product title area

Toolbar behavior:
- model selector changes the requested model only
- parameter button opens the parameter drawer
- login button opens a modal
- logout clears in-memory frontend state and returns UI to locked state

## Main Creation Card

Centered on the page with a max width close to the official layout.

Contains:
- three lightweight upload entry blocks in the upper-left:
  - 图片
  - 视频
  - 音频
- a large prompt input area
- token estimate / cost estimate in the lower-right area of the card
- submit button as a compact action in the lower-right

### Upload behavior

The visible entry points are only:
- 图片
- 视频
- 音频

Internally, uploaded assets are still categorized for backend requests:
- image assets can be used as reference images
- parameter drawer mode determines whether image upload is interpreted as reference generation or first/last frame flow

The UI should keep the visible surface simple:
- no five-button upload cluster
- no large multi-panel upload manager

### Prompt area

Prompt input is large, light, and unobtrusive.

Placeholder text should guide the `@引用` workflow:
- mention that uploaded files can be referenced in prompt text
- keep copy short and product-like

Entered attachment references should later support highlighted styling, but first release can prioritize stable chip display over sophisticated inline parsing if needed.

## Parameter Drawer

The parameter drawer is the primary place for model settings.

Visual structure:
- slides from the right or appears as a fixed right-side panel
- white/light-gray background
- section labels with lots of spacing
- segmented controls and soft pills rather than dense forms

### Drawer content

Sections:
- cost estimate
- generation mode
- ratio
- resolution
- duration
- count
- generate audio
- seed

Additional controls may be included only if they do not break the clean layout.

### Generation mode

The drawer should include a simple mode switch:
- `参考生成`
- `首尾帧`

This mode controls:
- which upload guidance is shown
- whether the image upload flow expects general references or explicit first/last frame pairing

It should not make the central card visually heavier.

## Result Flow

The result area lives directly under the creation card.

It is a vertical content flow, not a separate history page.

### Card order
- newest item first
- each new generation prepends to the list

### In-progress card

Use a skeleton-style loading card:
- large media skeleton
- a few metadata skeleton rows
- no heavy textual status messaging

This keeps the experience clean and avoids fake precision like inaccurate progress percentages.

### Completed card

Completed cards stay minimal.

Include only:
- video player
- one line of parameter tags
- `重新生成` button

Do not include:
- full prompt text block
- large debug sections
- verbose metadata panes

Prompt text can still be stored in state for re-generation, but should stay visually hidden from the default card layout.

## Login And Session Design

## Login Entry

The top-right toolbar button opens a lightweight modal.

Modal content:
- API Key input field
- confirm button
- inline error area

## Login flow

1. user inputs API Key
2. frontend calls `POST /api/v1/auth/login`
3. backend returns `session_token`
4. frontend stores the session token in memory only
5. page unlocks submit and upload functionality

## Logout flow

On logout:
- call `POST /api/v1/auth/logout`
- clear in-memory session token
- clear result flow
- clear current prompt
- clear local uploaded-asset state
- return UI to logged-out state

No page reload should be required.

## Frontend State Model

Use a small number of clear state units.

### App/session state
- `sessionToken`
- `isAuthenticated`
- `loginModalOpen`
- `loginSubmitting`
- `loginError`

### Composer state
- `selectedModel`
- `drawerOpen`
- `generationMode`
- `prompt`
- uploaded assets grouped by media type
- current parameter values

### Result-flow state
- `tasks[]`
- each item contains:
  - local task id
  - requested model
  - executed model
  - fallback metadata
  - status
  - media URL when complete
  - minimal display tags

## Data Flow

## Login
- frontend -> `/api/v1/auth/login`
- response gives `session_token`
- subsequent requests send `Authorization: Bearer <session_token>`

## Upload
- upload file through backend asset endpoint
- backend returns asset URL and metadata
- frontend stores the uploaded asset in composer state

## Create task
- build task payload from:
  - selected model
  - prompt
  - uploaded assets
  - parameter drawer values
- call `POST /api/v1/video-tasks`
- prepend a task item to result flow

## Polling
- while task status is unfinished, poll `GET /api/v1/video-tasks/:id`
- update the corresponding result card in place
- polling can be stopped once status becomes `succeeded` or `failed`

## Re-generate

Clicking `重新生成` on a completed card should:
- repopulate model choice
- repopulate prompt
- repopulate parameter drawer values when available in local state
- keep the user on the same page

No new route or modal is required.

## PrimeReact Usage Strategy

PrimeReact is used as a component foundation, not as the visual identity.

Use it for:
- dialog/modal
- input controls
- drawer/sidebar
- buttons
- form primitives

Do not rely on PrimeReact’s default visual theme alone.

The page should include custom styling for:
- spacing
- borders
- shadows
- button tone
- card surfaces
- model/title presentation

This is important because the default PrimeReact aesthetic tends to look more like enterprise forms than the official Seedance product.

## Styling Direction

## Color
- background: very light gray/white
- surfaces: white
- border: soft gray
- text: strong neutral dark
- accent: soft violet / indigo

## Radius
- main card: large radius
- pills and segmented controls: medium radius
- buttons: medium radius with soft fill

## Motion
- keep motion restrained
- drawer open/close can animate softly
- skeleton shimmer should be subtle

## Typography
- strong headline centered above the composer
- compact toolbar typography
- small, quiet labels in parameter drawer

## Frontend File Structure

Recommended frontend structure inside the existing repo:

- `web/`
  - `index.html`
  - `package.json`
  - `vite.config.ts`
  - `src/main.tsx`
  - `src/App.tsx`
  - `src/styles/`
  - `src/components/topbar/`
  - `src/components/composer/`
  - `src/components/drawer/`
  - `src/components/results/`
  - `src/components/auth/`
  - `src/lib/api.ts`
  - `src/lib/session.ts`
  - `src/types/`

This keeps frontend concerns isolated from Go code and allows Gin to serve the built static assets later.

## Backend Integration Requirements

The frontend expects these backend contracts:
- login/logout endpoints
- protected task endpoints
- protected asset upload endpoint
- task response fields:
  - `model`
  - `executed_model`
  - `fallback_used`
  - `fallback_reason`
  - `status`
  - `result_video_url`

The frontend should display backend-provided execution facts directly instead of inferring them.

## Testing Strategy

### Frontend verification
- logged-out state blocks generation
- login modal works
- session token is stored in memory only
- upload entry points call backend correctly
- task creation appends skeleton card
- polling replaces skeleton with result card
- logout clears page state

### Visual verification
- compare against the approved wireframe direction:
  - toolbar density
  - composer simplicity
  - drawer cleanliness
  - result-card restraint

## Implementation Note

This workspace is still not a git repository, so the usual spec commit step cannot be completed here. The spec is saved locally for review before planning and implementation.
