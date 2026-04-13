package service

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"path"
	"strings"
	"time"

	"seedance/internal/auth"
	"seedance/internal/model"
	"seedance/internal/provider/volc"
	tosstore "seedance/internal/storage/tos"

	"github.com/google/uuid"
)

type VideoTaskRepository interface {
	Create(ctx context.Context, task *model.VideoTask) error
	UpdateAfterSubmit(ctx context.Context, task *model.VideoTask) error
	UpdateStatus(ctx context.Context, task *model.VideoTask) error
	UpdateResultStorage(ctx context.Context, task *model.VideoTask) error
	GetByID(ctx context.Context, id string, apiKeyHash string) (*model.VideoTask, error)
	List(ctx context.Context, page, pageSize int, status, model, apiKeyHash string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error)
	Delete(ctx context.Context, id string, apiKeyHash string) error
}

type VideoProvider interface {
	ValidateSession(ctx context.Context) error
	ResolveDeploymentTarget(model string) volc.DeploymentTarget
	CreateVideoTask(ctx context.Context, in volc.CreateVideoTaskInput) (*volc.CreateVideoTaskOutput, error)
	QueryVideoTask(ctx context.Context, taskID string) (*volc.QueryVideoTaskOutput, error)
}

type CreateVideoTaskInput struct {
	Model                   string
	Operation               string
	BaseVideoURL            string
	ExtendSeconds           int64
	Prompt                  string
	ImageURLs               []string
	VideoURLs               []string
	AudioURLs               []string
	AssetReferences         []TaskAssetReference
	FirstFrameURL           string
	LastFrameURL            string
	ReturnLastFrame         bool
	GenerateAudio           bool
	ServiceTier             string
	CameraFixed             bool
	WebSearch               bool
	Resolution              string
	Ratio                   string
	Duration                int64
	ExecutionExpiresAfter   int64
	Seed                    int64
	SeedOrigin              string
	Watermark               bool
	RawProviderResponseJSON string
}

type TaskAssetReference struct {
	AssetID    string `json:"asset_id,omitempty"`
	Slot       string `json:"slot"`
	Kind       string `json:"kind"`
	Label      string `json:"label"`
	URL        string `json:"url,omitempty"`
	PreviewURL string `json:"preview_url,omitempty"`
	ObjectKey  string `json:"object_key,omitempty"`
}

type CreateVideoTaskOutput = volc.CreateVideoTaskOutput
type QueryVideoTaskOutput = volc.QueryVideoTaskOutput

type VideoResultStore interface {
	Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error)
	Delete(ctx context.Context, key string) error
}

type VideoResultDownloader interface {
	Download(ctx context.Context, rawURL string) (io.ReadCloser, int64, string, error)
}

type VideoTaskService struct {
	repo       VideoTaskRepository
	provider   VideoProvider
	videoStore VideoResultStore
	downloader VideoResultDownloader
	nowFn      func() time.Time
}

const (
	modelNotOpenMessage           = "当前 API Key 未开通所选模型，请先在火山方舟控制台开通后再试。"
	genericCreateFailureMessage    = "暂时无法生成，请检查模型权限、输入素材或稍后重试。"
	genericPreflightFailureMessage = "当前账号暂时无法使用视频生成功能，请检查模型权限或稍后重试。"
)

func NewVideoTaskService(repo VideoTaskRepository, provider VideoProvider, nowFn func() time.Time) *VideoTaskService {
	if nowFn == nil {
		nowFn = time.Now
	}
	return &VideoTaskService{
		repo:     repo,
		provider: provider,
		nowFn:    nowFn,
	}
}

func (s *VideoTaskService) SetPersistence(videoStore VideoResultStore, downloader VideoResultDownloader) {
	s.videoStore = videoStore
	s.downloader = downloader
}

func (s *VideoTaskService) Preflight(ctx context.Context, in CreateVideoTaskInput) error {
	if _, err := apiKeyHashFromContext(ctx); err != nil {
		return classifyPreflightProviderError(err, in.Model)
	}
	in = normalizeCreateVideoTaskInput(in)
	if err := validateCreateVideoTaskInput(in); err != nil {
		return err
	}
	if err := s.provider.ValidateSession(ctx); err != nil {
		return classifyPreflightProviderError(err, in.Model)
	}
	return nil
}

func (s *VideoTaskService) Create(ctx context.Context, in CreateVideoTaskInput) (*model.VideoTask, error) {
	apiKeyHash, err := apiKeyHashFromContext(ctx)
	if err != nil {
		return nil, err
	}
	in.Operation = normalizeTaskOperation(in.Operation)
	in = normalizeCreateVideoTaskInput(in)
	if err := validateCreateVideoTaskInput(in); err != nil {
		return nil, err
	}

	now := s.nowFn()
	imageURLs := normalizeStringSlice(in.ImageURLs)
	videoURLs := normalizeStringSlice(in.VideoURLs)
	audioURLs := normalizeStringSlice(in.AudioURLs)
	imageURLsJSON, err := json.Marshal(imageURLs)
	if err != nil {
		return nil, err
	}
	videoURLsJSON, err := json.Marshal(videoURLs)
	if err != nil {
		return nil, err
	}
	audioURLsJSON, err := json.Marshal(audioURLs)
	if err != nil {
		return nil, err
	}
	estimatedTokens := estimateTokens(in.Resolution, in.Ratio, in.Duration)
	deploymentTarget := s.provider.ResolveDeploymentTarget(in.Model)
	rawMetadata, err := mergeTaskRequestMetadata(in, deploymentTarget)
	if err != nil {
		return nil, err
	}

	task := &model.VideoTask{
		ID:                      uuid.NewString(),
		APIKeyHash:              apiKeyHash,
		Model:                   in.Model,
		ExecutedModel:           in.Model,
		Mode:                    inferMode(in),
		Status:                  "pending",
		Prompt:                  in.Prompt,
		ImageURLsJSON:           string(imageURLsJSON),
		VideoURLsJSON:           string(videoURLsJSON),
		AudioURLsJSON:           string(audioURLsJSON),
		FirstFrameURL:           in.FirstFrameURL,
		LastFrameURL:            in.LastFrameURL,
		EstimatedTokens:         estimatedTokens,
		DisplayTokens:           estimatedTokens,
		RawProviderResponseJSON: string(rawMetadata),
		CreatedAt:               now,
		UpdatedAt:               now,
	}
	attachReplayMetadata(task)
	if err := s.repo.Create(ctx, task); err != nil {
		return nil, err
	}

	providerInput := toProviderCreateVideoTaskInput(in, deploymentTarget)
	out, err := s.createWithProviderFallback(ctx, providerInput, task)
	if err == nil && out == nil {
		err = fmt.Errorf("empty provider response")
	}
	if err != nil {
		err = classifyCreateTaskError(in, err)
		task.Status = "failed"
		task.ErrorMessage = err.Error()
		task.UpdatedAt = s.nowFn()
		_ = s.repo.UpdateStatus(ctx, task)
		return nil, err
	}

	task.ProviderTaskID = out.TaskID
	task.Status = out.Status
	finalDeploymentTarget := deploymentTarget
	if strings.TrimSpace(out.DeploymentTargetID) != "" {
		finalDeploymentTarget = volc.DeploymentTarget{
			ID:   out.DeploymentTargetID,
			Type: out.DeploymentTargetType,
			Name: out.DeploymentTargetName,
		}
	}
	task.RawProviderResponseJSON = string(mustMergeTaskRequestMetadata(in, finalDeploymentTarget))
	attachReplayMetadata(task)
	task.UpdatedAt = s.nowFn()
	if err := s.repo.UpdateAfterSubmit(ctx, task); err != nil {
		return nil, err
	}

	return task, nil
}

func inferMode(in CreateVideoTaskInput) string {
	if in.FirstFrameURL != "" || in.LastFrameURL != "" {
		return "frame"
	}
	return "reference"
}

func normalizeTaskOperation(operation string) string {
	switch strings.TrimSpace(strings.ToLower(operation)) {
	case "edit":
		return "edit"
	case "extend":
		return "extend"
	default:
		return "generate"
	}
}

func normalizeCreateVideoTaskInput(in CreateVideoTaskInput) CreateVideoTaskInput {
	capability, ok := lookupModeCapability(in.Model, inferMode(in))
	if !ok {
		return in
	}

	if strings.TrimSpace(in.Resolution) != "" && !containsString(capability.SupportedResolutions, in.Resolution) {
		in.Resolution = capability.DefaultResolution
	}
	if strings.TrimSpace(in.Ratio) != "" && !containsString(capability.SupportedRatios, in.Ratio) {
		in.Ratio = capability.DefaultRatio
	}
	if in.Duration > 0 && !containsInt64(capability.SupportedDurations, in.Duration) {
		in.Duration = capability.DefaultDuration
	}
	if capability.SupportsExecutionTimeout {
		if in.ExecutionExpiresAfter > 0 && !containsInt64(capability.SupportedExecutionTimeouts, in.ExecutionExpiresAfter) {
			in.ExecutionExpiresAfter = capability.DefaultExecutionTimeout
		}
	} else {
		in.ExecutionExpiresAfter = 0
	}
	if !capability.SupportsCameraFixed {
		in.CameraFixed = false
	}
	if !capability.SupportsWatermark {
		in.Watermark = false
	}
	if !capability.SupportsReturnLastFrame {
		in.ReturnLastFrame = false
	}
	if !capability.SupportsWebSearch {
		in.WebSearch = false
	}
	if !capability.SupportsGenerateAudio {
		in.GenerateAudio = false
	}

	return in
}

func lookupModeCapability(model string, mode string) (ModeCapability, bool) {
	capabilityList := NewModelCapabilityService().List(context.Background())
	for _, item := range capabilityList.Models {
		if item.Value != model {
			continue
		}
		capability, ok := item.Modes[mode]
		return capability, ok
	}
	return ModeCapability{}, false
}

func containsString(values []string, target string) bool {
	for _, value := range values {
		if strings.EqualFold(strings.TrimSpace(value), strings.TrimSpace(target)) {
			return true
		}
	}
	return false
}

func containsInt64(values []int64, target int64) bool {
	for _, value := range values {
		if value == target {
			return true
		}
	}
	return false
}

func validateCreateVideoTaskInput(in CreateVideoTaskInput) error {
	in.Operation = normalizeTaskOperation(in.Operation)
	in.BaseVideoURL = strings.TrimSpace(in.BaseVideoURL)
	in.Prompt = strings.TrimSpace(in.Prompt)
	if in.Prompt == "" {
		return fmt.Errorf("请输入提示词后再试。")
	}
	if (in.Operation == "edit" || in.Operation == "extend") && in.BaseVideoURL == "" {
		return fmt.Errorf("编辑或延长视频前请先选择基准视频。")
	}
	if in.Operation == "extend" && in.ExtendSeconds <= 0 {
		return fmt.Errorf("延长时长无效，请重新选择。")
	}
	if (strings.TrimSpace(in.FirstFrameURL) == "") != (strings.TrimSpace(in.LastFrameURL) == "") {
		return fmt.Errorf("首尾帧模式需要同时提供首帧和尾帧。")
	}
	return nil
}

func normalizeStringSlice(values []string) []string {
	if values == nil {
		return []string{}
	}
	return values
}

func toProviderCreateVideoTaskInput(in CreateVideoTaskInput, deploymentTarget volc.DeploymentTarget) volc.CreateVideoTaskInput {
	videoURLs := make([]string, 0, len(in.VideoURLs)+1)
	if in.BaseVideoURL != "" {
		videoURLs = append(videoURLs, in.BaseVideoURL)
	}
	videoURLs = append(videoURLs, in.VideoURLs...)

	return volc.CreateVideoTaskInput{
		Model:                 in.Model,
		Prompt:                buildProviderPrompt(in),
		ImageURLs:             in.ImageURLs,
		VideoURLs:             deduplicateURLList(videoURLs),
		AudioURLs:             in.AudioURLs,
		FirstFrameURL:         in.FirstFrameURL,
		LastFrameURL:          in.LastFrameURL,
		ServiceTier:           normalizeRequestedServiceTier(in.ServiceTier, deploymentTarget),
		ReturnLastFrame:       in.ReturnLastFrame,
		GenerateAudio:         in.GenerateAudio,
		CameraFixed:           in.CameraFixed,
		WebSearch:             in.WebSearch,
		Resolution:            in.Resolution,
		Ratio:                 in.Ratio,
		Duration:              in.Duration,
		ExecutionExpiresAfter: in.ExecutionExpiresAfter,
		Seed:                  in.Seed,
		Watermark:             in.Watermark,
	}
}

func normalizeRequestedServiceTier(serviceTier string, deploymentTarget volc.DeploymentTarget) string {
	if deploymentTarget.Type == "endpoint" {
		return ""
	}
	switch strings.TrimSpace(strings.ToLower(serviceTier)) {
	case "high":
		return "high"
	}
	return ""
}

func (s *VideoTaskService) createWithProviderFallback(ctx context.Context, providerInput volc.CreateVideoTaskInput, task *model.VideoTask) (*volc.CreateVideoTaskOutput, error) {
	out, err := s.provider.CreateVideoTask(ctx, providerInput)
	if err == nil {
		return out, nil
	}
	if !shouldRetryWithoutHighServiceTier(providerInput, err) {
		return nil, err
	}

	providerInput.ServiceTier = ""
	out, retryErr := s.provider.CreateVideoTask(ctx, providerInput)
	if retryErr != nil {
		return nil, retryErr
	}
	if task != nil {
		task.FallbackUsed = true
		task.FallbackReason = "已回退至默认质量档位。"
	}
	return out, nil
}

func buildProviderPrompt(in CreateVideoTaskInput) string {
	basePrompt := strings.TrimSpace(in.Prompt)
	if !in.GenerateAudio || basePrompt == "" {
		return in.Prompt
	}

	var builder strings.Builder
	builder.WriteString("请根据下述画面提示词生成视频，并重点推断自然、同步、随场景变化的声音设计。\n\n")
	builder.WriteString("音频生成要求：\n")
	builder.WriteString("1. 优先根据画面内容、动作、场景和镜头变化，生成匹配的环境音、动作音、氛围声与节奏变化。\n")
	builder.WriteString("2. 仅当提示词明确提到旁白、对白、唱歌、口播、人物说话时才生成人声；否则不要默认添加固定旁白或统一解说声线。\n")
	builder.WriteString("3. 如果场景、动作或镜头发生变化，音频也应自然变化，避免整段使用单一重复声音。\n")
	if len(deduplicateURLList(in.AudioURLs)) > 0 {
		builder.WriteString("4. 已提供参考音频，请优先参考其节奏、氛围和声学风格，但保持与当前画面内容同步。\n")
	}
	builder.WriteString("\n画面提示词：\n")
	builder.WriteString(basePrompt)
	return builder.String()
}

func deduplicateURLList(values []string) []string {
	if len(values) == 0 {
		return values
	}
	seen := make(map[string]struct{}, len(values))
	out := make([]string, 0, len(values))
	for _, value := range values {
		trimmed := strings.TrimSpace(value)
		if trimmed == "" {
			continue
		}
		if _, ok := seen[trimmed]; ok {
			continue
		}
		seen[trimmed] = struct{}{}
		out = append(out, trimmed)
	}
	return out
}

func mergeTaskRequestMetadata(in CreateVideoTaskInput, deploymentTarget volc.DeploymentTarget) ([]byte, error) {
	metadata := map[string]any{}
	if strings.TrimSpace(in.RawProviderResponseJSON) != "" {
		if err := json.Unmarshal([]byte(in.RawProviderResponseJSON), &metadata); err != nil || metadata == nil {
			metadata = map[string]any{}
		}
	}

	metadata["mode"] = inferMode(in)
	metadata["operation"] = normalizeTaskOperation(in.Operation)
	if strings.TrimSpace(in.BaseVideoURL) != "" {
		metadata["base_video_url"] = strings.TrimSpace(in.BaseVideoURL)
	} else {
		delete(metadata, "base_video_url")
	}
	if in.ExtendSeconds > 0 {
		metadata["extend_seconds"] = in.ExtendSeconds
	} else {
		delete(metadata, "extend_seconds")
	}
	if in.Resolution != "" {
		metadata["resolution"] = in.Resolution
	} else {
		delete(metadata, "resolution")
	}
	if in.Ratio != "" {
		metadata["ratio"] = in.Ratio
	} else {
		delete(metadata, "ratio")
	}
	if in.Duration > 0 {
		metadata["duration"] = in.Duration
	} else {
		delete(metadata, "duration")
	}
	metadata["generate_audio"] = in.GenerateAudio
	if normalizedServiceTier := normalizeRequestedServiceTier(in.ServiceTier, deploymentTarget); normalizedServiceTier != "" {
		metadata["service_tier"] = normalizedServiceTier
	} else {
		delete(metadata, "service_tier")
	}
	metadata["watermark"] = in.Watermark
	metadata["return_last_frame"] = in.ReturnLastFrame
	metadata["camera_fixed"] = in.CameraFixed
	metadata["web_search"] = in.WebSearch
	if in.ExecutionExpiresAfter > 0 {
		metadata["execution_expires_after"] = in.ExecutionExpiresAfter
	} else {
		delete(metadata, "execution_expires_after")
	}
	if in.Seed > 0 {
		metadata["seed"] = in.Seed
	} else {
		delete(metadata, "seed")
	}
	if seedOrigin, ok := normalizeSeedOrigin(in.SeedOrigin); ok {
		metadata["seed_origin"] = seedOrigin
	} else {
		delete(metadata, "seed_origin")
	}
	assetReferences := normalizeAssetReferences(in.AssetReferences)
	if len(assetReferences) > 0 {
		metadata["asset_references"] = assetReferences
	} else {
		delete(metadata, "asset_references")
	}
	if strings.TrimSpace(deploymentTarget.ID) != "" {
		metadata["deployment_target_id"] = strings.TrimSpace(deploymentTarget.ID)
	} else {
		delete(metadata, "deployment_target_id")
	}
	if strings.TrimSpace(deploymentTarget.Type) != "" {
		metadata["deployment_target_type"] = strings.TrimSpace(deploymentTarget.Type)
	} else {
		delete(metadata, "deployment_target_type")
	}
	if strings.TrimSpace(deploymentTarget.Name) != "" {
		metadata["deployment_target_name"] = strings.TrimSpace(deploymentTarget.Name)
	} else {
		delete(metadata, "deployment_target_name")
	}

	return json.Marshal(metadata)
}

func mustMergeTaskRequestMetadata(in CreateVideoTaskInput, deploymentTarget volc.DeploymentTarget) []byte {
	metadata, err := mergeTaskRequestMetadata(in, deploymentTarget)
	if err != nil {
		return []byte("{}")
	}
	return metadata
}

func sanitizeReplayMetadataJSON(raw string) string {
	if strings.TrimSpace(raw) == "" {
		return ""
	}

	var parsed map[string]any
	if err := json.Unmarshal([]byte(raw), &parsed); err != nil || parsed == nil {
		return ""
	}

	sanitized := map[string]any{}
	copyReplayMetadataField(sanitized, parsed, "mode")
	copyReplayMetadataField(sanitized, parsed, "operation")
	copyReplayMetadataField(sanitized, parsed, "base_video_url")
	copyReplayMetadataField(sanitized, parsed, "extend_seconds")
	copyReplayMetadataField(sanitized, parsed, "resolution")
	copyReplayMetadataField(sanitized, parsed, "ratio")
	copyReplayMetadataField(sanitized, parsed, "duration")
	copyReplayMetadataField(sanitized, parsed, "count")
	copyReplayMetadataField(sanitized, parsed, "generate_audio")
	copyReplayMetadataField(sanitized, parsed, "service_tier")
	copyReplayMetadataField(sanitized, parsed, "watermark")
	copyReplayMetadataField(sanitized, parsed, "return_last_frame")
	copyReplayMetadataField(sanitized, parsed, "camera_fixed")
	copyReplayMetadataField(sanitized, parsed, "web_search")
	copyReplayMetadataField(sanitized, parsed, "execution_expires_after")
	copyReplayMetadataField(sanitized, parsed, "seed")
	copyReplayMetadataField(sanitized, parsed, "seed_origin")
	copyReplayMetadataField(sanitized, parsed, "deployment_target_id")
	copyReplayMetadataField(sanitized, parsed, "deployment_target_type")
	copyReplayMetadataField(sanitized, parsed, "deployment_target_name")

	if assetReferences := normalizeReplayAssetReferences(parsed["asset_references"]); len(assetReferences) > 0 {
		sanitized["asset_references"] = assetReferences
	}

	if len(sanitized) == 0 {
		return ""
	}

	encoded, err := json.Marshal(sanitized)
	if err != nil {
		return ""
	}
	return string(encoded)
}

func copyReplayMetadataField(dst map[string]any, src map[string]any, key string) {
	value, ok := src[key]
	if !ok || value == nil {
		return
	}
	dst[key] = value
}

func normalizeReplayAssetReferences(raw any) []TaskAssetReference {
	values, ok := raw.([]any)
	if !ok || len(values) == 0 {
		return nil
	}

	normalized := make([]TaskAssetReference, 0, len(values))
	for _, value := range values {
		item, ok := value.(map[string]any)
		if !ok {
			continue
		}
		ref := TaskAssetReference{
			AssetID:    stringFromAny(item["asset_id"]),
			Slot:       stringFromAny(item["slot"]),
			Kind:       stringFromAny(item["kind"]),
			Label:      stringFromAny(item["label"]),
			URL:        stringFromAny(item["url"]),
			PreviewURL: stringFromAny(item["preview_url"]),
			ObjectKey:  stringFromAny(item["object_key"]),
		}
		if ref.Slot == "" || ref.Kind == "" || ref.Label == "" {
			continue
		}
		normalized = append(normalized, ref)
	}
	if len(normalized) == 0 {
		return nil
	}
	return normalized
}

func stringFromAny(value any) string {
	text, ok := value.(string)
	if !ok {
		return ""
	}
	return strings.TrimSpace(text)
}

func attachReplayMetadata(task *model.VideoTask) {
	if task == nil {
		return
	}
	task.ReplayMetadataJSON = sanitizeReplayMetadataJSON(task.RawProviderResponseJSON)
}

func normalizeAssetReferences(values []TaskAssetReference) []TaskAssetReference {
	if len(values) == 0 {
		return nil
	}

	normalized := make([]TaskAssetReference, 0, len(values))
	for _, value := range values {
		item := TaskAssetReference{
			AssetID:    strings.TrimSpace(value.AssetID),
			Slot:       strings.TrimSpace(value.Slot),
			Kind:       strings.TrimSpace(value.Kind),
			Label:      strings.TrimSpace(value.Label),
			URL:        strings.TrimSpace(value.URL),
			PreviewURL: strings.TrimSpace(value.PreviewURL),
			ObjectKey:  strings.TrimSpace(value.ObjectKey),
		}
		if item.Slot == "" || item.Kind == "" || item.Label == "" {
			continue
		}
		normalized = append(normalized, item)
	}
	return normalized
}

func normalizeSeedOrigin(seedOrigin string) (string, bool) {
	switch strings.TrimSpace(strings.ToLower(seedOrigin)) {
	case "manual":
		return "manual", true
	case "auto":
		return "auto", true
	default:
		return "", false
	}
}

func (s *VideoTaskService) GetByID(ctx context.Context, id string) (*model.VideoTask, error) {
	apiKeyHash, err := apiKeyHashFromContext(ctx)
	if err != nil {
		return nil, err
	}

	task, err := s.repo.GetByID(ctx, id, apiKeyHash)
	if err != nil {
		return nil, err
	}

	if task.Status != "submitted" && task.Status != "processing" {
		clearRefreshHint(task)
		attachReplayMetadata(task)
		return task, nil
	}

	out, err := s.provider.QueryVideoTask(ctx, task.ProviderTaskID)
	if err != nil {
		attachRefreshHint(task, s.nowFn())
		attachReplayMetadata(task)
		return task, nil
	}

	task.Status = out.Status
	task.ResultVideoURL = out.ResultVideoURL
	task.LastFrameURL = out.LastFrameURL
	task.ErrorCode = out.ErrorCode
	task.ErrorMessage = out.ErrorMessage
	if out.ActualTokens > 0 {
		task.ActualTokens = out.ActualTokens
		task.DisplayTokens = out.ActualTokens
	}
	task.UpdatedAt = s.nowFn()
	if err := s.repo.UpdateStatus(ctx, task); err != nil {
		return nil, err
	}

	attachRefreshHint(task, task.UpdatedAt)
	attachReplayMetadata(task)
	return task, nil
}

func clearRefreshHint(task *model.VideoTask) {
	if task == nil {
		return
	}
	task.PolledAt = nil
	task.RefreshHint = nil
}

func attachRefreshHint(task *model.VideoTask, polledAt time.Time) {
	if task == nil {
		return
	}
	if task.Status != "submitted" && task.Status != "processing" {
		clearRefreshHint(task)
		return
	}

	task.PolledAt = &polledAt
	nextPollAfterMS := 2500
	if task.Status == "submitted" {
		nextPollAfterMS = 1500
	}
	task.RefreshHint = &model.RefreshHint{
		Phase:           task.Status,
		NextPollAfterMS: nextPollAfterMS,
	}
}

func (s *VideoTaskService) Stream(ctx context.Context, emit func(event string, task *model.VideoTask) error, emitHeartbeat func(time.Time) error) error {
	const (
		refreshInterval   = 2 * time.Second
		heartbeatInterval = 15 * time.Second
	)

	lastSnapshots := map[string]string{}

	publishPending := func() error {
		tasks, err := s.List(ctx, 1, 50, "", "", false, "1d")
		if err != nil {
			return err
		}

		activeIDs := map[string]struct{}{}
		for index := range tasks {
			task := tasks[index]
			if task.Status != "submitted" && task.Status != "processing" {
				continue
			}

			nextTask, err := s.GetByID(ctx, task.ID)
			if err != nil {
				return err
			}

			encoded, err := json.Marshal(nextTask)
			if err != nil {
				return err
			}
			activeIDs[nextTask.ID] = struct{}{}
			snapshot := string(encoded)
			if lastSnapshots[nextTask.ID] == snapshot {
				continue
			}

			event := "task.updated"
			if nextTask.Status == "succeeded" {
				event = "task.completed"
			} else if nextTask.Status == "failed" {
				event = "task.failed"
			}
			if err := emit(event, nextTask); err != nil {
				return err
			}

			if nextTask.Status == "submitted" || nextTask.Status == "processing" {
				lastSnapshots[nextTask.ID] = snapshot
			} else {
				delete(lastSnapshots, nextTask.ID)
			}
		}

		for id := range lastSnapshots {
			if _, ok := activeIDs[id]; !ok {
				delete(lastSnapshots, id)
			}
		}
		return nil
	}

	if err := publishPending(); err != nil {
		return err
	}
	if emitHeartbeat != nil {
		if err := emitHeartbeat(s.nowFn()); err != nil {
			return err
		}
	}

	refreshTicker := time.NewTicker(refreshInterval)
	defer refreshTicker.Stop()
	heartbeatTicker := time.NewTicker(heartbeatInterval)
	defer heartbeatTicker.Stop()

	for {
		select {
		case <-ctx.Done():
			return nil
		case <-refreshTicker.C:
			if err := publishPending(); err != nil {
				return err
			}
		case <-heartbeatTicker.C:
			if emitHeartbeat != nil {
				if err := emitHeartbeat(s.nowFn()); err != nil {
					return err
				}
			}
		}
	}
}

func (s *VideoTaskService) List(ctx context.Context, page, pageSize int, status, model string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	apiKeyHash, err := apiKeyHashFromContext(ctx)
	if err != nil {
		return nil, err
	}

	tasks, err := s.repo.List(ctx, page, pageSize, status, model, apiKeyHash, favoriteOnly, timeRange)
	if err != nil {
		return nil, err
	}
	for index := range tasks {
		attachReplayMetadata(&tasks[index])
	}
	return tasks, nil
}

func (s *VideoTaskService) PersistResult(ctx context.Context, id string) (*model.VideoTask, error) {
	apiKeyHash, err := apiKeyHashFromContext(ctx)
	if err != nil {
		return nil, err
	}

	task, err := s.repo.GetByID(ctx, id, apiKeyHash)
	if err != nil {
		return nil, err
	}
	if task.PersistentObjectKey != "" {
		attachReplayMetadata(task)
		return task, nil
	}
	if task.Status != "succeeded" {
		return nil, fmt.Errorf("task is not ready to persist")
	}
	if strings.TrimSpace(task.ResultVideoURL) == "" {
		return nil, fmt.Errorf("task result video url is empty")
	}
	if s.videoStore == nil {
		return nil, fmt.Errorf("video store is not configured")
	}

	downloader := s.downloader
	if downloader == nil {
		downloader = httpVideoDownloader{}
	}

	body, size, contentType, err := downloader.Download(ctx, task.ResultVideoURL)
	if err != nil {
		return nil, err
	}
	defer body.Close()

	key := tosstore.BuildVideoObjectKey(s.nowFn(), inferVideoExtension(task.ResultVideoURL, contentType))
	resultURL, err := s.videoStore.Upload(ctx, key, body, size, contentType)
	if err != nil {
		return nil, err
	}

	task.ResultVideoURL = resultURL
	task.PersistentObjectKey = key
	task.PersistentStorageProvider = "tos"
	task.UpdatedAt = s.nowFn()
	if err := s.repo.UpdateResultStorage(ctx, task); err != nil {
		return nil, err
	}

	attachReplayMetadata(task)
	return task, nil
}

func (s *VideoTaskService) Delete(ctx context.Context, id string) error {
	apiKeyHash, err := apiKeyHashFromContext(ctx)
	if err != nil {
		return err
	}

	task, err := s.repo.GetByID(ctx, id, apiKeyHash)
	if err != nil {
		return err
	}
	if task.PersistentObjectKey != "" {
		if s.videoStore == nil {
			return fmt.Errorf("video store is not configured")
		}
		if err := s.videoStore.Delete(ctx, task.PersistentObjectKey); err != nil {
			return err
		}
	}

	return s.repo.Delete(ctx, id, apiKeyHash)
}

func isModelNotOpenError(err error, requestedModel string) bool {
	if requestedModel != "Doubao-Seedance-2.0" && requestedModel != "Doubao-Seedance-2.0-fast" {
		return false
	}

	message := err.Error()
	return strings.Contains(message, "ModelNotOpen") || strings.Contains(message, "InvalidEndpointOrModel.NotFound")
}

func shouldRetryWithoutHighServiceTier(in volc.CreateVideoTaskInput, err error) bool {
	if err == nil || in.ServiceTier != "high" {
		return false
	}
	message := strings.ToLower(err.Error())
	return strings.Contains(message, "invalidparameter") && strings.Contains(message, "service_tier")
}

func classifyCreateTaskError(in CreateVideoTaskInput, originalErr error) error {
	if originalErr == nil {
		return nil
	}
	if isModelNotOpenError(originalErr, in.Model) {
		return fmt.Errorf(modelNotOpenMessage)
	}
	return fmt.Errorf(genericCreateFailureMessage)
}

func classifyPreflightProviderError(originalErr error, requestedModel string) error {
	if originalErr == nil {
		return nil
	}
	if isModelNotOpenError(originalErr, requestedModel) {
		return fmt.Errorf(modelNotOpenMessage)
	}
	return fmt.Errorf(genericPreflightFailureMessage)
}

type httpVideoDownloader struct{}

func (httpVideoDownloader) Download(ctx context.Context, rawURL string) (io.ReadCloser, int64, string, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return nil, 0, "", err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, 0, "", err
	}
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		defer resp.Body.Close()
		return nil, 0, "", fmt.Errorf("download video failed: %s", resp.Status)
	}
	return resp.Body, resp.ContentLength, resp.Header.Get("Content-Type"), nil
}

func inferVideoExtension(rawURL string, contentType string) string {
	if parsed, err := url.Parse(rawURL); err == nil {
		ext := strings.TrimPrefix(path.Ext(parsed.Path), ".")
		if ext != "" {
			return ext
		}
	}
	if strings.Contains(contentType, "quicktime") {
		return "mov"
	}
	return "mp4"
}

func estimateTokens(resolution string, ratio string, duration int64) int64 {
	if duration <= 0 {
		return 0
	}

	width, height := estimateVideoDimensions(resolution, ratio)
	if width <= 0 || height <= 0 {
		return 0
	}

	const framesPerSecond = int64(24)
	return (width * height * framesPerSecond * duration) / 1024
}

func estimateVideoDimensions(resolution string, ratio string) (int64, int64) {
	var base int64
	switch resolution {
	case "480p":
		base = 480
	case "720p":
		base = 720
	default:
		return 0, 0
	}

	switch ratio {
	case "4:3":
		return (base * 4) / 3, base
	case "1:1":
		return base, base
	case "3:4":
		return base, (base * 4) / 3
	case "9:16":
		return base, (base * 16) / 9
	case "21:9":
		return (base * 21) / 9, base
	case "adaptive", "16:9", "":
		fallthrough
	default:
		return (base * 16) / 9, base
	}
}

func apiKeyHashFromContext(ctx context.Context) (string, error) {
	session, ok := auth.SessionFromContext(ctx)
	if !ok {
		return "", fmt.Errorf("missing session in context")
	}
	if session.APIKeyHash != "" {
		return session.APIKeyHash, nil
	}
	if strings.TrimSpace(session.APIKey) != "" {
		return auth.HashAPIKey(session.APIKey), nil
	}
	return "", fmt.Errorf("missing api key in session")
}
