package service

import (
	"context"
	"errors"
	"testing"

	volcbilling "github.com/volcengine/volcengine-go-sdk/service/billing"
)

type fakeBillingClient struct {
	listFinancialRelationOutput *volcbilling.ListFinancialRelationOutput
	listFinancialRelationErr    error
	listBillOutput              *volcbilling.ListBillOutput
	listBillErr                 error
	listBillDetailOutput        *volcbilling.ListBillDetailOutput
	listBillDetailErr           error
}

func (f *fakeBillingClient) ListFinancialRelation(input *volcbilling.ListFinancialRelationInput) (*volcbilling.ListFinancialRelationOutput, error) {
	return f.listFinancialRelationOutput, f.listFinancialRelationErr
}

func (f *fakeBillingClient) ListBill(input *volcbilling.ListBillInput) (*volcbilling.ListBillOutput, error) {
	return f.listBillOutput, f.listBillErr
}

func (f *fakeBillingClient) ListBillDetail(input *volcbilling.ListBillDetailInput) (*volcbilling.ListBillDetailOutput, error) {
	return f.listBillDetailOutput, f.listBillDetailErr
}

func TestBillingService_ListAccountsMapsFinancialRelations(t *testing.T) {
	svc := NewBillingService(&fakeBillingClient{
		listFinancialRelationOutput: (&volcbilling.ListFinancialRelationOutput{}).
			SetTotal(2).
			SetList([]*volcbilling.ListForListFinancialRelationOutput{
				(&volcbilling.ListForListFinancialRelationOutput{}).
					SetSubAccountID(2121618048).
					SetSubAccountName("Jehyung").
					SetMajorAccountID(2000007533).
					SetMajorAccountName("杭州明在科技有限公司").
					SetRelationDesc("财务托管").
					SetStatusDesc("生效中"),
				(&volcbilling.ListForListFinancialRelationOutput{}).
					SetSubAccountID(2121618048).
					SetSubAccountName("Jehyung").
					SetMajorAccountID(2000007533).
					SetMajorAccountName("杭州明在科技有限公司").
					SetRelationDesc("财务托管").
					SetStatusDesc("生效中"),
				(&volcbilling.ListForListFinancialRelationOutput{}).
					SetSubAccountID(2121618049).
					SetSubAccountName("to-delete").
					SetMajorAccountID(2000007533).
					SetStatusDesc("已删除"),
			}),
	}, nil)

	page, err := svc.ListAccounts(context.Background(), BillingAccountsQuery{Limit: 20, Offset: 0})
	if err != nil {
		t.Fatalf("ListAccounts() error = %v", err)
	}
	if len(page.Items) != 1 {
		t.Fatalf("len(Items) = %d, want 1", len(page.Items))
	}
	if page.Total != 1 {
		t.Fatalf("Total = %d, want 1", page.Total)
	}
	if page.Items[0].OwnerID != "2121618048" {
		t.Fatalf("OwnerID = %q", page.Items[0].OwnerID)
	}
	if page.Items[0].OwnerName != "Jehyung" {
		t.Fatalf("OwnerName = %q", page.Items[0].OwnerName)
	}
	if page.Items[0].PayerID != "2000007533" {
		t.Fatalf("PayerID = %q", page.Items[0].PayerID)
	}
	if page.Items[0].RelationType != "财务托管" {
		t.Fatalf("RelationType = %q", page.Items[0].RelationType)
	}
}

func TestBillingService_ListBillsMapsProviderRows(t *testing.T) {
	svc := NewBillingService(&fakeBillingClient{
		listBillOutput: (&volcbilling.ListBillOutput{}).
			SetTotal(1).
			SetList([]*volcbilling.ListForListBillOutput{
				(&volcbilling.ListForListBillOutput{}).
					SetBillID("Bill1").
					SetBillPeriod("2026-04").
					SetOwnerID("2121618048").
					SetOwnerUserName("Jehyung").
					SetPayerID("2000007533").
					SetProduct("ark_bd").
					SetProductZh("字节跳动大模型服务（豆包大模型）").
					SetBusinessMode("财务托管").
					SetExpenseBeginTime("2026-04-13 18:15:00").
					SetExpenseEndTime("2026-04-13 18:20:00").
					SetPayableAmount("14.94").
					SetCurrency("CNY").
					SetPayStatus("已结清"),
			}),
	}, nil)

	page, err := svc.ListBills(context.Background(), BillingBillsQuery{BillPeriod: "2026-04", OwnerID: "2121618048", Limit: 20, Offset: 0})
	if err != nil {
		t.Fatalf("ListBills() error = %v", err)
	}
	if page.ScopeNote == "" {
		t.Fatal("ScopeNote is empty")
	}
	if len(page.Items) != 1 {
		t.Fatalf("len(Items) = %d, want 1", len(page.Items))
	}
	if page.Items[0].BillID != "Bill1" {
		t.Fatalf("BillID = %q", page.Items[0].BillID)
	}
	if page.Items[0].OwnerName != "Jehyung" {
		t.Fatalf("OwnerName = %q", page.Items[0].OwnerName)
	}
	if page.Items[0].PayableAmount != "14.94" {
		t.Fatalf("PayableAmount = %q", page.Items[0].PayableAmount)
	}
}

func TestBillingService_ListBillDetailsFallsBackWhenBillIDIsMissing(t *testing.T) {
	svc := NewBillingService(&fakeBillingClient{
		listBillDetailOutput: (&volcbilling.ListBillDetailOutput{}).
			SetTotal(2).
			SetList([]*volcbilling.ListForListBillDetailOutput{
				(&volcbilling.ListForListBillDetailOutput{}).
					SetBillID("").
					SetBillPeriod("2026-04").
					SetOwnerID("2121618048").
					SetOwnerUserName("Jehyung").
					SetProduct("ark_bd").
					SetBusinessMode("财务托管").
					SetProductZh("字节跳动大模型服务（豆包大模型）").
					SetConfigName("Doubao-Seedance-2.0").
					SetInstanceNo("ep-1").
					SetElement("视频生成").
					SetPrice("0.037000").
					SetPriceUnit("千tokens").
					SetCount("108.9").
					SetPretaxAmount("4.03").
					SetPayableAmount("4.03").
					SetCurrency("CNY"),
				(&volcbilling.ListForListBillDetailOutput{}).
					SetBillID("").
					SetBillPeriod("2026-04"),
			}),
	}, nil)

	page, err := svc.ListBillDetails(context.Background(), BillingBillDetailsQuery{
		BillID:       "Bill1",
		BillPeriod:   "2026-04",
		OwnerID:      "2121618048",
		Product:      "ark_bd",
		BusinessMode: "财务托管",
		Limit:        20,
		Offset:       0,
	})
	if err != nil {
		t.Fatalf("ListBillDetails() error = %v", err)
	}
	if len(page.Items) != 1 {
		t.Fatalf("len(Items) = %d, want 1", len(page.Items))
	}
	if page.Items[0].ConfigName != "Doubao-Seedance-2.0" {
		t.Fatalf("ConfigName = %q", page.Items[0].ConfigName)
	}
}

func TestBillingService_ListBillDetailsFiltersByBillIDWhenPresent(t *testing.T) {
	svc := NewBillingService(&fakeBillingClient{
		listBillDetailOutput: (&volcbilling.ListBillDetailOutput{}).
			SetTotal(2).
			SetList([]*volcbilling.ListForListBillDetailOutput{
				(&volcbilling.ListForListBillDetailOutput{}).
					SetBillID("Bill1").
					SetBillPeriod("2026-04").
					SetConfigName("Seedance-1"),
				(&volcbilling.ListForListBillDetailOutput{}).
					SetBillID("Bill2").
					SetBillPeriod("2026-04").
					SetConfigName("Seedance-2"),
			}),
	}, nil)

	page, err := svc.ListBillDetails(context.Background(), BillingBillDetailsQuery{
		BillID:     "Bill1",
		BillPeriod: "2026-04",
		Limit:      20,
		Offset:     0,
	})
	if err != nil {
		t.Fatalf("ListBillDetails() error = %v", err)
	}
	if len(page.Items) != 1 {
		t.Fatalf("len(Items) = %d, want 1", len(page.Items))
	}
	if page.Items[0].ConfigName != "Seedance-1" {
		t.Fatalf("ConfigName = %q", page.Items[0].ConfigName)
	}
}

func TestBillingService_ListBillsSanitizesProviderErrors(t *testing.T) {
	svc := NewBillingService(&fakeBillingClient{listBillErr: errors.New("AccessDenied: secret detail")}, nil)

	_, err := svc.ListBills(context.Background(), BillingBillsQuery{BillPeriod: "2026-04", Limit: 20, Offset: 0})
	if err == nil {
		t.Fatal("expected error")
	}
	if err.Error() != "billing query failed" {
		t.Fatalf("error = %q", err.Error())
	}
}
