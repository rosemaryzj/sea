package volc

import (
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"seedance/internal/auth"
)

func TestClient_CreateVideoTask(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			t.Fatalf("method = %s, want POST", r.Method)
		}
		if r.URL.Path != "/contents/generations/tasks" {
			t.Fatalf("path = %s", r.URL.Path)
		}
		if got := r.Header.Get("Authorization"); got != "Bearer test-api-key" {
			t.Fatalf("Authorization = %q", got)
		}

		body, err := io.ReadAll(r.Body)
		if err != nil {
			t.Fatalf("ReadAll() error = %v", err)
		}

		var payload map[string]any
		if err := json.Unmarshal(body, &payload); err != nil {
			t.Fatalf("json.Unmarshal() error = %v", err)
		}
		if payload["model"] != "ep-fast-test" {
			t.Fatalf("model = %v", payload["model"])
		}
		if _, ok := payload["first_frame_url"]; ok {
			t.Fatalf("unexpected first_frame_url = %v", payload["first_frame_url"])
		}
		if _, ok := payload["last_frame_url"]; ok {
			t.Fatalf("unexpected last_frame_url = %v", payload["last_frame_url"])
		}
		if payload["execution_expires_after"] != float64(172800) {
			t.Fatalf("execution_expires_after = %#v", payload["execution_expires_after"])
		}
		if payload["service_tier"] != "high" {
			t.Fatalf("service_tier = %#v", payload["service_tier"])
		}
		if _, ok := payload["camera_fixed"]; ok {
			t.Fatalf("unexpected camera_fixed = %#v", payload["camera_fixed"])
		}
		if _, ok := payload["watermark"]; ok {
			t.Fatalf("unexpected watermark = %#v", payload["watermark"])
		}
		tools, ok := payload["tools"].([]any)
		if !ok || len(tools) != 1 {
			t.Fatalf("tools = %#v", payload["tools"])
		}
		tool, ok := tools[0].(map[string]any)
		if !ok || tool["type"] != "web_search" {
			t.Fatalf("tool = %#v", tools[0])
		}

		content, ok := payload["content"].([]any)
		if !ok || len(content) != 4 {
			t.Fatalf("content = %#v", payload["content"])
		}
		assertContentItem(t, content[0], "text", "", "")
		assertContentItem(t, content[1], "image_url", "https://example.com/first.png", "first_frame")
		assertContentItem(t, content[2], "image_url", "https://example.com/last.png", "last_frame")
		assertContentItem(t, content[3], "image_url", "https://example.com/ref.png", "reference_image")

		io.WriteString(w, `{"id":"provider-task-1"}`)
	}))
	defer server.Close()

	cli := NewClient(server.URL, nil, map[string]string{"Doubao-Seedance-2.0-fast": "ep-fast-test"})
	ctx := auth.WithSession(context.Background(), auth.Session{APIKey: "test-api-key"})
	out, err := cli.CreateVideoTask(ctx, CreateVideoTaskInput{
		Model:                 "Doubao-Seedance-2.0-fast",
		Prompt:                "hello",
		ImageURLs:             []string{"https://example.com/ref.png"},
		FirstFrameURL:         "https://example.com/first.png",
		LastFrameURL:          "https://example.com/last.png",
		ReturnLastFrame:       true,
		WebSearch:             true,
		Resolution:            "720p",
		Ratio:                 "16:9",
		Duration:              5,
		ExecutionExpiresAfter: 172800,
		ServiceTier:           "high",
		Watermark:             false,
	})
	if err != nil {
		t.Fatalf("CreateVideoTask() error = %v", err)
	}
	if out.TaskID != "provider-task-1" {
		t.Fatalf("TaskID = %q", out.TaskID)
	}
	if out.Status != "submitted" {
		t.Fatalf("Status = %q", out.Status)
	}
	if out.DeploymentTargetID != "ep-fast-test" {
		t.Fatalf("DeploymentTargetID = %q", out.DeploymentTargetID)
	}
	if out.DeploymentTargetType != "endpoint" {
		t.Fatalf("DeploymentTargetType = %q", out.DeploymentTargetType)
	}
	if out.DeploymentTargetName != "Doubao-Seedance-2.0-fast" {
		t.Fatalf("DeploymentTargetName = %q", out.DeploymentTargetName)
	}
}

func TestClient_CreateVideoTask_AssignsReferenceRolesToVideoAndAudio(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, err := io.ReadAll(r.Body)
		if err != nil {
			t.Fatalf("ReadAll() error = %v", err)
		}

		var payload map[string]any
		if err := json.Unmarshal(body, &payload); err != nil {
			t.Fatalf("json.Unmarshal() error = %v", err)
		}

		content, ok := payload["content"].([]any)
		if !ok || len(content) != 3 {
			t.Fatalf("content = %#v", payload["content"])
		}

		assertContentItem(t, content[0], "text", "", "")
		assertVideoContentItem(t, content[1], "https://example.com/reference.mp4", "reference_video")
		assertAudioContentItem(t, content[2], "https://example.com/reference.mp3", "reference_audio")

		io.WriteString(w, `{"id":"provider-task-2"}`)
	}))
	defer server.Close()

	cli := NewClient(server.URL, nil, nil)
	ctx := auth.WithSession(context.Background(), auth.Session{APIKey: "test-api-key"})
	if _, err := cli.CreateVideoTask(ctx, CreateVideoTaskInput{
		Model:     "Doubao-Seedance-2.0-fast",
		Prompt:    "reference media",
		VideoURLs: []string{"https://example.com/reference.mp4"},
		AudioURLs: []string{"https://example.com/reference.mp3"},
	}); err != nil {
		t.Fatalf("CreateVideoTask() error = %v", err)
	}
}

func assertContentItem(t *testing.T, raw any, wantType, wantURL, wantRole string) {
	t.Helper()

	item, ok := raw.(map[string]any)
	if !ok {
		t.Fatalf("content item = %#v", raw)
	}
	if item["type"] != wantType {
		t.Fatalf("type = %v, want %s", item["type"], wantType)
	}
	if wantURL != "" {
		imageURL, ok := item["image_url"].(map[string]any)
		if !ok {
			t.Fatalf("image_url = %#v", item["image_url"])
		}
		if imageURL["url"] != wantURL {
			t.Fatalf("image_url.url = %v, want %s", imageURL["url"], wantURL)
		}
	}
	if wantRole == "" {
		if _, ok := item["role"]; ok {
			t.Fatalf("unexpected role = %v", item["role"])
		}
		return
	}
	if item["role"] != wantRole {
		t.Fatalf("role = %v, want %s", item["role"], wantRole)
	}
}

func assertVideoContentItem(t *testing.T, raw any, wantURL, wantRole string) {
	t.Helper()

	item, ok := raw.(map[string]any)
	if !ok {
		t.Fatalf("content item = %#v", raw)
	}
	if item["type"] != "video_url" {
		t.Fatalf("type = %v, want video_url", item["type"])
	}
	videoURL, ok := item["video_url"].(map[string]any)
	if !ok {
		t.Fatalf("video_url = %#v", item["video_url"])
	}
	if videoURL["url"] != wantURL {
		t.Fatalf("video_url.url = %v, want %s", videoURL["url"], wantURL)
	}
	if item["role"] != wantRole {
		t.Fatalf("role = %v, want %s", item["role"], wantRole)
	}
}

func assertAudioContentItem(t *testing.T, raw any, wantURL, wantRole string) {
	t.Helper()

	item, ok := raw.(map[string]any)
	if !ok {
		t.Fatalf("content item = %#v", raw)
	}
	if item["type"] != "audio_url" {
		t.Fatalf("type = %v, want audio_url", item["type"])
	}
	audioURL, ok := item["audio_url"].(map[string]any)
	if !ok {
		t.Fatalf("audio_url = %#v", item["audio_url"])
	}
	if audioURL["url"] != wantURL {
		t.Fatalf("audio_url.url = %v, want %s", audioURL["url"], wantURL)
	}
	if item["role"] != wantRole {
		t.Fatalf("role = %v, want %s", item["role"], wantRole)
	}
}

func TestClient_QueryVideoTask(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			t.Fatalf("method = %s, want GET", r.Method)
		}
		if !strings.HasSuffix(r.URL.Path, "/provider-task-1") {
			t.Fatalf("path = %s", r.URL.Path)
		}
		io.WriteString(w, `{
            "id":"provider-task-1",
            "status":"succeeded",
            "content":{
                "video_url":"https://example.com/result.mp4",
                "last_frame_url":"https://example.com/last.png"
            },
            "error":null
        }`)
	}))
	defer server.Close()

	cli := NewClient(server.URL, nil, nil)
	ctx := auth.WithSession(context.Background(), auth.Session{APIKey: "test-api-key"})
	out, err := cli.QueryVideoTask(ctx, "provider-task-1")
	if err != nil {
		t.Fatalf("QueryVideoTask() error = %v", err)
	}
	if out.Status != "succeeded" {
		t.Fatalf("Status = %q", out.Status)
	}
	if out.ResultVideoURL != "https://example.com/result.mp4" {
		t.Fatalf("ResultVideoURL = %q", out.ResultVideoURL)
	}
	if out.LastFrameURL != "https://example.com/last.png" {
		t.Fatalf("LastFrameURL = %q", out.LastFrameURL)
	}
}

func TestResolveDeploymentTarget(t *testing.T) {
	tests := []struct {
		name        string
		input       string
		modelIDs    map[string]string
		endpointIDs map[string]string
		want        string
	}{
		{
			name:        "configured model id overrides endpoint id",
			input:       "Doubao-Seedance-2.0-fast",
			modelIDs:    map[string]string{"Doubao-Seedance-2.0-fast": "doubao-custom-fast"},
			endpointIDs: map[string]string{"Doubao-Seedance-2.0-fast": "ep-fast-test"},
			want:        "doubao-custom-fast",
		},
		{
			name:        "custom endpoint overrides seedance 2.0 fast alias",
			input:       "Doubao-Seedance-2.0-fast",
			endpointIDs: map[string]string{"Doubao-Seedance-2.0-fast": "ep-fast-test"},
			want:        "ep-fast-test",
		},
		{
			name:  "seedance 2.0 alias fallback",
			input: "Doubao-Seedance-2.0",
			want:  "doubao-seedance-2-0-260128",
		},
		{
			name:  "pass through model id",
			input: "doubao-seedance-2-0-260128",
			want:  "doubao-seedance-2-0-260128",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			cli := NewClient("https://example.com", tt.modelIDs, tt.endpointIDs)
			if got := cli.resolveDeploymentTarget(tt.input); got != tt.want {
				t.Fatalf("resolveDeploymentTarget() = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestResolveDeploymentTargetMetadata(t *testing.T) {
	cli := NewClient(
		"https://example.com",
		map[string]string{"Doubao-Seedance-2.0-fast": "doubao-custom-fast"},
		map[string]string{"Doubao-Seedance-2.0": "ep-pro-test"},
	)
	got := cli.resolveDeployment("Doubao-Seedance-2.0")
	if got.ID != "ep-pro-test" {
		t.Fatalf("ID = %q", got.ID)
	}
	if got.Type != "endpoint" {
		t.Fatalf("Type = %q", got.Type)
	}
	if got.Name != "Doubao-Seedance-2.0" {
		t.Fatalf("Name = %q", got.Name)
	}

	modelTarget := cli.resolveDeployment("Doubao-Seedance-2.0-fast")
	if modelTarget.ID != "doubao-custom-fast" {
		t.Fatalf("modelTarget.ID = %q", modelTarget.ID)
	}
	if modelTarget.Type != "model_id" {
		t.Fatalf("modelTarget.Type = %q", modelTarget.Type)
	}
}

func TestClient_ValidateAPIKey(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			t.Fatalf("method = %s, want GET", r.Method)
		}
		if r.URL.Path != "/contents/generations/tasks" {
			t.Fatalf("path = %s", r.URL.Path)
		}
		if got := r.Header.Get("Authorization"); got != "Bearer test-api-key" {
			t.Fatalf("Authorization = %q", got)
		}
		io.WriteString(w, `{"total":0,"items":[]}`)
	}))
	defer server.Close()

	cli := NewClient(server.URL, nil, nil)
	if err := cli.ValidateAPIKey(context.Background(), "test-api-key"); err != nil {
		t.Fatalf("ValidateAPIKey() error = %v", err)
	}
}

func TestClient_ValidateSession(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			t.Fatalf("method = %s, want GET", r.Method)
		}
		if r.URL.Path != "/contents/generations/tasks" {
			t.Fatalf("path = %s", r.URL.Path)
		}
		if got := r.Header.Get("Authorization"); got != "Bearer test-api-key" {
			t.Fatalf("Authorization = %q", got)
		}
		io.WriteString(w, `{"total":0,"items":[]}`)
	}))
	defer server.Close()

	cli := NewClient(server.URL, nil, nil)
	ctx := auth.WithSession(context.Background(), auth.Session{APIKey: "test-api-key"})
	if err := cli.ValidateSession(ctx); err != nil {
		t.Fatalf("ValidateSession() error = %v", err)
	}
}
