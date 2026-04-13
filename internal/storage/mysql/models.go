package mysql

import (
	"database/sql"
	"time"
)

type VideoTaskRecord struct {
	ID                        string         `gorm:"column:id;type:varchar(64);primaryKey"`
	APIKeyHash                string         `gorm:"column:api_key_hash;type:varchar(64);not null;default:'';index:idx_video_tasks_api_key_hash_created_at,priority:1"`
	ProviderTaskID            string         `gorm:"column:provider_task_id;type:varchar(128);not null;default:'';index:idx_video_tasks_provider_task_id"`
	Model                     string         `gorm:"column:model;type:varchar(64);not null;index:idx_video_tasks_model_created_at,priority:1"`
	ExecutedModel             string         `gorm:"column:executed_model;type:varchar(64);not null;default:''"`
	Mode                      string         `gorm:"column:mode;type:varchar(32);not null;default:'reference'"`
	Status                    string         `gorm:"column:status;type:varchar(32);not null;index:idx_video_tasks_status_created_at,priority:1"`
	Prompt                    string         `gorm:"column:prompt;type:text;not null"`
	ImageURLsJSON             string         `gorm:"column:image_urls_json;type:json;not null"`
	VideoURLsJSON             string         `gorm:"column:video_urls_json;type:json;not null"`
	AudioURLsJSON             string         `gorm:"column:audio_urls_json;type:json;not null"`
	FirstFrameURL             string         `gorm:"column:first_frame_url;type:text;not null"`
	LastFrameURL              string         `gorm:"column:last_frame_url;type:text;not null"`
	ResultVideoURL            string         `gorm:"column:result_video_url;type:text;not null"`
	CoverImageURL             string         `gorm:"column:cover_image_url;type:text;not null"`
	ErrorCode                 string         `gorm:"column:error_code;type:varchar(64);not null;default:''"`
	ErrorMessage              string         `gorm:"column:error_message;type:text;not null"`
	RawProviderResponseJSON   sql.NullString `gorm:"column:raw_provider_response_json;type:json"`
	FallbackUsed              bool           `gorm:"column:fallback_used;type:tinyint(1);not null;default:0"`
	FallbackReason            string         `gorm:"column:fallback_reason;type:text;not null"`
	PersistentObjectKey       string         `gorm:"column:persistent_object_key;type:text;not null"`
	PersistentStorageProvider string         `gorm:"column:persistent_storage_provider;type:varchar(32);not null;default:''"`
	EstimatedTokens           int64          `gorm:"column:estimated_tokens;type:bigint;not null;default:0"`
	ActualTokens              int64          `gorm:"column:actual_tokens;type:bigint;not null;default:0"`
	DisplayTokens             int64          `gorm:"column:display_tokens;type:bigint;not null;default:0"`
	CreatedAt                 time.Time      `gorm:"column:created_at;type:datetime;not null;index:idx_video_tasks_api_key_hash_created_at,priority:2;index:idx_video_tasks_model_created_at,priority:2;index:idx_video_tasks_status_created_at,priority:2"`
	UpdatedAt                 time.Time      `gorm:"column:updated_at;type:datetime;not null"`
}

func (VideoTaskRecord) TableName() string {
	return "video_tasks"
}

type AssetRecord struct {
	AssetID     string    `gorm:"column:asset_id;type:varchar(255);primaryKey"`
	APIKeyHash  string    `gorm:"column:api_key_hash;type:varchar(64);not null;default:'';index:idx_assets_api_key_hash_created_at,priority:1"`
	Kind        string    `gorm:"column:kind;type:varchar(16);not null"`
	Usage       string    `gorm:"column:usage;type:varchar(32);not null"`
	Filename    string    `gorm:"column:filename;type:varchar(255);not null;default:''"`
	ContentType string    `gorm:"column:content_type;type:varchar(128);not null;default:''"`
	Size        int64     `gorm:"column:size;type:bigint;not null;default:0"`
	ObjectKey   string    `gorm:"column:object_key;type:text;not null"`
	URL         string    `gorm:"column:url;type:text;not null"`
	PreviewURL  string    `gorm:"column:preview_url;type:text;not null"`
	CreatedAt   time.Time `gorm:"column:created_at;type:datetime;not null;index:idx_assets_api_key_hash_created_at,priority:2"`
	UpdatedAt   time.Time `gorm:"column:updated_at;type:datetime;not null"`
}

func (AssetRecord) TableName() string {
	return "assets"
}

type APIKeyWhitelistRecord struct {
	APIKeyHash string    `gorm:"column:api_key_hash;type:varchar(64);primaryKey"`
	Note       string    `gorm:"column:note;type:varchar(255);not null;default:''"`
	CreatedAt  time.Time `gorm:"column:created_at;type:datetime;not null"`
	UpdatedAt  time.Time `gorm:"column:updated_at;type:datetime;not null"`
}

func (APIKeyWhitelistRecord) TableName() string {
	return "api_key_whitelist"
}
