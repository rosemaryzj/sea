import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithPrime } from "../../test/setup";
import TopBar from "./TopBar";

const modelOptions = [
  { label: "Doubao-Seedance-2.0", value: "Doubao-Seedance-2.0", badge: "推荐", meta: "260128" },
  { label: "Doubao-Seedance-2.0-fast", value: "Doubao-Seedance-2.0-fast", badge: "快速", meta: "260128" }
];

test("renders official-like topbar skeleton with model area, filters, and logout", () => {
  renderWithPrime(
    <TopBar
      models={modelOptions}
      selectedModel="Doubao-Seedance-2.0"
      onModelChange={() => undefined}
      onParameterClick={() => undefined}
      filters={{ favorite_only: false, model: "", time_range: "1d" }}
      onFilterChange={() => undefined}
      onAuthClick={() => undefined}
      authLabel="退出"
    />
  );

  expect(document.querySelector(".workspace-topbar--a2")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar--official")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__left")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__right")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__right-filters")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__section-divider")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__model-brand")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__model-meta")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__favorite-check")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout-text")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout-icon")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout-icon .pi-sign-out")).toBeTruthy();

  expect(document.querySelector(".workspace-topbar__model-trigger")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__model-trigger--a2")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__model-trigger-surface")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__model-copy-main")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__parameter-copy")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout--a2")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout.workspace-topbar__filter-trigger")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout.workspace-topbar__filter-trigger-refined")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout.workspace-topbar__logout--steady")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout-copy.workspace-topbar__filter-copy")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__logout-text.workspace-topbar__filter-kicker")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-chip.workspace-topbar__feedback-steady")).toBeTruthy();
  expect(document.querySelectorAll(".workspace-topbar__filter-trigger.workspace-topbar__feedback-steady")).toHaveLength(4);
  expect(document.querySelector(".workspace-topbar__filter-chip")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-trigger")).toBeTruthy();
  expect(document.querySelectorAll(".workspace-topbar__filter-shell")).toHaveLength(2);
  expect(document.querySelector(".workspace-topbar__model-caption")).toBeFalsy();
  expect(document.querySelector(".workspace-topbar__model-mark")).toBeFalsy();
  expect(document.querySelector(".workspace-topbar__model-mark-core")).toBeFalsy();
  expect(document.querySelectorAll("select")).toHaveLength(0);
  expect(screen.getByRole("button", { name: /Doubao-Seedance-2.0/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "模型参数" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /退出/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "仅看收藏" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /视频模型/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /生成日期/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "EN" })).toBeInTheDocument();
  expect(screen.queryByText("Seedance Workspace")).not.toBeInTheDocument();
  expect(screen.queryByText("服务端代理")).not.toBeInTheDocument();
});

test("opens the model panel, switches models, and closes on escape", async () => {
  const user = userEvent.setup();
  const onModelChange = vi.fn();

  renderWithPrime(
    <TopBar
      models={modelOptions}
      selectedModel="Doubao-Seedance-2.0"
      onModelChange={onModelChange}
      onParameterClick={() => undefined}
      filters={{ favorite_only: false, model: "", time_range: "1d" }}
      onFilterChange={() => undefined}
      onAuthClick={() => undefined}
      authLabel="退出"
    />
  );

  await user.click(screen.getByRole("button", { name: /Doubao-Seedance-2.0/i }));

  expect(screen.getByText("选择模型")).toBeInTheDocument();
  expect(document.querySelector(".workspace-model-panel")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__shell-light")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__frame--a2")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__frame")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__head-compact")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__list-shell")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__list-compact")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__list-edge")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-compact")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-mark-shell")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-rail")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-copy-main")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-title.workspace-topbar__type-12")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-title.workspace-topbar__filter-option-copy-refined")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-badge-light")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__item-check-light")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__section")).toBeTruthy();
  expect(document.querySelector(".workspace-model-panel__close-ring")).toBeFalsy();
  expect(screen.queryByRole("button", { name: "关闭模型选择" })).not.toBeInTheDocument();
  expect(screen.queryByText("VIDEO MODEL")).not.toBeInTheDocument();
  expect(screen.queryByText("视频生成")).not.toBeInTheDocument();
  expect(screen.getAllByText("Doubao-Seedance-2.0-fast").length).toBeGreaterThan(0);

  await user.click(screen.getByRole("button", { name: /Doubao-Seedance-2.0-fast/i }));
  expect(onModelChange).toHaveBeenCalledWith("Doubao-Seedance-2.0-fast");
  expect(screen.queryByText("选择模型")).not.toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /Doubao-Seedance-2.0/i }));
  await user.keyboard("{Escape}");
  expect(screen.queryByText("选择模型")).not.toBeInTheDocument();
});

test("opens history filters with custom panels and applies selections", async () => {
  const user = userEvent.setup();
  const onFilterChange = vi.fn();

  renderWithPrime(
    <TopBar
      models={modelOptions}
      selectedModel="Doubao-Seedance-2.0"
      onModelChange={() => undefined}
      onParameterClick={() => undefined}
      filters={{ favorite_only: false, model: "", time_range: "1d" }}
      onFilterChange={onFilterChange}
      onAuthClick={() => undefined}
      authLabel="退出"
    />
  );

  await user.click(screen.getByRole("button", { name: "仅看收藏" }));
  expect(onFilterChange).toHaveBeenCalledWith({ favorite_only: true, model: "", time_range: "1d" });

  await user.click(screen.getByRole("button", { name: /视频模型/i }));
  expect(document.querySelector(".workspace-topbar__filter-panel")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-panel--a2")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-panel-refined")).toBeTruthy();
  expect(document.querySelectorAll(".workspace-topbar__filter-option-refined").length).toBeGreaterThan(0);
  expect(document.querySelectorAll(".workspace-topbar__filter-option-copy-refined").length).toBeGreaterThan(0);
  expect(document.querySelector(".workspace-topbar__filter-option-copy-refined.workspace-model-panel__item-title")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-option-copy-refined.workspace-topbar__type-12")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-option-check")).toBeTruthy();
  expect(screen.getByRole("button", { name: "全部模型" })).toBeInTheDocument();
  await user.click(screen.getAllByRole("button", { name: "Doubao-Seedance-2.0-fast" }).at(-1)!);
  expect(onFilterChange).toHaveBeenCalledWith({ favorite_only: false, model: "Doubao-Seedance-2.0-fast", time_range: "1d" });

  await user.click(screen.getByRole("button", { name: /生成日期/i }));
  expect(document.querySelector(".workspace-topbar__filter-panel--compact")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-panel--a2")).toBeTruthy();
  expect(document.querySelector(".workspace-topbar__filter-panel-refined")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "最近7天" }));
  expect(onFilterChange).toHaveBeenCalledWith({ favorite_only: false, model: "", time_range: "7d" });
});

test("switches topbar copy to english from the locale toggle", async () => {
  const user = userEvent.setup();

  renderWithPrime(
    <TopBar
      models={modelOptions}
      selectedModel="Doubao-Seedance-2.0"
      onModelChange={() => undefined}
      onParameterClick={() => undefined}
      filters={{ favorite_only: false, model: "", time_range: "1d" }}
      onFilterChange={() => undefined}
      onAuthClick={() => undefined}
      authLabel="退出"
    />
  );

  await user.click(screen.getByRole("button", { name: "EN" }));

  expect(screen.getByRole("button", { name: "Model Params" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Favorites only" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Video model/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Created/i })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: /Doubao-Seedance-2.0/i }));
  expect(screen.getByText("Choose model")).toBeInTheDocument();
  expect(screen.getByText("Recommended")).toBeInTheDocument();
  expect(screen.getByText("Fast")).toBeInTheDocument();
});
