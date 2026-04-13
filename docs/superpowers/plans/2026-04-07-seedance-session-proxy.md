# Seedance Session Proxy Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add in-memory session-based API-key proxying, auth endpoints, and per-request model execution metadata for Seedance 2.0 / 2.0-fast.

**Architecture:** Introduce a small auth/session module and middleware in front of the existing Gin APIs. Move Ark client construction to per-request API keys, return clear model-open errors directly, and persist both requested and executed model metadata.

**Tech Stack:** Go 1.23, Gin, `database/sql`, in-memory session store with `sync.RWMutex`, Volcengine Ark Go SDK, Go tests with `httptest` and `sqlmock`.

---

## File Map

- Create: `internal/auth/session.go`
- Create: `internal/auth/session_test.go`
- Create: `internal/http/middleware/auth.go`
- Create: `internal/http/middleware/auth_test.go`
- Create: `internal/http/handler/auth_handler.go`
- Create: `internal/http/handler/auth_handler_test.go`
- Modify: `internal/model/task.go`
- Modify: `internal/storage/mysql/video_task_repo.go`
- Modify: `internal/storage/mysql/video_task_repo_test.go`
- Create: `migrations/002_add_requested_executed_model_fields.sql`
- Modify: `internal/provider/volc/client.go`
- Modify: `internal/provider/volc/client_test.go`
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/service/video_task_service_test.go`
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`
- Modify: `cmd/server/main.go`

### Task 1: Add in-memory session store

**Files:**
- Create: `internal/auth/session.go`
- Create: `internal/auth/session_test.go`

- [ ] **Step 1: Write the failing session store tests**

```go
func TestSessionStore_CreateGetDelete(t *testing.T) {
	store := NewSessionStore(func() time.Time { return time.Unix(1, 0) })
	session := store.Create("api-key-1")
	if session.Token == "" {
		t.Fatal("Token is empty")
	}
	got, ok := store.Get(session.Token)
	if !ok || got.APIKey != "api-key-1" {
		t.Fatalf("Get() = %#v, %v", got, ok)
	}
	store.Delete(session.Token)
	if _, ok := store.Get(session.Token); ok {
		t.Fatal("expected deleted session")
	}
}
```

- [ ] **Step 2: Run the session store test to verify it fails**

Run: `go test ./internal/auth -run TestSessionStore_CreateGetDelete -v`
Expected: FAIL because the session store does not exist yet.

- [ ] **Step 3: Write the minimal session store**

Implementation sketch:
```go
type Session struct {
    Token        string
    APIKey       string
    CreatedAt    time.Time
    LastAccessAt time.Time
}

type SessionStore struct {
    mu    sync.RWMutex
    items map[string]Session
    nowFn func() time.Time
}
```

- [ ] **Step 4: Run the session store test again**

Run: `go test ./internal/auth -run TestSessionStore_CreateGetDelete -v`
Expected: PASS.

### Task 2: Add login/logout HTTP endpoints

**Files:**
- Create: `internal/http/handler/auth_handler.go`
- Create: `internal/http/handler/auth_handler_test.go`
- Create: `internal/http/middleware/auth.go`
- Create: `internal/http/middleware/auth_test.go`

- [ ] **Step 1: Write failing auth handler tests**

```go
func TestAuthHandler_Login(t *testing.T) {
    router := gin.New()
    router.POST("/api/v1/auth/login", NewAuthHandler(fakeSessionStore).Login)

    req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"ak-test"}`))
    req.Header.Set("Content-Type", "application/json")
    resp := httptest.NewRecorder()

    router.ServeHTTP(resp, req)
    if resp.Code != http.StatusOK {
        t.Fatalf("status = %d", resp.Code)
    }
}
```

- [ ] **Step 2: Run the auth handler tests to verify they fail**

Run: `go test ./internal/http/handler ./internal/http/middleware -run 'TestAuthHandler_Login|TestAuthMiddleware' -v`
Expected: FAIL because auth types do not exist yet.

- [ ] **Step 3: Implement login/logout and bearer-token middleware**

Behavior:
- login rejects empty API key with `400`
- login returns `session_token`
- logout deletes current session and returns success
- middleware extracts `Authorization: Bearer <token>`
- middleware stores session in Gin context

- [ ] **Step 4: Run auth package tests again**

Run: `go test ./internal/http/handler ./internal/http/middleware -run 'TestAuthHandler|TestAuthMiddleware' -v`
Expected: PASS.

### Task 3: Extend task schema for requested/executed model metadata

**Files:**
- Modify: `internal/model/task.go`
- Modify: `internal/storage/mysql/video_task_repo.go`
- Modify: `internal/storage/mysql/video_task_repo_test.go`
- Create: `migrations/002_add_requested_executed_model_fields.sql`

- [ ] **Step 1: Write failing repository tests for new model metadata**

```go
func TestVideoTaskRepo_CreatePersistsRequestedAndExecutedModel(t *testing.T) {
    // expect requested_model, executed_model, fallback_used, fallback_reason in insert args
}
```

- [ ] **Step 2: Run repository tests to verify failure**

Run: `go test ./internal/storage/mysql -run 'TestVideoTaskRepo_' -v`
Expected: FAIL because the new fields are not persisted yet.

- [ ] **Step 3: Add migration, model fields, and repository support**

Schema additions:
```sql
ALTER TABLE video_tasks
  ADD COLUMN requested_model VARCHAR(64) NOT NULL DEFAULT '',
  ADD COLUMN executed_model VARCHAR(64) NOT NULL DEFAULT '',
  ADD COLUMN fallback_used TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN fallback_reason TEXT NOT NULL;
```

- [ ] **Step 4: Run repository tests again**

Run: `go test ./internal/storage/mysql -v`
Expected: PASS.

### Task 4: Make the provider layer use per-session API keys

**Files:**
- Modify: `internal/provider/volc/client.go`
- Modify: `internal/provider/volc/client_test.go`

- [ ] **Step 1: Write a failing provider test for per-call API key usage**

```go
func TestClient_CreateVideoTaskUsesProvidedAPIKey(t *testing.T) {
    // assert Authorization header is built from supplied key
}
```

- [ ] **Step 2: Run the provider tests to verify they fail**

Run: `go test ./internal/provider/volc -run 'TestClient_' -v`
Expected: FAIL because the provider API still assumes a fixed embedded client.

- [ ] **Step 3: Refactor provider client to support request-scoped API keys**

Direction:
- either store only `baseURL` and construct the Ark client per call
- or introduce a provider factory that returns a client for an API key

Keep:
- role-based content payloads
- model normalization logic

- [ ] **Step 4: Run provider tests again**

Run: `go test ./internal/provider/volc -v`
Expected: PASS.

### Task 5: Add fallback logic in video task service

**Files:**
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Write failing service tests for fallback behavior**

```go
func TestVideoTaskService_CreateFallsBackToSeedance15ProWhenModelNotOpen(t *testing.T) {
    // first provider call returns ModelNotOpen
    // second provider call succeeds with 2.0-fast
    // assert requested/executed model and fallback flags
}
```

- [ ] **Step 2: Run the service test to verify it fails**

Run: `go test ./internal/service -run 'TestVideoTaskService_CreateFallsBackToSeedance15ProWhenModelNotOpen' -v`
Expected: FAIL because fallback is not implemented yet.

- [ ] **Step 3: Implement narrow fallback classification and retry**

Rules:
- fallback only for 2.0 / 2.0-fast requests
- fallback only for model-open / endpoint-not-found style errors
- retry exactly once with `Doubao-Seedance-2.0-fast`
- persist requested/executed model and fallback fields

- [ ] **Step 4: Run service tests again**

Run: `go test ./internal/service -v`
Expected: PASS.

### Task 6: Protect routes and expose auth APIs

**Files:**
- Modify: `internal/router/router.go`
- Modify: `internal/router/router_test.go`
- Modify: `cmd/server/main.go`

- [ ] **Step 1: Write failing router tests**

```go
func TestNewRouter_ProtectsTaskRoutes(t *testing.T) {
    // GET/POST video task routes without auth should return 401
}
```

- [ ] **Step 2: Run the router tests to verify they fail**

Run: `go test ./internal/router -run 'TestNewRouter' -v`
Expected: FAIL because the routes are not protected yet.

- [ ] **Step 3: Register session store, auth handler, middleware, and protected groups**

Routes:
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- protected task routes under `/api/v1`

- [ ] **Step 4: Run router tests again**

Run: `go test ./internal/router -v`
Expected: PASS.

### Task 7: Update task handler responses to expose fallback metadata

**Files:**
- Modify: `internal/http/handler/video_task_handler.go`
- Modify: `internal/http/handler/video_task_handler_test.go`

- [ ] **Step 1: Write failing handler tests for response payload shape**

```go
func TestVideoTaskHandler_CreateReturnsRequestedAndExecutedModel(t *testing.T) {
    // assert response JSON includes requested_model, executed_model, fallback_used
}
```

- [ ] **Step 2: Run handler tests to verify they fail**

Run: `go test ./internal/http/handler -run 'TestVideoTaskHandler_Create' -v`
Expected: FAIL because the fields are not exposed yet.

- [ ] **Step 3: Update request/response mapping**

Requirements:
- keep existing create request shape
- expose requested/executed model and fallback metadata in responses

- [ ] **Step 4: Run handler tests again**

Run: `go test ./internal/http/handler -v`
Expected: PASS.

### Task 8: Run full verification and live checks

**Files:**
- Modify: none

- [ ] **Step 1: Run the full automated suite**

Run: `go test ./... -v`
Expected: PASS.

- [ ] **Step 2: Apply the new migration**

Run:
```bash
MYSQL_PWD='eversecq1w2E#R$' mysql -h rm-0jl3x14mdj144p34fco.mysql.rds.aliyuncs.com -u rosemary seedance < migrations/002_add_requested_executed_model_fields.sql
```
Expected: migration applies successfully.

- [ ] **Step 3: Start the server and test login**

Run:
```bash
go run ./cmd/server
curl -sS -X POST http://127.0.0.1:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"api_key":"<real-ark-api-key>"}'
```
Expected: receive `session_token`.

- [ ] **Step 4: Verify direct task access is protected**

Run:
```bash
curl -sS http://127.0.0.1:8080/api/v1/video-tasks
```
Expected: `401 invalid session`.

- [ ] **Step 5: Verify `Doubao-Seedance-2.0-fast` can create a task**

Run: authenticated create request with `model=Doubao-Seedance-2.0-fast`
Expected: task enters `submitted` or `processing`.

- [ ] **Step 6: Verify model-open errors are returned directly**

Run: authenticated create request with `model=Doubao-Seedance-2.0-fast`
Expected:
- backend returns a clear model-open error when the account has not opened the model
- task response/list keeps `requested_model=Doubao-Seedance-2.0-fast`
- `executed_model=Doubao-Seedance-2.0-fast` only when create succeeds
- `fallback_used=false`

- [ ] **Step 7: Verify logout invalidates the session**

Run:
```bash
curl -sS -X POST http://127.0.0.1:8080/api/v1/auth/logout \
  -H "Authorization: Bearer <session_token>"
```
Then re-run a protected route with the same token.
Expected: `401 invalid session`.

---

Plan complete and saved to `docs/superpowers/plans/2026-04-07-seedance-session-proxy.md`. Ready to execute?
