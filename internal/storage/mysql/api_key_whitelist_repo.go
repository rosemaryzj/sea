package mysql

import (
	"context"
	"strings"

	"gorm.io/gorm"
	"seedance/internal/auth"
)

type APIKeyWhitelistRepo struct {
	db *gorm.DB
}

func NewAPIKeyWhitelistRepo(db *gorm.DB) *APIKeyWhitelistRepo {
	return &APIKeyWhitelistRepo{db: db}
}

func (r *APIKeyWhitelistRepo) IsAllowed(ctx context.Context, apiKey string) (bool, error) {
	apiKey = strings.TrimSpace(apiKey)
	if apiKey == "" {
		return false, nil
	}

	var count int64
	if err := r.db.WithContext(ctx).
		Model(&APIKeyWhitelistRecord{}).
		Where("api_key_hash = ?", auth.HashAPIKey(apiKey)).
		Count(&count).Error; err != nil {
		return false, err
	}
	return count > 0, nil
}
