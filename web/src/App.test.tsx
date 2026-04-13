import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, test, vi } from "vitest";
import App from "./App";
import { renderWithPrime } from "./test/setup";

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
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

test("renders standalone login page on /login", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(mockResponse({ authenticated: false })));
  window.history.replaceState({}, "", "/login");

  renderWithPrime(<App />);

  expect(await screen.findByRole("heading", { name: "登录" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "确认登录" })).toBeInTheDocument();
});

test("redirects /app visitors without a session to /login", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(mockResponse({ authenticated: false })));
  window.history.replaceState({}, "", "/app");

  renderWithPrime(<App />);

  await waitFor(() => {
    expect(window.location.pathname).toBe("/login");
  });
});

test("stays on /login when backend rejects the api key", async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(mockResponse({ authenticated: false }))
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        headers: {
          get(name: string) {
            return name.toLowerCase() === "content-type" ? "application/json" : null;
          }
        },
        text: async () => JSON.stringify({ code: 400, message: "api_key format is invalid", data: null, request_id: "r" }),
        json: async () => ({ code: 400, message: "api_key format is invalid", data: null, request_id: "r" })
      })
  );
  window.history.replaceState({}, "", "/login");

  renderWithPrime(<App />);

  await screen.findByRole("heading", { name: "登录" });
  const button = screen.getByRole("button", { name: "确认登录" });
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText("Seedance 2.0 API Key"), "11111111-1111-1111-1111-111111111111");
  expect(button).toBeEnabled();
  await user.click(button);

  expect(await screen.findByText("api_key format is invalid")).toBeInTheDocument();
  await waitFor(() => {
    expect(window.location.pathname).toBe("/login");
  });
});

test("redirects /billp visitors without a session to /login", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(mockResponse({ authenticated: false })));
  window.history.replaceState({}, "", "/billp");

  renderWithPrime(<App />);

  await waitFor(() => {
    expect(window.location.pathname).toBe("/login");
  });
});

test("renders billing page on /billp when the session is valid", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      const path = String(input);
      if (path.endsWith("/api/v1/auth/session")) {
        return Promise.resolve(mockResponse({ authenticated: true }));
      }
      if (path.includes("/api/v1/billing/accounts")) {
        return Promise.resolve(mockResponse({ total: 0, items: [] }));
      }
      if (path.includes("/api/v1/billing/bills")) {
        return Promise.resolve(mockResponse({ total: 0, data_scope_note: "scope", items: [] }));
      }
      return Promise.reject(new Error(`unexpected path ${path}`));
    })
  );
  window.history.replaceState({}, "", "/billp");

  renderWithPrime(<App />);

  expect(await screen.findByRole("heading", { name: "账单" })).toBeInTheDocument();
});
