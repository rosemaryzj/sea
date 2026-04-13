package service

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"strings"
	"testing"
	"time"

	"seedance/internal/auth"
	"seedance/internal/model"
	"seedance/internal/provider/volc"
)

type fakeTaskRepo struct {
	created         *model.VideoTask
	updatedSubmit   *model.VideoTask
	updatedStatus   *model.VideoTask
	updatedStore    *model.VideoTask
	deletedID       string
	lastListOwner   string
	lastGetOwner    string
	lastDeleteOwner string
	tasks           map[string]*model.VideoTask
}

func (r *fakeTaskRepo) Create(ctx context.Context, task *model.VideoTask) error {
	clone := *task
	r.created = &clone
	if r.tasks == nil {
		r.tasks = map[string]*model.VideoTask{}
	}
	r.tasks[task.ID] = &clone
	return nil
}

func (r *fakeTaskRepo) UpdateAfterSubmit(ctx context.Context, task *model.VideoTask) error {
	clone := *task
	r.updatedSubmit = &clone
	r.tasks[task.ID] = &clone
	return nil
}

func (r *fakeTaskRepo) UpdateStatus(ctx context.Context, task *model.VideoTask) error {
	clone := *task
	r.updatedStatus = &clone
	r.tasks[task.ID] = &clone
	return nil
}

func (r *fakeTaskRepo) UpdateResultStorage(ctx context.Context, task *model.VideoTask) error {
	clone := *task
	r.updatedStore = &clone
	r.tasks[task.ID] = &clone
	return nil
}

func (r *fakeTaskRepo) GetByID(ctx context.Context, id string, apiKeyHash string) (*model.VideoTask, error) {
	r.lastGetOwner = apiKeyHash
	task, ok := r.tasks[id]
	if !ok {
		return nil, errors.New("not found")
	}
	if task.APIKeyHash != "" && task.APIKeyHash != apiKeyHash {
		return nil, errors.New("not found")
	}
	clone := *task
	return &clone, nil
}

func (r *fakeTaskRepo) List(ctx context.Context, page, pageSize int, status, modelValue, apiKeyHash string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	r.lastListOwner = apiKeyHash
	out := make([]model.VideoTask, 0, len(r.tasks))
	for _, task := range r.tasks {
		if task.APIKeyHash != "" && task.APIKeyHash != apiKeyHash {
			continue
		}
		if status != "" && task.Status != status {
			continue
		}
		out = append(out, *task)
	}
	return out, nil
}

func (r *fakeTaskRepo) Delete(ctx context.Context, id string, apiKeyHash string) error {
	r.deletedID = id
	r.lastDeleteOwner = apiKeyHash
	delete(r.tasks, id)
	return nil
}

func testSessionContext() context.Context {
	return auth.WithSession(context.Background(), auth.Session{
		APIKey:     "api-key-1",
		APIKeyHash: auth.HashAPIKey("api-key-1"),
	})
}

type fakeProvider struct {
	createOutputs []*CreateVideoTaskOutput
	createErrors  []error
	createInputs  []volc.CreateVideoTaskInput
	queryOut      *QueryVideoTaskOutput
	validateErr   error
	validateCalls int
	resolved      volc.DeploymentTarget
}

func (p *fakeProvider) ValidateSession(ctx context.Context) error {
	p.validateCalls += 1
	return p.validateErr
}

func (p *fakeProvider) ResolveDeploymentTarget(model string) volc.DeploymentTarget {
	if p.resolved.ID != "" {
		return p.resolved
	}
	return volc.DeploymentTarget{ID: model, Type: "model_id", Name: model}
}

func (p *fakeProvider) CreateVideoTask(ctx context.Context, in volc.CreateVideoTaskInput) (*CreateVideoTaskOutput, error) {
	p.createInputs = append(p.createInputs, in)
	if len(p.createErrors) > 0 {
		err := p.createErrors[0]
		p.createErrors = p.createErrors[1:]
		if err != nil {
			return nil, err
		}
	}
	if len(p.createOutputs) == 0 {
		return nil, nil
	}
	out := p.createOutputs[0]
	p.createOutputs = p.createOutputs[1:]
	return out, nil
}

func (p *fakeProvider) QueryVideoTask(ctx context.Context, taskID string) (*QueryVideoTaskOutput, error) {
	return p.queryOut, nil
}

type fakeVideoDownloader struct {
	body        string
	size        int64
	contentType string
	err         error
	calledURLs  []string
}

func (d *fakeVideoDownloader) Download(ctx context.Context, url string) (io.ReadCloser, int64, string, error) {
	d.calledURLs = append(d.calledURLs, url)
	if d.err != nil {
		return nil, 0, "", d.err
	}

	size := d.size
	if size == 0 {
		size = int64(len(d.body))
	}
	contentType := d.contentType
	if contentType == "" {
		contentType = "video/mp4"
	}
	return io.NopCloser(strings.NewReader(d.body)), size, contentType, nil
}

type fakeVideoStore struct {
	uploadURL   string
	uploadErr   error
	deleteErr   error
	uploadedKey string
	deletedKey  string
}

func (s *fakeVideoStore) Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error) {
	s.uploadedKey = key
	if s.uploadErr != nil {
		return "", s.uploadErr
	}
	if s.uploadURL == "" {
		s.uploadURL = "https://seedance-example.tos-cn-beijing.volces.com/" + key
	}
	return s.uploadURL, nil
}

func (s *fakeVideoStore) Delete(ctx context.Context, key string) error {
	s.deletedKey = key
	return s.deleteErr
}

func TestVideoTaskService_Create(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-1", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	out, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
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
	if out.ProviderTaskID != "provider-1" {
		t.Fatalf("ProviderTaskID = %q", out.ProviderTaskID)
	}
	if out.ExecutedModel != "Doubao-Seedance-2.0-fast" {
		t.Fatalf("ExecutedModel = %q", out.ExecutedModel)
	}
	if out.FallbackUsed {
		t.Fatal("FallbackUsed = true")
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}
	if repo.created.APIKeyHash != auth.HashAPIKey("api-key-1") {
		t.Fatalf("APIKeyHash = %q", repo.created.APIKeyHash)
	}
	if repo.updatedSubmit == nil {
		t.Fatal("updatedSubmit is nil")
	}
	if repo.updatedSubmit.APIKeyHash != auth.HashAPIKey("api-key-1") {
		t.Fatalf("updatedSubmit.APIKeyHash = %q", repo.updatedSubmit.APIKeyHash)
	}
	if provider.createInputs[0].Resolution != "" {
		t.Fatalf("Resolution = %q", provider.createInputs[0].Resolution)
	}
}

func TestVideoTaskService_PreflightValidatesSessionAndInput(t *testing.T) {
	provider := &fakeProvider{}
	svc := NewVideoTaskService(&fakeTaskRepo{}, provider, time.Now)

	err := svc.Preflight(testSessionContext(), CreateVideoTaskInput{
		Model:     "Doubao-Seedance-2.0",
		Prompt:    "reference prompt",
		ImageURLs: []string{"https://example.com/ref.png"},
	})
	if err != nil {
		t.Fatalf("Preflight() error = %v", err)
	}
	if provider.validateCalls != 1 {
		t.Fatalf("validate calls = %d, want 1", provider.validateCalls)
	}
}

func TestVideoTaskService_PreflightRequiresBothFrameImages(t *testing.T) {
	provider := &fakeProvider{}
	svc := NewVideoTaskService(&fakeTaskRepo{}, provider, time.Now)

	err := svc.Preflight(testSessionContext(), CreateVideoTaskInput{
		Model:         "Doubao-Seedance-2.0",
		Prompt:        "frame prompt",
		FirstFrameURL: "https://example.com/first.png",
	})
	if err == nil {
		t.Fatal("Preflight() error = nil")
	}
	want := "首尾帧模式需要同时提供首帧和尾帧。"
	if err.Error() != want {
		t.Fatalf("error = %q, want %q", err.Error(), want)
	}
	if provider.validateCalls != 0 {
		t.Fatalf("validate calls = %d, want 0", provider.validateCalls)
	}
}

func TestVideoTaskService_PreflightReturnsSanitizedAccessError(t *testing.T) {
	provider := &fakeProvider{validateErr: errors.New(`Error code: 404 - {"code":"ModelNotOpen","message":"not open"}`)}
	svc := NewVideoTaskService(&fakeTaskRepo{}, provider, time.Now)

	err := svc.Preflight(testSessionContext(), CreateVideoTaskInput{
		Model:  "Doubao-Seedance-2.0",
		Prompt: "reference prompt",
	})
	if err == nil {
		t.Fatal("Preflight() error = nil")
	}
	want := "当前 API Key 未开通所选模型，请先在火山方舟控制台开通后再试。"
	if err.Error() != want {
		t.Fatalf("error = %q, want %q", err.Error(), want)
	}
}

func TestVideoTaskService_CreatePreservesAdvancedGenerationFields(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-advanced", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:           "Doubao-Seedance-2.0",
		Prompt:          "advanced prompt",
		ImageURLs:       []string{"https://example.com/ref.png"},
		VideoURLs:       []string{"https://example.com/ref.mp4"},
		AudioURLs:       []string{"https://example.com/ref.mp3"},
		FirstFrameURL:   "https://example.com/first.png",
		LastFrameURL:    "https://example.com/last.png",
		ReturnLastFrame: true,
		GenerateAudio:   true,
		ServiceTier:     "high",
		CameraFixed:     true,
		Resolution:      "1080p",
		Ratio:           "9:16",
		Duration:        8,
		Seed:            42,
		Watermark:       true,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d", len(provider.createInputs))
	}
	in := provider.createInputs[0]
	if in.ServiceTier != "high" {
		t.Fatalf("ServiceTier = %q, want high", in.ServiceTier)
	}
	if !in.ReturnLastFrame || !in.GenerateAudio || !in.Watermark {
		t.Fatalf("advanced flags = %#v", in)
	}
	if in.CameraFixed {
		t.Fatalf("CameraFixed = %#v, want false for unsupported seedance 2.0", in.CameraFixed)
	}
	if in.Resolution != "720p" || in.Ratio != "9:16" || in.Duration != 8 || in.Seed != 42 {
		t.Fatalf("advanced fields = %#v", in)
	}
	if len(in.VideoURLs) != 1 || len(in.AudioURLs) != 1 {
		t.Fatalf("media refs = %#v", in)
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}
	if repo.created.Mode != "frame" {
		t.Fatalf("Mode = %q", repo.created.Mode)
	}
	if repo.created.VideoURLsJSON == "" {
		t.Fatal("VideoURLsJSON is empty")
	}
	if repo.created.AudioURLsJSON == "" {
		t.Fatal("AudioURLsJSON is empty")
	}
	if repo.created.EstimatedTokens == 0 {
		t.Fatal("EstimatedTokens is empty")
	}
	if repo.created.DisplayTokens == 0 {
		t.Fatal("DisplayTokens is empty")
	}
}

func TestVideoTaskService_CreateFallsBackWhenHighServiceTierIsRejected(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{
		createErrors: []error{
			errors.New(`Error code: 400 - {"code":"InvalidParameter","message":"the specified parameter service_tier is not supported"}`),
			nil,
		},
		createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-tier-fallback", Status: "submitted"}},
	}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	out, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:       "Doubao-Seedance-2.0",
		Prompt:      "tier prompt",
		ServiceTier: "high",
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if out == nil {
		t.Fatal("out is nil")
	}
	if len(provider.createInputs) != 2 {
		t.Fatalf("create inputs = %d, want 2", len(provider.createInputs))
	}
	if provider.createInputs[0].ServiceTier != "high" {
		t.Fatalf("first ServiceTier = %q, want high", provider.createInputs[0].ServiceTier)
	}
	if provider.createInputs[1].ServiceTier != "" {
		t.Fatalf("second ServiceTier = %q, want empty", provider.createInputs[1].ServiceTier)
	}
	if !out.FallbackUsed {
		t.Fatal("FallbackUsed = false, want true")
	}
	if out.FallbackReason == "" {
		t.Fatal("FallbackReason = empty")
	}
	if repo.updatedSubmit == nil {
		t.Fatal("updatedSubmit is nil")
	}
	if !repo.updatedSubmit.FallbackUsed {
		t.Fatal("repo.updatedSubmit.FallbackUsed = false")
	}
}

func TestVideoTaskService_CreateDoesNotSendTierForEndpointTargets(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{
		resolved:      volc.DeploymentTarget{ID: "ep-pro-test", Type: "endpoint", Name: "Doubao-Seedance-2.0"},
		createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-endpoint", Status: "submitted"}},
	}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	out, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:       "Doubao-Seedance-2.0",
		Prompt:      "endpoint prompt",
		ServiceTier: "high",
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if out == nil {
		t.Fatal("out is nil")
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d, want 1", len(provider.createInputs))
	}
	if provider.createInputs[0].ServiceTier != "" {
		t.Fatalf("ServiceTier = %q, want empty for endpoint", provider.createInputs[0].ServiceTier)
	}
	if out.FallbackUsed {
		t.Fatal("FallbackUsed = true, want false")
	}
}

func TestVideoTaskService_CreateDoesNotSendTierByDefault(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{
		createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-default-tier", Status: "submitted"}},
	}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	out, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:  "Doubao-Seedance-2.0",
		Prompt: "default tier prompt",
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if out == nil {
		t.Fatal("out is nil")
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d, want 1", len(provider.createInputs))
	}
	if provider.createInputs[0].ServiceTier != "" {
		t.Fatalf("ServiceTier = %q, want empty by default", provider.createInputs[0].ServiceTier)
	}
}

func TestEstimateTokensUsesVideoFormula(t *testing.T) {
	if got := estimateTokens("720p", "16:9", 5); got != 108000 {
		t.Fatalf("estimateTokens(720p,16:9,5) = %d", got)
	}
	if got := estimateTokens("480p", "1:1", 4); got != 21600 {
		t.Fatalf("estimateTokens(480p,1:1,4) = %d", got)
	}
}

func TestVideoTaskService_CreateShapesPromptForAudioGeneration(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-audio", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:         "Doubao-Seedance-2.0",
		Prompt:        "一只猫在雨夜街头奔跑",
		GenerateAudio: true,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d", len(provider.createInputs))
	}
	got := provider.createInputs[0].Prompt
	if !strings.Contains(got, "音频生成要求") {
		t.Fatalf("Prompt = %q, want audio guidance wrapper", got)
	}
	if !strings.Contains(got, "仅当提示词明确提到旁白、对白、唱歌、口播、人物说话时才生成人声") {
		t.Fatalf("Prompt = %q, want human-voice guardrail", got)
	}
	if !strings.Contains(got, "一只猫在雨夜街头奔跑") {
		t.Fatalf("Prompt = %q, want original prompt preserved", got)
	}
	if repo.created == nil || repo.created.Prompt != "一只猫在雨夜街头奔跑" {
		t.Fatalf("stored prompt = %#v, want original prompt", repo.created)
	}
}

func TestVideoTaskService_CreateShapesPromptForAudioGenerationWithReferenceAudio(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-audio-ref", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:         "Doubao-Seedance-2.0",
		Prompt:        "角色在舞台上缓慢走近镜头",
		GenerateAudio: true,
		AudioURLs:     []string{"https://example.com/reference.mp3"},
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	got := provider.createInputs[0].Prompt
	if !strings.Contains(got, "已提供参考音频") {
		t.Fatalf("Prompt = %q, want reference-audio guidance", got)
	}
}

func TestVideoTaskService_CreateLeavesPromptUntouchedWhenAudioGenerationDisabled(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-no-audio", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:         "Doubao-Seedance-2.0",
		Prompt:        "一只猫在雨夜街头奔跑",
		GenerateAudio: false,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	got := provider.createInputs[0].Prompt
	if got != "一只猫在雨夜街头奔跑" {
		t.Fatalf("Prompt = %q, want untouched original prompt", got)
	}
}

func TestVideoTaskService_CreateEditIncludesBaseVideoForProviderAndMetadata(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-edit", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:        "Doubao-Seedance-2.0",
		Operation:    "edit",
		BaseVideoURL: "https://example.com/base.mp4",
		Prompt:       "edit with base video",
		ImageURLs:    []string{"https://example.com/image.png"},
		VideoURLs:    []string{"https://example.com/base.mp4", "https://example.com/reference.mp4"},
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d", len(provider.createInputs))
	}
	if len(provider.createInputs[0].VideoURLs) != 2 {
		t.Fatalf("VideoURLs = %#v", provider.createInputs[0].VideoURLs)
	}
	if provider.createInputs[0].VideoURLs[0] != "https://example.com/base.mp4" {
		t.Fatalf("VideoURLs[0] = %q", provider.createInputs[0].VideoURLs[0])
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}
	metadata := map[string]any{}
	if err := json.Unmarshal([]byte(repo.created.RawProviderResponseJSON), &metadata); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if metadata["operation"] != "edit" {
		t.Fatalf("operation = %#v", metadata["operation"])
	}
	if metadata["base_video_url"] != "https://example.com/base.mp4" {
		t.Fatalf("base_video_url = %#v", metadata["base_video_url"])
	}
}

func TestVideoTaskService_CreateExtendValidatesInputs(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-extend", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:     "Doubao-Seedance-2.0",
		Operation: "extend",
		Prompt:    "extend video",
	})
	if err == nil || err.Error() != "编辑或延长视频前请先选择基准视频。" {
		t.Fatalf("error = %v", err)
	}

	_, err = svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:        "Doubao-Seedance-2.0",
		Operation:    "extend",
		BaseVideoURL: "https://example.com/base.mp4",
		Prompt:       "extend video",
	})
	if err == nil || err.Error() != "延长时长无效，请重新选择。" {
		t.Fatalf("error = %v", err)
	}

	_, err = svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:         "Doubao-Seedance-2.0",
		Operation:     "extend",
		BaseVideoURL:  "https://example.com/base.mp4",
		ExtendSeconds: 4,
		Prompt:        "extend video",
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
}

func TestVideoTaskService_CreateMergesRequestMetadataAndOverwritesKnownKeys(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{
		createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-metadata", Status: "submitted"}},
		resolved: volc.DeploymentTarget{ID: "ep-fast-test", Type: "endpoint", Name: "Doubao-Seedance-2.0"},
	}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:     "Doubao-Seedance-2.0",
		Prompt:    "metadata prompt",
		ImageURLs: []string{"https://example.com/ref.png"},
		AssetReferences: []TaskAssetReference{
			{
				AssetID:    "asset-image-1",
				Slot:       "image",
				Kind:       "image",
				Label:      "图片1",
				URL:        "https://example.com/ref.png",
				PreviewURL: "https://example.com/ref.png",
				ObjectKey:  "seedance/assets/reference/asset-image-1.png",
			},
		},
		GenerateAudio:           false,
		Watermark:               true,
		ReturnLastFrame:         false,
		CameraFixed:             true,
		Resolution:              "1080p",
		Ratio:                   "9:16",
		Duration:                8,
		Seed:                    42,
		SeedOrigin:              "manual",
		RawProviderResponseJSON: `{"provider":"volc","custom":"keep","seed":7,"seed_origin":"auto","camera_fixed":false}`,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}

	metadata := map[string]any{}
	if err := json.Unmarshal([]byte(repo.created.RawProviderResponseJSON), &metadata); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if metadata["provider"] != "volc" || metadata["custom"] != "keep" {
		t.Fatalf("metadata = %#v", metadata)
	}
	if metadata["seed"] != float64(42) {
		t.Fatalf("seed = %#v", metadata["seed"])
	}
	if metadata["deployment_target_id"] != "ep-fast-test" {
		t.Fatalf("deployment_target_id = %#v", metadata["deployment_target_id"])
	}
	if metadata["deployment_target_type"] != "endpoint" {
		t.Fatalf("deployment_target_type = %#v", metadata["deployment_target_type"])
	}
	if metadata["deployment_target_name"] != "Doubao-Seedance-2.0" {
		t.Fatalf("deployment_target_name = %#v", metadata["deployment_target_name"])
	}
	if metadata["seed_origin"] != "manual" {
		t.Fatalf("seed_origin = %#v", metadata["seed_origin"])
	}
	if metadata["camera_fixed"] != false {
		t.Fatalf("camera_fixed = %#v", metadata["camera_fixed"])
	}
	if metadata["resolution"] != "720p" {
		t.Fatalf("resolution = %#v", metadata["resolution"])
	}
	assetReferences, ok := metadata["asset_references"].([]any)
	if !ok || len(assetReferences) != 1 {
		t.Fatalf("asset_references = %#v", metadata["asset_references"])
	}
}

func TestVideoTaskService_CreateNormalizesUnsupportedSeedance20Resolution(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-resolution", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:      "Doubao-Seedance-2.0-fast",
		Prompt:     "resolution prompt",
		Resolution: "1080p",
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d", len(provider.createInputs))
	}
	if provider.createInputs[0].Resolution != "720p" {
		t.Fatalf("Resolution = %q, want 720p", provider.createInputs[0].Resolution)
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}
	metadata := map[string]any{}
	if err := json.Unmarshal([]byte(repo.created.RawProviderResponseJSON), &metadata); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if metadata["resolution"] != "720p" {
		t.Fatalf("metadata resolution = %#v", metadata["resolution"])
	}
}

func TestVideoTaskService_CreateOmitsInvalidSeedOriginFromMetadata(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-seed-origin", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:                   "Doubao-Seedance-2.0-fast",
		Prompt:                  "seed origin prompt",
		ImageURLs:               []string{"https://example.com/ref.png"},
		Seed:                    21,
		SeedOrigin:              "invalid",
		RawProviderResponseJSON: `{"custom":"keep","seed_origin":"manual"}`,
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}

	metadata := map[string]any{}
	if err := json.Unmarshal([]byte(repo.created.RawProviderResponseJSON), &metadata); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if metadata["custom"] != "keep" {
		t.Fatalf("custom = %#v", metadata["custom"])
	}
	if _, ok := metadata["seed_origin"]; ok {
		t.Fatalf("seed_origin = %#v, want omitted", metadata["seed_origin"])
	}
}

func TestVideoTaskService_CreatePersistsOmittedAssetArraysAsEmptyJSONArrays(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{createOutputs: []*CreateVideoTaskOutput{{TaskID: "provider-empty-assets", Status: "submitted"}}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:  "Doubao-Seedance-2.0-fast",
		Prompt: "no assets",
	})
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if repo.created == nil {
		t.Fatal("created task is nil")
	}
	if repo.created.ImageURLsJSON != "[]" {
		t.Fatalf("ImageURLsJSON = %q, want []", repo.created.ImageURLsJSON)
	}
	if repo.created.VideoURLsJSON != "[]" {
		t.Fatalf("VideoURLsJSON = %q, want []", repo.created.VideoURLsJSON)
	}
	if repo.created.AudioURLsJSON != "[]" {
		t.Fatalf("AudioURLsJSON = %q, want []", repo.created.AudioURLsJSON)
	}
}

func TestVideoTaskService_CreateFailsWhenProviderReturnsNilOutput(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:  "Doubao-Seedance-2.0-fast",
		Prompt: "nil provider output",
	})
	if err == nil {
		t.Fatal("Create() error = nil")
	}
	if err.Error() != "暂时无法生成，请检查模型权限、输入素材或稍后重试。" {
		t.Fatalf("error = %q", err.Error())
	}
	if repo.updatedStatus == nil {
		t.Fatal("updatedStatus is nil")
	}
	if repo.updatedStatus.Status != "failed" {
		t.Fatalf("Status = %q", repo.updatedStatus.Status)
	}
}

func TestVideoTaskService_CreateReturnsClearModelNotOpenErrorWithoutFallback(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{
		createErrors: []error{errors.New(`Error code: 404 - {"code":"ModelNotOpen","message":"not open"}`)},
	}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:     "Doubao-Seedance-2.0-fast",
		Prompt:    "a cat walking",
		ImageURLs: []string{"https://example.com/ref.png"},
	})
	if err == nil {
		t.Fatal("Create() error = nil")
	}
	want := "当前 API Key 未开通所选模型，请先在火山方舟控制台开通后再试。"
	if err.Error() != want {
		t.Fatalf("error = %q, want %q", err.Error(), want)
	}
	if len(provider.createInputs) != 1 {
		t.Fatalf("create inputs = %d", len(provider.createInputs))
	}
	if repo.updatedStatus == nil {
		t.Fatal("updatedStatus is nil")
	}
	if repo.updatedStatus.ErrorMessage != want {
		t.Fatalf("ErrorMessage = %q, want %q", repo.updatedStatus.ErrorMessage, want)
	}
}

func TestVideoTaskService_CreateReturnsClearReferenceCapabilityErrorWhenModelNotOpen(t *testing.T) {
	repo := &fakeTaskRepo{}
	provider := &fakeProvider{
		createErrors: []error{errors.New(`Error code: 404 - {"code":"ModelNotOpen","message":"not open"}`)},
	}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(1, 0) })

	_, err := svc.Create(testSessionContext(), CreateVideoTaskInput{
		Model:     "Doubao-Seedance-2.0",
		Prompt:    "reference prompt",
		ImageURLs: []string{"https://example.com/ref.png"},
	})
	if err == nil {
		t.Fatal("Create() error = nil")
	}
	want := "当前 API Key 未开通所选模型，请先在火山方舟控制台开通后再试。"
	if err.Error() != want {
		t.Fatalf("error = %q, want %q", err.Error(), want)
	}
	if repo.updatedStatus == nil {
		t.Fatal("updatedStatus is nil")
	}
	if repo.updatedStatus.ErrorMessage != want {
		t.Fatalf("ErrorMessage = %q, want %q", repo.updatedStatus.ErrorMessage, want)
	}
}

func TestVideoTaskService_GetByIDRefreshesUnfinishedTask(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-1": {
			APIKeyHash:     auth.HashAPIKey("api-key-1"),
			ID:             "task-1",
			ProviderTaskID: "provider-1",
			Status:         "processing",
		},
	}}
	provider := &fakeProvider{queryOut: &QueryVideoTaskOutput{TaskID: "provider-1", Status: "succeeded", ResultVideoURL: "https://example.com/result.mp4", LastFrameURL: "https://example.com/last.png", ActualTokens: 321}}
	svc := NewVideoTaskService(repo, provider, time.Now)

	task, err := svc.GetByID(testSessionContext(), "task-1")
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if task.Status != "succeeded" {
		t.Fatalf("Status = %q", task.Status)
	}
	if task.ResultVideoURL != "https://example.com/result.mp4" {
		t.Fatalf("ResultVideoURL = %q", task.ResultVideoURL)
	}
	if task.ActualTokens != 321 {
		t.Fatalf("ActualTokens = %d", task.ActualTokens)
	}
	if task.DisplayTokens != 321 {
		t.Fatalf("DisplayTokens = %d", task.DisplayTokens)
	}
}

func TestVideoTaskService_StreamEmitsOnlySessionPendingTasks(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-pending": {
			APIKeyHash:     auth.HashAPIKey("api-key-1"),
			ID:             "task-pending",
			ProviderTaskID: "provider-pending",
			Status:         "processing",
		},
		"task-done": {
			APIKeyHash: auth.HashAPIKey("api-key-1"),
			ID:         "task-done",
			Status:     "succeeded",
		},
		"task-other-owner": {
			APIKeyHash: auth.HashAPIKey("api-key-2"),
			ID:         "task-other-owner",
			Status:     "processing",
		},
	}}
	provider := &fakeProvider{queryOut: &QueryVideoTaskOutput{
		TaskID:         "provider-pending",
		Status:         "succeeded",
		ResultVideoURL: "https://example.com/result.mp4",
	}}
	svc := NewVideoTaskService(repo, provider, func() time.Time { return time.Unix(100, 0) })
	ctx, cancel := context.WithCancel(testSessionContext())
	defer cancel()

	events := []string{}
	ids := []string{}
	heartbeats := 0
	err := svc.Stream(
		ctx,
		func(event string, task *model.VideoTask) error {
			events = append(events, event)
			ids = append(ids, task.ID)
			return nil
		},
		func(ts time.Time) error {
			heartbeats += 1
			if ts.Unix() != 100 {
				t.Fatalf("heartbeat ts = %v", ts)
			}
			cancel()
			return nil
		},
	)
	if err != nil {
		t.Fatalf("Stream() error = %v", err)
	}
	if len(events) != 1 || events[0] != "task.completed" {
		t.Fatalf("events = %#v", events)
	}
	if len(ids) != 1 || ids[0] != "task-pending" {
		t.Fatalf("ids = %#v", ids)
	}
	if heartbeats != 1 {
		t.Fatalf("heartbeats = %d", heartbeats)
	}
	if repo.lastListOwner != auth.HashAPIKey("api-key-1") {
		t.Fatalf("lastListOwner = %q", repo.lastListOwner)
	}
}

func TestVideoTaskService_ListScopesTasksToSessionOwner(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-1": {ID: "task-1", APIKeyHash: auth.HashAPIKey("api-key-1"), Status: "submitted"},
		"task-2": {ID: "task-2", APIKeyHash: auth.HashAPIKey("api-key-2"), Status: "submitted"},
	}}
	svc := NewVideoTaskService(repo, &fakeProvider{}, time.Now)

	tasks, err := svc.List(testSessionContext(), 1, 20, "", "", false, "1d")
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if repo.lastListOwner != auth.HashAPIKey("api-key-1") {
		t.Fatalf("lastListOwner = %q", repo.lastListOwner)
	}
	if len(tasks) != 1 || tasks[0].ID != "task-1" {
		t.Fatalf("tasks = %#v", tasks)
	}
}

func TestVideoTaskService_PersistResultUploadsVideoAndUpdatesTask(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-1": {
			APIKeyHash:     auth.HashAPIKey("api-key-1"),
			ID:             "task-1",
			Status:         "succeeded",
			ResultVideoURL: "https://example.com/temp.mp4",
		},
	}}
	downloader := &fakeVideoDownloader{body: "video-binary"}
	store := &fakeVideoStore{uploadURL: "https://seedance-example.tos-cn-beijing.volces.com/seedance/videos/2026/04/08/persisted.mp4"}
	svc := NewVideoTaskService(repo, &fakeProvider{}, time.Now)
	svc.downloader = downloader
	svc.videoStore = store

	task, err := svc.PersistResult(testSessionContext(), "task-1")
	if err != nil {
		t.Fatalf("PersistResult() error = %v", err)
	}
	if task.ResultVideoURL != store.uploadURL {
		t.Fatalf("ResultVideoURL = %q", task.ResultVideoURL)
	}
	if task.PersistentStorageProvider != "tos" {
		t.Fatalf("PersistentStorageProvider = %q", task.PersistentStorageProvider)
	}
	if task.PersistentObjectKey == "" {
		t.Fatal("PersistentObjectKey is empty")
	}
	if len(downloader.calledURLs) != 1 || downloader.calledURLs[0] != "https://example.com/temp.mp4" {
		t.Fatalf("calledURLs = %#v", downloader.calledURLs)
	}
}

func TestVideoTaskService_PersistResultReturnsCurrentTaskWhenAlreadyPersisted(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-1": {
			APIKeyHash:                auth.HashAPIKey("api-key-1"),
			ID:                        "task-1",
			Status:                    "succeeded",
			ResultVideoURL:            "https://seedance-example.tos-cn-beijing.volces.com/seedance/videos/2026/04/08/persisted.mp4",
			PersistentObjectKey:       "seedance/videos/2026/04/08/persisted.mp4",
			PersistentStorageProvider: "tos",
		},
	}}
	downloader := &fakeVideoDownloader{body: "video-binary"}
	store := &fakeVideoStore{}
	svc := NewVideoTaskService(repo, &fakeProvider{}, time.Now)
	svc.downloader = downloader
	svc.videoStore = store

	task, err := svc.PersistResult(testSessionContext(), "task-1")
	if err != nil {
		t.Fatalf("PersistResult() error = %v", err)
	}
	if task.ResultVideoURL == "" {
		t.Fatal("ResultVideoURL is empty")
	}
	if len(downloader.calledURLs) != 0 {
		t.Fatalf("calledURLs = %#v", downloader.calledURLs)
	}
	if store.uploadedKey != "" {
		t.Fatalf("uploadedKey = %q", store.uploadedKey)
	}
}

func TestVideoTaskService_DeleteRemovesPersistentObjectBeforeDeletingRecord(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-1": {
			APIKeyHash:          auth.HashAPIKey("api-key-1"),
			ID:                  "task-1",
			PersistentObjectKey: "seedance/videos/2026/04/08/persisted.mp4",
		},
	}}
	store := &fakeVideoStore{}
	svc := NewVideoTaskService(repo, &fakeProvider{}, time.Now)
	svc.videoStore = store

	if err := svc.Delete(testSessionContext(), "task-1"); err != nil {
		t.Fatalf("Delete() error = %v", err)
	}
	if store.deletedKey != "seedance/videos/2026/04/08/persisted.mp4" {
		t.Fatalf("deletedKey = %q", store.deletedKey)
	}
	if repo.deletedID != "task-1" {
		t.Fatalf("deletedID = %q", repo.deletedID)
	}
}

func TestVideoTaskService_DeleteKeepsRecordWhenPersistentDeleteFails(t *testing.T) {
	repo := &fakeTaskRepo{tasks: map[string]*model.VideoTask{
		"task-1": {
			APIKeyHash:          auth.HashAPIKey("api-key-1"),
			ID:                  "task-1",
			PersistentObjectKey: "seedance/videos/2026/04/08/persisted.mp4",
		},
	}}
	store := &fakeVideoStore{deleteErr: errors.New("delete failed")}
	svc := NewVideoTaskService(repo, &fakeProvider{}, time.Now)
	svc.videoStore = store

	err := svc.Delete(testSessionContext(), "task-1")
	if err == nil {
		t.Fatal("Delete() error = nil")
	}
	if repo.deletedID != "" {
		t.Fatalf("deletedID = %q", repo.deletedID)
	}
}
