# Seedance Token Copy Unification Design

## Goal

Unify all frontend token- and pricing-related copy so the app no longer shows stale placeholder-style token estimates in the composer and prompt stream, while preserving task-level token consumption where the backend actually returns it.

## Confirmed Scope

This change covers the current runtime app UI only. The goal is to remove conflicting copy such as `预估 120 Tokens` from input-side surfaces and keep a single, consistent distinction between:

1. model pricing (`¥x.xxx / 千 Tokens`)
2. task consumption (`实际消耗 xx Tokens` or `预估消耗 xx Tokens`)

## Current Problems

### Composer area

`web/src/components/composer/PromptComposer.tsx` still renders `预估消耗` plus a raw token number. This conflicts with the newer bottom rail and drawer pricing language, where the user expects model unit price rather than a placeholder estimate.

### Prompt stream

`web/src/components/results/PromptMessage.tsx` repeats token text inside the prompt bubble metadata. This duplicates information that belongs more naturally to the result card and makes the stream noisier.

### Result card

`web/src/components/results/ResultMessage.tsx` already has the right placement for task-level consumption, but its display logic should be treated as the canonical location for task token information.

### Control rail

`web/src/components/chatbox/ControlRail.tsx` already follows the desired direction by showing model unit pricing. That component should remain the pricing source for the compose area.

## Chosen Behavior

### Compose-side surfaces

Compose-side surfaces should show only model pricing, not per-task placeholder token counts.

- Bottom control rail keeps `¥0.046 / 千 Tokens`-style text.
- Composer footer stops showing `120 Tokens`-style values.
- If the composer still needs a meta slot visually, it should reuse pricing language instead of token count language.

### Prompt stream surfaces

Prompt bubbles should not display token usage. They keep only content that helps identify the submitted request:

- mode
- ratio
- resolution
- duration
- count

This keeps the stream lighter and avoids repeating consumption information before the task has completed.

### Result surfaces

Result cards remain the only place that shows task-level token usage.

Display priority:

1. if `actualTokens > 0`, show `实际消耗 {n} Tokens`
2. else if `displayTokens > 0`, show `预估消耗 {n} Tokens`
3. else hide the token row entirely

This avoids showing `待返回` and other placeholder copy that reads like unfinished UI.

## Data Flow

- `AppPage` continues to compute model pricing through `getModelPricePerThousand()` for compose-side display.
- Task payload mapping remains unchanged for `estimated_tokens`, `actual_tokens`, and `display_tokens`.
- No backend contract changes are required.

## Components To Modify

- `web/src/components/composer/PromptComposer.tsx`
  - replace token-estimate copy with pricing copy, or remove the old token slot if not needed
- `web/src/components/results/PromptMessage.tsx`
  - remove token usage from prompt metadata
- `web/src/components/results/ResultMessage.tsx`
  - hide token block when neither actual nor estimated values are available
- related tests in:
  - `web/src/components/chatbox/Chatbox.test.tsx`
  - `web/src/components/results/ResultMessage.test.tsx`
  - `web/src/App.integration.test.tsx`
  - any focused composer/prompt-stream tests affected by copy changes

## Testing Strategy

### Unit / component coverage

- composer no longer renders `120 Tokens`-style copy
- control rail still renders model pricing copy
- prompt message no longer renders token usage text
- result message shows actual token usage when available
- result message falls back to estimated usage when actual usage is missing
- result message hides token block entirely when both values are missing

### Runtime verification

Use browser verification to confirm the compose area no longer shows stale placeholder token numbers and the result card remains the only task-consumption surface.

## Non-Goals

- no backend schema or API changes
- no pricing model changes
- no redesign of the token estimation algorithm itself
- no broader visual refresh beyond the affected copy surfaces
