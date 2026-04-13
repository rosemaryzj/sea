package service

import (
	"context"
	"fmt"
	"io"
	"path/filepath"
	"strings"
	"time"

	"seedance/internal/model"
	tosstore "seedance/internal/storage/tos"
)

type AssetUploader interface {
	Upload(ctx context.Context, key string, body io.Reader, size int64, contentType string) (string, error)
}

type UploadInput struct {
	Usage       string
	Filename    string
	ContentType string
	Size        int64
}

type AssetRepository interface {
	Create(ctx context.Context, asset *model.Asset) error
	GetByID(ctx context.Context, assetID string, apiKeyHash string) (*model.Asset, error)
}

type AssetService struct {
	uploader AssetUploader
	repo     AssetRepository
	nowFn    func() time.Time
}

func NewAssetService(uploader AssetUploader, repo AssetRepository, nowFn func() time.Time) *AssetService {
	if nowFn == nil {
		nowFn = time.Now
	}
	return &AssetService{uploader: uploader, repo: repo, nowFn: nowFn}
}

func (s *AssetService) Upload(ctx context.Context, in UploadInput, body io.Reader) (*model.Asset, error) {
	if err := validateUsage(in.Usage); err != nil {
		return nil, err
	}
	if err := validateContentType(in.Usage, in.ContentType); err != nil {
		return nil, err
	}
	if s.repo == nil {
		return nil, fmt.Errorf("missing asset repository")
	}
	apiKeyHash, err := apiKeyHashFromContext(ctx)
	if err != nil {
		return nil, err
	}

	ext := strings.TrimPrefix(filepath.Ext(in.Filename), ".")
	if ext == "" {
		ext = "bin"
	}
	key := tosstore.BuildObjectKey(in.Usage, s.nowFn(), ext)
	url, err := s.uploader.Upload(ctx, key, body, in.Size, in.ContentType)
	if err != nil {
		return nil, err
	}

	now := s.nowFn()
	asset := &model.Asset{
		AssetID:     key,
		APIKeyHash:  apiKeyHash,
		Kind:        inferAssetKind(in.ContentType),
		URL:         url,
		PreviewURL:  url,
		ObjectKey:   key,
		Filename:    in.Filename,
		ContentType: in.ContentType,
		Size:        in.Size,
		Usage:       in.Usage,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
	if err := s.repo.Create(ctx, asset); err != nil {
		return nil, err
	}

	return asset, nil
}

func validateUsage(usage string) error {
	switch usage {
	case "reference", "first-frame", "last-frame":
		return nil
	default:
		return fmt.Errorf("unsupported usage: %s", usage)
	}
}

func validateContentType(usage string, contentType string) error {
	switch usage {
	case "reference":
		if strings.HasPrefix(contentType, "image/") || strings.HasPrefix(contentType, "video/") || strings.HasPrefix(contentType, "audio/") {
			return nil
		}
	case "first-frame", "last-frame":
		if strings.HasPrefix(contentType, "image/") {
			return nil
		}
	}

	return fmt.Errorf("unsupported content type: %s", contentType)
}

func inferAssetKind(contentType string) string {
	switch {
	case strings.HasPrefix(contentType, "image/"):
		return "image"
	case strings.HasPrefix(contentType, "video/"):
		return "video"
	case strings.HasPrefix(contentType, "audio/"):
		return "audio"
	default:
		return "unknown"
	}
}
