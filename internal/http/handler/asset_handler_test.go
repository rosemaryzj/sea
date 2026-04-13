package handler

import (
	"bytes"
	"context"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"seedance/internal/model"
	"seedance/internal/service"
)

type fakeAssetService struct{}

func (fakeAssetService) Upload(ctx context.Context, in service.UploadInput, body io.Reader) (*model.Asset, error) {
	return &model.Asset{
		AssetID:     "asset-1",
		Kind:        "image",
		ObjectKey:   "seedance/assets/reference/2026/04/09/1.png",
		URL:         "https://example.com/ref.png",
		PreviewURL:  "https://example.com/ref.png",
		Filename:    in.Filename,
		ContentType: in.ContentType,
		Size:        in.Size,
		Usage:       in.Usage,
	}, nil
}

func TestAssetHandler_Upload(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/api/v1/assets", NewAssetHandler(fakeAssetService{}).Upload)

	body := &bytes.Buffer{}
	writer := multipart.NewWriter(body)
	part, _ := writer.CreateFormFile("file", "ref.png")
	part.Write([]byte("png"))
	writer.WriteField("usage", "reference")
	writer.Close()

	req := httptest.NewRequest(http.MethodPost, "/api/v1/assets", body)
	req.Header.Set("Content-Type", writer.FormDataContentType())
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
}
