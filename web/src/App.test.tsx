import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, test, vi } from "vitest";
import App from "./App";
import { renderWithPrime } from "./test/setup";

function mockResponse(data: unknown) {
  return {
    ok: true,
    json: async () => ({ code: 0, message: "ok", data, request_id: "r" })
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
