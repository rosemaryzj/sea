import { expect, test, vi } from "vitest";
import { fetchBillingAccounts, fetchBillingBillDetails, fetchBillingBills } from "./billingApi";

function jsonResponse(data: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    headers: {
      get(name: string) {
        return name.toLowerCase() === "content-type" ? "application/json" : null;
      }
    },
    text: async () => JSON.stringify({ code: ok ? 0 : status, message: ok ? "ok" : "failed", data, request_id: "r" })
  };
}

test("fetchBillingAccounts parses account payloads", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ total: 1, items: [{ owner_id: "2121618048", owner_name: "Jehyung" }] })));

  const result = await fetchBillingAccounts({ limit: 10, offset: 0 });

  expect(result.items[0].owner_id).toBe("2121618048");
});

test("fetchBillingBills serializes filters and parses bill rows", async () => {
  const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ total: 1, items: [{ bill_id: "Bill1" }], data_scope_note: "scope" }));
  vi.stubGlobal("fetch", fetchMock);

  const result = await fetchBillingBills({ bill_period: "2026-04", owner_id: "2121618048", limit: 10, offset: 5 });

  expect(result.items[0].bill_id).toBe("Bill1");
  expect(String(fetchMock.mock.calls[0][0])).toContain("bill_period=2026-04");
  expect(String(fetchMock.mock.calls[0][0])).toContain("owner_id=2121618048");
});

test("fetchBillingBillDetails throws a readable error when the api fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(null, false, 502)));

  await expect(fetchBillingBillDetails("Bill1", { bill_period: "2026-04" })).rejects.toThrow("failed");
});

test("fetchBillingBillDetails serializes optional product filter", async () => {
  const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ total: 0, items: [] }));
  vi.stubGlobal("fetch", fetchMock);

  await fetchBillingBillDetails("Bill1", {
    bill_period: "2026-04",
    owner_id: "2121618048",
    product: "ark_bd",
    business_mode: "财务托管",
    expense_date: "2026-04-13"
  });

  const requestURL = String(fetchMock.mock.calls[0][0]);
  expect(requestURL).toContain("/api/v1/billing/bills/Bill1/details");
  expect(requestURL).toContain("owner_id=2121618048");
  expect(requestURL).toContain("product=ark_bd");
  expect(requestURL).toContain("business_mode=%E8%B4%A2%E5%8A%A1%E6%89%98%E7%AE%A1");
  expect(requestURL).toContain("expense_date=2026-04-13");
});
