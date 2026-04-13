package auth

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"sync"
	"time"

	"github.com/google/uuid"
)

type Store interface {
	Create(apiKey string) (Session, error)
	Get(token string) (Session, bool, error)
	Delete(token string) error
}

type Session struct {
	Token        string
	APIKey       string
	APIKeyHash   string
	CreatedAt    time.Time
	LastAccessAt time.Time
}

type SessionStore struct {
	mu    sync.RWMutex
	items map[string]Session
	nowFn func() time.Time
}

func NewMemoryStore(nowFn func() time.Time) *SessionStore {
	if nowFn == nil {
		nowFn = time.Now
	}
	return &SessionStore{
		items: make(map[string]Session),
		nowFn: nowFn,
	}
}

func (s *SessionStore) Create(apiKey string) (Session, error) {
	now := s.nowFn()
	session := Session{
		Token:        uuid.NewString(),
		APIKey:       apiKey,
		APIKeyHash:   HashAPIKey(apiKey),
		CreatedAt:    now,
		LastAccessAt: now,
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	s.items[session.Token] = session
	return session, nil
}

func (s *SessionStore) Get(token string) (Session, bool, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	session, ok := s.items[token]
	if !ok {
		return Session{}, false, nil
	}
	if session.APIKeyHash == "" && session.APIKey != "" {
		session.APIKeyHash = HashAPIKey(session.APIKey)
	}
	session.LastAccessAt = s.nowFn()
	s.items[token] = session
	return session, true, nil
}

func (s *SessionStore) Delete(token string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.items, token)
	return nil
}

type sessionContextKey struct{}

func WithSession(ctx context.Context, session Session) context.Context {
	return context.WithValue(ctx, sessionContextKey{}, session)
}

func SessionFromContext(ctx context.Context) (Session, bool) {
	session, ok := ctx.Value(sessionContextKey{}).(Session)
	return session, ok
}

func HashAPIKey(apiKey string) string {
	sum := sha256.Sum256([]byte(apiKey))
	return hex.EncodeToString(sum[:])
}
