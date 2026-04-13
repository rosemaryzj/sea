import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";
import { beforeEach, vi } from "vitest";
import LoginPage from "./LoginPage";
import { renderWithPrime } from "../test/setup";
import { SessionProvider } from "../hooks/useSession";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ code: 0, message: "ok", data: { authenticated: false }, request_id: "r" })
    })
  );
});

test("renders a centered inline login card instead of a dialog", async () => {
  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LoginPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByRole("heading", { name: "登录" })).toBeInTheDocument();
  expect(document.querySelector(".login-page")).toBeTruthy();
  expect(document.querySelector(".login-page__grid")).toBeTruthy();
  expect(document.querySelector(".login-page__card")).toBeTruthy();
  expect(document.querySelector(".login-page__card-large")).toBeTruthy();
  expect(document.querySelector(".login-page__eyebrow")).toBeTruthy();
  expect(document.querySelector(".login-page__title-shell")).toBeTruthy();
  expect(document.querySelector(".login-page__field-shell")).toBeTruthy();
  expect(document.querySelector(".login-page__input-shell")).toBeTruthy();
  expect(document.querySelector(".login-page__input-shell-large")).toBeTruthy();
  expect(document.querySelector(".login-page__input-shell--single-line")).toBeTruthy();
  expect(document.querySelector(".login-page__input")).toBeTruthy();
  expect(document.querySelector(".login-page__input-singleline")).toBeTruthy();
  expect(document.querySelector(".login-page__input-large")).toBeTruthy();
  expect(document.querySelector(".login-page__submit-shell")).toBeTruthy();
  expect(document.querySelector(".login-page__submit-shell-refined")).toBeTruthy();
  expect(document.querySelector(".login-page__title-serif")).toBeTruthy();
  expect(document.querySelector(".login-page__type-kicker")).toBeTruthy();
  expect(document.querySelector(".login-page__type-body")).toBeTruthy();
  expect(document.querySelector(".login-page__type-secondary")).toBeTruthy();
  expect(document.querySelector(".login-page__submit-button")).toBeTruthy();
  expect(screen.getByRole("button", { name: "确认登录" })).toBeDisabled();
  expect(screen.queryByText("服务端代理请求")).not.toBeInTheDocument();
  expect(screen.queryByText("隐藏客户端标识")).not.toBeInTheDocument();
  expect(screen.queryByText("Cookie 会话持久化")).not.toBeInTheDocument();
  expect(screen.getByText("Seedance2.0")).toBeInTheDocument();
  expect(document.querySelector(".p-dialog")).toBeFalsy();
});

test("rejects malformed api keys before submit", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LoginPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await screen.findByRole("heading", { name: "登录" });
  const button = screen.getByRole("button", { name: "确认登录" });
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText("Seedance 2.0 API Key"), "1f40b89e-0923-45ba-b791-41879889e80");
  expect(button).toBeDisabled();
  expect(screen.queryByText("API Key 格式不正确")).not.toBeInTheDocument();
});

test("enables login only after a locally valid api key is entered", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LoginPage />
      </BrowserRouter>
    </SessionProvider>
  );

  await screen.findByRole("heading", { name: "登录" });
  const button = screen.getByRole("button", { name: "确认登录" });
  expect(button).toBeDisabled();
  await user.type(screen.getByLabelText("Seedance 2.0 API Key"), "1f40b89e-0923-45ba-b791-41879889e80f");
  expect(button).toBeEnabled();
});

test("renders login copy in english when locale is set to en", async () => {
  window.localStorage.setItem("seedance.locale", "en");

  renderWithPrime(
    <SessionProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LoginPage />
      </BrowserRouter>
    </SessionProvider>
  );

  expect(await screen.findByRole("heading", { name: "Sign In" })).toBeInTheDocument();
  expect(screen.getByLabelText("Seedance 2.0 API Key")).toHaveAttribute("placeholder", "");
  expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
});
