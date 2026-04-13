import type {
  ApiEnvelope,
  AssetPayload,
  CreateVideoTaskRequest,
  LoginPayload,
  ListVideoTaskFilters,
  ModelCapabilityListPayload,
  PreflightPayload,
  SessionPayload,
  UploadAssetUsage,
  VideoTaskPayload
} from "../types/api";

const API_PREFIX = "/api/v1";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const headers = new Headers(init?.headers ?? {});

  if (!isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_PREFIX}${path}`, {
    ...init,
    credentials: "include",
    headers
  });

  const payload = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok || payload.code !== 0) {
    throw new Error(payload.message || "请求失败");
  }

  return payload.data;
}

export async function getSession(): Promise<SessionPayload> {
  return request<SessionPayload>("/auth/session", { method: "GET" });
}

export async function getModelCapabilities(): Promise<ModelCapabilityListPayload> {
  return request<ModelCapabilityListPayload>("/models/capabilities", { method: "GET" });
}

export async function login(apiKey: string): Promise<LoginPayload> {
  return request<LoginPayload>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ api_key: apiKey })
  });
}

export async function logout(_sessionToken?: string): Promise<void> {
  await request<Record<string, never>>("/auth/logout", {
    method: "POST"
  });
}

export async function uploadAsset(
  sessionTokenOrFile: string | File,
  fileOrUsage: File | UploadAssetUsage,
  maybeUsage?: UploadAssetUsage
): Promise<AssetPayload> {
  const file = sessionTokenOrFile instanceof File ? sessionTokenOrFile : (fileOrUsage as File);
  const usage = (sessionTokenOrFile instanceof File ? fileOrUsage : maybeUsage) as UploadAssetUsage;
  const body = new FormData();
  body.append("file", file);
  body.append("usage", usage);

  return request<AssetPayload>("/assets", {
    method: "POST",
    body
  });
}

export async function createVideoTask(
  sessionTokenOrPayload: string | CreateVideoTaskRequest,
  maybePayload?: CreateVideoTaskRequest
): Promise<VideoTaskPayload> {
  const payload = typeof sessionTokenOrPayload === "string" ? maybePayload : sessionTokenOrPayload;

  return request<VideoTaskPayload>("/video-tasks", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function preflightVideoTask(payload: CreateVideoTaskRequest): Promise<PreflightPayload> {
  return request<PreflightPayload>("/video-tasks/preflight", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function createEditVideoTask(payload: CreateVideoTaskRequest): Promise<VideoTaskPayload> {
  return request<VideoTaskPayload>("/video-tasks/edit", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function createExtendVideoTask(payload: CreateVideoTaskRequest): Promise<VideoTaskPayload> {
  return request<VideoTaskPayload>("/video-tasks/extend", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export async function getVideoTask(sessionTokenOrTaskID: string, maybeTaskID?: string): Promise<VideoTaskPayload> {
  const taskID = maybeTaskID ?? sessionTokenOrTaskID;

  return request<VideoTaskPayload>(`/video-tasks/${taskID}`, {
    method: "GET"
  });
}

export async function listVideoTasks(filters: ListVideoTaskFilters = {}): Promise<VideoTaskPayload[]> {
  const params = new URLSearchParams();
  if (filters.page !== undefined) {
    params.set("page", String(filters.page));
  }
  if (filters.page_size !== undefined) {
    params.set("page_size", String(filters.page_size));
  } else {
    params.set("limit", String(filters.limit ?? 10));
  }
  if (filters.status) {
    params.set("status", filters.status);
  }
  if (filters.model) {
    params.set("model", filters.model);
  }
  if (filters.favorite_only) {
    params.set("favorite_only", "1");
  }
  if (filters.time_range) {
    params.set("time_range", filters.time_range);
  }

  return request<VideoTaskPayload[]>(`/video-tasks?${params.toString()}`, {
    method: "GET"
  });
}

export async function persistVideoTask(taskID: string): Promise<VideoTaskPayload> {
  return request<VideoTaskPayload>(`/video-tasks/${taskID}/persist`, {
    method: "POST"
  });
}

export async function deleteVideoTask(taskID: string): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(`/video-tasks/${taskID}`, {
    method: "DELETE"
  });
}
