package router

import (
	"github.com/gin-gonic/gin"

	"seedance/internal/auth"
	"seedance/internal/http/handler"
	"seedance/internal/http/middleware"
)

type Dependencies struct {
	AssetHandler           *handler.AssetHandler
	VideoTaskHandler       *handler.VideoTaskHandler
	AuthHandler            *handler.AuthHandler
	ModelCapabilityHandler *handler.ModelCapabilityHandler
	BillingHandler         *handler.BillingHandler
	SessionStore           auth.Store
}

func New(deps Dependencies) *gin.Engine {
	r := gin.New()
	v1 := r.Group("/api/v1")
	{
		if deps.ModelCapabilityHandler != nil {
			v1.GET("/models/capabilities", deps.ModelCapabilityHandler.List)
		}
		if deps.AuthHandler != nil {
			v1.POST("/auth/login", deps.AuthHandler.Login)
		}

		protected := v1.Group("")
		if deps.SessionStore != nil {
			protected.Use(middleware.RequireSession(deps.SessionStore))
		}

		if deps.AuthHandler != nil {
			protected.POST("/auth/logout", deps.AuthHandler.Logout)
			protected.GET("/auth/session", deps.AuthHandler.Session)
		}
		if deps.AssetHandler != nil {
			protected.POST("/assets", deps.AssetHandler.Upload)
		}
		if deps.BillingHandler != nil {
			protected.GET("/billing/accounts", deps.BillingHandler.ListAccounts)
			protected.GET("/billing/bills", deps.BillingHandler.ListBills)
			protected.GET("/billing/bills/:billID/details", deps.BillingHandler.ListBillDetails)
		}
		if deps.VideoTaskHandler != nil {
			protected.POST("/video-tasks/preflight", deps.VideoTaskHandler.Preflight)
			protected.POST("/video-tasks", deps.VideoTaskHandler.Create)
			protected.POST("/video-tasks/edit", deps.VideoTaskHandler.CreateEdit)
			protected.POST("/video-tasks/extend", deps.VideoTaskHandler.CreateExtend)
			protected.GET("/video-tasks/stream", deps.VideoTaskHandler.Stream)
			protected.GET("/video-tasks/:id", deps.VideoTaskHandler.Get)
			protected.GET("/video-tasks", deps.VideoTaskHandler.List)
			protected.POST("/video-tasks/:id/persist", deps.VideoTaskHandler.Persist)
			protected.DELETE("/video-tasks/:id", deps.VideoTaskHandler.Delete)
		}
	}
	return r
}
