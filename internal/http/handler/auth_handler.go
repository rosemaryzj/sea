package handler

import (
	"context"
	"net/http"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
	"seedance/internal/model"
)

const sessionCookieName = "seedance_session"

var apiKeyPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

type SessionManager interface {
	Create(apiKey string) (auth.Session, error)
	Delete(token string) error
}

type APIKeyValidator interface {
	ValidateAPIKey(ctx context.Context, apiKey string) error
}

type APIKeyWhitelistChecker interface {
	IsAllowed(ctx context.Context, apiKey string) (bool, error)
}

type AuthHandler struct {
	store                  SessionManager
	validator              APIKeyValidator
	apiKeyWhitelistEnabled bool
	apiKeyWhitelistChecker APIKeyWhitelistChecker
}

type loginRequest struct {
	APIKey string `json:"api_key"`
}

func NewAuthHandler(store SessionManager, validator APIKeyValidator) *AuthHandler {
	return &AuthHandler{store: store, validator: validator}
}

func (h *AuthHandler) SetAPIKeyWhitelist(enabled bool, checker APIKeyWhitelistChecker) {
	h.apiKeyWhitelistEnabled = enabled
	h.apiKeyWhitelistChecker = checker
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req loginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}
	if strings.TrimSpace(req.APIKey) == "" {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: "api_key is required", RequestID: c.GetString("request_id")})
		return
	}
	if !apiKeyPattern.MatchString(strings.TrimSpace(req.APIKey)) {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: "api_key format is invalid", RequestID: c.GetString("request_id")})
		return
	}
	apiKey := strings.TrimSpace(req.APIKey)
	if h.apiKeyWhitelistEnabled {
		if h.apiKeyWhitelistChecker == nil {
			c.JSON(http.StatusServiceUnavailable, model.Response{Code: 503, Message: "api_key whitelist is unavailable", RequestID: c.GetString("request_id")})
			return
		}
		allowed, err := h.apiKeyWhitelistChecker.IsAllowed(c.Request.Context(), apiKey)
		if err != nil {
			c.JSON(http.StatusServiceUnavailable, model.Response{Code: 503, Message: "api_key whitelist is unavailable", RequestID: c.GetString("request_id")})
			return
		}
		if !allowed {
			c.JSON(http.StatusForbidden, model.Response{Code: 403, Message: "api_key is not allowed", RequestID: c.GetString("request_id")})
			return
		}
	}
	if h.validator != nil {
		if err := h.validator.ValidateAPIKey(c.Request.Context(), apiKey); err != nil {
			c.JSON(http.StatusUnauthorized, model.Response{Code: 401, Message: "api_key validation failed", RequestID: c.GetString("request_id")})
			return
		}
	}

	session, err := h.store.Create(apiKey)
	if err != nil {
		c.JSON(http.StatusServiceUnavailable, model.Response{Code: 503, Message: "session store unavailable", RequestID: c.GetString("request_id")})
		return
	}
	setSessionCookie(c, session.Token, 0)
	c.JSON(http.StatusOK, model.Response{
		Code:    0,
		Message: "ok",
		Data: gin.H{
			"authenticated": true,
			"expires_in":    0,
		},
		RequestID: c.GetString("request_id"),
	})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	session, ok := auth.SessionFromContext(c.Request.Context())
	if ok {
		if err := h.store.Delete(session.Token); err != nil {
			c.JSON(http.StatusServiceUnavailable, model.Response{Code: 503, Message: "session store unavailable", RequestID: c.GetString("request_id")})
			return
		}
	}
	setSessionCookie(c, "", -1)

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", RequestID: c.GetString("request_id")})
}

func (h *AuthHandler) Session(c *gin.Context) {
	_, ok := auth.SessionFromContext(c.Request.Context())
	if !ok {
		c.JSON(http.StatusUnauthorized, model.Response{Code: 401, Message: "invalid session", RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{
		Code:    0,
		Message: "ok",
		Data: gin.H{
			"authenticated": true,
		},
		RequestID: c.GetString("request_id"),
	})
}

func setSessionCookie(c *gin.Context, value string, maxAge int) {
	c.SetSameSite(http.SameSiteStrictMode)
	c.SetCookie(sessionCookieName, value, maxAge, "/", "", requestIsHTTPS(c), true)
}

func requestIsHTTPS(c *gin.Context) bool {
	if c.Request != nil && c.Request.TLS != nil {
		return true
	}
	return strings.EqualFold(strings.TrimSpace(c.GetHeader("X-Forwarded-Proto")), "https")
}
