package router

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
	"seedance/internal/http/handler"
	"seedance/internal/model"
	"seedance/internal/service"
)

type fakeAPIKeyValidator struct{}

func (fakeAPIKeyValidator) ValidateAPIKey(ctx context.Context, apiKey string) error {
	return nil
}

func TestNewRouter(t *testing.T) {
	r := New(Dependencies{})
	if r == nil {
		t.Fatal("router is nil")
	}
}

func TestNewRouter_ProtectsTaskRoutes(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := auth.NewMemoryStore(func() time.Time { return time.Unix(1, 0) })
	r := New(Dependencies{
		AuthHandler:      handler.NewAuthHandler(store, fakeAPIKeyValidator{}),
		VideoTaskHandler: handler.NewVideoTaskHandler(fakeVideoTaskService{}),
		SessionStore:     store,
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks", nil)
	resp := httptest.NewRecorder()

	r.ServeHTTP(resp, req)
	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestNewRouter_ProtectsTaskStreamRoute(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := auth.NewMemoryStore(func() time.Time { return time.Unix(1, 0) })
	r := New(Dependencies{
		AuthHandler:      handler.NewAuthHandler(store, fakeAPIKeyValidator{}),
		VideoTaskHandler: handler.NewVideoTaskHandler(fakeVideoTaskService{}),
		SessionStore:     store,
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/video-tasks/stream", nil)
	resp := httptest.NewRecorder()

	r.ServeHTTP(resp, req)
	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestNewRouter_RegistersCapabilitiesRouteWithoutSession(t *testing.T) {
	gin.SetMode(gin.TestMode)
	r := New(Dependencies{
		ModelCapabilityHandler: handler.NewModelCapabilityHandler(service.NewModelCapabilityService()),
	})

	req := httptest.NewRequest(http.MethodGet, "/api/v1/models/capabilities", nil)
	resp := httptest.NewRecorder()

	r.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestNewRouter_LoginRoute(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := auth.NewMemoryStore(func() time.Time { return time.Unix(1, 0) })
	r := New(Dependencies{
		AuthHandler:  handler.NewAuthHandler(store, fakeAPIKeyValidator{}),
		SessionStore: store,
	})

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	req.Header.Set("Content-Type", "application/json")
	resp := httptest.NewRecorder()

	r.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestNewRouter_SessionRouteRequiresCookieSession(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := auth.NewMemoryStore(func() time.Time { return time.Unix(1, 0) })
	r := New(Dependencies{
		AuthHandler:  handler.NewAuthHandler(store, fakeAPIKeyValidator{}),
		SessionStore: store,
	})

	unauthReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	unauthResp := httptest.NewRecorder()
	r.ServeHTTP(unauthResp, unauthReq)
	if unauthResp.Code != http.StatusUnauthorized {
		t.Fatalf("unauth status = %d", unauthResp.Code)
	}

	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	loginReq.Header.Set("Content-Type", "application/json")
	loginResp := httptest.NewRecorder()
	r.ServeHTTP(loginResp, loginReq)
	if loginResp.Code != http.StatusOK {
		t.Fatalf("login status = %d", loginResp.Code)
	}
	cookies := loginResp.Result().Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected login to set session cookie")
	}

	sessionReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/session", nil)
	sessionReq.AddCookie(cookies[0])
	sessionResp := httptest.NewRecorder()
	r.ServeHTTP(sessionResp, sessionReq)
	if sessionResp.Code != http.StatusOK {
		t.Fatalf("session status = %d", sessionResp.Code)
	}
}

type fakeVideoTaskService struct{}

func (fakeVideoTaskService) Preflight(ctx context.Context, in service.CreateVideoTaskInput) error {
	return nil
}

func (fakeVideoTaskService) Create(ctx context.Context, in service.CreateVideoTaskInput) (*model.VideoTask, error) {
	return &model.VideoTask{ID: "task-1", ProviderTaskID: "provider-1", Status: "submitted", Model: in.Model, ExecutedModel: in.Model}, nil
}

func (fakeVideoTaskService) GetByID(ctx context.Context, id string) (*model.VideoTask, error) {
	return &model.VideoTask{ID: id, Status: "succeeded"}, nil
}

func (fakeVideoTaskService) List(ctx context.Context, page, pageSize int, status, modelValue string, favoriteOnly bool, timeRange string) ([]model.VideoTask, error) {
	return []model.VideoTask{{ID: "task-1", Status: "submitted"}}, nil
}

func (fakeVideoTaskService) PersistResult(ctx context.Context, id string) (*model.VideoTask, error) {
	return &model.VideoTask{ID: id, Status: "succeeded"}, nil
}

func (fakeVideoTaskService) Delete(ctx context.Context, id string) error {
	return nil
}

func (fakeVideoTaskService) Stream(ctx context.Context, emit func(event string, task *model.VideoTask) error, emitHeartbeat func(time.Time) error) error {
	return emitHeartbeat(time.Unix(1, 0))
}

func TestNewRouter_RegistersPersistAndDeleteRoutes(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := auth.NewMemoryStore(func() time.Time { return time.Unix(1, 0) })
	r := New(Dependencies{
		AuthHandler:      handler.NewAuthHandler(store, fakeAPIKeyValidator{}),
		VideoTaskHandler: handler.NewVideoTaskHandler(fakeVideoTaskService{}),
		SessionStore:     store,
	})

	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	loginReq.Header.Set("Content-Type", "application/json")
	loginResp := httptest.NewRecorder()
	r.ServeHTTP(loginResp, loginReq)
	cookies := loginResp.Result().Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected login to set session cookie")
	}

	persistReq := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/task-1/persist", nil)
	persistReq.AddCookie(cookies[0])
	persistResp := httptest.NewRecorder()
	r.ServeHTTP(persistResp, persistReq)
	if persistResp.Code != http.StatusOK {
		t.Fatalf("persist status = %d", persistResp.Code)
	}

	deleteReq := httptest.NewRequest(http.MethodDelete, "/api/v1/video-tasks/task-1", nil)
	deleteReq.AddCookie(cookies[0])
	deleteResp := httptest.NewRecorder()
	r.ServeHTTP(deleteResp, deleteReq)
	if deleteResp.Code != http.StatusOK {
		t.Fatalf("delete status = %d", deleteResp.Code)
	}
}

func TestNewRouter_RegistersPreflightRoute(t *testing.T) {
	gin.SetMode(gin.TestMode)
	store := auth.NewMemoryStore(func() time.Time { return time.Unix(1, 0) })
	r := New(Dependencies{
		AuthHandler:      handler.NewAuthHandler(store, fakeAPIKeyValidator{}),
		VideoTaskHandler: handler.NewVideoTaskHandler(fakeVideoTaskService{}),
		SessionStore:     store,
	})

	loginReq := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", strings.NewReader(`{"api_key":"1f40b89e-0923-45ba-b791-41879889e80f"}`))
	loginReq.Header.Set("Content-Type", "application/json")
	loginResp := httptest.NewRecorder()
	r.ServeHTTP(loginResp, loginReq)
	cookies := loginResp.Result().Cookies()
	if len(cookies) == 0 {
		t.Fatal("expected login to set session cookie")
	}

	preflightReq := httptest.NewRequest(http.MethodPost, "/api/v1/video-tasks/preflight", strings.NewReader(`{"model":"Doubao-Seedance-2.0","prompt":"hello"}`))
	preflightReq.Header.Set("Content-Type", "application/json")
	preflightReq.AddCookie(cookies[0])
	preflightResp := httptest.NewRecorder()
	r.ServeHTTP(preflightResp, preflightReq)
	if preflightResp.Code != http.StatusOK {
		t.Fatalf("preflight status = %d", preflightResp.Code)
	}
}
