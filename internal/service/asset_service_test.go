package service

import (
	"bytes"
	"context"
	"io"
	"testing"
	"time"

	"seedance/internal/auth"
	"seedance/internal/model"
)

type fakeUploader struct{}

func (fakeUploader) Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error) {
	return "https://example.com/" + key, nil
}

type fakeAssetRepo struct {
	created *model.Asset
}

func (r *fakeAssetRepo) Create(ctx context.Context, asset *model.Asset) error {
	cloned := *asset
	r.created = &cloned
	return nil
}

func (r *fakeAssetRepo) GetByID(ctx context.Context, assetID string, apiKeyHash string) (*model.Asset, error) {
	return nil, nil
}

func TestAssetService_Upload(t *testing.T) {
	repo := &fakeAssetRepo{}
	svc := NewAssetService(fakeUploader{}, repo, func() time.Time {
		return time.Date(2026, 4, 9, 12, 0, 0, 0, time.UTC)
	})
	ctx := auth.WithSession(context.Background(), auth.Session{APIKeyHash: "owner-1"})
	asset, err := svc.Upload(ctx, UploadInput{
		Usage:       "reference",
		Filename:    "a.png",
		ContentType: "image/png",
		Size:        int64(len([]byte("png"))),
	}, bytes.NewReader([]byte("png")))
	if err != nil {
		t.Fatalf("Upload() error = %v", err)
	}
	if asset.URL == "" {
		t.Fatal("URL is empty")
	}
	if asset.Usage != "reference" {
		t.Fatalf("Usage = %q, want %q", asset.Usage, "reference")
	}
	if asset.Kind != "image" {
		t.Fatalf("Kind = %q, want %q", asset.Kind, "image")
	}
	if asset.PreviewURL != asset.URL {
		t.Fatalf("PreviewURL = %q, want %q", asset.PreviewURL, asset.URL)
	}
	if asset.ObjectKey == "" {
		t.Fatal("ObjectKey is empty")
	}
	if repo.created == nil {
		t.Fatal("expected persisted asset record")
	}
}

func TestAssetService_UploadAllowsReferenceVideoAndAudio(t *testing.T) {
	repo := &fakeAssetRepo{}
	svc := NewAssetService(fakeUploader{}, repo, nil)
	ctx := auth.WithSession(context.Background(), auth.Session{APIKeyHash: "owner-1"})

	for _, tc := range []struct {
		name        string
		filename    string
		contentType string
		wantKind    string
	}{
		{name: "video", filename: "clip.mp4", contentType: "video/mp4", wantKind: "video"},
		{name: "audio", filename: "voice.mp3", contentType: "audio/mpeg", wantKind: "audio"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			asset, err := svc.Upload(ctx, UploadInput{
				Usage:       "reference",
				Filename:    tc.filename,
				ContentType: tc.contentType,
				Size:        4,
			}, bytes.NewReader([]byte("data")))
			if err != nil {
				t.Fatalf("Upload() error = %v", err)
			}
			if asset.ContentType != tc.contentType {
				t.Fatalf("ContentType = %q, want %q", asset.ContentType, tc.contentType)
			}
			if asset.Kind != tc.wantKind {
				t.Fatalf("Kind = %q, want %q", asset.Kind, tc.wantKind)
			}
		})
	}
}

func TestAssetService_UploadRejectsNonImageFrameUpload(t *testing.T) {
	svc := NewAssetService(fakeUploader{}, &fakeAssetRepo{}, nil)

	_, err := svc.Upload(context.Background(), UploadInput{
		Usage:       "first-frame",
		Filename:    "clip.mp4",
		ContentType: "video/mp4",
		Size:        4,
	}, bytes.NewReader([]byte("data")))
	if err == nil {
		t.Fatal("expected error for non-image first-frame upload")
	}
}

func TestAssetService_UploadRequiresSessionOwner(t *testing.T) {
	svc := NewAssetService(fakeUploader{}, &fakeAssetRepo{}, nil)

	_, err := svc.Upload(context.Background(), UploadInput{
		Usage:       "reference",
		Filename:    "a.png",
		ContentType: "image/png",
		Size:        3,
	}, bytes.NewReader([]byte("png")))
	if err == nil {
		t.Fatal("expected error for missing session owner")
	}
}

func TestAssetService_UploadPersistsOwnerHash(t *testing.T) {
	repo := &fakeAssetRepo{}
	svc := NewAssetService(fakeUploader{}, repo, nil)
	ctx := auth.WithSession(context.Background(), auth.Session{APIKeyHash: "owner-1"})

	_, err := svc.Upload(ctx, UploadInput{
		Usage:       "reference",
		Filename:    "a.png",
		ContentType: "image/png",
		Size:        3,
	}, bytes.NewReader([]byte("png")))
	if err != nil {
		t.Fatalf("Upload() error = %v", err)
	}
	if repo.created == nil {
		t.Fatal("expected persisted asset")
	}
	if repo.created.APIKeyHash != "owner-1" {
		t.Fatalf("APIKeyHash = %q, want %q", repo.created.APIKeyHash, "owner-1")
	}
}
