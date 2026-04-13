package tos

import (
	"seedance/internal/config"
	"strings"
	"testing"
	"time"
)

func TestBuildObjectKey(t *testing.T) {
	got := BuildObjectKey("reference", time.Date(2026, 4, 7, 0, 0, 0, 0, time.UTC), "png")
	wantPrefix := "seedance/assets/reference/2026/04/07/"
	if !strings.HasPrefix(got, wantPrefix) {
		t.Fatalf("key prefix = %q, want prefix %q", got, wantPrefix)
	}
	if !strings.HasSuffix(got, ".png") {
		t.Fatalf("key suffix = %q, want .png", got)
	}
}

func TestBuildVideoObjectKey(t *testing.T) {
	got := BuildVideoObjectKey(time.Date(2026, 4, 8, 0, 0, 0, 0, time.UTC), "mp4")
	wantPrefix := "seedance/videos/2026/04/08/"
	if !strings.HasPrefix(got, wantPrefix) {
		t.Fatalf("key prefix = %q, want prefix %q", got, wantPrefix)
	}
	if !strings.HasSuffix(got, ".mp4") {
		t.Fatalf("key suffix = %q, want .mp4", got)
	}
}

func TestDefaultPreviewDisposition(t *testing.T) {
	if got := defaultPreviewDisposition(); got != "inline" {
		t.Fatalf("defaultPreviewDisposition() = %q, want %q", got, "inline")
	}
}

func TestPreviewURLUsesPublicEndpoint(t *testing.T) {
	client := &Client{
		bucket:         "seedance113",
		endpoint:       "tos-cn-beijing.ivolces.com",
		publicEndpoint: "tos-cn-beijing.volces.com",
	}

	got := client.objectURL("seedance/assets/reference/demo.png")
	want := "https://seedance113.tos-cn-beijing.volces.com/seedance/assets/reference/demo.png"
	if got != want {
		t.Fatalf("objectURL() = %q, want %q", got, want)
	}
}

func TestResolvePublicEndpointFallsBackToEndpoint(t *testing.T) {
	cfg := config.TOSConfig{Endpoint: "tos-cn-beijing.ivolces.com"}
	if got := resolvePublicEndpoint(cfg); got != cfg.Endpoint {
		t.Fatalf("resolvePublicEndpoint() = %q, want %q", got, cfg.Endpoint)
	}
}
