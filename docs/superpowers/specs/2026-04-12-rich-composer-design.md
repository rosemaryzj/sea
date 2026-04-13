# Rich Composer Design

## Goal

Replace the current `textarea`-based prompt box with an official-style rich composer that supports real inline asset chips inside the text flow, while preserving the existing backend API contract and current model/task pipeline.

This composer must support:
- inline asset chips for `图片 / 视频 / 音频`
- inline asset chips for `首帧 / 尾帧 / 基准视频`
- `@`-triggered asset insertion with a floating candidate panel
- deleting an inline chip as a whole block
- deleting the corresponding uploaded asset when an inline chip is removed
- rebuilding the inline chip content when replaying history via `重新编辑 / 编辑视频 / 延长视频`

## Why The Current Architecture Cannot Reach The Target

The current composer is still built around a plain `textarea` plus separate chip strips rendered outside the text flow.

That architecture can approximate the official look, but it cannot reliably support:
- true inline chip layout inside the prompt content
- cursor-aware chip insertion
- block-level chip deletion with correct IME behavior
- stable replay of mixed text + inline asset references
- a candidate panel anchored to the actual text cursor position

Continuing to patch the `textarea` approach would increase complexity without reaching the requested interaction quality.

## Chosen Approach

Use a rich-text editor architecture based on `TipTap` / `ProseMirror`.

This approach provides:
- inline atomic nodes for asset mentions
- stable cursor and selection handling
- suggestion plugin support for `@`
- a structured editor document that can be serialized back into the existing plain-text `@标签` format for backend submission

## Approaches Considered

### Option A: Keep `textarea` and fake inline chips visually

Pros:
- smallest code change
- lowest short-term migration cost

Cons:
- chips are not truly part of text flow
- selection/deletion behavior remains fragile
- impossible to fully match the official composer behavior

Decision: rejected.

### Option B: Native `contenteditable` with custom DOM logic

Pros:
- full control over markup
- no editor dependency

Cons:
- very high maintenance cost
- IME, copy/paste, history replay, deletion, and selection logic become custom and brittle

Decision: rejected.

### Option C: `TipTap` rich composer with custom asset mention node

Pros:
- robust editor state model
- native support for inline atom nodes and suggestion flows
- clean path to history replay and serialization

Cons:
- larger initial refactor
- requires editor-document synchronization layer

Decision: accepted.

## Scope

Included:
- replace prompt input rendering with a rich composer
- inline asset mention nodes for reference, frame, and base-video assets
- `@` trigger button and typed `@` suggestion flow
- floating candidate panel with preview thumbnails
- replay reconstruction for history editing actions
- delete-one-chip-removes-one-asset behavior
- preserving current submit payload shape for backend APIs

Not included:
- backend API changes
- changing task database schema
- changing current upload API shape
- full markdown or general rich-text formatting
- multi-line media galleries inside the editor body

## User-Approved Interaction Rules

### Inline chip coverage

The rich composer must support the same inline chip behavior for:
- reference generation: `图片 / 视频 / 音频`
- first/last-frame generation: `首帧 / 尾帧`
- edit/extend flow: `基准视频`

### Deletion behavior

When the user deletes an inline asset chip with backspace/delete:
- delete the chip as a whole block
- remove the corresponding uploaded asset from composer state
- keep the rest of the text unchanged

This behavior is intentionally destructive and keeps the chip-state and asset-state synchronized.

### `@` trigger behavior

The `@` trigger should remain visible whenever uploaded/referenceable assets exist.

The candidate panel should:
- appear near the left side of the input editing area, matching the official visual rhythm as closely as possible within the current layout
- show preview thumbnails when available
- list the asset label as `@图片1` / `@视频1` etc.

### Clear-all behavior

`全部清空` must clear only composer-local state:
- editor content
- uploaded assets
- mentioned assets
- current edit/extend state
- base video asset

It must not clear:
- selected model
- selected mode
- generation parameters

## Architecture

### 1. Rich Composer Document

Introduce a structured editor document as the UI source of truth.

Document node types:
- `text`
- `assetMention` inline atom node

The `assetMention` node stores enough information to rebuild UI and serialize back to plain text, including:
- asset id
- label
- slot
- kind
- preview url (if available)
- locked state (for `基准视频` if needed)

### 2. State Model

Keep the current app-level composer state for assets and generation behavior:
- `uploadedAssets`
- `composerOperation`
- `baseVideoAsset`
- `params`

Add editor-specific state:
- `editorDoc` or editor instance state as the display source of truth
- `promptBody` becomes a derived serialized value for submit and compatibility layers

### 3. Serialization Contract

Backend requests remain unchanged.

Before submit:
- serialize editor content into the existing plain-text prompt format
- text stays text
- each asset mention becomes `@标签`

Example:
- editor content: `两只狗打架 [@图片1] [@视频1]`
- serialized submit string: `两只狗打架 @图片1 @视频1`

This keeps current APIs and persistence compatible.

### 4. History Replay Contract

When replaying a task:
- restore `uploadedAssets`
- parse the saved plain-text prompt into text and mention tokens
- rebuild the editor document by matching `@标签` to restored assets

This allows `重新编辑 / 编辑视频 / 延长视频` to recreate the official inline-chip experience instead of falling back to plain text.

## Component Boundaries

### `AppPage.tsx`

Responsibilities:
- remain the source of truth for uploaded assets, generation params, and operation state
- provide composer data into the rich editor wrapper
- receive editor change events and update serialized prompt value
- continue to own clear-all and replay restoration behavior

### `Chatbox.tsx`

Responsibilities:
- stop owning low-level text editing behavior
- integrate the new rich editor component into the existing chatbox shell
- keep submit, clear-all, mode rail, and parameter interactions connected

### `PromptEditor.tsx`

Responsibilities:
- host TipTap editor instance
- render inline asset mention nodes
- expose change callbacks and insert/remove hooks
- own suggestion open/close state

### `AssetMention` extension

Responsibilities:
- define the inline atomic chip node
- render preview thumbnail + `@标签`
- mark the node as non-editable and removable as a whole unit

### `AssetMentionSuggestion` extension

Responsibilities:
- open candidate list on typed `@` or rail trigger
- anchor the candidate panel to the current selection
- insert selected asset as a mention node

### Serialization utilities

Responsibilities:
- translate editor document to plain-text prompt
- translate plain-text prompt + asset list back into editor nodes

## Data Flow

### Upload flow

1. User uploads a file.
2. Existing upload API returns normalized asset metadata.
3. Asset enters `uploadedAssets`.
4. Editor inserts an `assetMention` node at the active cursor position.
5. If no active cursor exists, insert at the end of the editor content.

### Mention insertion flow

1. User types `@` or clicks the rail `@` trigger.
2. Suggestion panel opens.
3. User chooses an asset.
4. Editor inserts one inline `assetMention` node.
5. App state remains synchronized by asset id.

### Chip deletion flow

1. User deletes a chip node.
2. Editor reports the removed asset id.
3. `AppPage` removes the corresponding uploaded asset.
4. Any duplicate serialized references to the removed asset are also removed through editor-state normalization.

### History replay flow

1. User clicks `重新编辑 / 编辑视频 / 延长视频`.
2. App restores asset list and operation context.
3. Deserializer converts saved prompt into text + mention nodes.
4. Rich composer renders the mixed content inline.

## UI Design Rules

### Inline chip layout

Inline asset mentions should visually read as part of the text line, not as a detached strip.

Each chip should contain:
- a small left thumbnail or media icon
- `@标签`
- compact rounded treatment with official-like spacing

### Candidate panel layout

The candidate panel should:
- open from the left side of the editing area, not from the right rail edge
- use one-row preview item styling
- display thumbnail first, then the `@标签`
- keep the visual weight lighter than the current detached popover

### Existing top upload tray

The upload tray above the composer can remain for now.
It is not the target of this refactor.
The primary change is that the editor body itself becomes the canonical place where referenced assets appear inline.

## Error Handling

- If an asset exists in text tokens but not in restored asset state, deserialize it as plain text instead of crashing.
- If preview URLs are missing, fall back to the existing media icon.
- If editor-state deserialization fails, fall back to plain serialized text and surface no user-facing crash.

## Testing Strategy

Use TDD for all new behavior.

Required coverage:
1. uploading a reference asset inserts one inline mention node
2. typing `@` opens suggestion panel with preview thumbnails
3. clicking a suggestion inserts an inline mention node, not plain text
4. deleting an inline mention removes the corresponding uploaded asset
5. deleting an uploaded asset removes its inline mention nodes
6. clear-all resets editor content and asset state but preserves params
7. history replay rebuilds inline chips for reference mode
8. history replay rebuilds inline chips for first/last-frame mode
9. history replay rebuilds inline chips for base video edit/extend mode
10. serialization outputs the existing backend-compatible plain-text prompt

## Risks

### Risk 1: IME / Chinese input regressions

Mitigation:
- keep mention insertion atomic
- do not intercept composition events unnecessarily
- add explicit tests around suggestion opening and enter-handling where possible

### Risk 2: Replay token mismatch

Mitigation:
- treat unmatched tokens as plain text
- make deserializer tolerant and deterministic

### Risk 3: Asset-state and editor-state drift

Mitigation:
- centralize asset removal through app-level callbacks
- keep mention nodes keyed by asset id, not only by label

### Risk 4: Scope blow-up

Mitigation:
- defer nonessential rich-text features
- only support text + asset mention nodes in this phase

## Files Expected To Change

Create:
- `web/src/components/chatbox/editor/PromptEditor.tsx`
- `web/src/components/chatbox/editor/extensions/AssetMention.ts`
- `web/src/components/chatbox/editor/extensions/AssetMentionSuggestion.ts`
- `web/src/components/chatbox/editor/serializePrompt.ts`
- `web/src/components/chatbox/editor/deserializePrompt.ts`
- targeted tests for the new editor pieces

Modify:
- `web/src/components/chatbox/Chatbox.tsx`
- `web/src/pages/AppPage.tsx`
- `web/src/styles/layout.css`
- existing chatbox/app-page tests

## Success Criteria

This design is successful when:
- the prompt area visually behaves like the official composer, with inline asset chips inside the text flow
- `@` insertion uses a preview-based candidate panel anchored near the editing content
- deleting a chip removes the related uploaded asset
- replay/edit flows restore the inline chips correctly
- backend APIs and stored task format remain unchanged
