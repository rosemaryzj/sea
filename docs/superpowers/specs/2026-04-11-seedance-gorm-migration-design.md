# Seedance GORM Migration Design

## Goal

Replace the current MySQL access path based on `database/sql` with GORM, migrate the existing repositories to standard GORM CRUD/query composition, and configure a production connection pool with `MaxOpenConns = 80`.

## Confirmed Decisions

- ORM: GORM
- Repository style: standard GORM repository implementation, not mixed `database/sql`
- Schema management: enable `AutoMigrate` at startup
- Connection pool hard requirement: `MaxOpenConns = 80`
- Remaining pool settings: implementation-selected defaults

## Current Context

The backend currently opens MySQL via `database/sql` in `cmd/server/main.go` and injects `*sql.DB` into:
- `internal/storage/mysql/video_task_repo.go`
- `internal/storage/mysql/asset_repo.go`

Those repositories are implemented with hand-written SQL for insert, update, delete, fetch, and list operations. Functionally this works, but it leaves three operational issues:
- connection-pool policy is not centralized or explicitly configured
- schema alignment depends on external SQL only
- the persistence layer is inconsistent with the requested GORM-based stack

The current repositories already encode the correct business constraints, especially:
- ownership isolation by `api_key_hash`
- list filters by status/model/favorite/time range
- partial updates for submit/status/persistent result transitions

Those behaviors must remain unchanged after migration.

## Recommended Architecture

Use GORM as the only MySQL access layer for application code, while still configuring the underlying `sql.DB` connection pool explicitly.

Startup flow becomes:
1. load config
2. create `*gorm.DB` using the MySQL driver
3. extract the underlying `*sql.DB`
4. configure pool sizing and lifetimes
5. `Ping`
6. run `AutoMigrate` for the existing tables
7. construct repositories with `*gorm.DB`
8. boot services and router as before

This keeps the application behavior stable while aligning the persistence layer with GORM.

## Pooling Design

### Required
- `MaxOpenConns = 80`

### Recommended complementary settings
- `MaxIdleConns = 20`
- `ConnMaxLifetime = 30m`
- `ConnMaxIdleTime = 10m`

Rationale:
- `80` is the explicit upper bound you requested
- `20` idle connections is enough to reduce reconnect churn without hoarding connections unnecessarily
- `30m` lifetime avoids long-lived stale connections
- `10m` idle timeout trims unused connections during low traffic periods

These values are conservative and production-safe for the current single-service deployment.

## GORM Model Design

Add explicit GORM record structs for the existing tables:
- `video_tasks`
- `assets`

Rules:
- keep exact table names with `TableName()` overrides
- keep exact column names through `gorm:"column:..."` tags
- keep JSON payload fields as plain string columns for now
- keep `created_at` / `updated_at` mapped explicitly
- do not redesign schema shape during this migration

This migration is about access technology and pool control, not about changing persistence semantics.

## Repository Design

### VideoTaskRepo

Rewrite `internal/storage/mysql/video_task_repo.go` to depend on `*gorm.DB`.

Operations should map as follows:
- `Create` -> `db.WithContext(ctx).Create(...)`
- `UpdateAfterSubmit` -> scoped `Updates(map[string]any{...})`
- `UpdateStatus` -> scoped `Updates(...)`
- `UpdateResultStorage` -> scoped `Updates(...)`
- `Delete` -> `Delete(...)` with owner filter
- `GetByID` -> `Where(...).First(...)`
- `List` -> chained `Where`, `Order`, `Limit`, `Offset`, with owner and optional filters

Dynamic filtering must preserve the current behavior exactly:
- page/pageSize normalization
- owner scoping by `api_key_hash`
- optional `status`
- optional `model`
- optional favorite-only filter
- optional time-range filter
- descending create-time ordering

### AssetRepo

Rewrite `internal/storage/mysql/asset_repo.go` to depend on `*gorm.DB`.

Operations:
- `Create` -> `Create`
- `GetByID` -> `Where(...).First(...)`

Owner scoping by `api_key_hash` must remain mandatory.

## AutoMigrate Strategy

Enable startup `AutoMigrate` for the two tables only.

This is acceptable here because:
- the schema is already small and well understood
- the current deployment is single-service
- you explicitly requested `AutoMigrate`

Constraints:
- record structs must match existing production columns exactly
- no field removals or type rewrites should be introduced during this migration
- `AutoMigrate` should not be expanded to unrelated tables or speculative fields

## Error Handling

No API contract changes are required.

Behavioral expectations:
- MySQL connect failure still blocks startup
- `AutoMigrate` failure blocks startup
- repository query/update failures continue to surface through existing service/handler paths

This means the migration should be operationally transparent to the frontend.

## Testing Strategy

### Unit / repository tests

Update repository tests to validate the GORM-based implementation preserves existing behavior:
- create and fetch by owner
- update-after-submit
- update-status
- persistent result update
- delete with owner filter
- list filtering semantics
- asset create/fetch behavior

If the current tests use `sqlmock`, they will likely need to be rewritten for GORM-aware query expectations or moved to a lightweight real-DB integration style.

### Startup tests

Add focused startup tests for the DB bootstrap helper covering:
- pool settings are applied to underlying `sql.DB`
- invalid DSN / migration failure surfaces as startup error

### Full verification

Before claiming completion run:
- `go test ./...`
- `go build ./cmd/server`

## Production Rollout

Deployment should replace the backend binary and config as usual. No frontend change is needed.

After deploy verify:
1. service starts cleanly
2. root page returns `200`
3. login works
4. list/create/get task APIs still work
5. DB connection pool settings are in effect in process startup code

## Non-Goals

This migration does not include:
- redesigning the MySQL schema
- changing business filtering logic
- replacing Redis session storage
- changing provider/TOS behavior
- introducing a generic repository abstraction
