# Seedance Real E2E Acceptance Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 对 Seedance 的纯文生、参考生成、首尾帧、转存和前端展示链路做一次真实环境验收，并输出验收结果。

**Architecture:** 先做本地服务、数据库、素材和登录探活预检，再用后端接口直测三类真实任务并轮询状态，最后用浏览器复核前端展示和转存状态。验收以真实数据库记录和真实 TOS 地址为准，不做额外功能开发，除非验收中暴露阻断问题。

**Tech Stack:** Go, Gin, MySQL, curl, Playwright, Python, Volc Ark API, TOS

---

### Task 1: Preflight

**Files:**
- Read: `config.yaml`
- Read: `docs/superpowers/specs/2026-04-08-seedance-real-e2e-acceptance-design.md`
- Read: `migrations/003_add_video_persistence_fields.sql`

- [ ] **Step 1: Confirm local assets exist**

Run: `ls -l /Users/evil.zhang/Downloads/homefacilityFrame1.jpg /Users/evil.zhang/Downloads/tback.jpeg /Users/evil.zhang/Downloads/homebg11.jpg`
Expected: all three files exist

- [ ] **Step 2: Confirm database migration is present in schema**

Run: `mysql ... -Nse "SELECT COLUMN_NAME FROM information_schema.COLUMNS ..."`
Expected: `persistent_object_key` and `persistent_storage_provider`

- [ ] **Step 3: Start local backend**

Run: `go run ./cmd/server`
Expected: service listens on `:8080`

- [ ] **Step 4: Verify login probe succeeds**

Run: `curl -sS -X POST http://127.0.0.1:8080/api/v1/auth/login ...`
Expected: `code: 0`

### Task 2: Real text-to-video task

**Files:**
- Read: `internal/http/handler/video_task_handler.go`
- Read: `internal/service/video_task_service.go`

- [ ] **Step 1: Create a pure text task**

Run: `curl -sS -b cookie -X POST http://127.0.0.1:8080/api/v1/video-tasks ...`
Expected: returns task id and requested model

- [ ] **Step 2: Poll task until terminal state**

Run: repeated `curl -sS -b cookie http://127.0.0.1:8080/api/v1/video-tasks/:id`
Expected: reaches `succeeded` or explicit failure payload

- [ ] **Step 3: Record outcome**

Capture: task id, requested model, executed model, status, result url

### Task 3: Real reference-generation task

**Files:**
- Read: `internal/http/handler/asset_handler.go`
- Read: `internal/service/asset_service.go`

- [ ] **Step 1: Upload reference image**

Run: `curl -sS -b cookie -F file=@/Users/evil.zhang/Downloads/homefacilityFrame1.jpg -F usage=reference http://127.0.0.1:8080/api/v1/assets`
Expected: returns asset url

- [ ] **Step 2: Create reference-generation task**

Run: `curl -sS -b cookie -X POST http://127.0.0.1:8080/api/v1/video-tasks ... image_urls`
Expected: returns task id

- [ ] **Step 3: Poll task until terminal state**

Run: repeated GET on the task id
Expected: reaches `succeeded` or explicit failure payload

- [ ] **Step 4: Record outcome**

Capture: task id, requested model, executed model, status, result url

### Task 4: Real first-last-frame task

**Files:**
- Read: `internal/http/handler/asset_handler.go`
- Read: `internal/service/video_task_service.go`

- [ ] **Step 1: Upload first frame**

Run: `curl -sS -b cookie -F file=@/Users/evil.zhang/Downloads/tback.jpeg -F usage=first-frame http://127.0.0.1:8080/api/v1/assets`
Expected: returns asset url

- [ ] **Step 2: Upload last frame**

Run: `curl -sS -b cookie -F file=@/Users/evil.zhang/Downloads/homebg11.jpg -F usage=last-frame http://127.0.0.1:8080/api/v1/assets`
Expected: returns asset url

- [ ] **Step 3: Create frame task**

Run: `curl -sS -b cookie -X POST http://127.0.0.1:8080/api/v1/video-tasks ... first_frame_url last_frame_url`
Expected: returns task id

- [ ] **Step 4: Poll task until terminal state**

Run: repeated GET on the task id
Expected: reaches `succeeded` or explicit failure payload

- [ ] **Step 5: Record outcome**

Capture: task id, requested model, executed model, status, result url

### Task 5: Persist and browser verification

**Files:**
- Read: `web/src/pages/AppPage.tsx`
- Read: `web/src/components/results/ResultMessage.tsx`

- [ ] **Step 1: Persist at least one successful task**

Run: `curl -sS -b cookie -X POST http://127.0.0.1:8080/api/v1/video-tasks/:id/persist`
Expected: `result_video_url` becomes TOS url and persistence fields are filled

- [ ] **Step 2: Verify DB row reflects permanent url**

Run: `mysql ... -Nse "SELECT result_video_url,persistent_object_key,... FROM video_tasks WHERE id='...';"`
Expected: permanent URL + object key

- [ ] **Step 3: Verify frontend rendering in browser**

Run: Playwright script against `http://127.0.0.1:8080/login`
Expected: login succeeds, `/app` loads, `退出` visible, persisted task shows `已转存`

### Task 6: Report and cleanup

**Files:**
- Create: `docs/superpowers/specs/2026-04-08-seedance-real-e2e-acceptance-results.md`

- [ ] **Step 1: Write acceptance result table**

Include: task type, requested model, executed model, task id, final status, result url, persist result, frontend verification

- [ ] **Step 2: Stop local backend process**

Expected: no leftover `go run ./cmd/server` session

- [ ] **Step 3: Summarize blockers if any**

Expected: explicit list of failures or confirmation that all targeted checks passed
