# Seedance Deployment Target Metadata Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist the actual deployment target used for each task (`ep-...` or model id) into task metadata so production issues can be traced after the fact.

**Architecture:** Extend the provider resolution path so it returns both the concrete deployment target and its type. Have the service merge those resolved values into the task metadata before persistence, without changing database schema. Keep the frontend contract unchanged and verify by creating a real production task after deployment.

**Tech Stack:** Go, Gin, Volcengine Ark SDK, React/Vite test passthrough, systemd deployment

---

### Task 1: Provider/service regression tests

**Files:**
- Modify: `internal/provider/volc/client_test.go`
- Modify: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Write a failing provider test asserting endpoint-configured models resolve to `ep-...` and expose type `endpoint`**
- [ ] **Step 2: Write a failing service test asserting created task metadata contains `deployment_target_id`, `deployment_target_type`, and `deployment_target_name`**
- [ ] **Step 3: Run targeted Go tests to verify they fail for the expected reason**

### Task 2: Minimal implementation

**Files:**
- Modify: `internal/provider/volc/client.go`
- Modify: `internal/service/video_task_service.go`

- [ ] **Step 1: Add a provider helper that resolves the final deployment target with metadata (`id`, `type`, `name`)**
- [ ] **Step 2: Use that helper for request submission so the actual sent target and recorded target are identical**
- [ ] **Step 3: Merge the deployment-target fields into stored task metadata without schema changes**
- [ ] **Step 4: Keep fallback behavior when no endpoint config exists**

### Task 3: Verification and production deployment

**Files:**
- Modify: release artifacts only

- [ ] **Step 1: Run `go test ./...`**
- [ ] **Step 2: Run `cd web && npm run test`**
- [ ] **Step 3: Build linux amd64 release and deploy to `115.190.239.73`**
- [ ] **Step 4: Create a real task with API key `e13e3f86-0a0d-4d7f-8eb3-fcc839bd2401` from the server itself**
- [ ] **Step 5: Fetch that task and confirm metadata records the actual deployment target**
