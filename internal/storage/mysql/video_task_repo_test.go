package mysql

import (
	"context"
	"errors"
	"testing"
	"time"

	"gorm.io/gorm"

	"seedance/internal/model"
)

func TestVideoTaskRepo_CreateAndGetByID(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	now := time.Now().UTC()
	task := sampleVideoTask(now)
	task.RawProviderResponseJSON = `{"task_id":"provider-1"}`

	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	stored, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash)
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if stored.ID != task.ID {
		t.Fatalf("ID = %q", stored.ID)
	}
	if stored.ExecutedModel != task.ExecutedModel {
		t.Fatalf("ExecutedModel = %q", stored.ExecutedModel)
	}
	if stored.RawProviderResponseJSON != task.RawProviderResponseJSON {
		t.Fatalf("RawProviderResponseJSON = %q", stored.RawProviderResponseJSON)
	}
}

func TestVideoTaskRepo_CreateStoresEmptyRawProviderResponseAsEmptyOnRead(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	task := sampleVideoTask(time.Now().UTC())
	task.RawProviderResponseJSON = ""

	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	stored, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash)
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if stored.RawProviderResponseJSON != "" {
		t.Fatalf("RawProviderResponseJSON = %q", stored.RawProviderResponseJSON)
	}
}

func TestVideoTaskRepo_UpdateAfterSubmit(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	task := sampleVideoTask(time.Now().UTC())
	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	task.ProviderTaskID = "provider-1"
	task.Status = "submitted"
	task.ExecutedModel = "Doubao-Seedance-2.0"
	task.FallbackUsed = true
	task.FallbackReason = "fallback"
	task.RawProviderResponseJSON = ""
	task.UpdatedAt = time.Now().UTC()
	if err := repo.UpdateAfterSubmit(context.Background(), task); err != nil {
		t.Fatalf("UpdateAfterSubmit() error = %v", err)
	}

	stored, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash)
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if stored.ProviderTaskID != "provider-1" || stored.Status != "submitted" {
		t.Fatalf("stored task = %+v", stored)
	}
	if stored.RawProviderResponseJSON != "" {
		t.Fatalf("RawProviderResponseJSON = %q", stored.RawProviderResponseJSON)
	}
}

func TestVideoTaskRepo_UpdateStatus(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	task := sampleVideoTask(time.Now().UTC())
	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	task.Status = "succeeded"
	task.ResultVideoURL = "https://example.com/result.mp4"
	task.LastFrameURL = "https://example.com/last.png"
	task.ErrorCode = ""
	task.ErrorMessage = ""
	task.ActualTokens = 100
	task.DisplayTokens = 110
	task.UpdatedAt = time.Now().UTC()
	if err := repo.UpdateStatus(context.Background(), task); err != nil {
		t.Fatalf("UpdateStatus() error = %v", err)
	}

	stored, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash)
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if stored.ResultVideoURL != task.ResultVideoURL || stored.DisplayTokens != 110 {
		t.Fatalf("stored task = %+v", stored)
	}
}

func TestVideoTaskRepo_UpdateResultStorage(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	task := sampleVideoTask(time.Now().UTC())
	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	task.ResultVideoURL = "https://example.com/persisted.mp4"
	task.PersistentObjectKey = "seedance/videos/1.mp4"
	task.PersistentStorageProvider = "tos"
	task.UpdatedAt = time.Now().UTC()
	if err := repo.UpdateResultStorage(context.Background(), task); err != nil {
		t.Fatalf("UpdateResultStorage() error = %v", err)
	}

	stored, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash)
	if err != nil {
		t.Fatalf("GetByID() error = %v", err)
	}
	if stored.PersistentObjectKey != task.PersistentObjectKey {
		t.Fatalf("PersistentObjectKey = %q", stored.PersistentObjectKey)
	}
}

func TestVideoTaskRepo_GetByIDRespectsOwnerScope(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	task := sampleVideoTask(time.Now().UTC())
	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	_, err := repo.GetByID(context.Background(), task.ID, "other-owner")
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("GetByID() error = %v, want %v", err, gorm.ErrRecordNotFound)
	}
}

func TestVideoTaskRepo_ListAppliesFiltersAndOrdering(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	repo.nowFn = func() time.Time { return time.Date(2026, 4, 8, 12, 0, 0, 0, time.UTC) }

	tasks := []*model.VideoTask{
		{
			ID:                  "task-1",
			APIKeyHash:          "owner-1",
			Model:               "Doubao-Seedance-2.0",
			ExecutedModel:       "Doubao-Seedance-2.0",
			Mode:                "reference",
			Status:              "succeeded",
			Prompt:              "prompt-1",
			PersistentObjectKey: "seedance/videos/1.mp4",
			CreatedAt:           time.Date(2026, 4, 8, 11, 0, 0, 0, time.UTC),
			UpdatedAt:           time.Date(2026, 4, 8, 11, 0, 0, 0, time.UTC),
		},
		{
			ID:            "task-2",
			APIKeyHash:    "owner-1",
			Model:         "Doubao-Seedance-2.0-fast",
			ExecutedModel: "Doubao-Seedance-2.0-fast",
			Mode:          "reference",
			Status:        "processing",
			Prompt:        "prompt-2",
			CreatedAt:     time.Date(2026, 4, 8, 10, 0, 0, 0, time.UTC),
			UpdatedAt:     time.Date(2026, 4, 8, 10, 0, 0, 0, time.UTC),
		},
		{
			ID:            "task-3",
			APIKeyHash:    "owner-2",
			Model:         "Doubao-Seedance-2.0",
			ExecutedModel: "Doubao-Seedance-2.0",
			Mode:          "reference",
			Status:        "succeeded",
			Prompt:        "prompt-3",
			CreatedAt:     time.Date(2026, 4, 8, 9, 0, 0, 0, time.UTC),
			UpdatedAt:     time.Date(2026, 4, 8, 9, 0, 0, 0, time.UTC),
		},
	}
	for _, task := range tasks {
		if err := repo.Create(context.Background(), task); err != nil {
			t.Fatalf("Create() error = %v", err)
		}
	}

	filtered, err := repo.List(context.Background(), 1, 20, "succeeded", "Doubao-Seedance-2.0", "owner-1", true, "1d")
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if len(filtered) != 1 {
		t.Fatalf("len(filtered) = %d", len(filtered))
	}
	if filtered[0].ID != "task-1" {
		t.Fatalf("filtered[0].ID = %q", filtered[0].ID)
	}

	all, err := repo.List(context.Background(), 1, 20, "", "", "owner-1", false, "")
	if err != nil {
		t.Fatalf("List() error = %v", err)
	}
	if len(all) != 2 {
		t.Fatalf("len(all) = %d", len(all))
	}
	if all[0].CreatedAt.Before(all[1].CreatedAt) {
		t.Fatalf("tasks not ordered desc by created_at: %+v", all)
	}
}

func TestVideoTaskRepo_DeleteRespectsOwnerScope(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewVideoTaskRepo(db)
	task := sampleVideoTask(time.Now().UTC())
	if err := repo.Create(context.Background(), task); err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	if err := repo.Delete(context.Background(), task.ID, "other-owner"); err != nil {
		t.Fatalf("Delete() error = %v", err)
	}
	if _, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash); err != nil {
		t.Fatalf("GetByID() after wrong-owner delete error = %v", err)
	}

	if err := repo.Delete(context.Background(), task.ID, task.APIKeyHash); err != nil {
		t.Fatalf("Delete() error = %v", err)
	}
	_, err := repo.GetByID(context.Background(), task.ID, task.APIKeyHash)
	if !errors.Is(err, gorm.ErrRecordNotFound) {
		t.Fatalf("GetByID() error = %v, want %v", err, gorm.ErrRecordNotFound)
	}
}

func TestResolveTimeRangeBounds(t *testing.T) {
	now := time.Date(2026, 4, 8, 12, 0, 0, 0, time.UTC)
	start, end := resolveTimeRangeBounds(now, "yesterday")
	if start != time.Date(2026, 4, 7, 0, 0, 0, 0, time.UTC) {
		t.Fatalf("start = %v", start)
	}
	if end != time.Date(2026, 4, 8, 0, 0, 0, 0, time.UTC) {
		t.Fatalf("end = %v", end)
	}
}

func sampleVideoTask(now time.Time) *model.VideoTask {
	return &model.VideoTask{
		ID:              "task-1",
		APIKeyHash:      "owner-1",
		Model:           "Doubao-Seedance-2.0-fast",
		ExecutedModel:   "Doubao-Seedance-2.0-fast",
		Mode:            "reference",
		Status:          "pending",
		Prompt:          "a cat walking",
		ImageURLsJSON:   `[]`,
		VideoURLsJSON:   `[]`,
		AudioURLsJSON:   `[]`,
		EstimatedTokens: 120,
		DisplayTokens:   120,
		CreatedAt:       now,
		UpdatedAt:       now,
	}
}
