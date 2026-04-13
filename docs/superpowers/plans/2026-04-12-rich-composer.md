# Rich Composer Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current textarea composer with a TipTap-based rich composer that supports official-style inline asset chips, preview-based `@` insertion, destructive chip deletion, and history replay restoration while keeping the backend request format unchanged.

**Architecture:** Keep `AppPage.tsx` as the source of truth for assets, operation state, and generation parameters. Introduce a dedicated rich editor layer under `web/src/components/chatbox/editor/` that owns rendering and editor interactions, then bridge it to the existing app state through serialization/deserialization helpers. Migrate the current mention UI in `Chatbox.tsx` onto the new editor instead of continuing to evolve the textarea path.

**Tech Stack:** React 18, TipTap/ProseMirror, TypeScript, Vitest, Testing Library, existing PrimeReact shell, existing app state in `AppPage.tsx`.

---

## File Map

- Create: `web/src/components/chatbox/editor/PromptEditor.tsx`
  - TipTap host component for the prompt area.
- Create: `web/src/components/chatbox/editor/extensions/AssetMention.ts`
  - inline atomic asset chip node.
- Create: `web/src/components/chatbox/editor/extensions/AssetMentionSuggestion.tsx`
  - `@` candidate panel with preview thumbnails and insertion hooks.
- Create: `web/src/components/chatbox/editor/serializePrompt.ts`
  - editor JSON/doc -> backend-compatible plain string.
- Create: `web/src/components/chatbox/editor/deserializePrompt.ts`
  - plain prompt + asset list -> editor JSON/doc.
- Create: `web/src/components/chatbox/editor/editorTypes.ts`
  - focused editor-side types/helpers to avoid bloating `types/app.ts`.
- Modify: `web/src/components/chatbox/Chatbox.tsx`
  - replace `InputTextarea` path with `PromptEditor` integration.
- Modify: `web/src/pages/AppPage.tsx`
  - hold editor document state, synchronize with assets, replay state, and submit payloads.
- Modify: `web/src/styles/layout.css`
  - inline chip styles, editor surface states, suggestion popover styles.
- Modify: `web/package.json`
  - add TipTap dependencies.
- Test: `web/src/components/chatbox/Chatbox.test.tsx`
- Test: `web/src/pages/AppPage.test.tsx`
- Create: `web/src/components/chatbox/editor/PromptEditor.test.tsx`
- Create: `web/src/components/chatbox/editor/serializePrompt.test.ts`
- Create: `web/src/components/chatbox/editor/deserializePrompt.test.ts`

### Task 1: Add serialization/deserialization foundation

**Files:**
- Create: `web/src/components/chatbox/editor/editorTypes.ts`
- Create: `web/src/components/chatbox/editor/serializePrompt.ts`
- Create: `web/src/components/chatbox/editor/deserializePrompt.ts`
- Create: `web/src/components/chatbox/editor/serializePrompt.test.ts`
- Create: `web/src/components/chatbox/editor/deserializePrompt.test.ts`

- [ ] **Step 1: Write the failing serialization tests**
- Cover plain text serialization.
- Cover mixed text + asset mention serialization to `@标签` plain text.
- Cover tolerant handling when an asset mention payload is incomplete.

- [ ] **Step 2: Run focused serialization tests to verify failure**

Run: `cd web && npm run test -- src/components/chatbox/editor/serializePrompt.test.ts src/components/chatbox/editor/deserializePrompt.test.ts`
Expected: FAIL because the files do not exist yet.

- [ ] **Step 3: Write the failing deserialization tests**
- Cover `@图片1` reconstruction when matching assets exist.
- Cover `@首帧1` / `@尾帧1` reconstruction.
- Cover unmatched tokens falling back to plain text.

- [ ] **Step 4: Implement the minimal editor document helpers**
- Define a small internal editor document shape in `editorTypes.ts`.
- Implement `serializePrompt`.
- Implement `deserializePrompt`.
- Keep the implementation independent from TipTap runtime so tests stay fast.

- [ ] **Step 5: Run focused serialization/deserialization tests to verify pass**

Run: `cd web && npm run test -- src/components/chatbox/editor/serializePrompt.test.ts src/components/chatbox/editor/deserializePrompt.test.ts`
Expected: PASS.

### Task 2: Add TipTap prompt editor with inline asset chips

**Files:**
- Modify: `web/package.json`
- Create: `web/src/components/chatbox/editor/PromptEditor.tsx`
- Create: `web/src/components/chatbox/editor/extensions/AssetMention.ts`
- Create: `web/src/components/chatbox/editor/PromptEditor.test.tsx`

- [ ] **Step 1: Add a failing editor render test**
- Assert the editor renders inline asset mentions as non-text chip nodes.
- Assert the chip contains preview thumbnail when `previewUrl` exists.
- Assert chip falls back to media icon when preview is absent.

- [ ] **Step 2: Run focused editor tests to verify failure**

Run: `cd web && npm run test -- src/components/chatbox/editor/PromptEditor.test.tsx`
Expected: FAIL because the editor component and extension do not exist.

- [ ] **Step 3: Add TipTap dependencies**
- Add only the required packages for this scope.
- Avoid markdown or formatting extensions that are not needed.

- [ ] **Step 4: Implement the minimal TipTap editor shell**
- Create a plain text + inline asset mention editor.
- Add an `AssetMention` node extension.
- Accept initial document state and `onChange` callback.
- Render inline chip nodes with preview thumbnail.

- [ ] **Step 5: Run focused editor tests to verify pass**

Run: `cd web && npm run test -- src/components/chatbox/editor/PromptEditor.test.tsx`
Expected: PASS.

### Task 3: Add `@` suggestion flow and destructive deletion

**Files:**
- Create: `web/src/components/chatbox/editor/extensions/AssetMentionSuggestion.tsx`
- Modify: `web/src/components/chatbox/editor/PromptEditor.tsx`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `web/src/styles/layout.css`

- [ ] **Step 1: Write failing chatbox/editor tests for suggestion behavior**
- `@` trigger opens a left-anchored candidate panel.
- Candidate items show thumbnail preview.
- Selecting a candidate inserts a chip node.
- Backspace on a chip removes the corresponding asset through callback.

- [ ] **Step 2: Run the focused tests to verify failure**

Run: `cd web && npm run test -- src/components/chatbox/editor/PromptEditor.test.tsx src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because suggestion behavior and deletion wiring are incomplete.

- [ ] **Step 3: Implement the suggestion extension and deletion callbacks**
- Support typed `@` and external rail-trigger insertion flow.
- Anchor the panel to the left side of the input editing region.
- Keep preview thumbnails in one-line candidate rows.
- On chip deletion, emit the asset id so `AppPage` can remove the asset.

- [ ] **Step 4: Run the focused tests to verify pass**

Run: `cd web && npm run test -- src/components/chatbox/editor/PromptEditor.test.tsx src/components/chatbox/Chatbox.test.tsx`
Expected: PASS.

### Task 4: Integrate the rich editor into `Chatbox.tsx`

**Files:**
- Modify: `web/src/components/chatbox/Chatbox.tsx`
- Modify: `web/src/styles/layout.css`
- Modify: `web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Write failing chatbox integration tests**
- Uploaded assets appear inline in the editor body.
- The old textarea-specific DOM no longer drives mention rendering.
- `全部清空` remains available with existing behavior.

- [ ] **Step 2: Run focused chatbox tests to verify failure**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: FAIL because Chatbox still uses the textarea flow.

- [ ] **Step 3: Replace the textarea path with `PromptEditor`**
- Remove textarea-specific mention popover rendering.
- Keep current surrounding layout, rails, and upload tray intact.
- Ensure the visual treatment moves referenced chips into the editor body.

- [ ] **Step 4: Run focused chatbox tests to verify pass**

Run: `cd web && npm run test -- src/components/chatbox/Chatbox.test.tsx`
Expected: PASS.

### Task 5: Integrate app state, replay restoration, and submit serialization

**Files:**
- Modify: `web/src/pages/AppPage.tsx`
- Modify: `web/src/pages/AppPage.test.tsx`
- Modify: `web/src/components/chatbox/editor/deserializePrompt.ts`
- Modify: `web/src/components/chatbox/editor/serializePrompt.ts`

- [ ] **Step 1: Write failing app-page tests**
- Upload success inserts an inline mention into editor content.
- Removing an uploaded asset removes the matching mention node.
- `重新编辑` restores inline reference chips.
- `编辑视频 / 延长视频` restore `基准视频` chip.
- Submitting serializes rich content back to the existing prompt string.

- [ ] **Step 2: Run focused app-page tests to verify failure**

Run: `cd web && npm run test -- src/pages/AppPage.test.tsx`
Expected: FAIL because `AppPage` still assumes plain textarea text as the primary editing model.

- [ ] **Step 3: Implement app-state synchronization**
- Add editor document state in `AppPage.tsx`.
- Derive serialized `promptBody` from editor document.
- Update upload/remove/replay/clear-all flows to mutate both asset state and editor document through shared helpers.
- Keep API request shape unchanged.

- [ ] **Step 4: Run focused app-page tests to verify pass**

Run: `cd web && npm run test -- src/pages/AppPage.test.tsx`
Expected: PASS.

### Task 6: Final verification and deployment

**Files:**
- release artifacts only

- [ ] **Step 1: Run full frontend verification**

Run:
- `cd web && npm run test`
- `cd web && npm run build`
Expected: PASS.

- [ ] **Step 2: Deploy to production if requested**
- Create a new release directory under `/opt/seedance/releases/` on `115.190.239.73`.
- Copy the current production `seedance-server` and `config.yaml` into the new release.
- Sync the rebuilt `web/dist` into the new release.
- Repoint `/opt/seedance/current` to the new release.
- Restart `seedance` via systemd.

- [ ] **Step 3: Smoke-check production**

Run:
- `systemctl is-active seedance`
- `curl -I http://115.190.239.73:8080/`
Expected:
- service is `active`
- HTTP returns `200 OK`

## Notes

- This workspace is not currently a git repository, so commit steps are intentionally omitted.
- Subagent review is skipped because this session does not have explicit user authorization to spawn subagents.
- Keep scope narrow: only support text + asset mention nodes, not general rich-text formatting.
