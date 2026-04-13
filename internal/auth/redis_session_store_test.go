package auth

import (
	"testing"
	"time"

	miniredis "github.com/alicebob/miniredis/v2"
	"github.com/redis/go-redis/v9"
)

func TestRedisSessionStoreCreateGetDelete(t *testing.T) {
	server, err := miniredis.Run()
	if err != nil {
		t.Fatalf("miniredis.Run() error = %v", err)
	}
	defer server.Close()

	now := time.Unix(1700000000, 0)
	store := NewRedisSessionStore(redis.NewClient(&redis.Options{Addr: server.Addr()}), "seedance:test:session", 24*time.Hour, func() time.Time {
		return now
	})

	session, err := store.Create("api-key-1")
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if session.Token == "" {
		t.Fatal("Token is empty")
	}
	if session.APIKeyHash != HashAPIKey("api-key-1") {
		t.Fatalf("APIKeyHash = %q", session.APIKeyHash)
	}

	got, ok, err := store.Get(session.Token)
	if err != nil {
		t.Fatalf("Get() error = %v", err)
	}
	if !ok {
		t.Fatal("Get() ok = false")
	}
	if got.APIKey != "api-key-1" {
		t.Fatalf("APIKey = %q", got.APIKey)
	}

	if ttl := server.TTL("seedance:test:session:" + session.Token); ttl != 24*time.Hour {
		t.Fatalf("TTL = %v", ttl)
	}

	if err := store.Delete(session.Token); err != nil {
		t.Fatalf("Delete() error = %v", err)
	}
	if _, ok, err := store.Get(session.Token); err != nil {
		t.Fatalf("Get() after delete error = %v", err)
	} else if ok {
		t.Fatal("expected session to be deleted")
	}
}

func TestRedisSessionStoreGetMiss(t *testing.T) {
	server, err := miniredis.Run()
	if err != nil {
		t.Fatalf("miniredis.Run() error = %v", err)
	}
	defer server.Close()

	store := NewRedisSessionStore(redis.NewClient(&redis.Options{Addr: server.Addr()}), "seedance:test:session", 24*time.Hour, time.Now)

	if _, ok, err := store.Get("missing"); err != nil {
		t.Fatalf("Get() error = %v", err)
	} else if ok {
		t.Fatal("expected missing key")
	}
}
