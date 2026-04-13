# Composer Official Alignment Design

**Goal**

Make the bottom composer for both `参考生成` and `首尾帧` match the official Seedance interaction more closely by restructuring it into a unified three-part system: upload area, uploaded asset strip, and compact bottom toolbar.

**Current Problem**

The current composer is visually refined but structurally different from the official reference:
- the mode switch, parameter summary, audio toggle, mention trigger, clear action, price, and send action are split into a three-zone rail that does not read as one compact toolbar;
- the upload section and uploaded assets do not share the same composition language between `参考生成` and `首尾帧`;
- the official UI uses smaller linear icons, tighter pills, and a flatter horizontal rhythm;
- switching between `参考生成` and `首尾帧` still feels like resizing the input shell rather than changing the authoring mode.

## Approved Direction

Use a medium-structure refactor:
- keep the existing business logic and state flow;
- reorganize the `Chatbox` layout into three layers;
- reduce `ControlRail` to a compact toolbar component rather than a three-section shell;
- preserve existing upload / mention / submit behavior while aligning the visual language with the official screenshots.

## Target Layout

### 1. Upload Area

**Reference mode**
- A single unified upload entry card remains at the top-left.
- Card uses a smaller linear icon and more neutral border treatment.
- Input area does not expand vertically because of helper copy.

**First/Last frame mode**
- Two frame upload cards (`首帧`, `尾帧`) appear in the same visual row.
- Both cards use the same width and height as the reference upload card family.
- Icon, title, and caption weight are reduced so the cards feel lighter.

### 2. Uploaded Asset Strip

- Uploaded assets become a distinct compact strip under the upload area instead of visually blending into the input region.
- Each asset chip uses:
  - smaller thumbnail,
  - shorter text,
  - lighter iconography,
  - tighter remove affordance.
- Mention chips inside the editor continue to look link-like and keep thumbnail previews.
- Frame-mode uploaded `首帧/尾帧` assets use the same compact thumbnail system for consistency.

### 3. Bottom Toolbar

The bottom toolbar becomes a single compact line with unified height, icon thickness, and spacing.

**Left to right layout**
- Mode trigger button
  - `参考生成` / `首尾帧`
  - small line icon + text + down arrow
  - reads like the official left-most trigger
- Parameter summary pill
  - e.g. `智能比例 | 720p | 5秒 | 4条`
  - remains clickable to open the drawer
- Audio output pill
- `@` button, only visible when insertable assets exist
- `全部清空`
- Price text
- Send button

## Visual Rules

### Icons
- Replace heavier default icon feel with smaller line-style icons where the current UI feels too component-like.
- Mode trigger, parameter summary, audio, mention, and send controls should share one icon scale and stroke impression.

### Spacing and Height
- Toolbar controls should sit on one baseline.
- Upload area and asset strip should not force unnecessary composer height.
- The composer should feel denser and flatter, matching the official screenshots.

### Mode Switching
- Switching between `参考生成` and `首尾帧` must visibly change the upload structure, not just the input height.
- The editor and toolbar keep the same baseline and density across both modes.

## Component Boundaries

### `web/src/components/chatbox/Chatbox.tsx`
- Becomes the composition root for the new three-layer layout.
- Decides which upload layout renders and where uploaded asset strips sit.
- Passes a more compact toolbar contract into `ControlRail`.

### `web/src/components/chatbox/ModeUploadSlots.tsx`
- Keeps upload behavior but exposes a more official-like visual structure for unified upload and frame upload cards.
- Keeps remove behavior unchanged.

### `web/src/components/chatbox/ControlRail.tsx`
- Simplifies into a flat toolbar.
- Receives mode label, summary pill, action visibility, and emits unchanged callbacks.

### `web/src/styles/layout.css`
- Carries most of the redesign.
- Adds a dedicated visual system for:
  - compact upload cards,
  - uploaded asset strip,
  - official-like toolbar controls,
  - smaller icon scale,
  - tighter spacing and unified baseline.

## Behavior Constraints

- No API contract changes.
- No backend changes.
- `@` remains conditional on assets existing.
- Uploaded assets remain removable.
- `参考生成` and `首尾帧` keep current business logic and payload semantics.
- The redesign must preserve current i18n behavior.

## Testing Impact

Need targeted UI regression coverage for:
- reference mode renders unified upload + compact toolbar;
- frame mode renders frame upload layout rather than the reference layout;
- mention trigger still appears only when assets exist;
- parameter summary and audio pill still render and trigger callbacks;
- asset strip remains visible after uploads.
