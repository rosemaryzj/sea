package main

import (
	"database/sql"
	"reflect"
	"testing"
	"time"

	miniredis "github.com/alicebob/miniredis/v2"
	"github.com/DATA-DOG/go-sqlmock"
	gormmysql "gorm.io/driver/mysql"
	"gorm.io/gorm"

	"seedance/internal/config"
)

func TestNewRedisSessionStoreRejectsInvalidConfig(t *testing.T) {
	_, err := newRedisSessionStore(config.RedisConfig{})
	if err == nil {
		t.Fatal("expected error for invalid redis config")
	}
}

func TestNewRedisSessionStorePingsRedis(t *testing.T) {
	server, err := miniredis.Run()
	if err != nil {
		t.Fatalf("miniredis.Run() error = %v", err)
	}
	defer server.Close()
	server.RequireAuth("redis-secret")

	store, err := newRedisSessionStore(config.RedisConfig{
		Addr:            server.Addr(),
		Password:        "redis-secret",
		DB:              0,
		KeyPrefix:       "seedance:test:session",
		SessionTTLHours: 24,
	})
	if err != nil {
		t.Fatalf("newRedisSessionStore() error = %v", err)
	}
	if store == nil {
		t.Fatal("expected store")
	}
}

func TestOpenGormDBRejectsNilDialector(t *testing.T) {
	_, _, err := openGormDB(nil, nil, config.MySQLConfig{})
	if err == nil {
		t.Fatal("expected error for nil dialector")
	}
}

func TestOpenGormDBConfiguresPoolAndPings(t *testing.T) {
	sqlDB, mock, err := sqlmock.New(sqlmock.MonitorPingsOption(true))
	if err != nil {
		t.Fatalf("sqlmock.New() error = %v", err)
	}
	defer sqlDB.Close()

	mock.ExpectPing()
	mock.ExpectPing()

	mysqlCfg := config.MySQLConfig{
		MaxOpenConns:            80,
		MaxIdleConns:            20,
		ConnMaxLifetimeMinutes: 30,
		ConnMaxIdleTimeMinutes: 10,
	}

	gdb, pool, err := openGormDB(gormmysql.New(gormmysql.Config{
		Conn:                      sqlDB,
		SkipInitializeWithVersion: true,
	}), &gorm.Config{}, mysqlCfg)
	if err != nil {
		t.Fatalf("openGormDB() error = %v", err)
	}
	if gdb == nil {
		t.Fatal("expected gorm db")
	}
	if pool == nil {
		t.Fatal("expected sql db")
	}
	if stats := pool.Stats(); stats.MaxOpenConnections != 80 {
		t.Fatalf("MaxOpenConnections = %d", stats.MaxOpenConnections)
	}
	if got := readPrivateIntField(t, pool, "maxIdleCount"); got != 20 {
		t.Fatalf("maxIdleCount = %d", got)
	}
	if got := readPrivateDurationField(t, pool, "maxLifetime"); got != 30*time.Minute {
		t.Fatalf("maxLifetime = %v", got)
	}
	if got := readPrivateDurationField(t, pool, "maxIdleTime"); got != 10*time.Minute {
		t.Fatalf("maxIdleTime = %v", got)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatalf("ExpectationsWereMet() error = %v", err)
	}
}

func TestOpenGormDBUsesConfiguredPoolValues(t *testing.T) {
	sqlDB, mock, err := sqlmock.New(sqlmock.MonitorPingsOption(true))
	if err != nil {
		t.Fatalf("sqlmock.New() error = %v", err)
	}
	defer sqlDB.Close()

	mock.ExpectPing()
	mock.ExpectPing()

	mysqlCfg := config.MySQLConfig{
		MaxOpenConns:            64,
		MaxIdleConns:            12,
		ConnMaxLifetimeMinutes: 45,
		ConnMaxIdleTimeMinutes: 7,
	}

	_, pool, err := openGormDB(gormmysql.New(gormmysql.Config{
		Conn:                      sqlDB,
		SkipInitializeWithVersion: true,
	}), &gorm.Config{}, mysqlCfg)
	if err != nil {
		t.Fatalf("openGormDB() error = %v", err)
	}

	if stats := pool.Stats(); stats.MaxOpenConnections != 64 {
		t.Fatalf("MaxOpenConnections = %d", stats.MaxOpenConnections)
	}
	if got := readPrivateIntField(t, pool, "maxIdleCount"); got != 12 {
		t.Fatalf("maxIdleCount = %d", got)
	}
	if got := readPrivateDurationField(t, pool, "maxLifetime"); got != 45*time.Minute {
		t.Fatalf("maxLifetime = %v", got)
	}
	if got := readPrivateDurationField(t, pool, "maxIdleTime"); got != 7*time.Minute {
		t.Fatalf("maxIdleTime = %v", got)
	}
	if err := mock.ExpectationsWereMet(); err != nil {
		t.Fatalf("ExpectationsWereMet() error = %v", err)
	}
}

func readPrivateIntField(t *testing.T, db *sql.DB, name string) int {
	t.Helper()
	field := reflect.ValueOf(db).Elem().FieldByName(name)
	if !field.IsValid() {
		t.Fatalf("field %q not found", name)
	}
	return int(field.Int())
}

func readPrivateDurationField(t *testing.T, db *sql.DB, name string) time.Duration {
	t.Helper()
	field := reflect.ValueOf(db).Elem().FieldByName(name)
	if !field.IsValid() {
		t.Fatalf("field %q not found", name)
	}
	return time.Duration(field.Int())
}
