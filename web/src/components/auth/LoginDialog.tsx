import { useEffect, useMemo, useState } from "react";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { login as loginRequest } from "../../lib/api";
import { normalizeApiKey, validateApiKey } from "../../lib/session";

type LoginDialogProps = {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  submitter?: (apiKey: string) => Promise<{ authenticated: boolean }>;
};

export default function LoginDialog({
  open,
  onClose,
  onSuccess,
  submitter = loginRequest
}: LoginDialogProps) {
  const [apiKey, setApiKey] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setApiKey("");
      setSubmitting(false);
      setError("");
    }
  }, [open]);

  const helperText = useMemo(() => {
    if (error) {
      return error;
    }
    return "API Key 仅保存在服务端内存 Session 中。";
  }, [error]);

  async function handleSubmit() {
    const validationError = validateApiKey(apiKey);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await submitter(normalizeApiKey(apiKey));
      onSuccess();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "登录失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      visible={open}
      onHide={onClose}
      closable={!submitting}
      dismissableMask={!submitting}
      showHeader={false}
      className="login-dialog"
      contentClassName="login-dialog__content"
      maskClassName="login-dialog__mask"
    >
      <div className="login-dialog__surface">
        <div className="login-dialog__header">
          <div>
            <span className="login-dialog__eyebrow">安全登录</span>
            <h2 className="login-dialog__title">登录</h2>
          </div>
          <Button text icon="pi pi-times" aria-label="关闭登录弹窗" onClick={onClose} disabled={submitting} />
        </div>
        <div className="login-dialog__body">
          <p className="login-dialog__intro">输入你的火山 API Key，后续前端仅使用服务端 Session Token 发起请求。</p>
          <label className="login-dialog__label" htmlFor="api-key-input">
            API Key
          </label>
          <InputText
            id="api-key-input"
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder="请输入火山引擎 API Key"
            className="login-dialog__input"
            autoFocus
          />
          <p className={`login-dialog__helper${error ? " is-error" : ""}`}>{helperText}</p>
          <div className="login-dialog__actions">
            <Button label={submitting ? "提交中..." : "确认"} onClick={handleSubmit} disabled={submitting} />
          </div>
        </div>
      </div>
    </Dialog>
  );
}
