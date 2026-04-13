package handler

import (
	"net/http"

	"github.com/gin-gonic/gin"

	"seedance/internal/model"
	"seedance/internal/service"
)

type ModelCapabilityHandler struct {
	service service.ModelCapabilityLister
}

func NewModelCapabilityHandler(service service.ModelCapabilityLister) *ModelCapabilityHandler {
	return &ModelCapabilityHandler{service: service}
}

func (h *ModelCapabilityHandler) List(c *gin.Context) {
	c.JSON(http.StatusOK, model.Response{
		Code:      0,
		Message:   "ok",
		Data:      h.service.List(c.Request.Context()),
		RequestID: c.GetString("request_id"),
	})
}
