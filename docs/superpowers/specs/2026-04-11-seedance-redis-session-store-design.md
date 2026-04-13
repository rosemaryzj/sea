# Seedance Redis Session Store Design

## Goal

Move backend login sessions from process memory into Redis so authenticated sessions survive `seedance` process restarts, while keeping the current cookie-based frontend contract unchanged and keeping API keys server-side only.

## Confirmed Decisions

- Session backend: Redis
- Deployment shape: single Redis instance on the same production host
- Redis bind address: `127.0.0.1`
- Session TTL: `24h`
- Expiry model: sliding expiration on authenticated access
- Redis persistence: `RDB + AOF`
- Redis outage behavior: fail closed; do not fall back to in-memory sessions
- Frontend contract: unchanged; continue using the current HttpOnly cookie session flow

## Current Context

The backend currently creates and stores sessions in process memory via `internal/auth/session.go`. The login handler issues a random cookie token and the middleware resolves that token against the in-memory map.

That design has one hard operational failure mode: any backend restart clears all active sessions. This is now the primary reliability gap for the login flow.

The current security posture is otherwise acceptable and should be preserved:
- API keys are never returned to the browser after login
- the browser stores only a random session token in an HttpOnly cookie
- task and asset ownership is already scoped by `api_key_hash`
- authenticated routes already rely on cookie-backed session middleware

## Recommended Architecture

Replace the in-memory session map with a Redis-backed session store behind the same session-store interface.

Flow:
1. `POST /api/v1/auth/login` validates the submitted API key as it does today
2. backend creates a random session token
3. backend stores session payload in Redis under a namespaced key
4. backend returns the same cookie to the browser
5. protected routes read the cookie token, fetch the session from Redis, and inject it into request context
6. successful reads refresh the Redis TTL to keep the session alive for another 24 hours
7. `POST /api/v1/auth/logout` deletes the Redis key and clears the cookie

This preserves the existing frontend behavior while removing the process-memory dependency.

## Session Data Model

### Redis key

- key pattern: `seedance:session:{token}`

### Redis value

Store a compact JSON object with the same logical fields already used in memory:
- `token`
- `api_key`
- `api_key_hash`
- `created_at`
- `last_access_at`

### TTL

- initial TTL: `24h`
- refresh on successful `Get`: reset back to `24h`

This gives sliding expiration without changing the cookie contract.

## Application Changes

### 1. Session Store Abstraction

Keep the current handler-facing contract, but make the backing implementation pluggable.

The store must continue to support:
- `Create(apiKey string) (Session, error)`
- `Get(token string) (Session, bool, error)`
- `Delete(token string) error`

Rationale:
- Redis operations can fail, so the current no-error in-memory contract is no longer sufficient
- fail-closed behavior requires surfacing Redis errors clearly instead of silently treating them as cache misses

### 2. Redis Session Store

Add a Redis implementation responsible for:
- generating the session token
- hashing the API key
- serializing/deserializing session JSON
- writing with TTL
- reading and refreshing TTL atomically enough for this use case
- deleting sessions on logout

Operationally acceptable refresh sequence:
- `GET`
- deserialize
- update `last_access_at`
- `SETEX` with refreshed TTL

This is sufficient here because the session payload is small and request volume is low.

### 3. Middleware Behavior

Protected route middleware should distinguish two cases:
- token not found in Redis -> `401 invalid session`
- Redis unavailable / command failure -> `503 session store unavailable`

This is important because you explicitly chose fail-closed semantics rather than silently degrading to memory or to anonymous access.

### 4. Login / Logout / Session APIs

No endpoint shape changes are required.

Behavior changes:
- login fails if Redis write fails
- session check fails with `503` if Redis read fails
- logout should still clear the cookie; if Redis delete fails, return an error rather than pretending logout succeeded

### 5. Startup Behavior

`cmd/server/main.go` should create the Redis client during startup and verify connectivity with a ping.

If Redis is unavailable:
- the backend process should fail startup
- no in-memory fallback should be created

This matches the selected operational model and avoids split-brain session behavior.

## Configuration

Add a `redis` section to `config.yaml` and corresponding typed config parsing:

- `addr`
- `password`
- `db`
- `key_prefix`
- `session_ttl_hours`

Example:

```yaml
redis:
  addr: "127.0.0.1:6379"
  password: "..."
  db: 0
  key_prefix: "seedance:session"
  session_ttl_hours: 24
```

Defaulting guidance:
- do not silently default to empty Redis config in production code paths
- explicit config is preferable because Redis is now required infrastructure

## Production Redis Deployment

Provision Redis on the same production host with these constraints:

- bind only to `127.0.0.1`
- protected mode enabled
- password authentication enabled
- `appendonly yes`
- RDB snapshots enabled via `save` rules
- systemd-managed service

This is not intended to become a shared multi-tenant Redis cluster. It is a local infrastructure dependency for `seedance` only.

## Security Properties

This design preserves the current API-key isolation model:
- the browser still never receives the API key after login
- Redis stores the API key server-side only
- Cookie contents remain opaque random session tokens
- task and asset ownership continues to be enforced via `api_key_hash`

Additional notes:
- Redis should not be exposed on public interfaces
- Redis password must live in backend config on the server, not in frontend code
- logs must not print session payloads or API keys

## Error Handling

### Login
- invalid API key format or provider validation failure -> existing `400/401` semantics remain
- Redis unavailable -> `503` with generic message such as `session store unavailable`

### Authenticated routes
- missing or invalid cookie -> `401 invalid session`
- Redis unavailable -> `503 session store unavailable`

### Logout
- if cookie is missing, continue returning success only if that remains current handler behavior
- if token exists but Redis delete fails, return `503`

Provider, MySQL, and TOS failures remain independent from the session-store layer.

## Testing Strategy

### Unit tests

Add tests for the Redis session store covering:
- create persists a session payload with TTL
- get returns stored session and refreshes TTL
- get returns miss when key does not exist
- delete removes the key
- serialization preserves `api_key_hash`

Prefer a mock Redis client or a thin store abstraction boundary so these tests stay deterministic.

### Handler / middleware tests

Update auth and router tests to cover:
- login returns `503` when store create fails
- protected routes return `503` when store get fails
- logout returns `503` when store delete fails
- existing happy-path cookie behavior still works

### Integration / operational verification

On production-like environment verify:
1. login succeeds
2. authenticated page reload still succeeds
3. restart `seedance`
4. authenticated session remains valid
5. restart Redis
6. session is lost as expected and login is required again

That last point is acceptable because persistence here is designed to survive backend restarts, not to provide permanent auth state under all Redis recovery scenarios.

## Rollout Plan

1. add Redis config model and dependency
2. add Redis-backed session store and store interface changes
3. update handlers and middleware for error-aware store calls
4. update tests
5. install and configure Redis on the production host
6. deploy backend with Redis config
7. verify login survives backend restart

## Non-Goals

This change does not include:
- moving task or asset data into Redis
- replacing MySQL persistence
- introducing JWTs
- multi-node Redis or Redis Sentinel
- user account system changes
- frontend login UI redesign
