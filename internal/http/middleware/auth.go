package middleware

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
	"seedance/internal/model"
)

const sessionCookieName = "seedance_session"

type SessionGetter interface {
	Get(token string) (auth.Session, bool, error)
}

func RequireSession(store SessionGetter) gin.HandlerFunc {
	return func(c *gin.Context) {
		token, err := c.Cookie(sessionCookieName)
		if err != nil || token == "" {
			c.AbortWithStatusJSON(http.StatusUnauthorized, model.Response{Code: 401, Message: "invalid session", RequestID: c.GetString("request_id")})
			return
		}

		session, ok, err := store.Get(token)
		if err != nil {
			c.AbortWithStatusJSON(http.StatusServiceUnavailable, model.Response{Code: 503, Message: "session store unavailable", RequestID: c.GetString("request_id")})
			return
		}
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, model.Response{Code: 401, Message: "invalid session", RequestID: c.GetString("request_id")})
			return
		}

		c.Request = c.Request.WithContext(auth.WithSession(c.Request.Context(), session))
		c.Next()
	}
}
