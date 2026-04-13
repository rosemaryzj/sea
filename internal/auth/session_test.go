package auth

import (
	"context"
	"testing"
	"time"
)

func TestSessionStore_CreateGetDelete(t *testing.T) {
	store := NewMemoryStore(func() time.Time { return time.Unix(1, 0) })

	session, err := store.Create("api-key-1")
	if err != nil {
		t.Fatalf("Create() error = %v", err)
	}
	if session.Token == "" {
		t.Fatal("Token is empty")
	}
	if session.APIKey != "api-key-1" {
		t.Fatalf("APIKey = %q", session.APIKey)
	}
	if session.APIKeyHash == "" {
		t.Fatal("APIKeyHash is empty")
	}

	got, ok, err := store.Get(session.Token)
	if err != nil {
		t.Fatalf("Get() error = %v", err)
	}
	if !ok {
		t.Fatal("Get() ok = false")
	}
	if got.APIKey != "api-key-1" {
		t.Fatalf("Get().APIKey = %q", got.APIKey)
	}
	if got.APIKeyHash != session.APIKeyHash {
		t.Fatalf("Get().APIKeyHash = %q, want %q", got.APIKeyHash, session.APIKeyHash)
	}
	if got.LastAccessAt != time.Unix(1, 0) {
		t.Fatalf("LastAccessAt = %v", got.LastAccessAt)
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

func TestSessionContextRoundTrip(t *testing.T) {
	session := Session{Token: "token-1", APIKey: "api-key-1", APIKeyHash: HashAPIKey("api-key-1")}
	ctx := WithSession(context.Background(), session)

	got, ok := SessionFromContext(ctx)
	if !ok {
		t.Fatal("SessionFromContext() ok = false")
	}
	if got.Token != session.Token {
		t.Fatalf("Token = %q", got.Token)
	}
	if got.APIKeyHash != session.APIKeyHash {
		t.Fatalf("APIKeyHash = %q, want %q", got.APIKeyHash, session.APIKeyHash)
	}
}
