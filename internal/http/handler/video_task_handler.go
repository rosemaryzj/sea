package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
	"seedance/internal/model"
	"seedance/internal/service"
)

type VideoTaskService interface {
	Preflight(ctx context.Context, in service.CreateVideoTaskInput) error
	Create(ctx context.Context, in service.CreateVideoTaskInput) (*model.VideoTask, error)
	GetByID(ctx context.Context, id string) (*model.VideoTask, error)
	List(ctx context.Context, page, pageSize int, status, model string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error)
	Stream(ctx context.Context, emit func(event string, task *model.VideoTask) error, emitHeartbeat func(time.Time) error) error
	PersistResult(ctx context.Context, id string) (*model.VideoTask, error)
	Delete(ctx context.Context, id string) error
}

type VideoTaskHandler struct {
	service VideoTaskService
}

type createVideoTaskRequest struct {
	Operation             string                          `json:"operation"`
	BaseVideoURL          string                          `json:"base_video_url"`
	ExtendSeconds         int64                           `json:"extend_seconds"`
	Model                 string                          `json:"model"`
	Prompt                string                          `json:"prompt"`
	ImageURLs             []string                        `json:"image_urls"`
	VideoURLs             []string                        `json:"video_urls"`
	AudioURLs             []string                        `json:"audio_urls"`
	AssetReferences       []createVideoTaskAssetReference `json:"asset_references"`
	FirstFrameURL         string                          `json:"first_frame_url"`
	LastFrameURL          string                          `json:"last_frame_url"`
	GenerateAudio         bool                            `json:"generate_audio"`
	ServiceTier           string                          `json:"service_tier"`
	Watermark             bool                            `json:"watermark"`
	ReturnLastFrame       bool                            `json:"return_last_frame"`
	CameraFixed           bool                            `json:"camera_fixed"`
	WebSearch             bool                            `json:"web_search"`
	Resolution            string                          `json:"resolution"`
	Ratio                 string                          `json:"ratio"`
	Duration              int64                           `json:"duration"`
	ExecutionExpiresAfter int64                           `json:"execution_expires_after"`
	Seed                  int64                           `json:"seed"`
	SeedOrigin            string                          `json:"seed_origin"`
}

type createVideoTaskAssetReference struct {
	AssetID    string `json:"asset_id"`
	Slot       string `json:"slot"`
	Kind       string `json:"kind"`
	Label      string `json:"label"`
	URL        string `json:"url"`
	PreviewURL string `json:"preview_url"`
	ObjectKey  string `json:"object_key"`
}

func NewVideoTaskHandler(service VideoTaskService) *VideoTaskHandler {
	return &VideoTaskHandler{service: service}
}

func (h *VideoTaskHandler) Create(c *gin.Context) {
	h.createWithOperation(c, "")
}

func (h *VideoTaskHandler) Preflight(c *gin.Context) {
	var req createVideoTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	if err := h.service.Preflight(c.Request.Context(), service.CreateVideoTaskInput{
		Operation:             req.Operation,
		BaseVideoURL:          req.BaseVideoURL,
		ExtendSeconds:         req.ExtendSeconds,
		Model:                 req.Model,
		Prompt:                req.Prompt,
		ImageURLs:             req.ImageURLs,
		VideoURLs:             req.VideoURLs,
		AudioURLs:             req.AudioURLs,
		AssetReferences:       toServiceAssetReferences(req.AssetReferences),
		FirstFrameURL:         req.FirstFrameURL,
		LastFrameURL:          req.LastFrameURL,
		GenerateAudio:         req.GenerateAudio,
		ServiceTier:           req.ServiceTier,
		Watermark:             req.Watermark,
		ReturnLastFrame:       req.ReturnLastFrame,
		CameraFixed:           req.CameraFixed,
		WebSearch:             req.WebSearch,
		Resolution:            req.Resolution,
		Ratio:                 req.Ratio,
		Duration:              req.Duration,
		ExecutionExpiresAfter: req.ExecutionExpiresAfter,
		Seed:                  req.Seed,
		SeedOrigin:            req.SeedOrigin,
	}); err != nil {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: model.PreflightResponse{Ready: true}, RequestID: c.GetString("request_id")})
}

func (h *VideoTaskHandler) CreateEdit(c *gin.Context) {
	h.createWithOperation(c, "edit")
}

func (h *VideoTaskHandler) CreateExtend(c *gin.Context) {
	h.createWithOperation(c, "extend")
}

func (h *VideoTaskHandler) createWithOperation(c *gin.Context, operationOverride string) {
	var req createVideoTaskRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}
	if operationOverride != "" {
		req.Operation = operationOverride
	}
	if (req.Operation == "edit" || req.Operation == "extend") && req.BaseVideoURL == "" {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: "base_video_url is required", RequestID: c.GetString("request_id")})
		return
	}
	if req.Operation == "extend" && req.ExtendSeconds <= 0 {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: "extend_seconds must be greater than 0", RequestID: c.GetString("request_id")})
		return
	}

	task, err := h.service.Create(c.Request.Context(), service.CreateVideoTaskInput{
		Operation:             req.Operation,
		BaseVideoURL:          req.BaseVideoURL,
		ExtendSeconds:         req.ExtendSeconds,
		Model:                 req.Model,
		Prompt:                req.Prompt,
		ImageURLs:             req.ImageURLs,
		VideoURLs:             req.VideoURLs,
		AudioURLs:             req.AudioURLs,
		AssetReferences:       toServiceAssetReferences(req.AssetReferences),
		FirstFrameURL:         req.FirstFrameURL,
		LastFrameURL:          req.LastFrameURL,
		GenerateAudio:         req.GenerateAudio,
		ServiceTier:           req.ServiceTier,
		Watermark:             req.Watermark,
		ReturnLastFrame:       req.ReturnLastFrame,
		CameraFixed:           req.CameraFixed,
		WebSearch:             req.WebSearch,
		Resolution:            req.Resolution,
		Ratio:                 req.Ratio,
		Duration:              req.Duration,
		ExecutionExpiresAfter: req.ExecutionExpiresAfter,
		Seed:                  req.Seed,
		SeedOrigin:            req.SeedOrigin,
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.Response{Code: 500, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: task, RequestID: c.GetString("request_id")})
}

func toServiceAssetReferences(values []createVideoTaskAssetReference) []service.TaskAssetReference {
	if len(values) == 0 {
		return nil
	}

	converted := make([]service.TaskAssetReference, 0, len(values))
	for _, value := range values {
		converted = append(converted, service.TaskAssetReference{
			AssetID:    value.AssetID,
			Slot:       value.Slot,
			Kind:       value.Kind,
			Label:      value.Label,
			URL:        value.URL,
			PreviewURL: value.PreviewURL,
			ObjectKey:  value.ObjectKey,
		})
	}
	return converted
}

func (h *VideoTaskHandler) Get(c *gin.Context) {
	task, err := h.service.GetByID(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusNotFound, model.Response{Code: 404, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: task, RequestID: c.GetString("request_id")})
}

func (h *VideoTaskHandler) Stream(c *gin.Context) {
	c.Header("Content-Type", "text/event-stream; charset=utf-8")
	c.Header("Cache-Control", "no-cache")
	c.Header("Connection", "keep-alive")
	c.Header("X-Accel-Buffering", "no")

	writer := c.Writer
	flusher, ok := writer.(http.Flusher)
	if !ok {
		c.Status(http.StatusInternalServerError)
		return
	}

	emit := func(event string, payload any) error {
		encoded, err := json.Marshal(payload)
		if err != nil {
			return err
		}
		if _, err := writer.Write([]byte("event: " + event + "\n")); err != nil {
			return err
		}
		if _, err := writer.Write([]byte("data: " + string(encoded) + "\n\n")); err != nil {
			return err
		}
		flusher.Flush()
		return nil
	}

	c.Status(http.StatusOK)
	flusher.Flush()

	if err := h.service.Stream(
		c.Request.Context(),
		func(event string, task *model.VideoTask) error {
			if session, ok := auth.SessionFromContext(c.Request.Context()); ok && session.APIKeyHash != "" && task != nil && task.APIKeyHash != "" && task.APIKeyHash != session.APIKeyHash {
				return nil
			}
			return emit(event, task)
		},
		func(ts time.Time) error {
			return emit("heartbeat", gin.H{"ts": ts.Format(time.RFC3339)})
		},
	); err != nil {
		_ = emit("heartbeat", gin.H{"ts": time.Now().Format(time.RFC3339)})
	}
}

func (h *VideoTaskHandler) List(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	if page <= 0 {
		page = 1
	}

	pageSize := parsePageSize(c.DefaultQuery("page_size", "20"))
	if limit := c.Query("limit"); limit != "" {
		pageSize = parsePageSize(limit)
	}

	tasks, err := h.service.List(
		c.Request.Context(),
		page,
		pageSize,
		c.Query("status"),
		c.Query("model"),
		c.Query("favorite_only") == "1" || c.Query("favorite_only") == "true",
		c.Query("time_range"),
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.Response{Code: 500, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}
	if tasks == nil {
		tasks = []model.VideoTask{}
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: tasks, RequestID: c.GetString("request_id")})
}

func (h *VideoTaskHandler) Persist(c *gin.Context) {
	task, err := h.service.PersistResult(c.Request.Context(), c.Param("id"))
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.Response{Code: 500, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: task, RequestID: c.GetString("request_id")})
}

func (h *VideoTaskHandler) Delete(c *gin.Context) {
	if err := h.service.Delete(c.Request.Context(), c.Param("id")); err != nil {
		c.JSON(http.StatusInternalServerError, model.Response{Code: 500, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: gin.H{"deleted": true}, RequestID: c.GetString("request_id")})
}

func parsePageSize(value string) int {
	pageSize, err := strconv.Atoi(value)
	if err != nil || pageSize <= 0 {
		return 20
	}
	return pageSize
}
