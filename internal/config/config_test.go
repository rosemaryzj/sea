package config

import (
	"path/filepath"
	"testing"
)

func TestLoadConfig(t *testing.T) {
	path := filepath.Join("testdata", "config.yaml")
	cfg, err := Load(path)
	if err != nil {
		t.Fatalf("Load() error = %v", err)
	}
	if cfg.Server.Address != ":8080" {
		t.Fatalf("Address = %q, want %q", cfg.Server.Address, ":8080")
	}
	if cfg.TOS.Bucket != "rosemary001" {
		t.Fatalf("Bucket = %q, want %q", cfg.TOS.Bucket, "rosemary001")
	}
	if cfg.Volc.BaseURL != "https://ark.cn-beijing.volces.com/api/v3" {
		t.Fatalf("BaseURL = %q", cfg.Volc.BaseURL)
	}
	if cfg.Volc.ModelIDs["Doubao-Seedance-2.0-fast"] != "doubao-fast-test" {
		t.Fatalf("fast model = %q", cfg.Volc.ModelIDs["Doubao-Seedance-2.0-fast"])
	}
	if cfg.Volc.ModelIDs["Doubao-Seedance-2.0"] != "doubao-pro-test" {
		t.Fatalf("pro model = %q", cfg.Volc.ModelIDs["Doubao-Seedance-2.0"])
	}
	if cfg.Volc.EndpointIDs["Doubao-Seedance-2.0-fast"] != "ep-fast-test" {
		t.Fatalf("fast endpoint = %q", cfg.Volc.EndpointIDs["Doubao-Seedance-2.0-fast"])
	}
	if cfg.Volc.EndpointIDs["Doubao-Seedance-2.0"] != "ep-pro-test" {
		t.Fatalf("pro endpoint = %q", cfg.Volc.EndpointIDs["Doubao-Seedance-2.0"])
	}
	if cfg.Redis.Addr != "127.0.0.1:6379" {
		t.Fatalf("Redis.Addr = %q", cfg.Redis.Addr)
	}
	if cfg.Redis.Password != "redis-secret" {
		t.Fatalf("Redis.Password = %q", cfg.Redis.Password)
	}
	if cfg.Redis.DB != 3 {
		t.Fatalf("Redis.DB = %d", cfg.Redis.DB)
	}
	if cfg.Redis.KeyPrefix != "seedance:test:session" {
		t.Fatalf("Redis.KeyPrefix = %q", cfg.Redis.KeyPrefix)
	}
	if cfg.Redis.SessionTTLHours != 24 {
		t.Fatalf("Redis.SessionTTLHours = %d", cfg.Redis.SessionTTLHours)
	}
	if cfg.MySQL.MaxOpenConns != 80 {
		t.Fatalf("MySQL.MaxOpenConns = %d", cfg.MySQL.MaxOpenConns)
	}
	if cfg.MySQL.MaxIdleConns != 20 {
		t.Fatalf("MySQL.MaxIdleConns = %d", cfg.MySQL.MaxIdleConns)
	}
	if cfg.MySQL.ConnMaxLifetimeMinutes != 30 {
		t.Fatalf("MySQL.ConnMaxLifetimeMinutes = %d", cfg.MySQL.ConnMaxLifetimeMinutes)
	}
	if cfg.MySQL.ConnMaxIdleTimeMinutes != 10 {
		t.Fatalf("MySQL.ConnMaxIdleTimeMinutes = %d", cfg.MySQL.ConnMaxIdleTimeMinutes)
	}
	if cfg.Auth.EnableAPIKeyWhitelist {
		t.Fatal("Auth.EnableAPIKeyWhitelist = true, want false")
	}
}

func TestMySQLDSN(t *testing.T) {
	cfg := MySQLConfig{
		Host:     "127.0.0.1",
		Port:     3306,
		Database: "seedance",
		Username: "rosemary",
		Password: "secret",
	}

	got := cfg.DSN()
	want := "rosemary:secret@tcp(127.0.0.1:3306)/seedance?charset=utf8mb4&parseTime=True&loc=Local"
	if got != want {
		t.Fatalf("DSN() = %q, want %q", got, want)
	}
}

func TestMySQLConfigPoolSettings(t *testing.T) {
	cfg := MySQLConfig{
		MaxOpenConns:           80,
		MaxIdleConns:           20,
		ConnMaxLifetimeMinutes: 30,
		ConnMaxIdleTimeMinutes: 10,
	}

	if cfg.MaxOpenConns != 80 {
		t.Fatalf("MaxOpenConns = %d", cfg.MaxOpenConns)
	}
	if cfg.MaxIdleConns != 20 {
		t.Fatalf("MaxIdleConns = %d", cfg.MaxIdleConns)
	}
	if cfg.ConnMaxLifetimeMinutes != 30 {
		t.Fatalf("ConnMaxLifetimeMinutes = %d", cfg.ConnMaxLifetimeMinutes)
	}
	if cfg.ConnMaxIdleTimeMinutes != 10 {
		t.Fatalf("ConnMaxIdleTimeMinutes = %d", cfg.ConnMaxIdleTimeMinutes)
	}
}

func TestRedisConfigValidate(t *testing.T) {
	cfg := RedisConfig{
		Addr:            "127.0.0.1:6379",
		Password:        "redis-secret",
		DB:              0,
		KeyPrefix:       "seedance:session",
		SessionTTLHours: 24,
	}

	if err := cfg.Validate(); err != nil {
		t.Fatalf("Validate() error = %v", err)
	}
}

func TestRedisConfigValidateRejectsMissingAddr(t *testing.T) {
	cfg := RedisConfig{
		Password:        "redis-secret",
		KeyPrefix:       "seedance:session",
		SessionTTLHours: 24,
	}

	if err := cfg.Validate(); err == nil {
		t.Fatal("expected Validate() to fail for missing addr")
	}
}
