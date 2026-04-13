package auth

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/redis/go-redis/v9"
)

type RedisSessionStore struct {
	client    redis.UniversalClient
	keyPrefix string
	ttl       time.Duration
	nowFn     func() time.Time
}

func NewRedisSessionStore(client redis.UniversalClient, keyPrefix string, ttl time.Duration, nowFn func() time.Time) *RedisSessionStore {
	if nowFn == nil {
		nowFn = time.Now
	}
	return &RedisSessionStore{
		client:    client,
		keyPrefix: strings.TrimRight(keyPrefix, ":"),
		ttl:       ttl,
		nowFn:     nowFn,
	}
}

func (s *RedisSessionStore) Create(apiKey string) (Session, error) {
	now := s.nowFn()
	session := Session{
		Token:        uuid.NewString(),
		APIKey:       apiKey,
		APIKeyHash:   HashAPIKey(apiKey),
		CreatedAt:    now,
		LastAccessAt: now,
	}
	payload, err := json.Marshal(session)
	if err != nil {
		return Session{}, fmt.Errorf("marshal session: %w", err)
	}
	if err := s.client.Set(context.Background(), s.sessionKey(session.Token), payload, s.ttl).Err(); err != nil {
		return Session{}, fmt.Errorf("store session: %w", err)
	}
	return session, nil
}

func (s *RedisSessionStore) Get(token string) (Session, bool, error) {
	payload, err := s.client.Get(context.Background(), s.sessionKey(token)).Bytes()
	if err == redis.Nil {
		return Session{}, false, nil
	}
	if err != nil {
		return Session{}, false, fmt.Errorf("load session: %w", err)
	}

	var session Session
	if err := json.Unmarshal(payload, &session); err != nil {
		return Session{}, false, fmt.Errorf("unmarshal session: %w", err)
	}
	if session.APIKeyHash == "" && session.APIKey != "" {
		session.APIKeyHash = HashAPIKey(session.APIKey)
	}
	session.LastAccessAt = s.nowFn()
	refreshedPayload, err := json.Marshal(session)
	if err != nil {
		return Session{}, false, fmt.Errorf("marshal refreshed session: %w", err)
	}
	if err := s.client.Set(context.Background(), s.sessionKey(token), refreshedPayload, s.ttl).Err(); err != nil {
		return Session{}, false, fmt.Errorf("refresh session: %w", err)
	}
	return session, true, nil
}

func (s *RedisSessionStore) Delete(token string) error {
	if err := s.client.Del(context.Background(), s.sessionKey(token)).Err(); err != nil {
		return fmt.Errorf("delete session: %w", err)
	}
	return nil
}

func (s *RedisSessionStore) sessionKey(token string) string {
	return s.keyPrefix + ":" + token
}
