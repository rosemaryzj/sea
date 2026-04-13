# Seedance GORM Migration Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current `database/sql` MySQL integration with GORM, migrate the repositories to standard GORM usage, enable startup `AutoMigrate`, and enforce a connection pool with `MaxOpenConns = 80`.

**Architecture:** Introduce a GORM bootstrap path in `cmd/server`, add explicit GORM record structs for `video_tasks` and `assets`, rewrite repository methods to use `*gorm.DB`, and configure the underlying `sql.DB` pool through GORM. Startup must fail if DB open, ping, or `AutoMigrate` fails.

**Tech Stack:** Go, GORM, MySQL, existing Gin service/repository architecture, Go test suite.

---

## File Map

### Create
- `internal/storage/mysql/models.go` - GORM record structs and table names for `video_tasks` and `assets`
- `internal/storage/mysql/gorm_helpers_test.go` - shared test setup helpers for GORM-backed repository tests, if needed

### Modify
- `cmd/server/main.go` - replace direct `database/sql` bootstrap with GORM bootstrap and pool setup
- `cmd/server/main_test.go` - add DB bootstrap and pool-setting tests
- `internal/storage/mysql/video_task_repo.go` - migrate from `*sql.DB` + hand-written SQL to `*gorm.DB`
- `internal/storage/mysql/video_task_repo_test.go` - replace `sqlmock` expectations with GORM-compatible repository tests
- `internal/storage/mysql/asset_repo.go` - migrate to `*gorm.DB`
- `internal/storage/mysql/asset_repo_test.go` - migrate tests away from raw `sqlmock` query expectations
- `go.mod` - add `gorm.io/gorm` and `gorm.io/driver/mysql`
- `go.sum` - dependency updates

### Verify / No-op unless needed
- `internal/service/...` consumers should remain unchanged if repository interfaces stay stable
- `config.yaml` does not need schema changes unless you choose to externalize pool settings later

---

### Task 1: Add GORM bootstrap tests and pool expectations

**Files:**
- Modify: `cmd/server/main_test.go`
- Modify: `go.mod`
- Modify: `go.sum`

- [ ] **Step 1: Write the failing DB bootstrap tests**

Add tests around a small extracted DB bootstrap helper that assert:
- invalid MySQL config / DSN causes bootstrap failure
- successful bootstrap returns a usable `*gorm.DB`
- the underlying pool is configured with:
  - `MaxOpenConns = 80`
  - `MaxIdleConns = 20`
  - `ConnMaxLifetime = 30m`
  - `ConnMaxIdleTime = 10m`

Use a test DB or a DSN-neutral unit boundary, but avoid making the test dependent on the production database.

- [ ] **Step 2: Run the startup tests to verify failure**

Run: `go test ./cmd/server -v`
Expected: FAIL because no GORM bootstrap helper or pool configuration exists yet.

- [ ] **Step 3: Add GORM dependencies**

Add:
- `gorm.io/gorm`
- `gorm.io/driver/mysql`

Keep the existing MySQL driver only if still required transitively or by GORM; otherwise remove direct unused imports later.

- [ ] **Step 4: Re-run the startup tests**

Run: `go test ./cmd/server -v`
Expected: still FAIL, but now due to missing helper implementation rather than missing packages.

- [ ] **Step 5: Commit**

```bash
git add cmd/server/main_test.go go.mod go.sum
 git commit -m "test: define gorm bootstrap and pool expectations"
```

### Task 2: Implement GORM bootstrap in `cmd/server`

**Files:**
- Modify: `cmd/server/main.go`

- [ ] **Step 1: Implement a dedicated GORM bootstrap helper**

Add a helper that:
- opens GORM with the MySQL driver
- extracts the underlying `sql.DB`
- applies pool settings:
  - `SetMaxOpenConns(80)`
  - `SetMaxIdleConns(20)`
  - `SetConnMaxLifetime(30 * time.Minute)`
  - `SetConnMaxIdleTime(10 * time.Minute)`
- pings the DB
- returns both `*gorm.DB` and underlying `*sql.DB` if needed for shutdown

- [ ] **Step 2: Update `main()` to use GORM bootstrap**

Replace direct `sql.Open` flow with the new helper and ensure the app still closes the underlying DB on shutdown via `defer sqlDB.Close()`.

- [ ] **Step 3: Re-run startup tests**

Run: `go test ./cmd/server -v`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add cmd/server/main.go cmd/server/main_test.go
 git commit -m "feat: bootstrap mysql through gorm with tuned pool"
```

### Task 3: Add explicit GORM record structs and migration targets

**Files:**
- Create: `internal/storage/mysql/models.go`
- Modify: `cmd/server/main.go`

- [ ] **Step 1: Write the failing migration-focused test or assertion**

Add a focused test around the bootstrap or migration helper that expects `AutoMigrate` to run against explicit models for:
- `video_tasks`
- `assets`

If a unit-level migration assertion is awkward, add a repository/integration-style test that requires those model structs to exist.

- [ ] **Step 2: Run the targeted tests to verify failure**

Run: `go test ./cmd/server ./internal/storage/mysql -run 'AutoMigrate|Model' -v`
Expected: FAIL because the GORM models do not yet exist.

- [ ] **Step 3: Create GORM models**

Define `VideoTaskRecord` and `AssetRecord` with:
- exact column tags
- explicit `TableName()` methods
- field coverage matching current production columns
- no schema redesign

Then wire `AutoMigrate(&VideoTaskRecord{}, &AssetRecord{})` into startup after ping.

- [ ] **Step 4: Re-run the targeted migration tests**

Run: `go test ./cmd/server ./internal/storage/mysql -run 'AutoMigrate|Model' -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add internal/storage/mysql/models.go cmd/server/main.go
 git commit -m "feat: add gorm models and startup automigrate"
```

### Task 4: Rewrite `AssetRepo` to standard GORM

**Files:**
- Modify: `internal/storage/mysql/asset_repo.go`
- Modify: `internal/storage/mysql/asset_repo_test.go`
- Create or Modify: `internal/storage/mysql/gorm_helpers_test.go`

- [ ] **Step 1: Replace `sqlmock` asset tests with behavior tests**

Rewrite tests so they verify behavior rather than raw SQL strings:
- `Create` persists an asset
- `GetByID` returns only the owner-matching asset
- owner mismatch returns not found

Use a lightweight real-DB approach appropriate for GORM tests. Prefer an isolated ephemeral MySQL-backed test database if already available; otherwise use a controlled local integration setup. Do not keep brittle SQL-string expectations.

- [ ] **Step 2: Run the asset repo tests to verify failure**

Run: `go test ./internal/storage/mysql -run AssetRepo -v`
Expected: FAIL because the repository still expects `*sql.DB` and/or uses old SQL behavior.

- [ ] **Step 3: Rewrite `AssetRepo` against `*gorm.DB`**

Implement:
- constructor accepts `*gorm.DB`
- `Create` maps model to `AssetRecord` and uses `Create`
- `GetByID` uses `Where("asset_id = ? AND api_key_hash = ?", ...)` + `First`
- map DB record back to `model.Asset`

- [ ] **Step 4: Re-run the asset repo tests**

Run: `go test ./internal/storage/mysql -run AssetRepo -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add internal/storage/mysql/asset_repo.go internal/storage/mysql/asset_repo_test.go internal/storage/mysql/gorm_helpers_test.go
 git commit -m "feat: migrate asset repository to gorm"
```

### Task 5: Rewrite `VideoTaskRepo` to standard GORM

**Files:**
- Modify: `internal/storage/mysql/video_task_repo.go`
- Modify: `internal/storage/mysql/video_task_repo_test.go`
- Modify: `internal/storage/mysql/gorm_helpers_test.go` if needed

- [ ] **Step 1: Rewrite repo tests around behavior and filtering semantics**

Replace brittle `sqlmock` expectations with tests that validate actual repository behavior:
- create persists a task
- empty `RawProviderResponseJSON` remains empty/null-compatible
- `UpdateAfterSubmit` updates provider task fields
- `UpdateStatus` updates result/error/token fields
- `UpdateResultStorage` updates persistent result fields
- `GetByID` respects owner filter
- `List` preserves current filters:
  - page/pageSize normalization
  - status filter
  - model filter
  - favorite-only filter
  - time-range filter
  - descending `created_at`
- `Delete` respects owner filter

- [ ] **Step 2: Run the video-task repo tests to verify failure**

Run: `go test ./internal/storage/mysql -run VideoTaskRepo -v`
Expected: FAIL because the repository is still implemented on top of raw SQL and test expectations no longer match.

- [ ] **Step 3: Rewrite `VideoTaskRepo` against `*gorm.DB`**

Implement:
- constructor accepts `*gorm.DB`
- create uses `Create`
- updates use `Model(&VideoTaskRecord{}).Where(...).Updates(...)`
- fetch uses `Where(...).First(...)`
- list uses chained filters and pagination
- string/null JSON handling remains compatible with existing service expectations
- preserve `resolveTimeRangeBounds`

- [ ] **Step 4: Re-run the video-task repo tests**

Run: `go test ./internal/storage/mysql -run VideoTaskRepo -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add internal/storage/mysql/video_task_repo.go internal/storage/mysql/video_task_repo_test.go internal/storage/mysql/gorm_helpers_test.go
 git commit -m "feat: migrate video task repository to gorm"
```

### Task 6: Rewire app construction to use GORM repositories

**Files:**
- Modify: `cmd/server/main.go`

- [ ] **Step 1: Update repository construction in `main()`**

Change:
- `mysqlstore.NewVideoTaskRepo(db)` -> `mysqlstore.NewVideoTaskRepo(gormDB)`
- `mysqlstore.NewAssetRepo(db)` -> `mysqlstore.NewAssetRepo(gormDB)`

Ensure all downstream services still compile without interface changes.

- [ ] **Step 2: Run the compile-targeted test/build verification**

Run:
- `go test ./cmd/server ./internal/service ./internal/http/... ./internal/router`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add cmd/server/main.go
 git commit -m "refactor: wire gorm repositories through application bootstrap"
```

### Task 7: Full verification

**Files:**
- No planned file additions unless regressions are found

- [ ] **Step 1: Run full test suite**

Run: `go test ./...`
Expected: PASS

- [ ] **Step 2: Build server binary**

Run: `go build ./cmd/server`
Expected: PASS

- [ ] **Step 3: Build Linux AMD64 production binary**

Run: `GOOS=linux GOARCH=amd64 go build -o seedance-server-linux-amd64 ./cmd/server`
Expected: PASS

- [ ] **Step 4: Fix any regressions minimally and re-run verification**

Do not proceed to deployment until all three commands pass.

### Task 8: Deploy to production and verify runtime

**Files / Systems:**
- Production host `115.190.239.73`
- Existing release directory under `/opt/seedance/releases/...`
- Existing Redis-backed session config should remain intact

- [ ] **Step 1: Replace backend binary on production with the new Linux AMD64 build**

Use the established copy + new release directory flow.

- [ ] **Step 2: Preserve the current production config, including Redis settings**

Do not regress the Redis session configuration already deployed.

- [ ] **Step 3: Restart `seedance` and verify service health**

Run on server:
- `systemctl restart seedance`
- `systemctl is-active seedance`
- inspect logs if startup fails

- [ ] **Step 4: Verify runtime behavior**

Check:
- root page returns `200`
- login succeeds
- task/session APIs still respond

- [ ] **Step 5: Record deployed release path and verification evidence**

Include the release path, service status, and the commands used for verification in the handoff.
