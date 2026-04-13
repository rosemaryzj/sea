package middleware

import (
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
)

type fakeSessionGetter struct {
	session auth.Session
	ok      bool
	err     error
}

func (g fakeSessionGetter) Get(token string) (auth.Session, bool, error) {
	if g.err != nil {
		return auth.Session{}, false, g.err
	}
	if g.ok && token == g.session.Token {
		return g.session, true, nil
	}
	return auth.Session{}, false, nil
}

func TestAuthMiddlewareRejectsMissingToken(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/protected", RequireSession(fakeSessionGetter{}), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthMiddlewareSetsSessionOnContext(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/protected", RequireSession(fakeSessionGetter{
		session: auth.Session{Token: "token-1", APIKey: "ak-test"},
		ok:      true,
	}), func(c *gin.Context) {
		session, ok := auth.SessionFromContext(c.Request.Context())
		if !ok {
			t.Fatal("SessionFromContext() ok = false")
		}
		if session.APIKey != "ak-test" {
			t.Fatalf("APIKey = %q", session.APIKey)
		}
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.AddCookie(&http.Cookie{Name: sessionCookieName, Value: "token-1"})
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
}

func TestAuthMiddlewareReturnsServiceUnavailableWhenStoreFails(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/protected", RequireSession(fakeSessionGetter{err: errors.New("redis unavailable")}), func(c *gin.Context) {
		c.Status(http.StatusOK)
	})

	req := httptest.NewRequest(http.MethodGet, "/protected", nil)
	req.AddCookie(&http.Cookie{Name: sessionCookieName, Value: "token-1"})
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusServiceUnavailable {
		t.Fatalf("status = %d", resp.Code)
	}
}
