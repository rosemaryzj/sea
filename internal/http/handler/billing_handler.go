package handler

import (
	"context"
	"net/http"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"seedance/internal/model"
	"seedance/internal/service"
)

type BillingReadService interface {
	ListAccounts(ctx context.Context, query service.BillingAccountsQuery) (*service.BillingAccountsPage, error)
	ListBills(ctx context.Context, query service.BillingBillsQuery) (*service.BillingBillsPage, error)
	ListBillDetails(ctx context.Context, query service.BillingBillDetailsQuery) (*service.BillingBillDetailsPage, error)
}

type BillingHandler struct {
	service BillingReadService
}

func NewBillingHandler(service BillingReadService) *BillingHandler {
	return &BillingHandler{service: service}
}

func (h *BillingHandler) ListAccounts(c *gin.Context) {
	page, err := h.service.ListAccounts(c.Request.Context(), service.BillingAccountsQuery{
		Limit:  parseQueryInt(c, "limit", 20),
		Offset: parseQueryInt(c, "offset", 0),
	})
	if err != nil {
		c.JSON(http.StatusBadGateway, model.Response{Code: 502, Message: "billing service unavailable", RequestID: c.GetString("request_id")})
		return
	}
	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: page, RequestID: c.GetString("request_id")})
}

func (h *BillingHandler) ListBills(c *gin.Context) {
	page, err := h.service.ListBills(c.Request.Context(), service.BillingBillsQuery{
		BillPeriod: strings.TrimSpace(c.Query("bill_period")),
		OwnerID:    strings.TrimSpace(c.Query("owner_id")),
		Limit:      parseQueryInt(c, "limit", 20),
		Offset:     parseQueryInt(c, "offset", 0),
	})
	if err != nil {
		c.JSON(http.StatusBadGateway, model.Response{Code: 502, Message: "billing query failed", RequestID: c.GetString("request_id")})
		return
	}
	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: page, RequestID: c.GetString("request_id")})
}

func (h *BillingHandler) ListBillDetails(c *gin.Context) {
	page, err := h.service.ListBillDetails(c.Request.Context(), service.BillingBillDetailsQuery{
		BillID:       strings.TrimSpace(c.Param("billID")),
		BillPeriod:   strings.TrimSpace(c.Query("bill_period")),
		OwnerID:      strings.TrimSpace(c.Query("owner_id")),
		Product:      strings.TrimSpace(c.Query("product")),
		BusinessMode: strings.TrimSpace(c.Query("business_mode")),
		ExpenseDate:  strings.TrimSpace(c.Query("expense_date")),
		Limit:        parseQueryInt(c, "limit", 20),
		Offset:       parseQueryInt(c, "offset", 0),
	})
	if err != nil {
		c.JSON(http.StatusBadGateway, model.Response{Code: 502, Message: "billing detail query failed", RequestID: c.GetString("request_id")})
		return
	}
	c.JSON(http.StatusOK, model.Response{Code: 0, Message: "ok", Data: page, RequestID: c.GetString("request_id")})
}

func parseQueryInt(c *gin.Context, key string, defaultValue int) int {
	value := strings.TrimSpace(c.Query(key))
	if value == "" {
		return defaultValue
	}
	parsed, err := strconv.Atoi(value)
	if err != nil || parsed < 0 {
		return defaultValue
	}
	return parsed
}
