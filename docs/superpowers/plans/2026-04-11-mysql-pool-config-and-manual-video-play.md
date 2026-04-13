# MySQL Pool Config And Manual Video Play Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move MySQL pool settings into config and remove hover-driven video playback so videos only play from explicit play controls.

**Architecture:** Extend MySQL config with explicit pool settings consumed by the GORM bootstrap path, then simplify the result video player to remove pointer-enter/leave playback side effects while keeping the center overlay and bottom-bar play controls.

**Tech Stack:** Go, GORM, YAML config, React, Vitest.

---

### Task 1: Add MySQL pool config fields and tests

**Files:**
- Modify: `internal/config/config.go`
- Modify: `internal/config/config_test.go`
- Modify: `internal/config/testdata/config.yaml`
- Modify: `config.yaml`
- Modify: `cmd/server/main_test.go`

- [ ] Write failing tests for MySQL pool config parsing and bootstrap application.
- [ ] Run: `go test ./internal/config ./cmd/server -v` and confirm failure.
- [ ] Add config fields for:
  - `max_open_conns`
  - `max_idle_conns`
  - `conn_max_lifetime_minutes`
  - `conn_max_idle_time_minutes`
- [ ] Update GORM bootstrap tests to assert values come from config, not constants.
- [ ] Re-run: `go test ./internal/config ./cmd/server -v` and confirm pass.

### Task 2: Wire pool config into server bootstrap

**Files:**
- Modify: `cmd/server/main.go`

- [ ] Refactor `openGormDB` to accept/apply `MySQLConfig` pool settings.
- [ ] Remove hardcoded pool constants from bootstrap.
- [ ] Re-run: `go test ./cmd/server -v`.

### Task 3: Remove hover playback from result player

**Files:**
- Modify: `web/src/components/results/ResultVideoPlayer.tsx`
- Modify: `web/src/components/results/ResultVideoPlayer.test.tsx`

- [ ] Write failing frontend tests proving hover no longer starts playback and explicit play controls still work.
- [ ] Run: `cd web && npm run test -- src/components/results/ResultVideoPlayer.test.tsx` and confirm failure.
- [ ] Remove pointer-enter/leave playback logic while keeping overlay click and control-bar play button behavior.
- [ ] Re-run: `cd web && npm run test -- src/components/results/ResultVideoPlayer.test.tsx` and confirm pass.

### Task 4: Full verification and deploy

**Files:**
- Modify as needed from prior tasks only.

- [ ] Run backend verification: `go test ./...`
- [ ] Run backend builds:
  - `go build ./cmd/server`
  - `GOOS=linux GOARCH=amd64 go build -o seedance-server-linux-amd64 ./cmd/server`
- [ ] Run frontend verification:
  - `cd web && npm run test -- src/components/results/ResultVideoPlayer.test.tsx`
  - `cd web && npm run build`
- [ ] Deploy updated backend/frontend to production.
- [ ] Verify root page, login, task list, and manual-click video playback on production.
