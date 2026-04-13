package handler

import (
	"bufio"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
	"seedance/internal/model"
	"seedance/internal/service"
)

type fakeVideoTaskService struct{}

func (fakeVideoTaskService) Preflight(ctx context.Context, in service.CreateVideoTaskInput) error {
	return nil
}

func (fakeVideoTaskService) Create(ctx context.Context, in service.CreateVideoTaskInput) (*model.VideoTask, error) {
	return &model.VideoTask{
		ID:             "task-1",
		ProviderTaskID: "provider-1",
		Status:         "submitted",
		Model:          in.Model,
		ExecutedModel:  in.Model,
		FallbackUsed:   false,
		FallbackReason: "",
	}, nil
}

func (fakeVideoTaskService) GetByID(ctx context.Context, id string) (*model.VideoTask, error) {
	polledAt := time.Date(2026, 4, 11, 12, 0, 0, 0, time.UTC)
	return &model.VideoTask{
		ID:       id,
		Status:   "processing",
		PolledAt: &polledAt,
		RefreshHint: &model.RefreshHint{
			Phase:           "processing",
			NextPollAfterMS: 2500,
		},
	}, nil
}

func (fakeVideoTaskService) List(ctx context.Context, page, pageSize int, status, modelValue string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	return []model.VideoTask{{ID: "task-1", Status: "submitted"}}, nil
}

func (fakeVideoTaskService) PersistResult(ctx context.Context, id string) (*model.VideoTask, error) {
	return &model.VideoTask{ID: id, Status: "succeeded", ResultVideoURL: "https://seedance-example.tos-cn-beijing.volces.com/seedance/videos/2026/04/08/persisted.mp4"}, nil
}

func (fakeVideoTaskService) Delete(ctx context.Context, id string) error {
	return nil
}

func (fakeVideoTaskService) Stream(ctx context.Context, emit func(event string, task *model.VideoTask) error, emitHeartbeat func(time.Time) error) error {
	polledAt := time.Date(2026, 4, 11, 12, 0, 0, 0, time.UTC)
	if err := emit("task.updated", &model.VideoTask{
		ID:         "task-stream-1",
		APIKeyHash: "owner-1",
		Status:     "processing",
		PolledAt:   &polledAt,
		RefreshHint: &model.RefreshHint{
			Phase:           "processing",
			NextPollAfterMS: 2500,
		},
	}); err != nil {
		return err
	}
	if err := emitHeartbeat(polledAt); err != nil {
		return err
	}
	if err := emit("task.updated", &model.VideoTask{
		ID:         "task-stream-2",
		APIKeyHash: "owner-2",
		Status:     "processing",
	}); err != nil {
		return err
	}
	return nil
}

type fakeVideoTaskListService struct {
	page      int
	pageSize  int
	status    string
	model     string
	favorite  bool
	timeRange string
	tasks     []model.VideoTask
	returnNil bool
}

type recordingVideoTaskService struct {
	lastPreflightInput service.CreateVideoTaskInput
	lastInput          service.CreateVideoTaskInput
	persistID          string
	deleteID           string
}

func (s *recordingVideoTaskService) Preflight(ctx context.Context, in service.CreateVideoTaskInput) error {
	s.lastPreflightInput = in
	return nil
}

func (s *recordingVideoTaskService) Create(ctx context.Context, in service.CreateVideoTaskInput) (*model.VideoTask, error) {
	s.lastInput = in
	return (&fakeVideoTaskService{}).Create(ctx, in)
}

func (s *recordingVideoTaskService) GetByID(ctx context.Context, id string) (*model.VideoTask, error) {
	return (&fakeVideoTaskService{}).GetByID(ctx, id)
}

func (s *recordingVideoTaskService) List(ctx context.Context, page, pageSize int, status, modelValue string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	return (&fakeVideoTaskService{}).List(ctx, page, pageSize, status, modelValue, favoriteOnly, timeRange)
}

func (s *recordingVideoTaskService) PersistResult(ctx context.Context, id string) (*model.VideoTask, error) {
	s.persistID = id
	return (&fakeVideoTaskService{}).PersistResult(ctx, id)
}

func (s *recordingVideoTaskService) Delete(ctx context.Context, id string) error {
	s.deleteID = id
	return nil
}

func (s *recordingVideoTaskService) Stream(ctx context.Context, emit func(event string, task *model.VideoTask) error, emitHeartbeat func(time.Time) error) error {
	return (&fakeVideoTaskService{}).Stream(ctx, emit, emitHeartbeat)
}

func (s *fakeVideoTaskListService) Create(ctx context.Context, in service.CreateVideoTaskInput) (*model.VideoTask, error) {
	return (&fakeVideoTaskService{}).Create(ctx, in)
}

func (s *fakeVideoTaskListService) Preflight(ctx context.Context, in service.CreateVideoTaskInput) error {
	return nil
}

func (s *fakeVideoTaskListService) GetByID(ctx context.Context, id string) (*model.VideoTask, error) {
	return (&fakeVideoTaskService{}).GetByID(ctx, id)
}

func (s *fakeVideoTaskListService) List(ctx context.Context, page, pageSize int, status, modelValue string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	s.page = page
	s.pageSize = pageSize
	s.status = status
	s.model = modelValue
	s.favorite = favoriteOnly
	s.timeRange = timeRange
	if s.returnNil {
		return nil, nil
	}
	if s.tasks != nil {
		return s.tasks, nil
	}
	return []model.VideoTask{{ID: "task-1", Status: "submitted"}}, nil
}

func (s *fakeVideoTaskListService) PersistResult(ctx context.Context, id string) (*model.VideoTask, error) {
	return (&fakeVideoTaskService{}).PersistResult(ctx, id)
}

func (s *fakeVideoTaskListService) Delete(ctx context.Context, id string) error {
	return nil
}

func (s *fakeVideoTaskListService) Stream(ctx context.Context, emit func(event string, task *model.VideoTask) error, emitHeartbeat func(time.Time) error) error {
	return (&fakeVideoTaskService{}).Stream(ctx, emit, emitHeartbeat)
}

func TestVideoTaskHandler_Create(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/video-tasks", NewVideoTaskHandler(fakeVideoTaskService{}).Create)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks", strings.NewReader(`{"model":"Doubao-Seedance-2.0-fast","prompt":"hello"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	var body map[string]any
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	data, ok := body["data"].(map[string]any)
	if !ok {
		t.Fatalf("data = %#v", body["data"])
	}
	if data["executed_model"] != "Doubao-Seedance-2.0-fast" {
		t.Fatalf("executed_model = %#v", data["executed_model"])
	}
	if data["fallback_used"] != false {
		t.Fatalf("fallback_used = %#v", data["fallback_used"])
	}
}

func TestVideoTaskHandler_CreateDoesNotExposeRawProviderMetadata(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/video-tasks", NewVideoTaskHandler(fakeVideoTaskService{}).Create)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks", strings.NewReader(`{"model":"Doubao-Seedance-2.0-fast","prompt":"hello"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	if strings.Contains(resp.Body.String(), "raw_provider_response_json") {
		t.Fatalf("raw metadata leaked in response: %s", resp.Body.String())
	}
}

func TestVideoTaskHandler_GetIncludesRefreshHints(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/api/v1/video-tasks/:id", NewVideoTaskHandler(fakeVideoTaskService{}).Get)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks/task-refresh", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	var body map[string]any
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	data, ok := body["data"].(map[string]any)
	if !ok {
		t.Fatalf("data = %#v", body["data"])
	}
	if data["polled_at"] == nil {
		t.Fatalf("polled_at = %#v", data["polled_at"])
	}
	refreshHint, ok := data["refresh_hint"].(map[string]any)
	if !ok {
		t.Fatalf("refresh_hint = %#v", data["refresh_hint"])
	}
	if refreshHint["phase"] != "processing" {
		t.Fatalf("phase = %#v", refreshHint["phase"])
	}
	if refreshHint["next_poll_after_ms"] != float64(2500) {
		t.Fatalf("next_poll_after_ms = %#v", refreshHint["next_poll_after_ms"])
	}
}

func TestVideoTaskHandler_StreamEmitsInitialTaskEventAndHeartbeat(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/api/v1/video-tasks/stream", func(c *gin.Context) {
		ctx := auth.WithSession(c.Request.Context(), auth.Session{APIKeyHash: "owner-1"})
		c.Request = c.Request.WithContext(ctx)
		NewVideoTaskHandler(fakeVideoTaskService{}).Stream(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks/stream", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if got := resp.Header().Get("Content-Type"); !strings.Contains(got, "text/event-stream") {
		t.Fatalf("Content-Type = %q", got)
	}

	body := resp.Body.String()
	events := readSSEEvents(t, body)
	if !reflect.DeepEqual(events, []string{"task.updated", "heartbeat"}) {
		t.Fatalf("events = %#v", events)
	}
	if !strings.Contains(body, "\"id\":\"task-stream-1\"") {
		t.Fatalf("body missing task payload: %s", body)
	}
}

func TestVideoTaskHandler_StreamDoesNotEmitOtherOwnersTasks(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/api/v1/video-tasks/stream", func(c *gin.Context) {
		ctx := auth.WithSession(c.Request.Context(), auth.Session{APIKeyHash: "owner-1"})
		c.Request = c.Request.WithContext(ctx)
		NewVideoTaskHandler(fakeVideoTaskService{}).Stream(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks/stream", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	if strings.Contains(resp.Body.String(), "task-stream-2") {
		t.Fatalf("stream leaked other owner task: %s", resp.Body.String())
	}
}

func readSSEEvents(t *testing.T, body string) []string {
	t.Helper()
	reader := bufio.NewReader(strings.NewReader(body))
	events := []string{}
	for {
		line, err := reader.ReadString('\n')
		if err != nil {
			if err == io.EOF {
				break
			}
			t.Fatalf("ReadString() error = %v", err)
		}
		line = strings.TrimSpace(line)
		if strings.HasPrefix(line, "event: ") {
			events = append(events, strings.TrimPrefix(line, "event: "))
		}
	}
	return events
}

func TestVideoTaskHandler_PreflightForwardsGenerationFields(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &recordingVideoTaskService{}
	router := gin.New()
	router.POST("/api/v1/video-tasks/preflight", NewVideoTaskHandler(service).Preflight)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/preflight", strings.NewReader(`{
		"operation":"generate",
		"model":"Doubao-Seedance-2.0",
		"prompt":"reference prompt",
		"image_urls":["https://example.com/image.png"],
		"video_urls":["https://example.com/video.mp4"],
		"audio_urls":["https://example.com/audio.mp3"],
		"first_frame_url":"https://example.com/first.png",
		"last_frame_url":"https://example.com/last.png",
		"generate_audio":true,
		"service_tier":"high",
		"watermark":true,
		"return_last_frame":true,
		"resolution":"1080p",
		"ratio":"9:16",
		"duration":8,
		"seed":42,
		"seed_origin":"manual",
		"web_search":true,
		"execution_expires_after":172800
	}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.lastPreflightInput.Model != "Doubao-Seedance-2.0" {
		t.Fatalf("Model = %q", service.lastPreflightInput.Model)
	}
	if service.lastPreflightInput.Resolution != "1080p" {
		t.Fatalf("Resolution = %q", service.lastPreflightInput.Resolution)
	}
	if !service.lastPreflightInput.GenerateAudio || !service.lastPreflightInput.Watermark || !service.lastPreflightInput.ReturnLastFrame {
		t.Fatalf("flags = %#v", service.lastPreflightInput)
	}
	if service.lastPreflightInput.ServiceTier != "high" {
		t.Fatalf("ServiceTier = %q", service.lastPreflightInput.ServiceTier)
	}
}

func TestVideoTaskHandler_CreateForwardsGenerationFields(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &recordingVideoTaskService{}
	router := gin.New()
	router.POST("/api/v1/video-tasks", NewVideoTaskHandler(service).Create)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks", strings.NewReader(`{
		"operation":"generate",
		"base_video_url":"https://example.com/base.mp4",
		"extend_seconds":4,
		"model":"Doubao-Seedance-2.0",
		"prompt":"reference prompt",
		"image_urls":["https://example.com/image.png"],
		"video_urls":["https://example.com/video.mp4"],
		"audio_urls":["https://example.com/audio.mp3"],
		"asset_references":[
			{
				"asset_id":"asset-image-1",
				"slot":"image",
				"kind":"image",
				"label":"图片1",
				"url":"https://example.com/image.png",
				"preview_url":"https://example.com/image.png",
				"object_key":"seedance/assets/reference/asset-image-1.png"
			}
		],
		"first_frame_url":"https://example.com/first.png",
		"last_frame_url":"https://example.com/last.png",
		"generate_audio":true,
		"service_tier":"high",
		"watermark":true,
		"return_last_frame":true,
		"camera_fixed":true,
		"resolution":"1080p",
		"ratio":"9:16",
		"duration":8,
		"seed":42,
		"seed_origin":"manual",
		"web_search":true,
		"execution_expires_after":172800
	}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.lastInput.Resolution != "1080p" {
		t.Fatalf("Resolution = %q", service.lastInput.Resolution)
	}
	if service.lastInput.Ratio != "9:16" {
		t.Fatalf("Ratio = %q", service.lastInput.Ratio)
	}
	if service.lastInput.Duration != 8 {
		t.Fatalf("Duration = %d", service.lastInput.Duration)
	}
	if !service.lastInput.GenerateAudio {
		t.Fatal("GenerateAudio = false")
	}
	if service.lastInput.ServiceTier != "high" {
		t.Fatalf("ServiceTier = %q", service.lastInput.ServiceTier)
	}
	if !service.lastInput.Watermark {
		t.Fatal("Watermark = false")
	}
	if !service.lastInput.ReturnLastFrame {
		t.Fatal("ReturnLastFrame = false")
	}
	if !service.lastInput.CameraFixed {
		t.Fatal("CameraFixed = false")
	}
	if service.lastInput.Seed != 42 {
		t.Fatalf("Seed = %d", service.lastInput.Seed)
	}
	if service.lastInput.SeedOrigin != "manual" {
		t.Fatalf("SeedOrigin = %q", service.lastInput.SeedOrigin)
	}
	lastInputValue := reflect.ValueOf(service.lastInput)
	webSearchField := lastInputValue.FieldByName("WebSearch")
	if !webSearchField.IsValid() {
		t.Fatal("CreateVideoTaskInput.WebSearch missing")
	}
	if !webSearchField.Bool() {
		t.Fatal("WebSearch = false")
	}
	executionExpiresAfterField := lastInputValue.FieldByName("ExecutionExpiresAfter")
	if !executionExpiresAfterField.IsValid() {
		t.Fatal("CreateVideoTaskInput.ExecutionExpiresAfter missing")
	}
	if executionExpiresAfterField.Int() != 172800 {
		t.Fatalf("ExecutionExpiresAfter = %d", executionExpiresAfterField.Int())
	}
	if len(service.lastInput.VideoURLs) != 1 || service.lastInput.VideoURLs[0] != "https://example.com/video.mp4" {
		t.Fatalf("VideoURLs = %#v", service.lastInput.VideoURLs)
	}
	if len(service.lastInput.AudioURLs) != 1 || service.lastInput.AudioURLs[0] != "https://example.com/audio.mp3" {
		t.Fatalf("AudioURLs = %#v", service.lastInput.AudioURLs)
	}
	if len(service.lastInput.AssetReferences) != 1 {
		t.Fatalf("AssetReferences = %#v", service.lastInput.AssetReferences)
	}
	if service.lastInput.AssetReferences[0].Label != "图片1" {
		t.Fatalf("AssetReferences[0].Label = %q", service.lastInput.AssetReferences[0].Label)
	}
	if service.lastInput.Operation != "generate" {
		t.Fatalf("Operation = %q", service.lastInput.Operation)
	}
	if service.lastInput.BaseVideoURL != "https://example.com/base.mp4" {
		t.Fatalf("BaseVideoURL = %q", service.lastInput.BaseVideoURL)
	}
	if service.lastInput.ExtendSeconds != 4 {
		t.Fatalf("ExtendSeconds = %d", service.lastInput.ExtendSeconds)
	}
}

func TestVideoTaskHandler_CreateEditRouteForcesOperation(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &recordingVideoTaskService{}
	router := gin.New()
	handler := NewVideoTaskHandler(service)
	router.POST("/api/v1/video-tasks/edit", handler.CreateEdit)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/edit", strings.NewReader(`{
		"model":"Doubao-Seedance-2.0",
		"prompt":"edit prompt",
		"operation":"generate",
		"base_video_url":"https://example.com/base.mp4"
	}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.lastInput.Operation != "edit" {
		t.Fatalf("Operation = %q", service.lastInput.Operation)
	}
}

func TestVideoTaskHandler_CreateExtendRequiresBaseVideoAndSeconds(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &recordingVideoTaskService{}
	router := gin.New()
	handler := NewVideoTaskHandler(service)
	router.POST("/api/v1/video-tasks/extend", handler.CreateExtend)

	reqMissingBase := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/extend", strings.NewReader(`{
		"model":"Doubao-Seedance-2.0",
		"prompt":"extend prompt",
		"extend_seconds":4
	}`))
	reqMissingBase.Header.Set("Content-Type", "application/json")
	respMissingBase := httptest.NewRecorder()
	router.ServeHTTP(respMissingBase, reqMissingBase)
	if respMissingBase.Code != http.StatusBadRequest {
		t.Fatalf("status = %d", respMissingBase.Code)
	}

	reqMissingSeconds := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/extend", strings.NewReader(`{
		"model":"Doubao-Seedance-2.0",
		"prompt":"extend prompt",
		"base_video_url":"https://example.com/base.mp4"
	}`))
	reqMissingSeconds.Header.Set("Content-Type", "application/json")
	respMissingSeconds := httptest.NewRecorder()
	router.ServeHTTP(respMissingSeconds, reqMissingSeconds)
	if respMissingSeconds.Code != http.StatusBadRequest {
		t.Fatalf("status = %d", respMissingSeconds.Code)
	}

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/extend", strings.NewReader(`{
		"model":"Doubao-Seedance-2.0",
		"prompt":"extend prompt",
		"base_video_url":"https://example.com/base.mp4",
		"extend_seconds":4
	}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.lastInput.Operation != "extend" {
		t.Fatalf("Operation = %q", service.lastInput.Operation)
	}
	if service.lastInput.ExtendSeconds != 4 {
		t.Fatalf("ExtendSeconds = %d", service.lastInput.ExtendSeconds)
	}
}

func TestVideoTaskHandler_Get(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/api/v1/video-tasks/:id", NewVideoTaskHandler(fakeVideoTaskService{}).Get)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks/task-1", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestVideoTaskHandler_List(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &fakeVideoTaskListService{}
	router := gin.New()
	router.GET("/api/v1/video-tasks", NewVideoTaskHandler(service).List)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks?page=1&page_size=20&limit=10&status=succeeded&model=Doubao-Seedance-2.0&favorite_only=1&time_range=7d", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.page != 1 {
		t.Fatalf("page = %d", service.page)
	}
	if service.pageSize != 10 {
		t.Fatalf("pageSize = %d", service.pageSize)
	}
	if service.status != "succeeded" {
		t.Fatalf("status = %q", service.status)
	}
	if service.model != "Doubao-Seedance-2.0" {
		t.Fatalf("model = %q", service.model)
	}
	if !service.favorite {
		t.Fatal("favorite = false")
	}
	if service.timeRange != "7d" {
		t.Fatalf("timeRange = %q", service.timeRange)
	}
}

func TestVideoTaskHandler_ListReturnsEmptyArrayInsteadOfNull(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &fakeVideoTaskListService{returnNil: true}
	router := gin.New()
	router.GET("/api/v1/video-tasks", NewVideoTaskHandler(service).List)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks?limit=10", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	var body struct {
		Data []model.VideoTask `json:"data"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if body.Data == nil {
		t.Fatal("data = nil, want empty array")
	}
	if len(body.Data) != 0 {
		t.Fatalf("len(data) = %d, want 0", len(body.Data))
	}
}

func TestVideoTaskHandler_Persist(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &recordingVideoTaskService{}
	router := gin.New()
	router.POST("/api/v1/video-tasks/:id/persist", NewVideoTaskHandler(service).Persist)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/task-1/persist", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.persistID != "task-1" {
		t.Fatalf("persistID = %q", service.persistID)
	}
}

func TestVideoTaskHandler_Delete(t *testing.T) {
	gin.SetMode(gin.TestMode)
	service := &recordingVideoTaskService{}
	router := gin.New()
	router.DELETE("/api/v1/video-tasks/:id", NewVideoTaskHandler(service).Delete)

	req := httptest.NewRequest(http.MethodDelete, "/api/v1/video-tasks/task-1", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if service.deleteID != "task-1" {
		t.Fatalf("deleteID = %q", service.deleteID)
	}
}
