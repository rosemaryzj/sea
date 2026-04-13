package handler

import (
	"context"
	"io"
	"net/http"

	"github.com/gin-gonic/gin"

	"seedance/internal/model"
	"seedance/internal/service"
)

type AssetUploadService interface {
	Upload(ctx context.Context, in service.UploadInput, body io.Reader) (*model.Asset, error)
}

type AssetHandler struct {
	service AssetUploadService
}

func NewAssetHandler(service AssetUploadService) *AssetHandler {
	return &AssetHandler{service: service}
}

func (h *AssetHandler) Upload(c *gin.Context) {
	fileHeader, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	file, err := fileHeader.Open()
	if err != nil {
		c.JSON(http.StatusBadRequest, model.Response{Code: 400, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}
	defer file.Close()

	asset, err := h.service.Upload(c.Request.Context(), service.UploadInput{
		Usage:       c.PostForm("usage"),
		Filename:    fileHeader.Filename,
		ContentType: fileHeader.Header.Get("Content-Type"),
		Size:        fileHeader.Size,
	}, file)
	if err != nil {
		c.JSON(http.StatusInternalServerError, model.Response{Code: 500, Message: err.Error(), RequestID: c.GetString("request_id")})
		return
	}

	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: asset, RequestID: c.GetString("request_id")})
}
