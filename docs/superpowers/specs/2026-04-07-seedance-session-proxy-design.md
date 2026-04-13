# Seedance Session Proxy Design

## Background

Current backend already supports:
- TOS asset upload
- MySQL task persistence
- Ark video task create/query
- frontend-facing Gin APIs

But the current implementation uses a fixed server-side API key from `config.yaml` and directly returns provider errors. That does not satisfy the new requirements:
- user-provided API keys
- safer API-key handling
- no frontend direct calls to Ark
- support only `Doubao-Seedance-2.0` / `Doubao-Seedance-2.0-fast`
- clearer response fields for requested vs executed model

## Confirmed Scope

### In scope
- add in-memory login session for user API keys
- add auth APIs for login/logout
- require session token for video-task APIs
- keep asset upload behind backend
- create Ark clients per request using the session API key
- return a clear provider-capability error when the requested 2.0-series model is not open
- record requested model and executed model in MySQL; keep fallback fields only for schema compatibility
- avoid persisting API keys and avoid logging them
- use `Doubao-Seedance-2.0` / `Doubao-Seedance-2.0-fast` for live verification

### Out of scope
- persistent auth/session store
- multi-user account system
- front-end page implementation
- refresh tokens / cookie login
- provider callback support

## Recommended Architecture

Use a session-based backend proxy.

Flow:
1. frontend sends API key once to backend login endpoint
2. backend creates an in-memory session and returns a random session token
3. frontend sends the session token for subsequent backend API calls
4. backend resolves the session, builds an Ark client with that session's API key, and calls Ark on the user's behalf
5. if the requested model is unavailable because the account has not opened it, backend returns a clear error directly
6. backend persists both the requested model and the executed model so frontend can explain what happened

This satisfies the privacy goal better than frontend direct calls because the browser no longer talks to Ark and the API key does not repeatedly traverse frontend requests after login.

## Security And Privacy

### API key handling
- API key is accepted only by `POST /api/v1/auth/login`
- API key is stored in memory only
- API key is never written to MySQL
- API key is never returned by any response
- API key is never logged
- logout removes the session immediately
- server restart invalidates all sessions

### Request metadata handling
- frontend no longer calls Ark directly
- backend does not deliberately collect or persist client IP, user agent, or device information
- backend does not forward client-identifying metadata in provider request bodies
- unavoidable network-layer information exists between backend and Ark, but user browser information is not intentionally propagated through the application layer

## API Design

### 1. Login

`POST /api/v1/auth/login`

Request:
```json
{
  "api_key": "..."
}
```

Behavior:
- validate non-empty
- create a random session token
- optionally perform lightweight local format validation only; do not force a provider call at login

Response:
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "session_token": "...",
    "expires_in": 0
  },
  "request_id": "..."
}
```

Notes:
- `expires_in` can be `0` or omitted to mean in-memory session without TTL for now

### 2. Logout

`POST /api/v1/auth/logout`

Headers:
- `Authorization: Bearer <session_token>`

Behavior:
- remove session from in-memory store
- return success even if the session is already gone

### 3. Protected task APIs

These endpoints require `Authorization: Bearer <session_token>`:
- `POST /api/v1/video-tasks`
- `GET /api/v1/video-tasks/:id`
- `GET /api/v1/video-tasks`
- optionally `POST /api/v1/assets` as well, to keep the whole tool behind login

If token is missing or invalid:
```json
{
  "code": 401,
  "message": "invalid session",
  "request_id": "..."
}
```

## Task Creation Behavior

### Supported input models

Frontend may still submit:
- `Doubao-Seedance-2.0`
- `Doubao-Seedance-2.0-fast`

Backend maps them to provider model IDs:
- `Doubao-Seedance-2.0` -> `doubao-seedance-2-0-260128`
- `Doubao-Seedance-2.0-fast` -> `doubao-seedance-2-0-fast-260128`

### Model-open handling

On create:
1. try the requested model first
2. if provider returns a model-unavailable error equivalent to:
   - `ModelNotOpen`
   - `InvalidEndpointOrModel.NotFound`
3. return a clear “当前账号未开通 <model>” style error

Do not auto-retry with another model.

## Data Model Changes

Extend `video_tasks` with:
- `requested_model` - frontend requested model
- `executed_model` - actual submitted model after normalization
- `fallback_used` - compatibility field, should stay `false`
- `fallback_reason` - compatibility field, should stay empty

Keep existing `model` temporarily only if needed for compatibility, but the preferred contract is:
- `requested_model`
- `executed_model`

If minimizing churn is more important, repurpose current `model` as requested model and add the new fields for executed model + fallback metadata.

## Service Layer Changes

### Session service
- create session
- get session by token
- delete session
- update last access time

Implementation can be a concurrency-safe in-memory map with `sync.RWMutex`.

### Video task service
- accept requested model from handler
- fetch provider client using session API key
- attempt provider call
- detect model-open provider errors
- return a clear capability error without retry
- persist requested/executed model metadata

## Provider Layer Changes

Current provider client stores a single Ark client in struct state.

That must change to support per-session API keys.

Recommended change:
- replace long-lived client state with a lightweight factory or stateless helper
- construct an Ark client from `(baseURL, apiKey)` for each create/query call, or inject a per-request client instance from service code

This avoids sharing the configured API key across users.

## HTTP Response Changes

Task responses should include:
- `requested_model`
- `executed_model`
- `fallback_used`
- `fallback_reason`

Example:
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "id": "task-1",
    "requested_model": "Doubao-Seedance-2.0-fast",
    "executed_model": "Doubao-Seedance-2.0-fast",
    "fallback_used": true,
    "fallback_reason": "requested model not open for current account",
    "status": "submitted"
  },
  "request_id": "..."
}
```

## Testing Strategy

### Unit tests
- session store create/get/delete
- auth handlers login/logout
- auth middleware valid/invalid token cases
- model-open error classification for provider errors
- service behavior when requested model succeeds
- service behavior when requested model fails because the model is not open
- service behavior when requested model fails for generic provider reasons
- repository persistence for new fields

### Integration verification
- login with real API key
- create task using `Doubao-Seedance-2.0`
- create task using `Doubao-Seedance-2.0-fast`
- list task records and confirm requested/executed model fields
- logout and verify protected endpoints reject the old token

## Risks And Mitigations

### Risk: provider error matching is too loose
Mitigation:
- keep model-open error matching narrow and explicit
- unit test exact provider error payloads already observed

### Risk: session token leaks in frontend storage
Mitigation:
- keep frontend token in memory only later
- backend design already supports short-lived in-memory session semantics

### Risk: schema migration churn
Mitigation:
- additive migration only
- keep old fields compatible until frontend switches

## Open Implementation Note

The workspace is not a git repository, so the usual spec commit step cannot be performed here. The spec is still saved locally and can be reviewed before implementation.
