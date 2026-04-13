package mysql

import (
	"context"

	"seedance/internal/model"
	"gorm.io/gorm"
)

type AssetRepo struct {
	db *gorm.DB
}

func NewAssetRepo(db *gorm.DB) *AssetRepo {
	return &AssetRepo{db: db}
}

func (r *AssetRepo) Create(ctx context.Context, asset *model.Asset) error {
	record := AssetRecord{
		AssetID:     asset.AssetID,
		APIKeyHash:  asset.APIKeyHash,
		Kind:        asset.Kind,
		Usage:       asset.Usage,
		Filename:    asset.Filename,
		ContentType: asset.ContentType,
		Size:        asset.Size,
		ObjectKey:   asset.ObjectKey,
		URL:         asset.URL,
		PreviewURL:  asset.PreviewURL,
		CreatedAt:   asset.CreatedAt,
		UpdatedAt:   asset.UpdatedAt,
	}
	return r.db.WithContext(ctx).Create(&record).Error
}

func (r *AssetRepo) GetByID(ctx context.Context, assetID string, apiKeyHash string) (*model.Asset, error) {
	var record AssetRecord
	if err := r.db.WithContext(ctx).
		Where("asset_id = ? AND api_key_hash = ?", assetID, apiKeyHash).
		First(&record).Error; err != nil {
		return nil, err
	}
	return &model.Asset{
		AssetID:     record.AssetID,
		APIKeyHash:  record.APIKeyHash,
		Kind:        record.Kind,
		URL:         record.URL,
		PreviewURL:  record.PreviewURL,
		ObjectKey:   record.ObjectKey,
		Filename:    record.Filename,
		ContentType: record.ContentType,
		Size:        record.Size,
		Usage:       record.Usage,
		CreatedAt:   record.CreatedAt,
		UpdatedAt:   record.UpdatedAt,
	}, nil
}
