# Chatbox Mention Trigger + Clear-All Design

## Goal

Align the composer more closely with the official interaction by:

1. Showing a dedicated `@` trigger near the input only when uploaded/replayable assets exist.
2. Adding a `全部清空` action on the right side of the composer controls.
3. Keeping this action scoped to the current composing state only.
4. Localizing the new UI in both Chinese and English.

## Scope

This change is frontend-only.

Included:
- Chatbox composer UI
- Mention trigger visibility and behavior
- Clear-all behavior
- zh/en i18n keys and tests

Not included:
- Backend/API changes
- Mention token grammar changes
- Upload model changes
- Parameter reset behavior

## User-Approved Behavior

### Mention Trigger

- Render a dedicated `@` button near the input area.
- Show it only when there are assets available to reference:
  - `uploadedAssets.length > 0`, or
  - a replay/edit base asset exists and is referenceable in the current composing context.
- Clicking the button opens the existing mention candidate panel.
- The panel continues to reuse the current mention insertion logic.
- If there are no available mention candidates, the `@` trigger is not rendered.

### Clear-All Action

`全部清空` clears only current composing state:
- prompt text
- uploaded assets
- mentioned asset ids
- current edit/extend operation state
- base video asset
- open mention panel state

It does **not** change:
- model
- generation mode
- parameter drawer values
- ratio / resolution / duration / count / audio / advanced params

After clear-all:
- operation returns to `generate`
- edit/extend-specific UI disappears
- composer remains on the current selected mode

## Recommended UI Placement

### Option Chosen

Use the lowest-risk implementation:
- `@` trigger stays visually attached to the input area, on the left side of the input controls.
- `全部清空` is added on the right side of the composer action rail, before the submit button cluster.

### Rationale

This preserves the current architecture:
- mention panel logic already lives in `Chatbox.tsx`
- submit/audio/summary actions already live in `ControlRail.tsx`
- clear-all can be modeled as a composer-state action without touching task history or model parameters

## Component Boundaries

### `Chatbox.tsx`

Responsibilities to add:
- compute whether the mention trigger should be visible
- wire the `@` trigger to existing mention panel state
- expose a new `onClearAll` callback to the rail
- ensure clear-all also closes mention panel and resets operation-local state in the UI layer

### `ControlRail.tsx`

Responsibilities to add:
- accept `showMentionTrigger`
- accept `onMentionTrigger`
- accept `canClearAll`
- accept `onClearAll`
- render the new `@` trigger and `全部清空` action with lightweight styling

### `AppPage.tsx`

Responsibilities to add:
- implement the actual clear-all handler
- clear prompt/assets/mentions/baseVideoAsset
- reset operation to `generate`
- keep mode and generation params unchanged

### `messages.ts`

Add keys for:
- mention trigger label
- clear-all label

Chinese:
- `@`
- `全部清空`

English:
- `@`
- `Clear all`

## State Rules

### Mention Trigger Visibility

Show when at least one asset can be inserted.

Recommended rule:
- derive from existing `mentionCandidates.length > 0`
- not from raw `uploadedAssets.length`

Reason:
- avoids showing `@` when every asset is already referenced
- keeps the trigger semantically tied to insertable assets

### Clear-All Availability

Enable when any composing-state content exists:
- prompt has text, or
- uploaded assets exist, or
- base video asset exists, or
- operation is not `generate`, or
- mention panel is open

This avoids rendering a live action with no effect.

## Interaction Flow

### With assets present
1. User uploads assets.
2. `@` trigger appears.
3. User clicks `@`.
4. Existing mention candidate panel opens.
5. Selecting a candidate inserts the token as today.

### Clear-all flow
1. User clicks `全部清空`.
2. Prompt is cleared.
3. Uploaded assets are cleared.
4. Mention ids are cleared.
5. Mention panel closes.
6. Edit/extend state resets to `generate`.
7. Base video asset clears.
8. Mode and generation params stay untouched.

## Testing Strategy

Add or update focused tests for:

1. `@` trigger hidden when no mention candidates exist
2. `@` trigger visible when mention candidates exist
3. clicking `@` opens the mention panel
4. clear-all resets prompt/assets/mentions/operation/base asset
5. clear-all does not reset mode or generation params
6. zh/en locale copy renders correctly for the new controls

## Risks

### Risk 1: Duplicated state reset logic

Mitigation:
- keep the source-of-truth reset in `AppPage`
- keep `Chatbox` focused on presentation and local panel state only

### Risk 2: Showing `@` when no insertable asset remains

Mitigation:
- gate visibility with `mentionCandidates.length > 0`

### Risk 3: Clear-all accidentally resetting user parameters

Mitigation:
- implement clear-all against composer-specific state only
- add a regression test that mode/params remain unchanged

## Files Expected To Change

- `web/src/components/chatbox/Chatbox.tsx`
- `web/src/components/chatbox/ControlRail.tsx`
- `web/src/components/chatbox/Chatbox.test.tsx`
- `web/src/pages/AppPage.tsx`
- `web/src/pages/AppPage.test.tsx`
- `web/src/i18n/messages.ts`

## Out of Scope Follow-Ups

Potential later refinement, not part of this change:
- make the mention candidate panel visually closer to the official floating sheet
- support keyboard shortcut to open mention panel without typing `@`
- unify asset-label localization and mention token rendering strategy
