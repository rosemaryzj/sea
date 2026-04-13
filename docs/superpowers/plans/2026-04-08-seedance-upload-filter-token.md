# Seedance Upload, Filter, and Token Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复参考生成 / 首尾帧上传框交互、素材上传与任务创建链路，增加历史筛选与 token 展示，并把输入框改为默认收缩、悬停展开。

**Architecture:** 先定位并修复前端上传控件本身的交互失效，再扩数据库和后端任务 / 资产接口，让上传类型、任务素材 JSON、筛选参数和 token 字段都能被真实持久化；随后重构前端上传映射、历史筛选状态和 token 展示；最后做输入框收缩动画与整体验证。

**Tech Stack:** Go, Gin, MySQL, React, TypeScript, Vitest

---

### Task 1: Add failing frontend tests for upload control interaction

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/App.integration.test.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/ModeUploadSlots.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/styles/layout.css`

- [ ] **Step 1: Write the failing chatbox test for reference upload slot file selection**

```tsx
await user.upload(referenceInput, new File(["x"], "demo.png", { type: "image/png" }))
expect(screen.getByText("@图片1")).toBeInTheDocument()
```

- [ ] **Step 2: Write the failing integration test for frame first-frame selection visibility**

```tsx
await user.upload(firstFrameInput, new File(["x"], "first.png", { type: "image/png" }))
expect(screen.getByText("@首帧")).toBeInTheDocument()
```

- [ ] **Step 3: Run focused frontend tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/chatbox/Chatbox.test.tsx src/App.integration.test.tsx`

Expected: FAIL because upload controls currently do not reliably enter selected files into UI state.

### Task 2: Implement frontend upload control interaction fix

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/ModeUploadSlots.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/styles/layout.css`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/App.integration.test.tsx`

- [ ] **Step 1: Make upload trigger semantics explicit and stable for all slots**
- [ ] **Step 2: Ensure selected files immediately render as chips for reference and frame mode**
- [ ] **Step 3: Re-run focused upload interaction tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/chatbox/Chatbox.test.tsx src/App.integration.test.tsx`

Expected: PASS

### Task 3: Add failing backend tests for asset upload content-type and usage handling

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/asset_service_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/asset_handler_test.go`
- Reference: `/Users/evil.zhang/Desktop/seedance/internal/service/asset_service.go`

- [ ] **Step 1: Write the failing service test for reference video/audio acceptance**

```go
_, err := service.Upload(ctx, UploadInput{
    Usage: "reference",
    Filename: "clip.mp4",
    ContentType: "video/mp4",
    Size: 12,
}, strings.NewReader("video"))
if err != nil {
    t.Fatalf("Upload() error = %v", err)
}
```

- [ ] **Step 2: Write the failing service test for first-frame / last-frame image-only validation**

```go
_, err := service.Upload(ctx, UploadInput{
    Usage: "first-frame",
    Filename: "clip.mp4",
    ContentType: "video/mp4",
    Size: 12,
}, strings.NewReader("video"))
if err == nil {
    t.Fatal("expected error for non-image frame upload")
}
```

- [ ] **Step 3: Run focused backend upload tests to verify RED**

Run:
- `go test ./internal/service -run Asset`
- `go test ./internal/http/handler -run Asset`

Expected: FAIL because asset service still only accepts images.

### Task 4: Implement backend asset upload validation by usage

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/asset_service.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/asset_service_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/asset_handler_test.go`

- [ ] **Step 1: Replace global image-only validation with usage-specific content-type validation**
- [ ] **Step 2: Keep `reference` compatible with image / video / audio uploads**
- [ ] **Step 3: Restrict `first-frame` and `last-frame` to images**
- [ ] **Step 4: Re-run focused backend upload tests**

Run:
- `go test ./internal/service -run Asset`
- `go test ./internal/http/handler -run Asset`

Expected: PASS

### Task 5: Add failing backend tests for task persistence, filters, and token fields

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/video_task_service_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/video_task_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/storage/mysql/video_task_repo_test.go`
- Reference: `/Users/evil.zhang/Desktop/seedance/internal/model/task.go`
- Reference: `/Users/evil.zhang/Desktop/seedance/internal/storage/mysql/video_task_repo.go`

- [ ] **Step 1: Write the failing create test for persisting mode, video urls, audio urls, and estimated tokens**

```go
if task.VideoURLsJSON == "" || task.AudioURLsJSON == "" {
    t.Fatal("expected multimedia json to be persisted")
}
if task.Mode != "frame" {
    t.Fatalf("Mode = %q", task.Mode)
}
if task.DisplayTokens == 0 {
    t.Fatal("expected display tokens")
}
```

- [ ] **Step 2: Write the failing list filter test**

```go
tasks, err := repo.List(ctx, 1, 20, "", "Doubao-Seedance-2.0", true, "1d")
if err != nil { t.Fatal(err) }
```

- [ ] **Step 3: Run focused backend task tests to verify RED**

Run:
- `go test ./internal/service -run VideoTask`
- `go test ./internal/http/handler -run VideoTask`
- `go test ./internal/storage/mysql -run VideoTask`

Expected: FAIL because repo/model/handler do not yet support the new fields and filters.

### Task 6: Implement backend task schema, filters, and token persistence

**Files:**
- Create: `/Users/evil.zhang/Desktop/seedance/migrations/004_add_task_filter_and_token_fields.sql`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/model/task.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/storage/mysql/video_task_repo.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/video_task_service.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/video_task_handler.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/service/video_task_service_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/http/handler/video_task_handler_test.go`
- Modify: `/Users/evil.zhang/Desktop/seedance/internal/storage/mysql/video_task_repo_test.go`

- [ ] **Step 1: Extend the task model and repository SQL with mode, multimedia JSON, and token columns**
- [ ] **Step 2: Extend list filtering with `model`, `favorite_only`, and `time_range`**
- [ ] **Step 3: Persist `estimated_tokens` and initialize `display_tokens` during create**
- [ ] **Step 4: Parse provider usage conservatively and overwrite `actual_tokens` / `display_tokens` when available**
- [ ] **Step 5: Re-run focused backend task tests**

Run:
- `go test ./internal/service -run VideoTask`
- `go test ./internal/http/handler -run VideoTask`
- `go test ./internal/storage/mysql -run VideoTask`

Expected: PASS

### Task 7: Add failing frontend tests for upload mapping, frame validation, and history filters

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/App.integration.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/lib/api.ts`

- [ ] **Step 1: Write the failing integration test for reference image / video / audio upload requests**

```tsx
expect(uploadCalls.map(call => call.usage)).toEqual(["image", "video", "audio"])
expect(createBody.video_urls).toHaveLength(1)
expect(createBody.audio_urls).toHaveLength(1)
```

- [ ] **Step 2: Write the failing integration test for frame mode requiring both first and last frame**

```tsx
await user.click(screen.getByRole("button", { name: "生成" }))
expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining("/video-tasks"), expect.objectContaining({ method: "POST" }))
```

- [ ] **Step 3: Write the failing page test for default `1d` filter and header filter refetch**

```tsx
expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/video-tasks?limit=10&time_range=1d"), expect.anything())
```

- [ ] **Step 4: Run focused frontend tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/App.integration.test.tsx src/pages/AppPage.test.tsx src/components/chatbox/Chatbox.test.tsx`

Expected: FAIL because current frontend does not send the right usage mapping, does not validate both frames, and does not query with filters.

### Task 8: Implement frontend upload mapping, history filters, and token rendering

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/api.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/types/app.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/api.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/lib/taskRequest.ts`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/topbar/TopBar.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/results/ResultMessage.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/App.integration.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/pages/AppPage.test.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Extend API and app types for filters, multimedia JSON, and token fields**
- [ ] **Step 2: Change upload calls to derive usage from slot / mode semantics instead of raw kind**
- [ ] **Step 3: Add frame-mode preflight validation so missing first or last frame blocks task creation**
- [ ] **Step 4: Add header filter state and refetch history with `favorite_only`, `model`, and `time_range`**
- [ ] **Step 5: Render task token text using actual-first / estimate-fallback semantics**
- [ ] **Step 6: Re-run focused frontend tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/App.integration.test.tsx src/pages/AppPage.test.tsx src/components/chatbox/Chatbox.test.tsx`

Expected: PASS

### Task 9: Add failing frontend tests for collapsed prompt composer behavior

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.tsx`
- Reference: `/Users/evil.zhang/Desktop/seedance/web/src/styles/layout.css`

- [ ] **Step 1: Write the failing chatbox test for default collapsed state**

```tsx
expect(document.querySelector(".chatbox-shell__input-stage")?.className).toContain("is-collapsed")
```

- [ ] **Step 2: Write the failing chatbox test for hover / focus expansion**

```tsx
await user.hover(screen.getByPlaceholderText(/输入/i))
expect(document.querySelector(".chatbox-shell__input-stage")?.className).toContain("is-expanded")
```

- [ ] **Step 3: Run focused chatbox tests to verify RED**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/chatbox/Chatbox.test.tsx`

Expected: FAIL because the current chatbox does not manage collapsed / expanded state from hover and focus.

### Task 10: Implement prompt composer collapse / expand interaction

**Files:**
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.tsx`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/styles/layout.css`
- Modify: `/Users/evil.zhang/Desktop/seedance/web/src/components/chatbox/Chatbox.test.tsx`

- [ ] **Step 1: Add local UI state for collapsed / expanded behavior**
- [ ] **Step 2: Expand on hover and focus, collapse softly on leave / blur when prompt is empty**
- [ ] **Step 3: Refine CSS transitions using `max-height`, `opacity`, and `transform`**
- [ ] **Step 4: Re-run focused chatbox tests**

Run:
- `cd /Users/evil.zhang/Desktop/seedance/web && npx vitest run src/components/chatbox/Chatbox.test.tsx`

Expected: PASS

### Task 11: Full verification

**Files:**
- No code changes expected

- [ ] **Step 1: Run backend suite**

Run: `cd /Users/evil.zhang/Desktop/seedance && go test ./...`
Expected: PASS

- [ ] **Step 2: Run frontend suite**

Run: `cd /Users/evil.zhang/Desktop/seedance/web && npm test`
Expected: PASS

- [ ] **Step 3: Run frontend production build**

Run: `cd /Users/evil.zhang/Desktop/seedance/web && npm run build`
Expected: PASS
