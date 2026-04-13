# Model ID And Endpoint Selection Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Support both configured model IDs and endpoint IDs, prefer model IDs when configured, disable tier on endpoint targets, and ship production with endpoint IDs blanked so current traffic uses model ID + tier.

**Architecture:** Keep the provider selection logic in the Volc client so deployment target resolution stays centralized. Keep service-tier policy in the service layer, but make it aware of the resolved deployment target type so endpoint requests do not send unsupported tier parameters.

**Tech Stack:** Go, Gin, volcengine-go-sdk, YAML config, Go tests

---

### Task 1: Lock target-selection and tier behavior with tests

**Files:**
- Modify: `internal/provider/volc/client_test.go`
- Modify: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Write failing provider tests**
Add coverage proving configured `model_ids` beat `endpoint_ids`, endpoint remains fallback when model ID is blank, and metadata reports the correct target type.

- [ ] **Step 2: Write failing service-tier tests**
Add coverage proving `service_tier=high` is used only for model targets and suppressed for endpoint targets.

- [ ] **Step 3: Run targeted tests to verify failure**
Run: `go test ./internal/provider/volc ./internal/service -run 'Test.*(Model|Endpoint|Tier)'`
Expected: FAIL before implementation.

### Task 2: Implement selection and config wiring

**Files:**
- Modify: `internal/config/config.go`
- Modify: `cmd/server/main.go`
- Modify: `internal/provider/volc/client.go`
- Modify: `internal/service/video_task_service.go`
- Modify: `config.yaml`

- [ ] **Step 1: Add `model_ids` config wiring**
Keep `endpoint_ids` but add `model_ids` alongside it.

- [ ] **Step 2: Implement target resolution order**
Prefer configured model ID, then configured endpoint ID, then built-in normalized model ID.

- [ ] **Step 3: Gate tier by resolved target type**
Only send `service_tier=high` for model targets; force empty tier for endpoint targets.

- [ ] **Step 4: Blank production endpoint config**
Set current `endpoint_ids` entries to empty strings so production uses model IDs.

### Task 3: Verify and deploy

**Files:**
- Modify: none unless verification finds an issue

- [ ] **Step 1: Run relevant Go tests**
Run: `go test ./...`
Expected: PASS

- [ ] **Step 2: Build release package**
Run the existing Linux amd64 packaging flow.
Expected: PASS

- [ ] **Step 3: Deploy to `115.190.239.73`**
Upload release, switch `/opt/seedance/current`, restart `seedance`, and verify HTTP 200.

