package handler

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"

	"seedance/internal/service"
)

type fakeBillingService struct {
	accountsQuery service.BillingAccountsQuery
	billsQuery    service.BillingBillsQuery
	detailQuery   service.BillingBillDetailsQuery
	accountsPage  *service.BillingAccountsPage
	billsPage     *service.BillingBillsPage
	detailPage    *service.BillingBillDetailsPage
	err           error
}

func (f *fakeBillingService) ListAccounts(ctx context.Context, query service.BillingAccountsQuery) (*service.BillingAccountsPage, error) {
	f.accountsQuery = query
	if f.err != nil {
		return nil, f.err
	}
	return f.accountsPage, nil
}

func (f *fakeBillingService) ListBills(ctx context.Context, query service.BillingBillsQuery) (*service.BillingBillsPage, error) {
	f.billsQuery = query
	if f.err != nil {
		return nil, f.err
	}
	return f.billsPage, nil
}

func (f *fakeBillingService) ListBillDetails(ctx context.Context, query service.BillingBillDetailsQuery) (*service.BillingBillDetailsPage, error) {
	f.detailQuery = query
	if f.err != nil {
		return nil, f.err
	}
	return f.detailPage, nil
}

func TestBillingHandler_Accounts(t *testing.T) {
	gin.SetMode(gin.TestMode)
	svc := &fakeBillingService{accountsPage: &service.BillingAccountsPage{Total: 1, Items: []service.BillingAccount{{OwnerID: "2121618048", OwnerName: "Jehyung"}}}}
	router := gin.New()
	router.GET("/api/v1/billing/accounts", NewBillingHandler(svc).ListAccounts)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/billing/accounts?limit=10&offset=20", nil)
	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if svc.accountsQuery.Limit != 10 || svc.accountsQuery.Offset != 20 {
		t.Fatalf("query = %#v", svc.accountsQuery)
	}
}

func TestBillingHandler_Bills(t *testing.T) {
	gin.SetMode(gin.TestMode)
	svc := &fakeBillingService{billsPage: &service.BillingBillsPage{Total: 1, ScopeNote: "scope", Items: []service.BillingBill{{BillID: "Bill1"}}}}
	router := gin.New()
	router.GET("/api/v1/billing/bills", NewBillingHandler(svc).ListBills)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/billing/bills?bill_period=2026-04&owner_id=2121618048&limit=10&offset=5", nil)
	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if svc.billsQuery.BillPeriod != "2026-04" || svc.billsQuery.OwnerID != "2121618048" || svc.billsQuery.Limit != 10 || svc.billsQuery.Offset != 5 {
		t.Fatalf("query = %#v", svc.billsQuery)
	}

	var body struct {
		Code int                      `json:"code"`
		Data service.BillingBillsPage `json:"data"`
	}
	if err := json.Unmarshal(resp.Body.Bytes(), &body); err != nil {
		t.Fatalf("json.Unmarshal() error = %v", err)
	}
	if body.Code != 0 || len(body.Data.Items) != 1 || body.Data.Items[0].BillID != "Bill1" {
		t.Fatalf("body = %#v", body)
	}
}

func TestBillingHandler_BillDetails(t *testing.T) {
	gin.SetMode(gin.TestMode)
	svc := &fakeBillingService{detailPage: &service.BillingBillDetailsPage{Total: 1, Items: []service.BillingBillDetail{{BillID: "Bill1", ConfigName: "Seedance"}}}}
	router := gin.New()
	router.GET("/api/v1/billing/bills/:billID/details", NewBillingHandler(svc).ListBillDetails)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/billing/bills/Bill1/details?bill_period=2026-04&owner_id=2121618048&product=ark_bd&business_mode=%E8%B4%A2%E5%8A%A1%E6%89%98%E7%AE%A1&expense_date=2026-04-13&limit=10&offset=5", nil)
	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusOK {
		t.Fatalf("status = %d", resp.Code)
	}
	if svc.detailQuery.BillID != "Bill1" || svc.detailQuery.BillPeriod != "2026-04" {
		t.Fatalf("query = %#v", svc.detailQuery)
	}
	if svc.detailQuery.Product != "ark_bd" {
		t.Fatalf("query = %#v", svc.detailQuery)
	}
	if svc.detailQuery.BusinessMode != "财务托管" {
		t.Fatalf("query = %#v", svc.detailQuery)
	}
	if svc.detailQuery.ExpenseDate != "2026-04-13" {
		t.Fatalf("query = %#v", svc.detailQuery)
	}
}

func TestBillingHandler_SanitizesFailures(t *testing.T) {
	gin.SetMode(gin.TestMode)
	svc := &fakeBillingService{err: errors.New("billing query failed")}
	router := gin.New()
	router.GET("/api/v1/billing/bills", NewBillingHandler(svc).ListBills)

	req := httptest.NewRequest(http.MethodGet, "/api/v1/billing/bills?bill_period=2026-04", nil)
	resp := httptest.NewRecorder()
	router.ServeHTTP(resp, req)

	if resp.Code != http.StatusBadGateway {
		t.Fatalf("status = %d", resp.Code)
	}
	if resp.Body.String() == "" {
		t.Fatal("expected response body")
	}
}
