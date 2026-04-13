package mysql

import (
	"context"
	"errors"
	"testing"
	"time"

	"gorm.io/gorm"

	"seedance/internal/model"
)

func TestAssetRepo_CreateAndGetByID(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewAssetRepo(db)
	asset := &model.Asset{
		AssetID:     "asset-1",
		APIKeyHash:  "owner-1",
		Kind:        "image",
		Usage:       "reference",
		Filename:    "ref.png",
		ContentType: "image/png",
		Size:        3,
		ObjectKey:   "seedance/assets/reference/2026/04/09/1.png",
		URL:         "https://example.com/ref.png",
		PreviewURL:  "https://example.com/ref.png",
		CreatedAt:   time.Now().UTC(),
		UpdatedAt:   time.Now().UTC(),
	}

	if err := repo.Create(context.Background(), asset); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	stored, err := repo.GetByID(context.Background(), "asset-1", "owner-1")
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if stored.AssetID != "asset-1" {
		t.Fatalf("AssetID = %q", stored.AssetID)
	}
	if stored.PreviewURL != asset.PreviewURL {
		t.Fatalf("PreviewURL = %q, want %q", stored.PreviewURL, asset.PreviewURL)
	}
}

func TestAssetRepo_GetByIDRespectsOwnerScope(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewAssetRepo(db)

	if err := repo.Create(context.Background(), &model.Asset{
		AssetID:     "asset-1",
		APIKeyHash:  "owner-1",
		Kind:        "image",
		Usage:       "reference",
		Filename:    "ref.png",
		ContentType: "image/png",
		ObjectKey:   "seedance/assets/reference/2026/04/09/1.png",
		URL:         "https://example.com/ref.png",
		PreviewURL:  "https://example.com/ref.png",
		CreatedAt:   time.Now().UTC(),
		UpdatedAt:   time.Now().UTC(),
	}); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	_, err := repo.GetByID(context.Background(), "asset-1", "owner-2")
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("GetByID() error = %v, want %v", err, gorm.ErrRecordNotFound)
	}
}
