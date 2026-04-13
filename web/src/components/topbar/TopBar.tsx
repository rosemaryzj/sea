import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../i18n/provider";
import type { ModelValue } from "../../types/app";

type ModelOption = {
  label: string;
  value: ModelValue;
  badge?: string;
  meta?: string;
};

type TopBarFilters = {
  favorite_only: boolean;
  model: string;
  time_range: string;
};

type TopBarProps = {
  models: ModelOption[];
  selectedModel: ModelValue;
  onModelChange: (value: ModelValue) => void;
  onParameterClick: () => void;
  filters: TopBarFilters;
  onFilterChange: (value: TopBarFilters) => void;
  onAuthClick: () => void;
  authLabel: string;
};

const TIME_RANGE_OPTIONS = [
  { labelKey: "topbar.time.today", value: "today" },
  { labelKey: "topbar.time.yesterday", value: "yesterday" },
  { labelKey: "topbar.time.1d", value: "1d" },
  { labelKey: "topbar.time.3d", value: "3d" },
  { labelKey: "topbar.time.7d", value: "7d" },
  { labelKey: "topbar.time.14d", value: "14d" }
];

function resolveModelBadge(badge: string | undefined, t: (key: string, fallback?: string) => string) {
  if (!badge) {
    return "";
  }

  if (badge === "推荐" || badge === "Recommended") {
    return t("topbar.badge.recommended");
  }
  if (badge === "快速" || badge === "Fast") {
    return t("topbar.badge.fast");
  }

  return badge;
}

export default function TopBar({
  models,
  selectedModel,
  onModelChange,
  onParameterClick,
  filters,
  onFilterChange,
  onAuthClick,
  authLabel
}: TopBarProps) {
  const { locale, setLocale, t } = useI18n();
  const [activePanel, setActivePanel] = useState<"model" | "history-model" | "date" | null>(null);
  const shellRef = useRef<HTMLElement | null>(null);
  const panelId = "workspace-model-panel";
  const selectedOption = useMemo(
    () => models.find((item) => item.value === selectedModel) ?? models[0],
    [models, selectedModel]
  );
  const selectedHistoryModelLabel = useMemo(() => {
    if (!filters.model) {
      return t("topbar.historyModelAll");
    }
    return models.find((item) => item.value === filters.model)?.label ?? filters.model;
  }, [filters.model, models, t]);
  const selectedDateLabel = useMemo(
    () => {
      const option = TIME_RANGE_OPTIONS.find((item) => item.value === filters.time_range);
      return option ? t(option.labelKey) : t("topbar.time.1d", "Last 24h");
    },
    [filters.time_range, t]
  );

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!activePanel) {
        return;
      }

      const target = event.target;
      if (target instanceof Node && shellRef.current?.contains(target)) {
        return;
      }

      setActivePanel(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActivePanel(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePanel]);

  return (
    <header className="workspace-topbar workspace-topbar--a2 workspace-topbar--official" ref={shellRef}>
      <div className="workspace-topbar__left">
        <div className="workspace-topbar__model-shell">
          <button
            type="button"
            className={`workspace-topbar__model-trigger workspace-topbar__model-trigger--a2${activePanel === "model" ? " is-open" : ""}`}
            aria-haspopup="dialog"
            aria-expanded={activePanel === "model"}
            aria-controls={panelId}
            onClick={() => setActivePanel((current) => (current === "model" ? null : "model"))}
          >
            <span className="workspace-topbar__model-trigger-surface">
              <span className="workspace-topbar__model-brand" aria-hidden="true" />
              <span className="workspace-topbar__model-copy-main">
                <span className="workspace-topbar__model-name workspace-topbar__model-name-unified workspace-topbar__type-12">
                  {selectedOption?.label ?? selectedModel}
                </span>
                {selectedOption?.meta ? <span className="workspace-topbar__model-meta workspace-topbar__type-12">{selectedOption.meta}</span> : null}
              </span>
              <span className="workspace-topbar__model-arrow-shell" aria-hidden="true">
                <i className={`pi pi-angle-down workspace-topbar__model-arrow${activePanel === "model" ? " is-open" : ""}`} aria-hidden="true" />
              </span>
            </span>
          </button>

          {activePanel === "model" ? (
            <div id={panelId} role="dialog" aria-label={t("topbar.selectModel")} className="workspace-model-panel workspace-model-panel__shell-light">
                <div className="workspace-model-panel__frame workspace-model-panel__frame--a2">
                  <div className="workspace-model-panel__head workspace-model-panel__head-compact">
                    <div className="workspace-model-panel__head-copy">
                      <h2>{t("topbar.selectModel")}</h2>
                    </div>
                  </div>
                  <div className="workspace-model-panel__section">
                  <div className="workspace-model-panel__list-shell workspace-model-panel__list-compact">
                    <span className="workspace-model-panel__list-edge" aria-hidden="true" />
                    <div className="workspace-model-panel__list">
                      {models.map((model) => {
                        const active = model.value === selectedModel;
                        return (
                          <button
                            key={model.value}
                            type="button"
                            className={`workspace-model-panel__item workspace-model-panel__item-compact${active ? " is-active" : ""}`}
                            onClick={() => {
                              onModelChange(model.value);
                              setActivePanel(null);
                            }}
                          >
                            <span className="workspace-model-panel__item-rail workspace-model-panel__item-rail-light" aria-hidden="true" />
                            <span className="workspace-model-panel__item-mark-shell" aria-hidden="true">
                              <span className="workspace-model-panel__item-mark" aria-hidden="true" />
                            </span>
                            <span className="workspace-model-panel__item-copy">
                              <span className="workspace-model-panel__item-copy-main">
                                <span className="workspace-model-panel__item-title workspace-topbar__filter-option-copy-refined workspace-topbar__type-12">
                                  {model.label}
                                </span>
                                {model.badge ? <span className="workspace-model-panel__item-badge workspace-model-panel__item-badge-light">{resolveModelBadge(model.badge, t)}</span> : null}
                              </span>
                            </span>
                            {active ? <i className="pi pi-check workspace-model-panel__item-check workspace-model-panel__item-check-light" aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <span className="workspace-topbar__section-divider" aria-hidden="true" />

        <button type="button" className="workspace-topbar__parameter workspace-topbar__parameter--a2" onClick={onParameterClick}>
          <span className="workspace-topbar__parameter-surface">
            <span className="workspace-topbar__parameter-icon workspace-topbar__parameter-icon-thin" aria-hidden="true">
              <i className="pi pi-sliders-h" aria-hidden="true" />
            </span>
            <span className="workspace-topbar__parameter-copy workspace-topbar__parameter-copy-tight workspace-topbar__type-12">{t("topbar.parameters")}</span>
          </span>
        </button>
      </div>

      <div className="workspace-topbar__right">
        <div className="workspace-topbar__right-filters">
          <button
            type="button"
            className={`workspace-topbar__filter-chip workspace-topbar__filter-chip-refined workspace-topbar__filter-chip--official workspace-topbar__feedback-steady${filters.favorite_only ? " is-active" : ""}`}
            aria-pressed={filters.favorite_only}
            onClick={() => onFilterChange({ ...filters, favorite_only: !filters.favorite_only })}
          >
            <span className={`workspace-topbar__favorite-check${filters.favorite_only ? " is-active" : ""}`} aria-hidden="true">
              {filters.favorite_only ? <i className="pi pi-check" aria-hidden="true" /> : null}
            </span>
            <span className="workspace-topbar__filter-chip-copy workspace-topbar__type-12">{t("topbar.favoritesOnly")}</span>
          </button>

          <span className="workspace-topbar__section-divider workspace-topbar__section-divider--right" aria-hidden="true" />

          <div className="workspace-topbar__filter-shell">
            <button
              type="button"
              className={`workspace-topbar__filter-trigger workspace-topbar__filter-trigger-refined workspace-topbar__filter-trigger--official workspace-topbar__feedback-steady${activePanel === "history-model" ? " is-open" : ""}`}
              aria-haspopup="dialog"
              aria-expanded={activePanel === "history-model"}
              aria-label={`${t("topbar.historyModel")} ${selectedHistoryModelLabel}`}
              onClick={() => setActivePanel((current) => (current === "history-model" ? null : "history-model"))}
            >
              <span className="workspace-topbar__filter-icon workspace-topbar__filter-icon-refined" aria-hidden="true">
                <i className="pi pi-box" aria-hidden="true" />
              </span>
              <span className="workspace-topbar__filter-copy workspace-topbar__filter-copy-unified">
                <span className="workspace-topbar__filter-kicker workspace-topbar__filter-kicker-unified workspace-topbar__type-12">{t("topbar.historyModel")} -</span>
                <span className="workspace-topbar__filter-value workspace-topbar__filter-value-unified workspace-topbar__type-12">{selectedHistoryModelLabel}</span>
              </span>
            </button>
            {activePanel === "history-model" ? (
              <div
                className="workspace-topbar__filter-panel workspace-topbar__filter-panel--a2 workspace-topbar__filter-panel-refined workspace-topbar__filter-panel--model"
                role="dialog"
                aria-label={t("topbar.historyModel")}
              >
                <button
                  type="button"
                  className={`workspace-topbar__filter-option workspace-topbar__filter-option-refined${filters.model === "" ? " is-active" : ""}`}
                  title={t("topbar.historyModelAll")}
                  onClick={() => {
                    onFilterChange({ ...filters, model: "" });
                    setActivePanel(null);
                  }}
                >
                  <span className="workspace-topbar__filter-option-copy-refined workspace-model-panel__item-title workspace-topbar__type-12">
                    {t("topbar.historyModelAll")}
                  </span>
                  {filters.model === "" ? <i className="pi pi-check workspace-topbar__filter-option-check" aria-hidden="true" /> : null}
                </button>
                {models.map((model) => {
                  const active = filters.model === model.value;
                  return (
                    <button
                      key={model.value}
                      type="button"
                      className={`workspace-topbar__filter-option workspace-topbar__filter-option-refined${active ? " is-active" : ""}`}
                      title={model.label}
                      onClick={() => {
                        onFilterChange({ ...filters, model: model.value });
                        setActivePanel(null);
                      }}
                    >
                      <span className="workspace-topbar__filter-option-copy-refined workspace-model-panel__item-title workspace-topbar__type-12">
                        {model.label}
                      </span>
                      {active ? <i className="pi pi-check workspace-topbar__filter-option-check" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <span className="workspace-topbar__section-divider workspace-topbar__section-divider--right" aria-hidden="true" />

          <div className="workspace-topbar__filter-shell">
            <button
              type="button"
              className={`workspace-topbar__filter-trigger workspace-topbar__filter-trigger-refined workspace-topbar__filter-trigger--official workspace-topbar__feedback-steady${activePanel === "date" ? " is-open" : ""}`}
              aria-haspopup="dialog"
              aria-expanded={activePanel === "date"}
              aria-label={`${t("topbar.createdAt")} ${selectedDateLabel}`}
              onClick={() => setActivePanel((current) => (current === "date" ? null : "date"))}
            >
              <span className="workspace-topbar__filter-icon workspace-topbar__filter-icon-refined" aria-hidden="true">
                <i className="pi pi-calendar" aria-hidden="true" />
              </span>
              <span className="workspace-topbar__filter-copy workspace-topbar__filter-copy-unified">
                <span className="workspace-topbar__filter-kicker workspace-topbar__filter-kicker-unified workspace-topbar__type-12">{t("topbar.createdAt")}</span>
              </span>
            </button>
            {activePanel === "date" ? (
              <div
                className="workspace-topbar__filter-panel workspace-topbar__filter-panel--a2 workspace-topbar__filter-panel-refined workspace-topbar__filter-panel--compact"
                role="dialog"
                aria-label={t("topbar.filterDate")}
              >
                {TIME_RANGE_OPTIONS.map((option) => {
                  const active = filters.time_range === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`workspace-topbar__filter-option workspace-topbar__filter-option-refined${active ? " is-active" : ""}`}
                      onClick={() => {
                        onFilterChange({ ...filters, time_range: option.value });
                        setActivePanel(null);
                      }}
                    >
                      <span className="workspace-topbar__filter-option-copy-refined workspace-model-panel__item-title workspace-topbar__type-12">
                        {t(option.labelKey)}
                      </span>
                      {active ? <i className="pi pi-check workspace-topbar__filter-option-check" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          className="workspace-topbar__filter-trigger workspace-topbar__filter-trigger-refined workspace-topbar__feedback-steady"
          aria-label={locale === "zh" ? "EN" : "中文"}
          onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
        >
          <span className="workspace-topbar__filter-copy workspace-topbar__filter-copy-unified">
            <span className="workspace-topbar__filter-kicker workspace-topbar__filter-kicker-unified workspace-topbar__type-12">
              {locale === "zh" ? "EN" : "中文"}
            </span>
          </span>
        </button>

        <button
          type="button"
          className="workspace-topbar__logout workspace-topbar__logout--a2 workspace-topbar__logout--official workspace-topbar__logout--steady workspace-topbar__filter-trigger workspace-topbar__filter-trigger-refined workspace-topbar__feedback-steady"
          onClick={onAuthClick}
        >
          <span className="workspace-topbar__logout-icon workspace-topbar__filter-icon workspace-topbar__filter-icon-refined" aria-hidden="true">
            <i className="pi pi-sign-out" aria-hidden="true" />
          </span>
          <span className="workspace-topbar__logout-copy workspace-topbar__filter-copy workspace-topbar__filter-copy-unified">
            <span className="workspace-topbar__logout-text workspace-topbar__filter-kicker workspace-topbar__filter-kicker-unified workspace-topbar__type-12">
              {authLabel}
            </span>
          </span>
        </button>
      </div>
    </header>
  );
}
