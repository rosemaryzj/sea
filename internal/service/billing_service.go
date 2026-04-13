package service

import (
	"context"
	"errors"
	"fmt"
	"strconv"
	"strings"

	volcbilling "github.com/volcengine/volcengine-go-sdk/service/billing"
)

const defaultBillingScopeNote = "当前页面展示的是平台 AK/SK 权限范围内的账单数据，不与当前登录 API Key 一一对应。"

type BillingSDK interface {
	ListFinancialRelation(input *volcbilling.ListFinancialRelationInput) (*volcbilling.ListFinancialRelationOutput, error)
	ListBill(input *volcbilling.ListBillInput) (*volcbilling.ListBillOutput, error)
	ListBillDetail(input *volcbilling.ListBillDetailInput) (*volcbilling.ListBillDetailOutput, error)
}

type BillingService struct {
	client BillingSDK
	noteFn func() string
}

type BillingAccountsQuery struct {
	Limit  int
	Offset int
}

type BillingBillsQuery struct {
	BillPeriod string
	OwnerID    string
	Limit      int
	Offset     int
}

type BillingBillDetailsQuery struct {
	BillID       string
	BillPeriod   string
	OwnerID      string
	Product      string
	BusinessMode string
	ExpenseDate  string
	Limit        int
	Offset       int
}

type BillingAccount struct {
	OwnerID      string `json:"owner_id"`
	OwnerName    string `json:"owner_name"`
	PayerID      string `json:"payer_id"`
	PayerName    string `json:"payer_name"`
	RelationType string `json:"relation_type"`
	Status       string `json:"status"`
}

type BillingAccountsPage struct {
	Total  int              `json:"total"`
	Limit  int              `json:"limit"`
	Offset int              `json:"offset"`
	Items  []BillingAccount `json:"items"`
}

type BillingBill struct {
	BillID           string `json:"bill_id"`
	BillPeriod       string `json:"bill_period"`
	OwnerID          string `json:"owner_id"`
	OwnerName        string `json:"owner_name"`
	PayerID          string `json:"payer_id"`
	Product          string `json:"product"`
	ProductZh        string `json:"product_zh"`
	BusinessMode     string `json:"business_mode"`
	ExpenseBeginTime string `json:"expense_begin_time"`
	ExpenseEndTime   string `json:"expense_end_time"`
	PayableAmount    string `json:"payable_amount"`
	Currency         string `json:"currency"`
	PayStatus        string `json:"pay_status"`
}

type BillingBillsPage struct {
	Total     int           `json:"total"`
	Limit     int           `json:"limit"`
	Offset    int           `json:"offset"`
	ScopeNote string        `json:"data_scope_note"`
	Items     []BillingBill `json:"items"`
}

type BillingBillDetail struct {
	BillID           string `json:"bill_id"`
	BillPeriod       string `json:"bill_period"`
	OwnerID          string `json:"owner_id"`
	OwnerName        string `json:"owner_name"`
	Product          string `json:"product"`
	ProductZh        string `json:"product_zh"`
	ConfigName       string `json:"config_name"`
	InstanceNo       string `json:"instance_no"`
	ResourceID       string `json:"resource_id"`
	Element          string `json:"element"`
	Price            string `json:"price"`
	PriceUnit        string `json:"price_unit"`
	Count            string `json:"count"`
	PretaxAmount     string `json:"pretax_amount"`
	PayableAmount    string `json:"payable_amount"`
	Currency         string `json:"currency"`
	BusinessMode     string `json:"business_mode"`
	Region           string `json:"region"`
	ExpenseDate      string `json:"expense_date"`
	ExpenseBeginTime string `json:"expense_begin_time"`
	ExpenseEndTime   string `json:"expense_end_time"`
}

type BillingBillDetailsPage struct {
	Total                int                 `json:"total"`
	Limit                int                 `json:"limit"`
	Offset               int                 `json:"offset"`
	SummaryPayableAmount string              `json:"summary_payable_amount"`
	SummaryCurrency      string              `json:"summary_currency"`
	Items                []BillingBillDetail `json:"items"`
}

func NewBillingService(client BillingSDK, noteFn func() string) *BillingService {
	if noteFn == nil {
		noteFn = func() string { return defaultBillingScopeNote }
	}
	return &BillingService{client: client, noteFn: noteFn}
}

func (s *BillingService) ListAccounts(_ context.Context, query BillingAccountsQuery) (*BillingAccountsPage, error) {
	output, err := s.client.ListFinancialRelation((&volcbilling.ListFinancialRelationInput{}).
		SetLimit(normalizeLimit(query.Limit)).
		SetOffset(int32(normalizeOffset(query.Offset))))
	if err != nil {
		return nil, errors.New("billing service unavailable")
	}
	page := &BillingAccountsPage{
		Total:  intValue32(output.Total),
		Limit:  intValue32(output.Limit),
		Offset: intValue32(output.Offset),
		Items:  make([]BillingAccount, 0, len(output.List)),
	}
	seen := make(map[string]struct{}, len(output.List))
	for _, item := range output.List {
		if item == nil {
			continue
		}
		account := BillingAccount{
			OwnerID:      int64String(item.SubAccountID),
			OwnerName:    stringValue(item.SubAccountName),
			PayerID:      int64String(item.MajorAccountID),
			PayerName:    stringValue(item.MajorAccountName),
			RelationType: stringValue(item.RelationDesc),
			Status:       stringValue(item.StatusDesc),
		}
		if isDeletedAccountStatus(account.Status) {
			continue
		}
		key := strings.TrimSpace(account.OwnerID)
		if key == "" {
			key = strings.TrimSpace(account.OwnerName)
		}
		if key != "" {
			if _, exists := seen[key]; exists {
				continue
			}
			seen[key] = struct{}{}
		}
		page.Items = append(page.Items, account)
	}
	page.Total = len(page.Items)
	return page, nil
}

func isDeletedAccountStatus(status string) bool {
	normalized := strings.TrimSpace(status)
	if normalized == "" {
		return false
	}
	return strings.Contains(normalized, "删除") || strings.Contains(normalized, "失效") || strings.Contains(normalized, "关闭")
}

func (s *BillingService) ListBills(_ context.Context, query BillingBillsQuery) (*BillingBillsPage, error) {
	input := (&volcbilling.ListBillInput{}).
		SetBillPeriod(strings.TrimSpace(query.BillPeriod)).
		SetLimit(normalizeLimit(query.Limit)).
		SetOffset(int32(normalizeOffset(query.Offset))).
		SetNeedRecordNum(1)

	if ownerID, ok := parseOwnerID(query.OwnerID); ok {
		input.SetOwnerID([]*int64{&ownerID})
	}
	output, err := s.client.ListBill(input)
	if err != nil {
		return nil, errors.New("billing query failed")
	}
	page := &BillingBillsPage{
		Total:     intValue32(output.Total),
		Limit:     intValue32(output.Limit),
		Offset:    intValue32(output.Offset),
		ScopeNote: s.noteFn(),
		Items:     make([]BillingBill, 0, len(output.List)),
	}
	for _, item := range output.List {
		if item == nil {
			continue
		}
		page.Items = append(page.Items, BillingBill{
			BillID:           stringValue(item.BillID),
			BillPeriod:       stringValue(item.BillPeriod),
			OwnerID:          stringValue(item.OwnerID),
			OwnerName:        firstNonEmpty(stringValue(item.OwnerUserName), stringValue(item.OwnerCustomerName)),
			PayerID:          stringValue(item.PayerID),
			Product:          stringValue(item.Product),
			ProductZh:        stringValue(item.ProductZh),
			BusinessMode:     stringValue(item.BusinessMode),
			ExpenseBeginTime: stringValue(item.ExpenseBeginTime),
			ExpenseEndTime:   stringValue(item.ExpenseEndTime),
			PayableAmount:    stringValue(item.PayableAmount),
			Currency:         stringValue(item.Currency),
			PayStatus:        stringValue(item.PayStatus),
		})
	}
	return page, nil
}

func (s *BillingService) ListBillDetails(_ context.Context, query BillingBillDetailsQuery) (*BillingBillDetailsPage, error) {
	normalizedLimit := normalizeOffset(query.Limit)
	if normalizedLimit <= 0 {
		normalizedLimit = 20
	}
	normalizedOffset := normalizeOffset(query.Offset)

	providerPageSize := int32(200)
	providerOffset := 0
	providerPage := 0
	allItems := make([]BillingBillDetail, 0, 256)
	for {
		input := (&volcbilling.ListBillDetailInput{}).
			SetBillPeriod(strings.TrimSpace(query.BillPeriod)).
			SetLimit(providerPageSize).
			SetOffset(int32(providerOffset)).
			SetNeedRecordNum(1)
		if ownerID, ok := parseOwnerID(query.OwnerID); ok {
			input.SetOwnerID([]*int64{&ownerID})
		}
		if product := strings.TrimSpace(query.Product); product != "" {
			input.SetProduct([]*string{&product})
		}
		if expenseDate := strings.TrimSpace(query.ExpenseDate); expenseDate != "" {
			input.SetExpenseDate(expenseDate)
		}
		output, err := s.client.ListBillDetail(input)
		if err != nil {
			return nil, errors.New("billing detail query failed")
		}
		if len(output.List) == 0 {
			break
		}
		for _, item := range output.List {
			if item == nil {
				continue
			}
			allItems = append(allItems, BillingBillDetail{
				BillID:           stringValue(item.BillID),
				BillPeriod:       stringValue(item.BillPeriod),
				OwnerID:          stringValue(item.OwnerID),
				OwnerName:        firstNonEmpty(stringValue(item.OwnerUserName), stringValue(item.OwnerCustomerName)),
				Product:          stringValue(item.Product),
				ProductZh:        stringValue(item.ProductZh),
				ConfigName:       stringValue(item.ConfigName),
				InstanceNo:       stringValue(item.InstanceNo),
				ResourceID:       stringValue(item.ResourceID),
				Element:          stringValue(item.Element),
				Price:            stringValue(item.Price),
				PriceUnit:        stringValue(item.PriceUnit),
				Count:            stringValue(item.Count),
				PretaxAmount:     stringValue(item.PretaxAmount),
				PayableAmount:    stringValue(item.PayableAmount),
				Currency:         stringValue(item.Currency),
				BusinessMode:     stringValue(item.BusinessMode),
				Region:           stringValue(item.Region),
				ExpenseDate:      stringValue(item.ExpenseDate),
				ExpenseBeginTime: stringValue(item.ExpenseBeginTime),
				ExpenseEndTime:   stringValue(item.ExpenseEndTime),
			})
		}
		providerOffset += len(output.List)
		providerPage++
		if providerPage >= 200 {
			break
		}
		if output.Total != nil && providerOffset >= int(*output.Total) {
			break
		}
	}

	page := &BillingBillDetailsPage{
		Limit:  normalizedLimit,
		Offset: normalizedOffset,
		Items:  make([]BillingBillDetail, 0, normalizedLimit),
	}
	matchedByBillID := make([]BillingBillDetail, 0)
	scopedItems := make([]BillingBillDetail, 0, len(allItems))
	targetBillID := strings.TrimSpace(query.BillID)
	targetOwnerID := strings.TrimSpace(query.OwnerID)
	targetProduct := strings.TrimSpace(query.Product)
	targetBusinessMode := strings.TrimSpace(query.BusinessMode)
	targetExpenseDate := strings.TrimSpace(query.ExpenseDate)
	hasScopeConstraints := targetOwnerID != "" || targetProduct != "" || targetBusinessMode != "" || targetExpenseDate != ""
	for _, mapped := range allItems {
		if matchDetailScope(mapped, targetOwnerID, targetProduct, targetBusinessMode, targetExpenseDate) {
			scopedItems = append(scopedItems, mapped)
		}
		if targetBillID != "" && strings.TrimSpace(mapped.BillID) == targetBillID {
			matchedByBillID = append(matchedByBillID, mapped)
		}
	}
	filtered := allItems
	if targetBillID != "" && len(matchedByBillID) > 0 {
		filtered = matchedByBillID
	} else if hasScopeConstraints {
		filtered = scopedItems
	}
	page.Total = len(filtered)
	page.SummaryPayableAmount, page.SummaryCurrency = sumPayableAmount(filtered)
	start := normalizedOffset
	if start > len(filtered) {
		start = len(filtered)
	}
	end := start + normalizedLimit
	if end > len(filtered) {
		end = len(filtered)
	}
	page.Items = append(page.Items, filtered[start:end]...)
	return page, nil
}

func matchDetailScope(item BillingBillDetail, ownerID string, product string, businessMode string, expenseDate string) bool {
	if ownerID != "" && strings.TrimSpace(item.OwnerID) != ownerID {
		return false
	}
	if product != "" && strings.TrimSpace(item.Product) != product {
		return false
	}
	if businessMode != "" && strings.TrimSpace(item.BusinessMode) != businessMode {
		return false
	}
	if expenseDate != "" && strings.TrimSpace(item.ExpenseDate) != "" && strings.TrimSpace(item.ExpenseDate) != expenseDate {
		return false
	}
	return true
}

func sumPayableAmount(items []BillingBillDetail) (string, string) {
	sum := 0.0
	currency := ""
	for _, item := range items {
		if currency == "" && strings.TrimSpace(item.Currency) != "" {
			currency = strings.TrimSpace(item.Currency)
		}
		value := strings.TrimSpace(item.PayableAmount)
		if value == "" {
			continue
		}
		parsed, err := strconv.ParseFloat(value, 64)
		if err != nil {
			continue
		}
		sum += parsed
	}
	if currency == "" {
		currency = "CNY"
	}
	return fmt.Sprintf("%.2f", sum), currency
}

func normalizeLimit(limit int) int32 {
	if limit <= 0 {
		return 20
	}
	return int32(limit)
}

func normalizeOffset(offset int) int {
	if offset < 0 {
		return 0
	}
	return offset
}

func parseOwnerID(value string) (int64, bool) {
	value = strings.TrimSpace(value)
	if value == "" {
		return 0, false
	}
	parsed, err := strconv.ParseInt(value, 10, 64)
	if err != nil {
		return 0, false
	}
	return parsed, true
}

func stringValue(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}

func intValue32(value *int32) int {
	if value == nil {
		return 0
	}
	return int(*value)
}

func int64String(value *int64) string {
	if value == nil {
		return ""
	}
	return strconv.FormatInt(*value, 10)
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if strings.TrimSpace(value) != "" {
			return value
		}
	}
	return ""
}
