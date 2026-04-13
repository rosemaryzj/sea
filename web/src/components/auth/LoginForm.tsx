import { useState } from "react";
import { Button } from "primereact/button";
import { InputText } from "primereact/inputtext";
import { useI18n } from "../../i18n/provider";
import { normalizeApiKey, validateApiKey } from "../../lib/session";

type LoginFormProps = {
  onSubmit: (apiKey: string) => Promise<void>;
};

function localizeValidationError(message: string, t: (key: string, fallback?: string, params?: Record<string, string | number>) => string) {
  if (message === "请输入 API Key") {
    return t("login.error.required");
  }
  if (message === "API Key 格式不正确") {
    return t("login.error.format");
  }
  return message;
}

export default function LoginForm({ onSubmit }: LoginFormProps) {
  const { t } = useI18n();
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const validationError = localizeValidationError(validateApiKey(apiKey), t);
  const canSubmit = !submitting && !validationError;

  async function handleSubmit() {
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onSubmit(normalizeApiKey(apiKey));
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t("login.error.submit"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page__card login-page__card-large">
      <div className="login-page__eyebrow login-page__type-kicker">Seedance2.0</div>
      <div className="login-page__title-shell login-page__title-shell--editorial">
        <h1 className="login-page__title login-page__title-serif">{t("login.title")}</h1>
      </div>
      <label className="login-page__label login-page__type-kicker" htmlFor="login-api-key">
        Seedance 2.0 API Key
      </label>
      <div className="login-page__field-shell login-page__input-shell login-page__input-shell--single-line login-page__input-shell-large">
        <InputText
          id="login-api-key"
          value={apiKey}
          onChange={(event) => {
            setApiKey(event.target.value);
            if (error) {
              setError("");
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              void handleSubmit();
            }
          }}
          placeholder={t("login.placeholder")}
          className="login-page__textarea login-page__input login-page__input-singleline login-page__input-large login-page__type-body"
        />
      </div>
      <p className={`login-page__error login-page__type-secondary${error ? " is-visible" : ""}`}>{error || " "}</p>
      <div className="login-page__submit-shell login-page__submit-shell-refined">
        <Button
          label={submitting ? t("login.submitting") : t("login.submit")}
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="login-page__submit-button login-page__type-secondary"
        />
      </div>
    </div>
  );
}
