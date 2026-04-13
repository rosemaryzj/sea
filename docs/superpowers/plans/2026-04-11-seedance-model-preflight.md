# Seedance Model Preflight Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make preflight detect whether the current API key has opened the selected Seedance model and return a stable business-safe error before task creation.

**Architecture:** Keep the current handler -> service -> provider flow. Extend the provider/service preflight seam to validate the selected model, then align preflight/create error classification so the same provider condition maps to the same product-safe message.

**Tech Stack:** Go, Gin, Volcengine Ark SDK, Vitest-free frontend passthrough

---

### Task 1: Add failing backend tests for model-aware preflight classification

**Files:**
- Modify: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Write a failing test where `Preflight` receives a provider `ModelNotOpen` error and should return the explicit model-not-open message**
- [ ] **Step 2: Write a failing test where `Create` receives the same provider error and should return the same explicit message**
- [ ] **Step 3: Run targeted Go tests to verify they fail for the expected reason**

### Task 2: Implement model-aware preflight in provider/service

**Files:**
- Modify: `internal/service/video_task_service.go`
- Modify: `internal/provider/volc/client.go`

- [ ] **Step 1: Extend the provider preflight capability to accept the selected model context**
- [ ] **Step 2: Make `Preflight` call the model-aware validation path after structural validation**
- [ ] **Step 3: Align create/preflight error classification for model-open failures**
- [ ] **Step 4: Keep existing generic fallback copy for non-classified errors**

### Task 3: Verify and keep frontend contract stable

**Files:**
- Modify: none unless required by changed response copy

- [ ] **Step 1: Run targeted Go tests for the new preflight/create classification behavior**
- [ ] **Step 2: Run full `go test ./...`**
- [ ] **Step 3: Run `cd web && npm run test` if backend contract changes surface into existing frontend expectations**
- [ ] **Step 4: Report the exact user-facing message and any deploy recommendation**
