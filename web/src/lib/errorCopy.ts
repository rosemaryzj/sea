import type { Locale } from "../i18n/messages";

export function getGenericTaskFailureMessage(locale: Locale = "zh") {
  return locale === "en"
    ? "Generation is temporarily unavailable. Check model access, inputs, or try again later."
    : "暂时无法生成，请检查模型权限、输入素材或稍后重试。";
}

export function getGenericPreflightFailureMessage(locale: Locale = "zh") {
  return locale === "en"
    ? "This account cannot use video generation right now. Check model access or try again later."
    : "当前账号暂时无法使用视频生成功能，请检查模型权限或稍后重试。";
}

export const GENERIC_TASK_FAILURE_MESSAGE = getGenericTaskFailureMessage();
export const GENERIC_PREFLIGHT_FAILURE_MESSAGE = getGenericPreflightFailureMessage();

function looksLikeProviderError(message: string): boolean {
  return (
    message.includes("Error code:") ||
    message.includes(`{"code"`) ||
    message.includes("request id:") ||
    message.includes("Request id:") ||
    message.includes("InvalidParameter") ||
    message.includes("InputVideoSensitiveContentDetected") ||
    message.includes("ModelNotOpen") ||
    message.includes("InvalidEndpointOrModel")
  );
}

function looksLikeOpaqueTransportError(message: string): boolean {
  return /^[a-z\s-]*failed$/i.test(message.trim());
}

export function sanitizeTaskFailureMessage(message: string, locale: Locale = "zh"): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return "";
  }
  if (looksLikeProviderError(trimmed) || looksLikeOpaqueTransportError(trimmed)) {
    return getGenericTaskFailureMessage(locale);
  }
  return trimmed;
}

export function sanitizeNoticeMessage(message: string, fallback: string): string {
  const trimmed = message.trim();
  if (!trimmed || looksLikeProviderError(trimmed) || looksLikeOpaqueTransportError(trimmed)) {
    return fallback;
  }
  return trimmed;
}
