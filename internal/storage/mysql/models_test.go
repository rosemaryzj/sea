package mysql

import (
	"testing"

	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func TestAutoMigrateModelsCreatesTables(t *testing.T) {
	db, err := gorm.Open(sqlite.Open("file::memory:?cache=shared"), &gorm.Config{})
	if err != nil {
		t.Fatalf("gorm.Open() error = %v", err)
	}

	if err := db.AutoMigrate(&VideoTaskRecord{}, &AssetRecord{}, &APIKeyWhitelistRecord{}); err != nil {
		t.Fatalf("AutoMigrate() error = %v", err)
	}
	if !db.Migrator().HasTable(&VideoTaskRecord{}) {
		t.Fatal("expected video_tasks table")
	}
	if !db.Migrator().HasTable(&AssetRecord{}) {
		t.Fatal("expected assets table")
	}
	if !db.Migrator().HasTable(&APIKeyWhitelistRecord{}) {
		t.Fatal("expected api_key_whitelist table")
	}
}
