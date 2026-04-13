import type { ApiEnvelope } from "../types/api";
import type { BillingAccountsPayload, BillingBillDetailsPayload, BillingBillsPayload } from "../types/billing";

const API_PREFIX = "/api/v1";

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_PREFIX}${path}`, {
    method: "GET",
    credentials: "include"
  });
  const rawBody = await response.text();
  let payload: ApiEnvelope<T>;
  try {
    payload = JSON.parse(rawBody) as ApiEnvelope<T>;
  } catch {
    throw new Error("Failed to parse billing response");
  }
  if (!response.ok || payload.code !== 0) {
    throw new Error(payload.message || "Billing request failed");
  }
  return payload.data;
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "") {
      return;
    }
    query.set(key, String(value));
  });
  return query.toString();
}

export async function fetchBillingAccounts(params: { limit?: number; offset?: number } = {}): Promise<BillingAccountsPayload> {
  const query = buildQuery({
    limit: params.limit ?? 20,
    offset: params.offset ?? 0
  });
  return request<BillingAccountsPayload>(`/billing/accounts?${query}`);
}

export async function fetchBillingBills(params: {
  bill_period: string;
  owner_id?: string;
  limit?: number;
  offset?: number;
}): Promise<BillingBillsPayload> {
  const query = buildQuery({
    bill_period: params.bill_period,
    owner_id: params.owner_id,
    limit: params.limit ?? 20,
    offset: params.offset ?? 0
  });
  return request<BillingBillsPayload>(`/billing/bills?${query}`);
}

export async function fetchBillingBillDetails(
  billID: string,
  params: { bill_period: string; owner_id?: string; product?: string; business_mode?: string; expense_date?: string; limit?: number; offset?: number }
): Promise<BillingBillDetailsPayload> {
  const query = buildQuery({
    bill_period: params.bill_period,
    owner_id: params.owner_id,
    product: params.product,
    business_mode: params.business_mode,
    expense_date: params.expense_date,
    limit: params.limit ?? 20,
    offset: params.offset ?? 0
  });
  return request<BillingBillDetailsPayload>(`/billing/bills/${encodeURIComponent(billID)}/details?${query}`);
}
