import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";
import { beforeEach, test, vi } from "vitest";
import BillingPage from "./BillingPage";
import { SessionProvider } from "../hooks/useSession";
import { renderWithPrime } from "../test/setup";

function mockResponse(data: unknown) {
  const body = { code: 0, message: "ok", data, request_id: "r" };
  return {
    ok: true,
    status: 200,
    headers: {
      get(name: string) {
        return name.toLowerCase() === "content-type" ? "application/json" : null;
      }
    },
    text: async () => JSON.stringify(body),
    json: async () => body
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
});

test("loads accounts and bills, then loads bill details on selection", async () => {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const path = String(input);
    if (path.endsWith("/api/v1/auth/session")) {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.includes("/api/v1/billing/accounts")) {
      return Promise.resolve(mockResponse({ total: 1, items: [{ owner_id: "2121618048", owner_name: "Jehyung", payer_id: "2000007533", relation_type: "财务托管", status: "生效中" }] }));
    }
    if (path.includes("/api/v1/billing/bills/Bill1/details")) {
      return Promise.resolve(mockResponse({ total: 1, items: [{ bill_id: "Bill1", config_name: "Doubao-Seedance-2.0", payable_amount: "14.94", currency: "CNY" }] }));
    }
    if (path.includes("/api/v1/billing/bills")) {
      return Promise.resolve(
        mockResponse({
          total: 1,
          data_scope_note: "scope",
          items: [
            {
              bill_id: "Bill1",
              owner_id: "2121618048",
              product: "ark_bd",
              business_mode: "财务托管",
              product_zh: "字节跳动大模型服务（豆包大模型）",
              owner_name: "Jehyung",
              payable_amount: "14.94",
              currency: "CNY",
              expense_begin_time: "2026-04-13 18:15:00",
              expense_end_time: "2026-04-13 18:20:00",
              pay_status: "已结清"
            }
          ]
        })
      );
    }
    return Promise.reject(new Error(`unexpected path ${path}`));
  });
  vi.stubGlobal("fetch", fetchMock);

  renderWithPrime(
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SessionProvider>
        <BillingPage />
      </SessionProvider>
    </BrowserRouter>
  );

  expect(await screen.findByRole("heading", { name: "账单" })).toBeInTheDocument();
  expect(await screen.findByText("2121618048")).toBeInTheDocument();

  expect(await screen.findByText("Doubao-Seedance-2.0")).toBeInTheDocument();
  await waitFor(() => {
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("product=ark_bd"))).toBe(true);
  });
  await waitFor(() => {
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("owner_id=2121618048"))).toBe(true);
  });
  await waitFor(() => {
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("business_mode=%E8%B4%A2%E5%8A%A1%E6%89%98%E7%AE%A1"))).toBe(true);
  });
  await waitFor(() => {
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("expense_date=2026-04-13"))).toBe(true);
  });
});

test("changes owner filter and reloads the bill list", async () => {
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const path = String(input);
    if (path.endsWith("/api/v1/auth/session")) {
      return Promise.resolve(mockResponse({ authenticated: true }));
    }
    if (path.includes("/api/v1/billing/accounts")) {
      return Promise.resolve(mockResponse({ total: 2, items: [{ owner_id: "2121618048", owner_name: "Jehyung" }, { owner_id: "2123505567", owner_name: "e_taiwan" }] }));
    }
    if (path.includes("owner_id=2123505567")) {
      return Promise.resolve(mockResponse({ total: 1, data_scope_note: "scope", items: [{ bill_id: "Bill2", product_zh: "测试账单", owner_name: "e_taiwan", payable_amount: "0.02", currency: "CNY", expense_begin_time: "2026-04-13", expense_end_time: "2026-04-13", pay_status: "已结清" }] }));
    }
    if (path.includes("/api/v1/billing/bills")) {
      return Promise.resolve(mockResponse({ total: 0, data_scope_note: "scope", items: [] }));
    }
    return Promise.reject(new Error(`unexpected path ${path}`));
  });
  vi.stubGlobal("fetch", fetchMock);

  renderWithPrime(
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <SessionProvider>
        <BillingPage />
      </SessionProvider>
    </BrowserRouter>
  );

  await screen.findByRole("heading", { name: "账单" });
  await userEvent.click(await screen.findByText("e_taiwan"));

  await waitFor(() => {
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes("owner_id=2123505567"))).toBe(true);
  });
  expect(await screen.findByText("测试账单")).toBeInTheDocument();
});
