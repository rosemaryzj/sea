# Seedance A2 Official Visual Refine Design

## Goal

Refine the current workspace UI toward the official Seedance visual language without changing the app architecture, request flow, or task behavior. This round focuses on tightening the external shell of the three highest-visibility surfaces: `TopBar`, `Chatbox`, and result cards.

## Scope

This design covers only frontend presentation work under `web/src`.

In scope:
- `TopBar` visual shell refinement
- `Chatbox` visual shell refinement
- result card / player / action rail refinement
- CSS token and spacing unification
- targeted tests for affected structure/class expectations

Out of scope:
- backend changes
- API contract changes
- replay/regenerate/favorite logic changes
- history data model changes
- new routes or new components with separate responsibilities

## Current Context

The app already has the right functional building blocks:
- compact custom topbar with model and filter panels
- left-side parameter drawer
- prompt-first chatbox with upload slots and auto-managed asset mentions
- result cards with preview, metadata, replay, delete, refresh, and favorite actions

The remaining gap is visual consistency. The three main surfaces do not yet share one ratio system for:
- control height
- font size and font weight
- border contrast
- shadow strength
- spacing density
- hover pressure

This is why the UI still feels assembled from separate parts instead of one quiet workspace.

## Recommended Approach

Use an A2 refinement pass: keep all existing behavior and data flow, but rebuild the outer shell and spacing system for the topbar, chatbox, and result cards so they all follow one thin, low-contrast, official-style visual system.

This is the highest-value path because:
- it fixes the user's main complaint, which is finish quality rather than missing functionality
- it avoids destabilizing replay/task logic that is already working
- it allows incremental verification with current tests plus a few targeted DOM assertions

## Visual Direction

Target visual character:
- thinner
- calmer
- flatter
- lighter
- more editorial than decorative

Key principles:
- reduce visible glass effect; keep only subtle softness where it helps depth
- reduce component-library feel by removing thick borders, puffy shadows, and over-pronounced pills
- unify visible text around a restrained small-size scale, with 12px as the dominant control text size
- prefer short hover travel, low-contrast active states, and quiet transitions
- reduce vertical footprint so the workspace feels denser and closer to the official product

## Surface Design

### 1. TopBar

#### Objective
Make the topbar read as one refined control strip instead of multiple neighboring component blocks.

#### Changes
- make the model selector trigger thinner and visually quieter
- unify the favorite chip, history-model filter, date filter, parameter button, and logout control to the same height family
- tighten icon-to-text spacing and reduce arrow/icon visual weight
- reduce dropdown panel thickness, border contrast, corner radius, and active-state contrast
- make dropdown item text feel like a lightweight system list, not a default menu component

#### Non-goals
- no new filters
- no behavior change to model selection or history filters
- no route/auth changes

### 2. Chatbox

#### Objective
Make the composer feel closer to the official low-profile prompt workstation.

#### Changes
- reduce overall chatbox shell height and internal padding
- flatten the prompt input frame and reduce the perceived weight of the surrounding container
- compress upload slots so they feel embedded into the composer instead of stacked on top of it
- tighten asset chip spacing and reduce chip thickness
- make the bottom control rail lighter and lower-profile so the prompt input remains primary
- keep the current mention and upload behavior unchanged

#### Non-goals
- no prompt parsing changes
- no upload logic changes
- no submit behavior changes

### 3. Result Cards

#### Objective
Make result cards feel quieter, denser, and more aligned with the workspace chrome.

#### Changes
- reduce outer card padding and border heaviness
- tighten the metadata hierarchy so the eye lands first on prompt/result, then status, then supporting actions
- reduce player shell visual weight and remove excess framing that makes the preview feel oversized
- make action labels and rails match the same typography system used in the topbar and composer
- reduce empty negative space between preview, metadata, and actions

#### Non-goals
- no video playback behavior change
- no change to replay, delete, refresh, or favorite semantics

## Layout And Token System

Define one shared refinement system across the three areas:
- control text: 12px dominant size
- low-contrast borders
- compact radii with fewer oversized pill surfaces
- shorter shadows with lower opacity
- tighter vertical rhythm
- subtle hover and active deltas only

This shared token pass should live mostly in `web/src/styles/layout.css`, while JSX changes stay limited to the minimum class hooks needed to align structure.

## Testing Strategy

Add or update focused tests for:
- topbar refined class hooks and unified type classes
- chatbox refined shell hooks where structure changes materially
- result card refined action/player shell hooks where structure changes materially

Then run full verification:
- `cd web && npx vitest run`
- `cd web && npm run build`

No backend test changes are expected for this round.

## Files Expected To Change

Primary files:
- `web/src/components/topbar/TopBar.tsx`
- `web/src/components/chatbox/Chatbox.tsx`
- `web/src/components/results/ResultMessage.tsx`
- `web/src/components/results/MessageStream.tsx` if grouping shell needs minor structure alignment
- `web/src/styles/layout.css`

Likely test files:
- `web/src/components/topbar/TopBar.test.tsx`
- `web/src/components/chatbox/Chatbox.test.tsx`
- `web/src/components/results/ResultMessage.test.tsx`
- `web/src/components/results/MessageStream.test.tsx` if structure changes require it

## Acceptance Criteria

This round is successful when:
- topbar, composer, and result cards visibly feel like one product family
- the UI is noticeably thinner and calmer than the current version
- the chatbox and result list consume less vertical space
- dropdowns and action rails no longer feel like default library surfaces
- no replay, regenerate, favorite, upload, or submit behavior regresses
- full frontend tests and production build pass

## Risks And Mitigation

### Risk: cosmetic changes accidentally break interaction hit areas
Mitigation:
- keep interactive DOM elements unchanged where possible
- prefer CSS refinement over behavioral restructuring
- rely on existing interaction tests plus targeted DOM assertions

### Risk: over-refinement removes too much contrast
Mitigation:
- keep status indicators and primary submit action contrast higher than surrounding controls
- preserve readability over strict visual mimicry

### Risk: result card density harms scanability
Mitigation:
- compress spacing, but preserve clear ordering: status -> preview -> metadata -> actions

## Implementation Note

This spec intentionally stops short of layout re-architecture. If after this pass the product still feels off, the next step should be a separate layout-focused spec rather than expanding this one mid-implementation.
