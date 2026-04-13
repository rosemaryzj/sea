package mysql

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"gorm.io/gorm"

	"seedance/internal/model"
)

type VideoTaskRepo struct {
	db    *gorm.DB
	nowFn func() time.Time
}

func NewVideoTaskRepo(db *gorm.DB) *VideoTaskRepo {
	return &VideoTaskRepo{db: db, nowFn: time.Now}
}

func (r *VideoTaskRepo) Create(ctx context.Context, task *model.VideoTask) error {
	return r.db.WithContext(ctx).Create(toVideoTaskRecord(task)).Error
}

func (r *VideoTaskRepo) UpdateAfterSubmit(ctx context.Context, task *model.VideoTask) error {
	return r.db.WithContext(ctx).
		Model(&VideoTaskRecord{}).
		Where("id = ? AND api_key_hash = ?", task.ID, task.APIKeyHash).
		Updates(map[string]any{
			"provider_task_id":          task.ProviderTaskID,
			"status":                    task.Status,
			"raw_provider_response_json": nullableString(task.RawProviderResponseJSON),
			"executed_model":            task.ExecutedModel,
			"fallback_used":             task.FallbackUsed,
			"fallback_reason":           task.FallbackReason,
			"updated_at":                task.UpdatedAt,
		}).Error
}

func (r *VideoTaskRepo) UpdateStatus(ctx context.Context, task *model.VideoTask) error {
	return r.db.WithContext(ctx).
		Model(&VideoTaskRecord{}).
		Where("id = ? AND api_key_hash = ?", task.ID, task.APIKeyHash).
		Updates(map[string]any{
			"status":          task.Status,
			"result_video_url": task.ResultVideoURL,
			"last_frame_url":   task.LastFrameURL,
			"error_code":       task.ErrorCode,
			"error_message":    task.ErrorMessage,
			"executed_model":   task.ExecutedModel,
			"fallback_used":    task.FallbackUsed,
			"fallback_reason":  task.FallbackReason,
			"actual_tokens":    task.ActualTokens,
			"display_tokens":   task.DisplayTokens,
			"updated_at":       task.UpdatedAt,
		}).Error
}

func (r *VideoTaskRepo) UpdateResultStorage(ctx context.Context, task *model.VideoTask) error {
	return r.db.WithContext(ctx).
		Model(&VideoTaskRecord{}).
		Where("id = ? AND api_key_hash = ?", task.ID, task.APIKeyHash).
		Updates(map[string]any{
			"result_video_url":            task.ResultVideoURL,
			"persistent_object_key":       task.PersistentObjectKey,
			"persistent_storage_provider": task.PersistentStorageProvider,
			"updated_at":                  task.UpdatedAt,
		}).Error
}

func (r *VideoTaskRepo) Delete(ctx context.Context, id string, apiKeyHash string) error {
	return r.db.WithContext(ctx).Where("id = ? AND api_key_hash = ?", id, apiKeyHash).Delete(&VideoTaskRecord{}).Error
}

func (r *VideoTaskRepo) GetByID(ctx context.Context, id string, apiKeyHash string) (*model.VideoTask, error) {
	var record VideoTaskRecord
	if err := r.db.WithContext(ctx).Where("id = ? AND api_key_hash = ?", id, apiKeyHash).First(&record).Error; err != nil {
		return nil, err
	}
	return fromVideoTaskRecord(record), nil
}

func (r *VideoTaskRepo) List(ctx context.Context, page, pageSize int, status, modelValue, apiKeyHash string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	if page <= 0 {
		page = 1
	}
	if pageSize <= 0 {
		pageSize = 20
	}

	query := r.db.WithContext(ctx).Model(&VideoTaskRecord{}).Where("api_key_hash = ?", apiKeyHash)
	if status != "" {
		query = query.Where("status = ?", status)
	}
	if modelValue != "" {
		query = query.Where("model = ?", modelValue)
	}
	if favoriteOnly {
		query = query.Where("persistent_object_key <> ''")
	}
	if createdAfter, createdBefore := resolveTimeRangeBounds(r.nowFn(), timeRange); !createdAfter.IsZero() {
		query = query.Where("created_at >= ?", createdAfter)
		if !createdBefore.IsZero() {
			query = query.Where("created_at < ?", createdBefore)
		}
	}

	var records []VideoTaskRecord
	if err := query.Order("created_at DESC").Limit(pageSize).Offset((page - 1) * pageSize).Find(&records).Error; err != nil {
		return nil, err
	}

	tasks := make([]model.VideoTask, 0, len(records))
	for _, record := range records {
		tasks = append(tasks, *fromVideoTaskRecord(record))
	}
	return tasks, nil
}

func (r *VideoTaskRepo) String() string {
	return fmt.Sprintf("VideoTaskRepo{%p}", r.db)
}

func toVideoTaskRecord(task *model.VideoTask) *VideoTaskRecord {
	return &VideoTaskRecord{
		ID:                        task.ID,
		APIKeyHash:                task.APIKeyHash,
		ProviderTaskID:            task.ProviderTaskID,
		Model:                     task.Model,
		ExecutedModel:             task.ExecutedModel,
		Mode:                      task.Mode,
		Status:                    task.Status,
		Prompt:                    task.Prompt,
		ImageURLsJSON:             task.ImageURLsJSON,
		VideoURLsJSON:             task.VideoURLsJSON,
		AudioURLsJSON:             task.AudioURLsJSON,
		FirstFrameURL:             task.FirstFrameURL,
		LastFrameURL:              task.LastFrameURL,
		ResultVideoURL:            task.ResultVideoURL,
		CoverImageURL:             task.CoverImageURL,
		ErrorCode:                 task.ErrorCode,
		ErrorMessage:              task.ErrorMessage,
		RawProviderResponseJSON:   nullableString(task.RawProviderResponseJSON),
		FallbackUsed:              task.FallbackUsed,
		FallbackReason:            task.FallbackReason,
		PersistentObjectKey:       task.PersistentObjectKey,
		PersistentStorageProvider: task.PersistentStorageProvider,
		EstimatedTokens:           task.EstimatedTokens,
		ActualTokens:              task.ActualTokens,
		DisplayTokens:             task.DisplayTokens,
		CreatedAt:                 task.CreatedAt,
		UpdatedAt:                 task.UpdatedAt,
	}
}

func fromVideoTaskRecord(record VideoTaskRecord) *model.VideoTask {
	task := &model.VideoTask{
		ID:                        record.ID,
		APIKeyHash:                record.APIKeyHash,
		ProviderTaskID:            record.ProviderTaskID,
		Model:                     record.Model,
		ExecutedModel:             record.ExecutedModel,
		Mode:                      record.Mode,
		Status:                    record.Status,
		Prompt:                    record.Prompt,
		ImageURLsJSON:             record.ImageURLsJSON,
		VideoURLsJSON:             record.VideoURLsJSON,
		AudioURLsJSON:             record.AudioURLsJSON,
		FirstFrameURL:             record.FirstFrameURL,
		LastFrameURL:              record.LastFrameURL,
		ResultVideoURL:            record.ResultVideoURL,
		CoverImageURL:             record.CoverImageURL,
		ErrorCode:                 record.ErrorCode,
		ErrorMessage:              record.ErrorMessage,
		FallbackUsed:              record.FallbackUsed,
		FallbackReason:            record.FallbackReason,
		PersistentObjectKey:       record.PersistentObjectKey,
		PersistentStorageProvider: record.PersistentStorageProvider,
		EstimatedTokens:           record.EstimatedTokens,
		ActualTokens:              record.ActualTokens,
		DisplayTokens:             record.DisplayTokens,
		CreatedAt:                 record.CreatedAt,
		UpdatedAt:                 record.UpdatedAt,
	}
	if record.RawProviderResponseJSON.Valid {
		task.RawProviderResponseJSON = record.RawProviderResponseJSON.String
	}
	return task
}

func nullableString(raw string) sql.NullString {
	if strings.TrimSpace(raw) == "" {
		return sql.NullString{}
	}
	return sql.NullString{String: raw, Valid: true}
}

func resolveTimeRangeBounds(now time.Time, timeRange string) (time.Time, time.Time) {
	switch timeRange {
	case "", "1d":
		return now.Add(-24 * time.Hour), time.Time{}
	case "3d":
		return now.Add(-72 * time.Hour), time.Time{}
	case "7d":
		return now.Add(-7 * 24 * time.Hour), time.Time{}
	case "14d":
		return now.Add(-14 * 24 * time.Hour), time.Time{}
	case "today":
		start := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
		return start, time.Time{}
	case "yesterday":
		startToday := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
		return startToday.Add(-24 * time.Hour), startToday
	default:
		return time.Time{}, time.Time{}
	}
}
