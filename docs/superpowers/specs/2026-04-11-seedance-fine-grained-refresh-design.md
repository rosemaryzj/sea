# Seedance Fine-Grained Refresh Design

## Goal

Reduce task-list flicker and coarse refresh behavior by moving the app from list-wide polling cadence to per-task polling with backoff, while keeping the current task-detail API contract stable and optionally adding lightweight backend refresh hints for future SSE migration.

## Scope

This design covers the existing Gin + React app in this repository. It focuses on the task refresh path for generation history and in-progress cards. It does not add SSE/WebSocket delivery in this round, does not change persistence schema, and does not change the core video generation request flow.

## Current Context

The current implementation already avoids full-page reloads, but refresh behavior is still coarse:
- frontend polling lives in `web/src/hooks/useTaskPolling.ts`
- the hook currently polls on a single fixed `5000ms` interval
- only `processing` tasks are polled
- the polling effect rebuilds from the current `tasks` array
- backend task detail refresh happens lazily in `internal/service/video_task_service.go` only for `submitted` and `processing` tasks
- provider task query currently surfaces status, result URLs, errors, and token usage, but not real numeric progress

This means the current UX problem is not true page reload, but overly blunt scheduling and state merge behavior.

## Proposed Approach

Keep the current polling model for now, but refactor it into a task-centric refresh layer.

The new refresh model has three parts:
1. frontend polling becomes per-task instead of one shared interval across the pending task set
2. task cadence becomes adaptive, with shorter polling right after submission and slower polling as a task ages
3. backend task detail responses may optionally expose lightweight refresh hints, but the existing response contract remains valid without them

This gives immediate UX gains without committing the project to SSE/WebSocket delivery before the state model is ready.

## Refresh Model

### 1. Pending Task Eligibility

Pending tasks are:
- `submitted`
- `processing`

Completed tasks are not scheduled again:
- `succeeded`
- `failed`

Draft items or optimistic local rows without a server task id remain outside the scheduler.

### 2. Per-Task Scheduler

Each pending task owns its own polling lifecycle keyed by `task.id`.

Rules:
- only one in-flight request per task at a time
- scheduling is resilient to list re-renders; a task should not restart its timer just because unrelated tasks changed
- when a task reaches `succeeded` or `failed`, its scheduler stops immediately
- when a task disappears from the visible list, its scheduler is cleaned up

This replaces the current shared timer pattern and prevents a single list update from re-timing every task.

### 3. Adaptive Poll Cadence

Recommended cadence:
- fresh `submitted` or newly entered `processing`: `1500ms`
- still active after a few successful polls: `2500ms`
- long-running active tasks: `4000ms`
- very long-running active tasks: `6000ms`

Cadence is based on task-local observation, not global list state.

A simple deterministic rule is sufficient for this round. For example:
- polls 1-3: `1500ms`
- polls 4-6: `2500ms`
- polls 7-12: `4000ms`
- polls 13+: `6000ms`

If the backend later returns a hint such as `next_poll_after_ms`, that value can override the default schedule.

## Frontend State Model

### 1. Patch By Task ID

Refresh merges must update only the changed task.

Rules:
- merge by `task.id`
- preserve existing array order unless business logic explicitly reorders results
- preserve stable React keys so cards do not remount on ordinary refresh
- do not replace the entire task collection when only one task changed

### 2. Visual State Separation

Network state and animation state should not be the same concern.

Rules:
- progress shimmer / ripple / processing motion stays local to the result card component
- polling success should only update card data, not recreate its visual shell
- completion transitions use a light local fade, not a list-wide rerender effect

This prevents the “whole stream blink” feeling even when multiple tasks update near the same time.

### 3. Manual Refresh

Manual refresh remains a local action:
- only pending tasks are refreshed
- manual refresh should trigger the same task-level update path as automatic polling
- it must not force a whole-page reload or a whole-list refetch

## Backend Contract

### 1. Keep Current Detail Endpoint

`GET /api/v1/video-tasks/:id` remains the authoritative detail endpoint.

The current fields remain unchanged and continue to power the frontend.

### 2. Optional Compatible Refresh Hints

This round may add lightweight optional fields to the detail payload:

```json
{
  "polled_at": "2026-04-11T12:00:00Z",
  "refresh_hint": {
    "phase": "processing",
    "next_poll_after_ms": 2500
  }
}
```

Rules:
- these fields are optional
- omission must not break the frontend
- no persistence change is required
- values are advisory only; frontend keeps a safe fallback schedule

### 3. No Fake Provider Progress

The backend must not fabricate a numeric provider progress percentage.

If the provider only exposes coarse state, the API should continue exposing coarse state. Any richer-looking progress bar in the UI must be clearly treated as estimated presentation state, not real backend truth.

## Error Handling

Refresh failures should degrade locally.

Rules:
- one failed poll does not remove or reset a task card
- repeated transient refresh failures back off naturally via the scheduler
- terminal backend task states still come from the server response, not from client-side timeout guesses
- the UI should not flash a global error banner for a single transient refresh miss unless the user manually requested refresh

## Testing Strategy

### Frontend

Cover:
- `submitted` tasks are polled
- `processing` tasks are polled
- `succeeded` and `failed` tasks are not polled
- one task update does not force unrelated tasks through the update callback
- repeated polls for the same task use backoff
- a completed task stops further scheduling
- unmounted or removed tasks clean up pending timers

### Backend

If refresh hints are added, cover:
- handler serialization includes `polled_at` / `refresh_hint` when expected
- existing clients remain valid when hints are absent
- service refresh behavior for `submitted` and `processing` remains unchanged

## Rollout

This should be shipped in two internal layers within one change set:
1. refactor frontend polling and merge behavior
2. optionally add backend hint fields if the implementation stays low-risk

If backend hints create unnecessary scope pressure, the frontend refactor should still ship on its own.

## Non-Goals

This round does not include:
- SSE
- WebSocket push updates
- database schema changes
- synthetic percentage progress stored in persistence
- full task-list refetch on a timer
- changing provider model selection behavior
