# Seedance Redis Session Store Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the in-memory auth session store with a Redis-backed store so login sessions survive backend restarts without changing the frontend cookie contract.

**Architecture:** Introduce an error-aware session store interface in `internal/auth`, add a Redis implementation with 24-hour sliding TTL, wire Redis config and startup validation into `cmd/server`, and update auth handlers plus middleware to fail closed with `503` when Redis is unavailable. Production rollout includes installing a local Redis service on the app host with `RDB + AOF`, localhost-only binding, and password auth.

**Tech Stack:** Go, Gin, Redis (`github.com/redis/go-redis/v9`), YAML config, systemd, existing Go test suite.

---

## File Map

### Create
- `internal/auth/redis_session_store.go` - Redis-backed session store implementation
- `internal/auth/redis_session_store_test.go` - Redis session store tests using a Redis mock or deterministic fake
- `docs/superpowers/specs/2026-04-11-seedance-redis-session-store-design.md` - approved design spec already written

### Modify
- `internal/auth/session.go` - promote the session store contract into an interface and keep session model helpers
- `internal/auth/session_test.go` - adjust tests for interface or retained helpers after store split
- `internal/config/config.go` - add Redis config model and parsing
- `internal/http/handler/auth_handler.go` - handle store errors on create/delete
- `internal/http/handler/auth_handler_test.go` - add failing-store coverage and adapt fake store interface
- `internal/http/middleware/auth.go` - distinguish invalid session from session-store failure
- `internal/http/middleware/auth_test.go` - add store-failure `503` coverage
- `internal/router/router.go` - depend on session store interface rather than concrete in-memory type
- `internal/router/router_test.go` - adapt router wiring to interface-aware store
- `cmd/server/main.go` - initialize Redis client/store, ping Redis, fail startup if unavailable
- `config.yaml` - add Redis section for local/prod configuration
- `go.mod` / `go.sum` - add Redis dependency
- optional deployment script or release packaging files if they currently embed full config snapshots

### External / Production
- `/etc/redis/redis.conf` or distro-equivalent Redis config on `115.190.239.73`
- systemd-managed `redis-server` service on `115.190.239.73`
- production `/opt/seedance/current/config.yaml`

---

### Task 1: Define the error-aware session-store contract

**Files:**
- Modify: `internal/auth/session.go`
- Test: `internal/auth/session_test.go`

- [ ] **Step 1: Write the failing contract-oriented test updates**

Update `internal/auth/session_test.go` so it no longer depends on the current concrete in-memory map implementation as the only store shape. Keep coverage for `HashAPIKey` and context round-trip, and add assertions that a store contract can return errors.

- [ ] **Step 2: Run the focused auth tests to verify failure**

Run: `go test ./internal/auth ./internal/http/middleware ./internal/http/handler ./internal/router`
Expected: FAIL because handlers and middleware still expect the old no-error `Create/Get/Delete` signatures.

- [ ] **Step 3: Refactor `internal/auth/session.go` to expose interface + session model only**

Implement:
- `type Store interface { Create(apiKey string) (Session, error); Get(token string) (Session, bool, error); Delete(token string) error }`
- keep `Session`, `WithSession`, `SessionFromContext`, `HashAPIKey`
- move or remove the old in-memory map implementation so no production path depends on it

- [ ] **Step 4: Re-run the focused auth tests**

Run: `go test ./internal/auth ./internal/http/middleware ./internal/http/handler ./internal/router`
Expected: still FAIL, but now specifically in middleware/handler call sites that need to adopt the new interface.

- [ ] **Step 5: Commit**

```bash
git add internal/auth/session.go internal/auth/session_test.go
 git commit -m "refactor: define error-aware session store contract"
```

### Task 2: Add Redis config and startup wiring

**Files:**
- Modify: `internal/config/config.go`
- Modify: `cmd/server/main.go`
- Modify: `config.yaml`
- Modify: `go.mod`
- Modify: `go.sum`

- [ ] **Step 1: Write the failing startup/config tests**

Add or extend tests around config parsing and server wiring so Redis config is required and startup fails when Redis ping cannot succeed.

If no `cmd/server` tests exist yet, add a minimal unit around a small extracted constructor/helper rather than directly testing `main()`.

- [ ] **Step 2: Run the targeted startup/config tests to verify failure**

Run: `go test ./internal/config ./cmd/server`
Expected: FAIL because Redis config fields and startup checks do not exist.

- [ ] **Step 3: Implement Redis config model and startup ping**

Add to `internal/config/config.go`:
- `RedisConfig`
- fields: `addr`, `password`, `db`, `key_prefix`, `session_ttl_hours`

Update `cmd/server/main.go` to:
- construct a Redis client
- ping Redis during startup
- build the Redis session store
- abort startup if ping fails

Add `github.com/redis/go-redis/v9` to `go.mod`.

Update `config.yaml` with the new Redis section.

- [ ] **Step 4: Re-run startup/config tests**

Run: `go test ./internal/config ./cmd/server`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add internal/config/config.go cmd/server/main.go config.yaml go.mod go.sum
 git commit -m "feat: wire redis session config and startup validation"
```

### Task 3: Implement the Redis session store with sliding TTL

**Files:**
- Create: `internal/auth/redis_session_store.go`
- Create: `internal/auth/redis_session_store_test.go`

- [ ] **Step 1: Write the failing Redis store tests**

Add tests covering:
- create persists session payload with non-empty token and hashed API key
- get returns a stored session and refreshes TTL / updates `last_access_at`
- get miss returns `(Session{}, false, nil)`
- delete removes key
- Redis client failure paths return errors

Prefer `redismock` or a similarly deterministic approach; do not depend on a live Redis daemon in unit tests.

- [ ] **Step 2: Run the Redis store tests to verify failure**

Run: `go test ./internal/auth -run RedisSessionStore -v`
Expected: FAIL because the store implementation does not exist.

- [ ] **Step 3: Implement `RedisSessionStore`**

Implement:
- constructor with client, prefix, TTL, and clock
- JSON serialization for session payload
- `Create()` with generated UUID token and `SETEX`
- `Get()` with `GET`, decode, bump `last_access_at`, and refresh TTL
- `Delete()` with `DEL`

Keep behavior fail-closed on Redis command errors.

- [ ] **Step 4: Re-run the Redis store tests**

Run: `go test ./internal/auth -run RedisSessionStore -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add internal/auth/redis_session_store.go internal/auth/redis_session_store_test.go
 git commit -m "feat: add redis-backed session store"
```

### Task 4: Update auth handlers and middleware for store errors

**Files:**
- Modify: `internal/http/handler/auth_handler.go`
- Modify: `internal/http/handler/auth_handler_test.go`
- Modify: `internal/http/middleware/auth.go`
- Modify: `internal/http/middleware/auth_test.go`
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`

- [ ] **Step 1: Write the failing handler/middleware tests**

Add tests that assert:
- login returns `503` when `Create` fails
- logout returns `503` when `Delete` fails
- middleware returns `503` when `Get` errors
- missing token and not-found token still return `401`
- router wiring still preserves the authenticated happy path

- [ ] **Step 2: Run the focused HTTP tests to verify failure**

Run: `go test ./internal/http/handler ./internal/http/middleware ./internal/router -v`
Expected: FAIL because current code does not handle store errors and router types are too concrete.

- [ ] **Step 3: Implement error-aware auth flow**

Update interfaces and implementations so:
- handler store dependency uses `auth.Store`
- login returns `503 session store unavailable` when `Create` fails
- logout returns `503 session store unavailable` when `Delete` fails
- middleware returns `503 session store unavailable` when `Get` errors
- router dependencies accept `auth.Store`

- [ ] **Step 4: Re-run the focused HTTP tests**

Run: `go test ./internal/http/handler ./internal/http/middleware ./internal/router -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add internal/http/handler/auth_handler.go internal/http/handler/auth_handler_test.go internal/http/middleware/auth.go internal/http/middleware/auth_test.go internal/router/router.go internal/router/router_test.go
 git commit -m "feat: fail closed on redis session-store errors"
```

### Task 5: Run full backend verification

**Files:**
- No code changes required unless failures expose regressions

- [ ] **Step 1: Run the full backend test suite**

Run: `go test ./...`
Expected: PASS

- [ ] **Step 2: If failures appear, fix them minimally and re-run `go test ./...`**

Do not move on until the suite is green.

- [ ] **Step 3: Build the backend binary**

Run: `go build ./cmd/server`
Expected: PASS

- [ ] **Step 4: Commit any follow-up fixes**

```bash
git add <files>
 git commit -m "test: stabilize redis session migration"
```

### Task 6: Provision Redis on the production server

**Files / Systems:**
- Production host `115.190.239.73`
- Redis system config
- Production `config.yaml`

- [ ] **Step 1: Install Redis and create a hardened local-only config**

On the server:
- install `redis-server`
- bind `127.0.0.1`
- enable protected mode
- set a password
- enable `appendonly yes`
- keep RDB `save` rules enabled

- [ ] **Step 2: Start and verify Redis**

Run on server:
- `systemctl enable --now redis`
- `redis-cli -a '<password>' PING`
Expected: `PONG`

- [ ] **Step 3: Update production `config.yaml` for Redis**

Set:
- `redis.addr: 127.0.0.1:6379`
- `redis.password`
- `redis.db: 0`
- `redis.key_prefix: seedance:session`
- `redis.session_ttl_hours: 24`

- [ ] **Step 4: Deploy the new backend release and restart `seedance`**

Run the established release packaging/deploy flow.

- [ ] **Step 5: Verify runtime behavior on production**

Check:
- app root returns `200`
- login succeeds
- session survives `systemctl restart seedance`
- logout clears session

### Task 7: Perform explicit session-survival verification

**Files / Systems:**
- Production host `115.190.239.73`
- Browser or scripted HTTP client against `http://115.190.239.73:8080`

- [ ] **Step 1: Capture a fresh authenticated cookie via login**

Use either browser flow or scripted `curl` with cookie jar.

- [ ] **Step 2: Verify `/api/v1/auth/session` succeeds before restart**

Expected: `200` and `authenticated: true`

- [ ] **Step 3: Restart only the backend service**

Run: `systemctl restart seedance`

- [ ] **Step 4: Re-check `/api/v1/auth/session` using the same cookie jar**

Expected: still `200` and `authenticated: true`

- [ ] **Step 5: Record the result in the final handoff**

Include the exact production verification commands and outcomes.
