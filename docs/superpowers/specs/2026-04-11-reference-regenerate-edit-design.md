# Reference Result Re-Edit Design

## Goal

When the user clicks `重新编辑` on a succeeded reference-generation result, the composer should enter video-edit mode and restore the generated result video as the base video preview, matching the interaction pattern already used by `延长视频`.

## Current Behavior

- `restoreComposerFromTask()` rebuilds prompt, replay assets, seed origin, model, and generation params.
- `baseVideoAsset` is only created when the replay operation is not `generate`.
- Normal reference-generation tasks persist as `operation = generate`, so `重新编辑` restores text and assets but does not restore a base video preview.
- This creates an inconsistent experience: `延长视频` shows the referenced video preview, while `参考生成 -> 重新编辑` does not.

## Root Cause

The restore path currently infers whether a base video should exist from the stored operation alone. That works for `edit` and `extend`, but not for the user intent of “take this generated result and continue editing it”. In that case, the source task is still a generate task, but the restore action should transition the composer into edit mode.

## Recommended Approach

Use the restore action itself to determine the transition:

- If the user clicks `重新编辑` on a succeeded reference-generation result that has a `resultVideoUrl`, restore into `edit` mode.
- Build `baseVideoAsset` from that `resultVideoUrl`.
- Keep replay prompt, replay assets, model, params, and seed provenance intact.
- Keep `重新生成` unchanged; it should continue submitting the original task shape directly.

This is the smallest change that preserves existing data structures and aligns the UI with current `edit/extend` behavior.

## Alternatives Considered

### A. Recommended: convert reference-result re-edit into edit mode
- Pros: correct mental model, reuses existing base-video UI, smallest behavioral change, no fake asset injection.
- Cons: `重新编辑` becomes action-sensitive rather than purely replaying stored operation.

### B. Reinsert result video as a normal reference asset
- Pros: simpler state mutation.
- Cons: semantically wrong; the result video is a base video, not just another reference clip.

### C. Add a separate dedicated “edit from result” workflow
- Pros: explicit and extensible.
- Cons: more branches and more maintenance for the same user outcome.

## Desired Behavior

### Re-edit from succeeded reference result
- Trigger: user clicks `重新编辑` on a succeeded result whose original mode is `reference` and whose `resultVideoUrl` is non-empty.
- Composer state after restore:
  - `composerOperation = edit`
  - `baseVideoAsset = current result video`
  - prompt restored from replay prompt
  - replay assets restored as before
  - model and params restored as before
  - seed origin restored as before
- UI should show the same base-video preview strip used by edit/extend flows.

### Re-edit from other task types
- Existing behavior remains unchanged for:
  - existing `edit` tasks
  - existing `extend` tasks
  - draft tasks
  - failed tasks without a usable `resultVideoUrl`

### Regenerate
- No behavior change.
- `重新生成` still replays the original stored task configuration and should not force an edit transition.

## Implementation Notes

### Frontend state flow
- Adjust `restoreComposerFromTask()` in `web/src/pages/AppPage.tsx`.
- Detect the specific case:
  - source operation is `generate`
  - source mode is `reference`
  - task status is `succeeded`
  - `task.resultVideoUrl` is present
- In that case, override restore operation to `edit` and construct `baseVideoAsset` from the result video URL.
- Preserve `uploadedAssets` as the restored replay assets; do not inject the result video into that list.

### UI effect
- `Chatbox` and `ModeUploadSlots` already know how to render `baseVideoAsset`.
- No new UI component is needed.
- This is a state restoration bug fix, not a UI redesign.

## Error Handling

- If `resultVideoUrl` is empty, do not force edit mode.
- Fall back to current restore behavior.
- Do not block restore for older tasks that lack replay metadata.

## Testing

Add or update frontend integration coverage to prove:

1. Clicking `重新编辑` on a succeeded reference-generation result restores the prompt.
2. The composer switches into `edit` mode.
3. The result video appears as `baseVideoAsset` preview.
4. Existing replay assets still restore correctly.
5. `重新生成` behavior remains unchanged.

## Non-Goals

- No backend schema changes.
- No changes to task storage format.
- No changes to regenerate semantics.
- No new action button or new route.
