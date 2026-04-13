package mysql

import (
	"context"
	"testing"
	"time"

	"seedance/internal/auth"
)

func TestAPIKeyWhitelistRepo_IsAllowed(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewAPIKeyWhitelistRepo(db)

	record := APIKeyWhitelistRecord{
		APIKeyHash: auth.HashAPIKey("allowed-key"),
		Note:       "test entry",
		CreatedAt:  time.Unix(1, 0),
		UpdatedAt:  time.Unix(1, 0),
	}
	if err := db.Create(&record).Error; err != nil {
		t.Fatalf("Create() error = %v", err)
	}

	allowed, err := repo.IsAllowed(context.Background(), "allowed-key")
	if err != nil {
		t.Fatalf("IsAllowed() error = %v", err)
	}
	if !allowed {
		t.Fatal("IsAllowed() = false, want true")
	}
}

func TestAPIKeyWhitelistRepo_IsAllowedReturnsFalseForMissingKey(t *testing.T) {
	db := newTestGormDB(t)
	repo := NewAPIKeyWhitelistRepo(db)

	allowed, err := repo.IsAllowed(context.Background(), "missing-key")
	if err != nil {
		t.Fatalf("IsAllowed() error = %v", err)
	}
	if allowed {
		t.Fatal("IsAllowed() = true, want false")
	}
}
