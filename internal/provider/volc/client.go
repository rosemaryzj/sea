package volc

import (
	"context"
	"fmt"
	"strings"

	"seedance/internal/auth"

	"github.com/volcengine/volcengine-go-sdk/service/arkruntime"
	arkmodel "github.com/volcengine/volcengine-go-sdk/service/arkruntime/model"
)

type Client struct {
	baseURL     string
	modelIDs    map[string]string
	endpointIDs map[string]string
}

type DeploymentTarget struct {
	ID   string
	Type string
	Name string
}

type CreateVideoTaskInput struct {
	Model                 string
	Prompt                string
	ImageURLs             []string
	VideoURLs             []string
	AudioURLs             []string
	FirstFrameURL         string
	LastFrameURL          string
	ServiceTier           string
	ReturnLastFrame       bool
	GenerateAudio         bool
	CameraFixed           bool
	WebSearch             bool
	Resolution            string
	Ratio                 string
	Duration              int64
	ExecutionExpiresAfter int64
	Seed                  int64
	Watermark             bool
}

type CreateVideoTaskOutput struct {
	TaskID               string
	Status               string
	DeploymentTargetID   string
	DeploymentTargetType string
	DeploymentTargetName string
}

type QueryVideoTaskOutput struct {
	TaskID         string
	Status         string
	ResultVideoURL string
	LastFrameURL   string
	ErrorCode      string
	ErrorMessage   string
	ActualTokens   int64
}

func NewClient(baseURL string, modelIDs map[string]string, endpointIDs map[string]string) *Client {
	clonedModelIDs := make(map[string]string, len(modelIDs))
	for model, modelID := range modelIDs {
		clonedModelIDs[model] = modelID
	}
	clonedEndpointIDs := make(map[string]string, len(endpointIDs))
	for model, endpointID := range endpointIDs {
		clonedEndpointIDs[model] = endpointID
	}
	return &Client{
		baseURL:     baseURL,
		modelIDs:    clonedModelIDs,
		endpointIDs: clonedEndpointIDs,
	}
}

func (c *Client) CreateVideoTask(ctx context.Context, in CreateVideoTaskInput) (*CreateVideoTaskOutput, error) {
	content := make([]*arkmodel.CreateContentGenerationContentItem, 0, 1+len(in.ImageURLs)+2)
	content = append(content, &arkmodel.CreateContentGenerationContentItem{
		Type: arkmodel.ContentGenerationContentItemTypeText,
		Text: &in.Prompt,
	})
	if in.FirstFrameURL != "" {
		content = append(content, buildImageContent(in.FirstFrameURL, "first_frame"))
	}
	if in.LastFrameURL != "" {
		content = append(content, buildImageContent(in.LastFrameURL, "last_frame"))
	}
	for _, imageURL := range in.ImageURLs {
		content = append(content, buildImageContent(imageURL, "reference_image"))
	}
	for _, videoURL := range in.VideoURLs {
		content = append(content, buildVideoContent(videoURL, "reference_video"))
	}
	for _, audioURL := range in.AudioURLs {
		content = append(content, buildAudioContent(audioURL, "reference_audio"))
	}

	deployment := c.resolveDeployment(in.Model)
	req := arkmodel.CreateContentGenerationTaskRequest{
		Model:         deployment.ID,
		Content:       content,
		GenerateAudio: &in.GenerateAudio,
	}
	if in.ServiceTier != "" {
		req.ServiceTier = &in.ServiceTier
	}
	if in.ReturnLastFrame {
		req.ReturnLastFrame = &in.ReturnLastFrame
	}
	if in.CameraFixed {
		req.CameraFixed = &in.CameraFixed
	}
	if in.Watermark {
		req.Watermark = &in.Watermark
	}
	if in.Resolution != "" {
		req.Resolution = &in.Resolution
	}
	if in.Ratio != "" {
		req.Ratio = &in.Ratio
	}
	if in.Duration > 0 {
		req.Duration = &in.Duration
	}
	if in.ExecutionExpiresAfter > 0 {
		req.ExecutionExpiresAfter = &in.ExecutionExpiresAfter
	}
	if in.Seed > 0 {
		req.Seed = &in.Seed
	}
	if in.WebSearch {
		req.Tools = []*arkmodel.ContentGenerationTool{{Type: arkmodel.ToolTypeWebSearch}}
	}

	inner, err := c.clientFromContext(ctx)
	if err != nil {
		return nil, err
	}

	resp, err := inner.CreateContentGenerationTask(ctx, req)
	if err != nil {
		return nil, err
	}

	return &CreateVideoTaskOutput{
		TaskID:               resp.ID,
		Status:               "submitted",
		DeploymentTargetID:   deployment.ID,
		DeploymentTargetType: deployment.Type,
		DeploymentTargetName: deployment.Name,
	}, nil
}

func (c *Client) QueryVideoTask(ctx context.Context, taskID string) (*QueryVideoTaskOutput, error) {
	inner, err := c.clientFromContext(ctx)
	if err != nil {
		return nil, err
	}

	resp, err := inner.GetContentGenerationTask(ctx, arkmodel.GetContentGenerationTaskRequest{ID: taskID})
	if err != nil {
		return nil, err
	}

	out := &QueryVideoTaskOutput{
		TaskID:         resp.ID,
		Status:         normalizeStatus(resp.Status),
		ResultVideoURL: resp.Content.VideoURL,
		LastFrameURL:   resp.Content.LastFrameURL,
		ActualTokens:   int64(resp.Usage.TotalTokens),
	}
	if resp.Error != nil {
		out.ErrorCode = resp.Error.Code
		out.ErrorMessage = resp.Error.Message
	}
	return out, nil
}

func (c *Client) ValidateAPIKey(ctx context.Context, apiKey string) error {
	inner := arkruntime.NewClientWithApiKey(apiKey, arkruntime.WithBaseUrl(c.baseURL))
	pageSize := 1
	_, err := inner.ListContentGenerationTasks(ctx, arkmodel.ListContentGenerationTasksRequest{
		PageSize: &pageSize,
	})
	return err
}

func (c *Client) ValidateSession(ctx context.Context) error {
	inner, err := c.clientFromContext(ctx)
	if err != nil {
		return err
	}
	pageSize := 1
	_, err = inner.ListContentGenerationTasks(ctx, arkmodel.ListContentGenerationTasksRequest{
		PageSize: &pageSize,
	})
	return err
}

func normalizeStatus(provider string) string {
	switch provider {
	case arkmodel.StatusQueued:
		return "submitted"
	case arkmodel.StatusRunning:
		return "processing"
	case arkmodel.StatusSucceeded:
		return "succeeded"
	default:
		return "failed"
	}
}

func buildImageContent(url, role string) *arkmodel.CreateContentGenerationContentItem {
	return &arkmodel.CreateContentGenerationContentItem{
		Type: arkmodel.ContentGenerationContentItemTypeImage,
		ImageURL: &arkmodel.ImageURL{
			URL: url,
		},
		Role: &role,
	}
}

func buildVideoContent(url, role string) *arkmodel.CreateContentGenerationContentItem {
	return &arkmodel.CreateContentGenerationContentItem{
		Type: arkmodel.ContentGenerationContentItemTypeVideo,
		VideoURL: &arkmodel.VideoUrl{
			Url: url,
		},
		Role: &role,
	}
}

func buildAudioContent(url, role string) *arkmodel.CreateContentGenerationContentItem {
	return &arkmodel.CreateContentGenerationContentItem{
		Type: arkmodel.ContentGenerationContentItemTypeAudio,
		AudioURL: &arkmodel.AudioUrl{
			Url: url,
		},
		Role: &role,
	}
}

func normalizeModelID(model string) string {
	switch model {
	case "Doubao-Seedance-2.0-fast":
		return "doubao-seedance-2-0-fast-260128"
	case "Doubao-Seedance-2.0":
		return "doubao-seedance-2-0-260128"
	default:
		return model
	}
}

func (c *Client) resolveDeploymentTarget(model string) string {
	return c.resolveDeployment(model).ID
}

func (c *Client) resolveDeployment(model string) DeploymentTarget {
	if modelID := strings.TrimSpace(c.modelIDs[model]); modelID != "" {
		return DeploymentTarget{
			ID:   modelID,
			Type: "model_id",
			Name: strings.TrimSpace(model),
		}
	}
	if endpointID := strings.TrimSpace(c.endpointIDs[model]); endpointID != "" {
		return DeploymentTarget{
			ID:   endpointID,
			Type: "endpoint",
			Name: strings.TrimSpace(model),
		}
	}
	resolvedModelID := normalizeModelID(model)
	return DeploymentTarget{
		ID:   resolvedModelID,
		Type: "model_id",
		Name: strings.TrimSpace(model),
	}
}

func (c *Client) ResolveDeploymentTarget(model string) DeploymentTarget {
	return c.resolveDeployment(model)
}

func (c *Client) clientFromContext(ctx context.Context) (*arkruntime.Client, error) {
	session, ok := auth.SessionFromContext(ctx)
	if !ok || session.APIKey == "" {
		return nil, fmt.Errorf("missing api key in session")
	}
	return arkruntime.NewClientWithApiKey(session.APIKey, arkruntime.WithBaseUrl(c.baseURL)), nil
}
