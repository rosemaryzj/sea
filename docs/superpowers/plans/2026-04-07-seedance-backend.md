# Seedance Backend Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Gin-based Go backend in `seedance` that uploads frontend images to TOS, creates Doubao Seedance video generation tasks, persists task metadata in MySQL, and exposes polling APIs for frontend integration.

**Architecture:** The server exposes four HTTP endpoints: asset upload, create task, get task detail, and list tasks. Assets are uploaded to TOS, task metadata is stored in MySQL, and unfinished task reads lazily refresh provider status from Volcengine before returning the response.

**Tech Stack:** Go 1.23, Gin, `database/sql` + MySQL driver, YAML config loading, Volcengine Go SDK for Ark integration where available, Volcengine TOS Go SDK, Go test with `httptest` and `sqlmock`.

---

## File Map

- Create: `config.yaml`
- Create: `cmd/server/main.go`
- Create: `internal/config/config.go`
- Create: `internal/config/config_test.go`
- Create: `internal/model/task.go`
- Create: `internal/model/asset.go`
- Create: `internal/model/api.go`
- Create: `internal/router/router.go`
- Create: `internal/http/handler/asset_handler.go`
- Create: `internal/http/handler/asset_handler_test.go`
- Create: `internal/http/handler/video_task_handler.go`
- Create: `internal/http/handler/video_task_handler_test.go`
- Create: `internal/service/asset_service.go`
- Create: `internal/service/asset_service_test.go`
- Create: `internal/service/video_task_service.go`
- Create: `internal/service/video_task_service_test.go`
- Create: `internal/provider/volc/client.go`
- Create: `internal/provider/volc/client_test.go`
- Create: `internal/storage/mysql/video_task_repo.go`
- Create: `internal/storage/mysql/video_task_repo_test.go`
- Create: `internal/storage/tos/client.go`
- Create: `internal/storage/tos/client_test.go`
- Create: `migrations/001_create_video_tasks.sql`
- Modify: `go.mod`

### Task 1: Bootstrap Config And App Skeleton

**Files:**
- Create: `internal/config/config.go`
- Create: `internal/config/config_test.go`
- Create: `config.yaml`
- Create: `cmd/server/main.go`
- Modify: `go.mod`

- [ ] **Step 1: Write the failing config loader test**

```go
func TestLoadConfig(t *testing.T) {
    path := filepath.Join("testdata", "config.yaml")
    cfg, err := Load(path)
    if err != nil {
        t.Fatalf("Load() error = %v", err)
    }
    if cfg.Server.Address != ":8080" {
        t.Fatalf("Address = %q, want %q", cfg.Server.Address, ":8080")
    }
    if cfg.TOS.Bucket != "rosemary001" {
        t.Fatalf("Bucket = %q", cfg.TOS.Bucket)
    }
}
```

- [ ] **Step 2: Run the config test to verify it fails**

Run: `go test ./internal/config -run TestLoadConfig -v`
Expected: FAIL because `Load` and config structs do not exist yet.

- [ ] **Step 3: Add dependencies and implement config loading**

Commands:
```bash
go get github.com/gin-gonic/gin
go get github.com/go-sql-driver/mysql
go get github.com/google/uuid
go get github.com/stretchr/testify
go get github.com/DATA-DOG/go-sqlmock
go get gopkg.in/yaml.v3
go get github.com/volcengine/volcengine-go-sdk/service/arkruntime
go get github.com/volcengine/ve-tos-golang-sdk/v2/tos
```

Implementation sketch:
```go
type Config struct {
    Server struct {
        Address string `yaml:"address"`
    } `yaml:"server"`
    MySQL struct {
        Host     string `yaml:"host"`
        Port     int    `yaml:"port"`
        Database string `yaml:"database"`
        Username string `yaml:"username"`
        Password string `yaml:"password"`
    } `yaml:"mysql"`
    Volc struct {
        BaseURL string `yaml:"base_url"`
        APIKey string `yaml:"api_key"`
    } `yaml:"volc"`
    TOS struct {
        Region          string `yaml:"region"`
        Bucket          string `yaml:"bucket"`
        Endpoint        string `yaml:"endpoint"`
        S3Endpoint      string `yaml:"s3_endpoint"`
        AccessKeyID     string `yaml:"access_key_id"`
        SecretAccessKey string `yaml:"secret_access_key"`
    } `yaml:"tos"`
}
```

`config.yaml` should include the single-file runtime configuration requested by the user.

`cmd/server/main.go` should only do minimal bootstrap in this task:
```go
func main() {
    cfg, err := config.Load("config.yaml")
    if err != nil {
        log.Fatal(err)
    }
    _ = cfg
}
```

- [ ] **Step 4: Run the config test again**

Run: `go test ./internal/config -run TestLoadConfig -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add go.mod go.sum config.yaml cmd/server/main.go internal/config/config.go internal/config/config_test.go
git commit -m "feat: add config loading bootstrap"
```

### Task 2: Define Schema And MySQL Repository

**Files:**
- Create: `migrations/001_create_video_tasks.sql`
- Create: `internal/model/task.go`
- Create: `internal/storage/mysql/video_task_repo.go`
- Create: `internal/storage/mysql/video_task_repo_test.go`

- [ ] **Step 1: Write the failing repository tests**

```go
func TestVideoTaskRepo_CreateAndGet(t *testing.T) {
    db, mock, _ := sqlmock.New()
    repo := NewVideoTaskRepo(db)

    task := model.VideoTask{ID: "task-1", Model: "Doubao-Seedance-2.0-fast", Status: "pending"}

    mock.ExpectExec("INSERT INTO video_tasks").
        WithArgs(task.ID, task.ProviderTaskID, task.Model, task.Status, task.Prompt, task.ImageURLsJSON, task.FirstFrameURL, task.LastFrameURL, task.ResultVideoURL, task.CoverImageURL, task.ErrorCode, task.ErrorMessage, task.RawProviderResponseJSON, sqlmock.AnyArg(), sqlmock.AnyArg()).
        WillReturnResult(sqlmock.NewResult(1, 1))

    if err := repo.Create(context.Background(), &task); err != nil {
        t.Fatalf("Create() error = %v", err)
    }
}
```

- [ ] **Step 2: Run the repository tests to verify they fail**

Run: `go test ./internal/storage/mysql -run TestVideoTaskRepo_CreateAndGet -v`
Expected: FAIL because repository and model types do not exist yet.

- [ ] **Step 3: Implement the schema, model, and repository**

Migration sketch:
```sql
CREATE TABLE video_tasks (
    id VARCHAR(64) PRIMARY KEY,
    provider_task_id VARCHAR(128) NOT NULL DEFAULT '',
    model VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL,
    prompt TEXT NOT NULL,
    image_urls_json JSON NOT NULL,
    first_frame_url TEXT NOT NULL,
    last_frame_url TEXT NOT NULL,
    result_video_url TEXT NOT NULL,
    cover_image_url TEXT NOT NULL,
    error_code VARCHAR(64) NOT NULL DEFAULT '',
    error_message TEXT NOT NULL,
    raw_provider_response_json JSON NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    INDEX idx_video_tasks_status_created_at (status, created_at),
    INDEX idx_video_tasks_provider_task_id (provider_task_id)
);
```

Repository methods:
```go
type VideoTaskRepo interface {
    Create(ctx context.Context, task *model.VideoTask) error
    UpdateAfterSubmit(ctx context.Context, id, providerTaskID, status string, raw string) error
    UpdateStatus(ctx context.Context, task *model.VideoTask) error
    GetByID(ctx context.Context, id string) (*model.VideoTask, error)
    List(ctx context.Context, filter ListFilter) ([]model.VideoTask, error)
}
```

- [ ] **Step 4: Run the repository package tests again**

Run: `go test ./internal/storage/mysql -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add migrations/001_create_video_tasks.sql internal/model/task.go internal/storage/mysql/video_task_repo.go internal/storage/mysql/video_task_repo_test.go
git commit -m "feat: add video task mysql repository"
```

### Task 3: Build TOS Client And Asset Service

**Files:**
- Create: `internal/model/asset.go`
- Create: `internal/storage/tos/client.go`
- Create: `internal/storage/tos/client_test.go`
- Create: `internal/service/asset_service.go`
- Create: `internal/service/asset_service_test.go`

- [ ] **Step 1: Write the failing key-generation and upload tests**

```go
func TestBuildObjectKey(t *testing.T) {
    got := BuildObjectKey("reference", time.Date(2026, 4, 7, 0, 0, 0, 0, time.UTC), "png")
    wantPrefix := "seedance/assets/reference/2026/04/07/"
    if !strings.HasPrefix(got, wantPrefix) {
        t.Fatalf("key prefix = %q, want prefix %q", got, wantPrefix)
    }
}
```

```go
func TestAssetService_Upload(t *testing.T) {
    svc := NewAssetService(fakeUploader)
    asset, err := svc.Upload(context.Background(), UploadInput{Usage: "reference", Filename: "a.png", ContentType: "image/png"}, bytes.NewReader([]byte("png")))
    if err != nil {
        t.Fatalf("Upload() error = %v", err)
    }
    if asset.URL == "" {
        t.Fatal("URL is empty")
    }
}
```

- [ ] **Step 2: Run the asset tests to verify they fail**

Run: `go test ./internal/storage/tos ./internal/service -run 'Test(BuildObjectKey|AssetService_Upload)' -v`
Expected: FAIL because the TOS client and service do not exist yet.

- [ ] **Step 3: Implement the TOS wrapper and asset service**

Implementation sketch:
```go
type Client interface {
    Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error)
}

func BuildObjectKey(usage string, now time.Time, ext string) string {
    return fmt.Sprintf("seedance/assets/%s/%04d/%02d/%02d/%s.%s", usage, now.Year(), now.Month(), now.Day(), uuid.NewString(), ext)
}
```

Asset service responsibilities:
- validate `usage` in `reference|first-frame|last-frame`
- validate image MIME type
- write multipart upload to temporary file when called from handler
- upload to TOS via client
- return `asset_id`, `url`, filename, size, usage

- [ ] **Step 4: Run the asset package tests again**

Run: `go test ./internal/storage/tos ./internal/service -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/model/asset.go internal/storage/tos/client.go internal/storage/tos/client_test.go internal/service/asset_service.go internal/service/asset_service_test.go
git commit -m "feat: add tos upload asset service"
```

### Task 4: Implement The Volc Provider Client

**Files:**
- Create: `internal/provider/volc/client.go`
- Create: `internal/provider/volc/client_test.go`
- Create: `internal/model/api.go`

- [ ] **Step 1: Write failing provider request/response mapping tests**

```go
func TestClient_CreateVideoTask(t *testing.T) {
    server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        if r.Method != http.MethodPost {
            t.Fatalf("method = %s", r.Method)
        }
        if got := r.Header.Get("Authorization"); got == "" {
            t.Fatal("Authorization header is empty")
        }
        io.WriteString(w, `{"id":"provider-task-1","status":"queued"}`)
    }))
    defer server.Close()

    cli := NewClient(server.URL, "test-api-key")
    out, err := cli.CreateVideoTask(context.Background(), CreateVideoTaskInput{Model: "Doubao-Seedance-2.0-fast", Prompt: "hello"})
    if err != nil {
        t.Fatalf("CreateVideoTask() error = %v", err)
    }
    if out.TaskID != "provider-task-1" {
        t.Fatalf("TaskID = %q", out.TaskID)
    }
}
```

```go
func TestClient_QueryVideoTask(t *testing.T) {
    server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        io.WriteString(w, `{"id":"provider-task-1","status":"succeeded","video_url":"https://example.com/result.mp4"}`)
    }))
    defer server.Close()

    cli := NewClient(server.URL, "test-api-key")
    out, err := cli.QueryVideoTask(context.Background(), "provider-task-1")
    if err != nil {
        t.Fatalf("QueryVideoTask() error = %v", err)
    }
    if out.Status != "succeeded" {
        t.Fatalf("Status = %q", out.Status)
    }
}
```

- [ ] **Step 2: Run the provider tests to verify they fail**

Run: `go test ./internal/provider/volc -v`
Expected: FAIL because the client is not implemented yet.

- [ ] **Step 3: Implement provider client against official Volc documentation**

Implementation requirements:
- match the current official create-task and query-task API schemas from the Volc docs
- use the official Go SDK path from `github.com/volcengine/volcengine-go-sdk` where the API surface supports the required Ark calls
- if the SDK package is incomplete for this API, keep the wrapper in `internal/provider/volc/client.go` and use direct HTTP inside the wrapper
- normalize provider statuses into `submitted`, `processing`, `succeeded`, `failed`

Status normalization sketch:
```go
func normalizeStatus(provider string) string {
    switch strings.ToLower(provider) {
    case "queued", "submitted":
        return "submitted"
    case "running", "processing", "in_progress":
        return "processing"
    case "succeeded", "success", "completed":
        return "succeeded"
    default:
        return "failed"
    }
}
```

- [ ] **Step 4: Run the provider tests again**

Run: `go test ./internal/provider/volc -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/model/api.go internal/provider/volc/client.go internal/provider/volc/client_test.go
git commit -m "feat: add volc seedance provider client"
```

### Task 5: Implement Video Task Service

**Files:**
- Create: `internal/service/video_task_service.go`
- Create: `internal/service/video_task_service_test.go`

- [ ] **Step 1: Write failing service tests for create and refresh flows**

```go
func TestVideoTaskService_Create(t *testing.T) {
    repo := newFakeRepo()
    provider := newFakeProvider()
    svc := NewVideoTaskService(repo, provider)

    out, err := svc.Create(context.Background(), CreateVideoTaskInput{
        Model:         "Doubao-Seedance-2.0-fast",
        Prompt:        "a cat walking",
        ImageURLs:     []string{"https://example.com/ref.png"},
        FirstFrameURL: "https://example.com/first.png",
        LastFrameURL:  "https://example.com/last.png",
    })
    if err != nil {
        t.Fatalf("Create() error = %v", err)
    }
    if out.Status != "submitted" {
        t.Fatalf("Status = %q", out.Status)
    }
}
```

```go
func TestVideoTaskService_GetByIDRefreshesUnfinishedTask(t *testing.T) {
    repo := newFakeRepoWithTask(model.VideoTask{ID: "task-1", ProviderTaskID: "provider-1", Status: "processing"})
    provider := newFakeProviderWithQueryResult(QueryVideoTaskOutput{Status: "succeeded", ResultVideoURL: "https://example.com/result.mp4"})
    svc := NewVideoTaskService(repo, provider)

    task, err := svc.GetByID(context.Background(), "task-1")
    if err != nil {
        t.Fatalf("GetByID() error = %v", err)
    }
    if task.Status != "succeeded" {
        t.Fatalf("Status = %q", task.Status)
    }
}
```

- [ ] **Step 2: Run the video task service tests to verify they fail**

Run: `go test ./internal/service -run 'TestVideoTaskService_' -v`
Expected: FAIL because the service is not implemented yet.

- [ ] **Step 3: Implement the video task service**

Implementation sketch:
```go
type VideoTaskService struct {
    repo     mysql.VideoTaskRepo
    provider Provider
}

func (s *VideoTaskService) Create(ctx context.Context, in CreateVideoTaskInput) (*model.VideoTask, error) {
    task := model.NewPendingTask(in)
    if err := s.repo.Create(ctx, task); err != nil {
        return nil, err
    }
    out, err := s.provider.CreateVideoTask(ctx, mapToProviderInput(task))
    if err != nil {
        task.Status = "failed"
        task.ErrorMessage = err.Error()
        _ = s.repo.UpdateStatus(ctx, task)
        return nil, err
    }
    task.ProviderTaskID = out.TaskID
    task.Status = out.Status
    if err := s.repo.UpdateAfterSubmit(ctx, task.ID, task.ProviderTaskID, task.Status, out.RawResponse); err != nil {
        return nil, err
    }
    return task, nil
}
```

- [ ] **Step 4: Run the video task service tests again**

Run: `go test ./internal/service -run 'TestVideoTaskService_' -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/service/video_task_service.go internal/service/video_task_service_test.go
git commit -m "feat: add video task orchestration service"
```

### Task 6: Add HTTP Handlers And Router

**Files:**
- Create: `internal/router/router.go`
- Create: `internal/http/handler/asset_handler.go`
- Create: `internal/http/handler/asset_handler_test.go`
- Create: `internal/http/handler/video_task_handler.go`
- Create: `internal/http/handler/video_task_handler_test.go`

- [ ] **Step 1: Write failing handler tests**

```go
func TestAssetHandler_Upload(t *testing.T) {
    router := gin.New()
    router.POST("/api/v1/assets", NewAssetHandler(fakeAssetService).Upload)

    body := &bytes.Buffer{}
    writer := multipart.NewWriter(body)
    part, _ := writer.CreateFormFile("file", "ref.png")
    part.Write([]byte("png"))
    writer.WriteField("usage", "reference")
    writer.Close()

    req := httptest.NewRequest(http.MethodPost, "/api/v1/assets", body)
    req.Header.Set("Content-Type", writer.FormDataContentType())
    resp := httptest.NewRecorder()

    router.ServeHTTP(resp, req)
    if resp.Code != http.StatusOK {
        t.Fatalf("status = %d", resp.Code)
    }
}
```

```go
func TestVideoTaskHandler_Create(t *testing.T) {
    router := gin.New()
    router.POST("/api/v1/video-tasks", NewVideoTaskHandler(fakeTaskService).Create)

    req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks", strings.NewReader(`{"model":"Doubao-Seedance-2.0-fast","prompt":"hello"}`))
    req.Header.Set("Content-Type", "application/json")
    resp := httptest.NewRecorder()

    router.ServeHTTP(resp, req)
    if resp.Code != http.StatusOK {
        t.Fatalf("status = %d", resp.Code)
    }
}
```

- [ ] **Step 2: Run the handler tests to verify they fail**

Run: `go test ./internal/http/handler -v`
Expected: FAIL because the handlers and router are not implemented yet.

- [ ] **Step 3: Implement handlers and API envelope**

API response sketch:
```go
type Response struct {
    Code      int         `json:"code"`
    Message   string      `json:"message"`
    Data      interface{} `json:"data,omitempty"`
    RequestID string      `json:"request_id"`
}
```

Routes:
```go
v1 := router.Group("/api/v1")
{
    v1.POST("/assets", assetHandler.Upload)
    v1.POST("/video-tasks", videoTaskHandler.Create)
    v1.GET("/video-tasks/:id", videoTaskHandler.Get)
    v1.GET("/video-tasks", videoTaskHandler.List)
}
```

- [ ] **Step 4: Run the handler tests again**

Run: `go test ./internal/http/handler -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add internal/model/api.go internal/router/router.go internal/http/handler/asset_handler.go internal/http/handler/asset_handler_test.go internal/http/handler/video_task_handler.go internal/http/handler/video_task_handler_test.go
git commit -m "feat: add seedance http handlers"
```

### Task 7: Wire Runtime Dependencies And Start Server

**Files:**
- Modify: `cmd/server/main.go`
- Modify: `config.yaml`
- Modify: `go.mod`

- [ ] **Step 1: Write the failing bootstrap smoke test**

```go
func TestNewRouter(t *testing.T) {
    r := router.New(router.Dependencies{
        AssetHandler:     fakeAssetHandler,
        VideoTaskHandler: fakeVideoTaskHandler,
    })
    if r == nil {
        t.Fatal("router is nil")
    }
}
```

- [ ] **Step 2: Run the bootstrap smoke test to verify it fails**

Run: `go test ./internal/router -run TestNewRouter -v`
Expected: FAIL because runtime wiring is incomplete.

- [ ] **Step 3: Implement full startup wiring**

Responsibilities:
- load `config.yaml`
- open MySQL connection
- construct repository, TOS client, provider client, services, handlers, router
- expose health startup logs with listen address
- start Gin with `router.Run(cfg.Server.Address)`

Startup sketch:
```go
func main() {
    cfg, err := config.Load("config.yaml")
    if err != nil {
        log.Fatal(err)
    }

    db, err := sql.Open("mysql", cfg.MySQL.DSN())
    if err != nil {
        log.Fatal(err)
    }
    defer db.Close()

    repo := mysqlstore.NewVideoTaskRepo(db)
    tosClient := tosstore.New(cfg.TOS)
    provider := volc.NewClient(cfg.Volc.BaseURL, cfg.Volc.APIKey)
    assetSvc := service.NewAssetService(tosClient)
    taskSvc := service.NewVideoTaskService(repo, provider)
    r := router.New(router.Dependencies{AssetService: assetSvc, VideoTaskService: taskSvc})
    log.Fatal(r.Run(cfg.Server.Address))
}
```

- [ ] **Step 4: Run the router test and the full test suite**

Run: `go test ./... -v`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add cmd/server/main.go config.yaml go.mod go.sum internal/router/router.go
git commit -m "feat: wire seedance backend runtime"
```

### Task 8: Verify Against Live Dependencies

**Files:**
- No code changes required unless verification exposes defects.

- [ ] **Step 1: Start MySQL schema setup**

Run:
```bash
mysql -h rm-0jl3x14mdj144p34fco.mysql.rds.aliyuncs.com -u rosemary -p seedance < migrations/001_create_video_tasks.sql
```
Expected: table created successfully.

- [ ] **Step 2: Start the Gin server locally**

Run:
```bash
go run ./cmd/server
```
Expected: server listening on configured address with no startup errors.

- [ ] **Step 3: Verify asset upload endpoint**

Run:
```bash
curl -F 'usage=reference' -F 'file=@./testdata/reference.png' http://127.0.0.1:8080/api/v1/assets
```
Expected: `200 OK` with returned TOS URL under `data.url`.

- [ ] **Step 4: Verify create task endpoint**

Run:
```bash
curl -X POST http://127.0.0.1:8080/api/v1/video-tasks \
  -H 'Content-Type: application/json' \
  -d '{
    "model":"Doubao-Seedance-2.0-fast",
    "prompt":"a cinematic scene of a cat walking in the rain",
    "image_urls":["https://<tos-reference-url>"],
    "first_frame_url":"https://<tos-first-frame-url>",
    "last_frame_url":"https://<tos-last-frame-url>"
  }'
```
Expected: `200 OK` with local `task_id` and non-empty `provider_task_id`.

- [ ] **Step 5: Verify task polling endpoint**

Run:
```bash
curl http://127.0.0.1:8080/api/v1/video-tasks/<task_id>
```
Expected: `200 OK` and task status transitions from `submitted/processing` to `succeeded` or `failed`.

- [ ] **Step 6: Commit any fixes from live verification**

```bash
git add .
git commit -m "fix: address live integration verification issues"
```
