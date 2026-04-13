const API_KEY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function normalizeApiKey(value: string) {
  return value.trim();
}

export function validateApiKey(value: string) {
  const normalized = normalizeApiKey(value);

  if (!normalized) {
    return "请输入 API Key";
  }

  if (!API_KEY_PATTERN.test(normalized)) {
    return "API Key 格式不正确";
  }

  return "";
}
