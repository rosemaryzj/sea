package handler

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
)

type fakeSessionStore struct {
	session   auth.Session
	deleted   string
	createErr error
	deleteErr error
}

type fakeAPIKeyValidator struct {
	err error
	key string
}

type fakeAPIKeyWhitelistChecker struct {
	allowed bool
	err     error
	key     string
}

func (s *fakeSessionStore) Create(apiKey string) (auth.Session, error) {
	if s.createErr != nil {
		return auth.Session{}, s.createErr
	}
	s.session = auth.Session{
		Token:        "token-1",
		APIKey:       apiKey,
		CreatedAt:    time.Unix(1, 0),
		LastAccessAt: time.Unix(1, 0),
	}
	return s.session, nil
}

func (s *fakeSessionStore) Get(token string) (auth.Session, bool, error) {
	if token == s.session.Token {
		return s.session, true, nil
	}
	return auth.Session{}, false, nil
}

func (s *fakeSessionStore) Delete(token string) error {
	if s.deleteErr != nil {
		return s.deleteErr
	}
	s.deleted = token
	return nil
}

func (v *fakeAPIKeyValidator) ValidateAPIKey(_ context.Context, apiKey string) error {
	v.key = apiKey
	return v.err
}

func (c *fakeAPIKeyWhitelistChecker) IsAllowed(_ context.Context, apiKey string) (bool, error) {
	c.key = apiKey
	if c.err != nil {
		return false, c.err
	}
	return c.allowed, nil
}

func TestAuthHandler_Login(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := &fakeSessionStore{}
	validator := &fakeAPIKeyValidator{}
	router := gin.New()
	router.POST("/api/v1/auth/login", NewAuthHandler(store, validator).Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	var body struct {
		Code int `json:"code"`
		Data struct {
			Authenticated bool `json:"authenticated"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if body.Code != 0 {
		t.Fatalf("Code = %d", body.Code)
	}
	if !body.Data.Authenticated {
		t.Fatal("Authenticated = false")
	}
	if validator.key != "1f40b89e-0923-45ba-b791-41879889e80f" {
		t.Fatalf("validator key = %q", validator.key)
	}
	if strings.Contains(resp.Body.String(), "session_token") {
		t.Fatalf("login response leaked session_token: %s", resp.Body.String())
	}

	cookies := resp.Result().Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected session cookie to be set")
	}
	if cookies[0].Name != sessionCookieName {
		t.Fatalf("cookie name = %q", cookies[0].Name)
	}
	if !cookies[0].HttpOnly {
		t.Fatal("expected session cookie to be HttpOnly")
	}
	if cookies[0].SameSite != http.SameSiteStrictMode {
		t.Fatalf("cookie SameSite = %v", cookies[0].SameSite)
	}
	if cookies[0].Value != "token-1" {
		t.Fatalf("cookie value = %q", cookies[0].Value)
	}
}

func TestAuthHandler_LoginRejectsEmptyAPIKey(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/auth/login", NewAuthHandler(&fakeSessionStore{}, &fakeAPIKeyValidator{}).Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"   "}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusBadRequest {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthHandler_LoginRejectsMalformedAPIKey(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/auth/login", NewAuthHandler(&fakeSessionStore{}, &fakeAPIKeyValidator{}).Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusBadRequest {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthHandler_LoginRejectsProviderInvalidAPIKey(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/auth/login", NewAuthHandler(&fakeSessionStore{}, &fakeAPIKeyValidator{err: context.DeadlineExceeded}).Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthHandler_LoginReturnsServiceUnavailableWhenStoreCreateFails(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/auth/login", NewAuthHandler(&fakeSessionStore{createErr: errors.New("redis unavailable")}, &fakeAPIKeyValidator{}).Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthHandler_LoginAllowsWhitelistedAPIKey(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := &fakeSessionStore{}
	validator := &fakeAPIKeyValidator{}
	whitelist := &fakeAPIKeyWhitelistChecker{allowed: true}
	authHandler := NewAuthHandler(store, validator)
	authHandler.SetAPIKeyWhitelist(true, whitelist)

	router := gin.New()
	router.POST("/api/v1/auth/login", authHandler.Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if whitelist.key != "1f40b89e-0923-45ba-b791-41879889e80f" {
		t.Fatalf("whitelist key = %q", whitelist.key)
	}
	if validator.key != "1f40b89e-0923-45ba-b791-41879889e80f" {
		t.Fatalf("validator key = %q", validator.key)
	}
	if store.session.APIKey != "1f40b89e-0923-45ba-b791-41879889e80f" {
		t.Fatalf("stored API key = %q", store.session.APIKey)
	}
}

func TestAuthHandler_LoginRejectsAPIKeyOutsideWhitelist(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := &fakeSessionStore{}
	validator := &fakeAPIKeyValidator{}
	whitelist := &fakeAPIKeyWhitelistChecker{allowed: false}
	authHandler := NewAuthHandler(store, validator)
	authHandler.SetAPIKeyWhitelist(true, whitelist)

	router := gin.New()
	router.POST("/api/v1/auth/login", authHandler.Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusForbidden {
		t.Fatalf("status = %d", resp.Code)
	}
	if validator.key != "" {
		t.Fatalf("validator should not run, got key = %q", validator.key)
	}
	if store.session.Token != "" {
		t.Fatalf("session should not be created, got token = %q", store.session.Token)
	}
}

func TestAuthHandler_LoginReturnsServiceUnavailableWhenWhitelistFails(t *testing.T) {
	gin.SetMode(gin.TestMode)
	authHandler := NewAuthHandler(&fakeSessionStore{}, &fakeAPIKeyValidator{})
	authHandler.SetAPIKeyWhitelist(true, &fakeAPIKeyWhitelistChecker{err: errors.New("db unavailable")})

	router := gin.New()
	router.POST("/api/v1/auth/login", authHandler.Login)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthHandler_Logout(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := &fakeSessionStore{
		session: auth.Session{Token: "token-1", APIKey: "ak-test"},
	}
	router := gin.New()
	router.POST("/api/v1/auth/logout", func(c *gin.Context) {
		ctx := auth.WithSession(c.Request.Context(), store.session)
		c.Request = c.Request.WithContext(ctx)
		NewAuthHandler(store, &fakeAPIKeyValidator{}).Logout(c)
	})

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if store.deleted != "token-1" {
		t.Fatalf("deleted token = %q", store.deleted)
	}

	cookies := resp.Result().Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected session cookie to be cleared")
	}
	if cookies[0].Name != sessionCookieName {
		t.Fatalf("cookie name = %q", cookies[0].Name)
	}
	if cookies[0].Value != "" {
		t.Fatalf("cleared cookie value = %q", cookies[0].Value)
	}
	if cookies[0].MaxAge != -1 {
		t.Fatalf("cleared cookie MaxAge = %d", cookies[0].MaxAge)
	}
}

func TestAuthHandler_LogoutReturnsServiceUnavailableWhenStoreDeleteFails(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := &fakeSessionStore{
		session:   auth.Session{Token: "token-1", APIKey: "ak-test"},
		deleteErr: errors.New("redis unavailable"),
	}
	router := gin.New()
	router.POST("/api/v1/auth/logout", func(c *gin.Context) {
		ctx := auth.WithSession(c.Request.Context(), store.session)
		c.Request = c.Request.WithContext(ctx)
		NewAuthHandler(store, &fakeAPIKeyValidator{}).Logout(c)
	})

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/logout", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthHandler_Session(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := &fakeSessionStore{
		session: auth.Session{Token: "token-1", APIKey: "ak-test"},
	}
	router := gin.New()
	router.GET("/api/v1/auth/session", func(c *gin.Context) {
		ctx := auth.WithSession(c.Request.Context(), store.session)
		c.Request = c.Request.WithContext(ctx)
		NewAuthHandler(store, &fakeAPIKeyValidator{}).Session(c)
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	var body struct {
		Code int `json:"code"`
		Data struct {
			Authenticated bool `json:"authenticated"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if body.Code != 0 {
		t.Fatalf("Code = %d", body.Code)
	}
	if !body.Data.Authenticated {
		t.Fatal("Authenticated = false")
	}
	if strings.Contains(resp.Body.String(), "api_key") {
		t.Fatalf("session response leaked api_key: %s", resp.Body.String())
	}
}

var _ context.Context
