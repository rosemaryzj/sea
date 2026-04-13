package handler

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"seedance/internal/service"
)

func TestModelCapabilityHandler_List(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.GET("/api/v1/models/capabilities", NewModelCapabilityHandler(service.NewModelCapabilityService()).List)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/models/capabilities", nil)
	resp := httptest.NewRecorder()

	router.ServeHTTP(resp, req)
	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}

	var body struct {
		Code int `json:"code"`
		Data struct {
			Models []struct {
				Value string `json:"value"`
				Modes map[string]struct {
					MaxCount                   int            `json:"max_count"`
					AssetLimits                map[string]int `json:"asset_limits"`
					SupportedDurations         []int64        `json:"supported_durations"`
					SupportsWatermark          bool           `json:"supports_watermark"`
					SupportsCameraFixed        bool           `json:"supports_camera_fixed"`
					SupportsExecutionTimeout   bool           `json:"supports_execution_timeout"`
					DefaultExecutionTimeout    int64          `json:"default_execution_timeout"`
					SupportedExecutionTimeouts []int64        `json:"supported_execution_timeouts"`
					SupportsWebSearch          bool           `json:"supports_web_search"`
				} `json:"modes"`
			} `json:"models"`
		} `json:"data"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if body.Code != 0 {
		t.Fatalf("Code = %d", body.Code)
	}
	if len(body.Data.Models) == 0 {
		t.Fatalf("models len = %d", len(body.Data.Models))
	}
	if body.Data.Models[0].Value != "Doubao-Seedance-2.0" {
		t.Fatalf("value = %q", body.Data.Models[0].Value)
	}
	if _, ok := body.Data.Models[0].Modes["reference"]; !ok {
		t.Fatal("reference mode missing")
	}
	if body.Data.Models[0].Modes["frame"].MaxCount != 8 {
		t.Fatalf("frame max_count = %d", body.Data.Models[0].Modes["frame"].MaxCount)
	}
	if body.Data.Models[0].Modes["reference"].MaxCount != 8 {
		t.Fatalf("reference max_count = %d", body.Data.Models[0].Modes["reference"].MaxCount)
	}
	if body.Data.Models[0].Modes["reference"].AssetLimits["image"] != 9 {
		t.Fatalf("reference image limit = %d", body.Data.Models[0].Modes["reference"].AssetLimits["image"])
	}
	if len(body.Data.Models[0].Modes["reference"].SupportedDurations) != 12 {
		t.Fatalf("reference supported durations len = %d", len(body.Data.Models[0].Modes["reference"].SupportedDurations))
	}
	if !body.Data.Models[0].Modes["reference"].SupportsExecutionTimeout {
		t.Fatal("reference supports_execution_timeout = false")
	}
	if body.Data.Models[0].Modes["reference"].DefaultExecutionTimeout != 172800 {
		t.Fatalf("reference default_execution_timeout = %d", body.Data.Models[0].Modes["reference"].DefaultExecutionTimeout)
	}
	if len(body.Data.Models[0].Modes["reference"].SupportedExecutionTimeouts) != 72 {
		t.Fatalf("reference supported_execution_timeouts len = %d", len(body.Data.Models[0].Modes["reference"].SupportedExecutionTimeouts))
	}
	if body.Data.Models[0].Modes["reference"].SupportedExecutionTimeouts[0] != 3600 {
		t.Fatalf("reference supported_execution_timeouts[0] = %d", body.Data.Models[0].Modes["reference"].SupportedExecutionTimeouts[0])
	}
	if body.Data.Models[0].Modes["reference"].SupportedExecutionTimeouts[71] != 259200 {
		t.Fatalf("reference supported_execution_timeouts[last] = %d", body.Data.Models[0].Modes["reference"].SupportedExecutionTimeouts[71])
	}
	if !body.Data.Models[0].Modes["reference"].SupportsWebSearch {
		t.Fatal("reference supports_web_search = false")
	}
	if !body.Data.Models[0].Modes["frame"].SupportsWebSearch {
		t.Fatal("frame supports_web_search = false")
	}
	if !body.Data.Models[0].Modes["reference"].SupportsWatermark {
		t.Fatal("reference supports_watermark = false")
	}
	if !body.Data.Models[0].Modes["frame"].SupportsWatermark {
		t.Fatal("frame supports_watermark = false")
	}
	if body.Data.Models[0].Modes["reference"].SupportsCameraFixed {
		t.Fatal("reference supports_camera_fixed = true")
	}
	if body.Data.Models[0].Modes["frame"].SupportsCameraFixed {
		t.Fatal("frame supports_camera_fixed = true")
	}
}
