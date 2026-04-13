# Seedance Redeploy And Schema Baseline Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redeploy the latest frontend/backend bundle to `8.133.200.182:8080` and collapse the SQL migration chain into one clean baseline schema file.

**Architecture:** Keep the existing Gin + Vite static hosting layout. Replace the additive migration chain with a single authoritative `video_tasks` schema file so fresh deployments only need one SQL file, while runtime code remains unchanged.

**Tech Stack:** Go, Gin, MySQL, Vite, systemd, SSH/SCP

---

### Task 1: Lock migration baseline with a regression test

**Files:**
- Create: `migrations/schema_baseline_test.go`

- [ ] Add a test that asserts the migrations directory contains only one SQL file.
- [ ] Add a test that asserts the baseline SQL includes the current `video_tasks` columns/indexes and does not contain `ALTER TABLE`.
- [ ] Run `go test ./migrations` and watch it fail before changing migration files.

### Task 2: Replace additive migrations with one clean schema file

**Files:**
- Modify: `migrations/001_create_video_tasks.sql`
- Delete: `migrations/002_add_requested_executed_model_fields.sql`
- Delete: `migrations/003_add_video_persistence_fields.sql`
- Delete: `migrations/004_add_task_filter_and_token_fields.sql`
- Delete: `migrations/005_add_video_task_owner_scope.sql`

- [ ] Rewrite `migrations/001_create_video_tasks.sql` to include the full current schema.
- [ ] Remove the incremental `ALTER TABLE` files.
- [ ] Re-run `go test ./migrations` to confirm the baseline is now authoritative.

### Task 3: Rebuild and redeploy

**Files:**
- Reuse: `.release/linux-amd64/*`
- Reuse: `/etc/systemd/system/seedance.service`

- [ ] Build the web bundle with `cd web && npm run build`.
- [ ] Cross-compile `linux/amd64` backend and package `config.yaml` + `web/dist`.
- [ ] Upload a new release to `/opt/seedance/releases`, repoint `/opt/seedance/current`, and restart `seedance`.

### Task 4: Verify end-to-end

**Files:**
- Verify only

- [ ] Run `go test ./...`.
- [ ] Run `cd web && npx vitest run`.
- [ ] Verify `systemctl status seedance`, `curl http://8.133.200.182:8080/`, and a real login request.
