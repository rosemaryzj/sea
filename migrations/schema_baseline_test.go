package migrations

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestVideoTaskSchemaUsesSingleBaselineSQL(t *testing.T) {
	entries, err := os.ReadDir(".")
	if err != nil {
		t.Fatalf("ReadDir(.) error = %v", err)
	}

	var sqlFiles []string
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		if filepath.Ext(entry.Name()) == ".sql" {
			sqlFiles = append(sqlFiles, entry.Name())
		}
	}

	if len(sqlFiles) != 1 {
		t.Fatalf("expected exactly 1 baseline sql file, got %d: %v", len(sqlFiles), sqlFiles)
	}
	if sqlFiles[0] != "001_create_video_tasks.sql" {
		t.Fatalf("expected baseline file 001_create_video_tasks.sql, got %q", sqlFiles[0])
	}
}

func TestVideoTaskBaselineSchemaIsAuthoritative(t *testing.T) {
	content, err := os.ReadFile("001_create_video_tasks.sql")
	if err != nil {
		t.Fatalf("ReadFile(001_create_video_tasks.sql) error = %v", err)
	}

	sql := string(content)
	for _, needle := range []string{
		"CREATE TABLE IF NOT EXISTS video_tasks",
		"CREATE TABLE IF NOT EXISTS assets",
		"api_key_hash VARCHAR(64) NOT NULL DEFAULT ''",
		"executed_model VARCHAR(64) NOT NULL DEFAULT ''",
		"mode VARCHAR(32) NOT NULL DEFAULT 'reference'",
		"video_urls_json JSON NOT NULL",
		"audio_urls_json JSON NOT NULL",
		"fallback_used TINYINT(1) NOT NULL DEFAULT 0",
		"persistent_object_key TEXT NOT NULL",
		"persistent_storage_provider VARCHAR(32) NOT NULL DEFAULT ''",
		"estimated_tokens BIGINT NOT NULL DEFAULT 0",
		"actual_tokens BIGINT NOT NULL DEFAULT 0",
		"display_tokens BIGINT NOT NULL DEFAULT 0",
		"INDEX idx_video_tasks_api_key_hash_created_at (api_key_hash, created_at)",
		"INDEX idx_video_tasks_model_created_at (model, created_at)",
		"kind VARCHAR(16) NOT NULL",
		"preview_url TEXT NOT NULL",
		"INDEX idx_assets_api_key_hash_created_at (api_key_hash, created_at)",
	} {
		if !strings.Contains(sql, needle) {
			t.Fatalf("baseline schema missing %q", needle)
		}
	}

	if strings.Contains(strings.ToUpper(sql), "ALTER TABLE") {
		t.Fatal("baseline schema must not contain ALTER TABLE")
	}
}
