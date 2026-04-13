export type BillingAccountItem = {
  owner_id: string;
  owner_name: string;
  payer_id: string;
  payer_name?: string;
  relation_type?: string;
  status?: string;
};

export type BillingAccountsPayload = {
  total: number;
  limit: number;
  offset: number;
  items: BillingAccountItem[];
};

export type BillingBillItem = {
  bill_id: string;
  bill_period: string;
  owner_id: string;
  owner_name: string;
  payer_id: string;
  product: string;
  product_zh: string;
  business_mode: string;
  expense_begin_time: string;
  expense_end_time: string;
  payable_amount: string;
  currency: string;
  pay_status: string;
};

export type BillingBillsPayload = {
  total: number;
  limit: number;
  offset: number;
  data_scope_note: string;
  items: BillingBillItem[];
};

export type BillingBillDetailItem = {
  bill_id: string;
  bill_period: string;
  owner_id: string;
  owner_name: string;
  product: string;
  product_zh: string;
  config_name: string;
  instance_no: string;
  resource_id: string;
  element: string;
  price: string;
  price_unit: string;
  count: string;
  pretax_amount: string;
  payable_amount: string;
  currency: string;
  business_mode: string;
  region: string;
  expense_date: string;
  expense_begin_time: string;
  expense_end_time: string;
};

export type BillingBillDetailsPayload = {
  total: number;
  limit: number;
  offset: number;
  summary_payable_amount?: string;
  summary_currency?: string;
  items: BillingBillDetailItem[];
};
