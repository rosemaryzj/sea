# Seedance Session SSE Refresh Design

## Goal

Add a session-scoped server-sent events transport for pending task updates so the app can move from timer-first refresh to push-first refresh, while preserving the current polling path as an automatic fallback.

## Scope

This design covers the existing Gin backend and React frontend in this repository. It adds a session-scoped SSE endpoint, a frontend transport layer that prefers SSE when pending tasks exist, and a polling fallback path that remains available when SSE is unavailable or disconnected. It does not change persistence schema, does not remove existing detail/list APIs, and does not introduce true numeric provider progress.

## Current Context

The current app already has:
- cookie-backed session auth enforced by Gin middleware
- `GET /api/v1/video-tasks/:id` as the detail endpoint
- adaptive per-task polling with `submitted` and `processing` support
- a stable `mergeTaskUpdate` patch path in `AppPage`
- optional backend refresh hints (`polled_at` / `refresh_hint`)

This is a good base for introducing a transport abstraction because the frontend no longer depends on whole-list reloads to show task progress.

## Proposed Approach

Introduce SSE as a push-first transport for pending tasks, but keep polling as a first-class fallback.

The transport stack becomes:
1. if the user has no pending tasks, no live transport is opened
2. if pending tasks exist, the frontend tries a single session-scoped SSE connection
3. if the SSE connection is healthy, task updates arrive via stream events and polling remains disabled
4. if the SSE connection fails or closes unexpectedly, the frontend re-enables the existing polling hook for the same pending tasks
5. if SSE reconnects successfully later, polling is disabled again

This makes the transition incremental and safe.

## Backend Design

### 1. Session-Scoped Stream Endpoint

Add a protected endpoint:
- `GET /api/v1/video-tasks/stream`

Scope rules:
- the stream is bound to the current authenticated session
- only tasks belonging to that session's `apiKeyHash` may appear in the stream
- tasks from other API keys must never be emitted

### 2. Event Types

Use SSE event names plus JSON payloads.

Event names:
- `task.updated`
- `task.completed`
- `task.failed`
- `heartbeat`

Payload shape for task events:
- a complete task snapshot compatible with the existing frontend task mapping path
- include `polled_at` and `refresh_hint` when available

Payload shape for heartbeat:
```json
{
  "ts": "2026-04-11T12:00:00Z"
}
```

### 3. Stream Behavior

Connection lifecycle:
- response headers use `text/event-stream`, `no-cache`, and keep-alive semantics
- the server flushes after each event
- the server stops work when the request context is cancelled

Initial sync:
- after connection opens, the stream sends the current pending task snapshots for the session as `task.updated` events
- only pending tasks are sent on initial sync
- completed historical tasks are not replayed through SSE in this round

Update loop:
- backend maintains an in-memory view of the session's current pending task ids
- for each iteration, it refreshes only pending tasks and compares the latest snapshot to the previously emitted snapshot
- unchanged tasks are not re-emitted
- tasks that enter a terminal state emit `task.completed` or `task.failed` once, then are removed from the pending set

Heartbeats:
- emit `heartbeat` on a fixed interval to keep the connection alive through proxies and to help the frontend distinguish a quiet but healthy stream from a broken one

### 4. Internal Refresh Source

This round does not require a DB subscription or message bus.

The backend may implement the stream using a lightweight internal loop that:
- loads the session's current pending tasks from the repo
- refreshes them through the same provider-backed service path used by task detail
- emits only changed snapshots

This means SSE is push from the browser's perspective, but internally can still be built on controlled server-side polling.

That is acceptable for this phase because the main user-facing win is eliminating client-side list churn and timer orchestration.

## Frontend Design

### 1. Transport Layer

Add a task-update transport abstraction with two modes:
- `sse`
- `polling`

Rules:
- when there are no pending tasks, transport is `idle`
- when pending tasks appear, frontend attempts SSE first
- when SSE opens successfully, polling is disabled
- when SSE errors or closes unexpectedly, transport changes to `polling`
- when a later SSE reconnect succeeds, transport returns to `sse`

### 2. Event Handling

Task SSE events should reuse the existing patch path.

Rules:
- parse the incoming task snapshot
- map it to `TaskItem`
- call the existing single-task merge logic
- do not replace the entire task list
- ignore `heartbeat` for data purposes, but use it to mark the stream healthy

### 3. Connection Eligibility

Only open the stream when all of these are true:
- session is authenticated
- there is at least one task in `submitted` or `processing`
- the page is on the app workspace using the existing task view

When the pending task count drops to zero:
- close SSE if open
- disable polling transport
- return to `idle`

### 4. UX and State

The frontend should expose a small internal transport state:
- `idle`
- `connecting`
- `sse`
- `polling`

This state is primarily for logic and debugging. This round does not require a visible new badge unless the current UI already has a natural place for it.

### 5. Fallback Semantics

Fallback rules:
- do not fall back on every heartbeat gap immediately
- use connection error / close events as the main fallback trigger
- once in fallback polling mode, keep the existing adaptive polling behavior
- optionally retry SSE in the background after a fixed delay while polling remains active

## Testing Strategy

### Backend

Cover:
- unauthenticated stream requests are rejected by existing session middleware
- stream sends `task.updated` for initial pending tasks
- stream emits terminal event types when a task finishes or fails
- stream never emits tasks from another session owner
- stream emits heartbeat frames
- stream stops when request context is cancelled

### Frontend

Cover:
- no EventSource is created when there are no pending tasks
- pending tasks trigger SSE connection attempt
- incoming `task.updated` patches only the matching task
- SSE failure enables polling fallback
- SSE success disables polling fallback
- `heartbeat` does not mutate task data
- transport shuts down when pending task count reaches zero

## Rollout

This should ship in layers:
1. backend stream endpoint and tests
2. frontend EventSource transport and tests
3. integration of polling fallback and reconnect behavior
4. optional deployment after end-to-end local verification

## Non-Goals

This round does not include:
- replacing the existing HTTP detail endpoint
- removing polling completely
- websocket transport
- provider-native progress percentages
- durable event buses or cross-process pub/sub
- streaming completed history to newly opened pages
