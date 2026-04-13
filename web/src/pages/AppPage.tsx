import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/provider";
import Chatbox from "../components/chatbox/Chatbox";
import ParameterDrawer from "../components/drawer/ParameterDrawer";
import SideNotice from "../components/feedback/SideNotice";
import MessageStream from "../components/results/MessageStream";
import TopBar from "../components/topbar/TopBar";
import useTaskPolling from "../hooks/useTaskPolling";
import useTaskStream from "../hooks/useTaskStream";
import {
  FALLBACK_MODEL_CAPABILITIES,
  MODEL_OPTIONS,
  createCapabilityRuntime,
  createDefaultParamsForModelAndMode,
  getModeCapability,
  normalizeParamsForModelAndMode,
  type ModelCapabilityMap
} from "../lib/modelCapabilities";
import useSession from "../hooks/useSession";
import { calculateTokenEstimate, getModelPricePerThousand } from "../lib/estimate";
import { downloadTaskVideo } from "../lib/download";
import { createEditVideoTask, createExtendVideoTask, createVideoTask, deleteVideoTask, getModelCapabilities, getVideoTask, listVideoTasks, persistVideoTask, preflightVideoTask, uploadAsset } from "../lib/api";
import { getGenericPreflightFailureMessage, getGenericTaskFailureMessage, sanitizeNoticeMessage, sanitizeTaskFailureMessage } from "../lib/errorCopy";
import { buildTaskRequestPayload } from "../lib/taskRequest";
import { buildReplaySnapshot, resolveReplayMode } from "../lib/replay";
import { appendMentionLabels, collectMentionedAssetIDs, extractMentionTokens, removeMentionFromPrompt, replaceMentionLabels } from "../lib/mentions";
import { classifySeedOrigin, generateAutoSeed, normalizeSeedInput } from "../lib/seed";
import type { AssetKind, AssetSlot, ComposerAsset, GenerationMode, GenerationOperation, GenerationParams, ModelValue, SeedOrigin, TaskItem } from "../types/app";
import type { UploadAssetUsage, VideoTaskPayload } from "../types/api";
import { createEmptyRichComposerDoc } from "../components/chatbox/editor/editorTypes";
import { deserializePrompt } from "../components/chatbox/editor/deserializePrompt";

const defaultModel: ModelValue = MODEL_OPTIONS[0].value;
const defaultParams: GenerationParams = createDefaultParamsForModelAndMode(defaultModel, "reference");
const defaultTaskFilters = {
  favorite_only: false,
  model: "",
  time_range: "1d"
};
const HISTORY_PAGE_SIZE = 20;

type TaskMetadata = Partial<GenerationParams> & {
  mode?: GenerationMode;
  operation?: GenerationOperation;
  base_video_url?: string;
  extend_seconds?: number;
  generate_audio?: boolean;
  service_tier?: string;
  watermark?: boolean;
  camera_fixed?: boolean;
  return_last_frame?: boolean;
  web_search?: boolean;
  execution_expires_after?: number;
  seed?: number | string;
};

let uniqueKeyCounter = 0;

function generateUniqueKey(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  uniqueKeyCounter += 1;
  return `${prefix}-${Date.now()}-${uniqueKeyCounter}-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveNoticeMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? sanitizeNoticeMessage(error.message, fallback) : fallback;
}

function mapTask(payload: VideoTaskPayload, parameters: GenerationParams, batchKey?: string): TaskItem {
  const estimatedTokens = payload.estimated_tokens ?? Math.round(calculateTokenEstimate(parameters) / Math.max(parameters.count, 1));
  const actualTokens = payload.actual_tokens ?? 0;
  const displayTokens = payload.display_tokens ?? (actualTokens || estimatedTokens);
  const replaySnapshot = buildReplaySnapshot(payload);

  return {
    id: payload.id,
    batchKey,
    status:
      payload.status === "succeeded" ||
      payload.status === "failed" ||
      payload.status === "processing" ||
      payload.status === "creating" ||
      payload.status === "submitted"
        ? payload.status
        : "submitted",
    prompt: payload.prompt,
    replayPromptBody: replaySnapshot.promptBody,
    replayAssets: replaySnapshot.assets,
    replaySeedOrigin: replaySnapshot.seedOrigin,
    operation: replaySnapshot.operation,
    baseVideoUrl: replaySnapshot.baseVideoUrl,
    extendSeconds: replaySnapshot.extendSeconds,
    model: payload.model,
    executedModel: payload.executed_model,
    resultVideoUrl: payload.result_video_url,
    lastFrameUrl: payload.last_frame_url || "",
    fallbackUsed: payload.fallback_used,
    fallbackReason: sanitizeTaskFailureMessage(payload.fallback_reason),
    persistentObjectKey: payload.persistent_object_key ?? "",
    persistentStorageProvider: payload.persistent_storage_provider ?? "",
    estimatedTokens,
    actualTokens,
    displayTokens,
    polledAt: payload.polled_at,
    refreshHint: payload.refresh_hint
      ? {
        phase: payload.refresh_hint.phase,
        nextPollAfterMs: payload.refresh_hint.next_poll_after_ms
      }
      : undefined,
    createdAt: payload.created_at,
    parameters
  };
}

function canonicalizeComposerAssetLabels(assets: ComposerAsset[]): ComposerAsset[] {
  const counters = {
    image: 0,
    video: 0,
    audio: 0
  };

  return assets.map((asset) => {
    if (asset.slot === "first_frame") {
      return { ...asset, label: "首帧1" };
    }
    if (asset.slot === "last_frame") {
      return { ...asset, label: "尾帧1" };
    }

    counters[asset.slot] += 1;
    const prefix = asset.slot === "image" ? "图片" : asset.slot === "video" ? "视频" : "音频";
    return { ...asset, label: `${prefix}${counters[asset.slot]}` };
  });
}

function normalizeComposerAssets(assets: ComposerAsset[]): ComposerAsset[] {
  return canonicalizeComposerAssetLabels(assets).map((asset, index) => ({
    ...asset,
    id: asset.id || generateUniqueKey(`asset-${asset.slot}-${index}`)
  }));
}

function resolveUploadUsage(asset: ComposerAsset): UploadAssetUsage {
  if (asset.slot === "first_frame") {
    return "first-frame";
  }
  if (asset.slot === "last_frame") {
    return "last-frame";
  }
  return "reference";
}

function parseTaskMetadata(rawProviderResponseJSON: string): TaskMetadata | null {
  if (!rawProviderResponseJSON || !rawProviderResponseJSON.trim()) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawProviderResponseJSON) as TaskMetadata;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function resolveTaskParameters(payload: VideoTaskPayload, capabilityMap: ModelCapabilityMap = FALLBACK_MODEL_CAPABILITIES): GenerationParams {
  const model = ((payload.executed_model || payload.model || defaultModel) as ModelValue);
  const mode = resolveReplayMode(payload);
  const taskDefaults = createDefaultParamsForModelAndMode(model, mode, undefined, capabilityMap);
  const metadata = parseTaskMetadata(payload.replay_metadata_json || payload.raw_provider_response_json);
  const modeCapability = getModeCapability(model, mode, capabilityMap);
  const hasWatermarkMetadata = typeof metadata?.watermark === "boolean";
  const hasCameraFixedMetadata = typeof metadata?.cameraFixed === "boolean" || typeof metadata?.camera_fixed === "boolean";

  const normalized = normalizeParamsForModelAndMode(model, mode, {
    ...taskDefaults,
    ...(metadata ?? {}),
    mode,
    generateAudio: metadata?.generateAudio ?? metadata?.generate_audio ?? taskDefaults.generateAudio,
    serviceTier: metadata?.serviceTier === true ? true : metadata?.service_tier === "high" ? true : taskDefaults.serviceTier,
    watermark: metadata?.watermark ?? taskDefaults.watermark,
    cameraFixed: metadata?.cameraFixed ?? metadata?.camera_fixed ?? taskDefaults.cameraFixed,
    returnLastFrame: metadata?.returnLastFrame ?? metadata?.return_last_frame ?? taskDefaults.returnLastFrame,
    webSearch: metadata?.webSearch ?? metadata?.web_search ?? taskDefaults.webSearch,
    timeout: metadata?.timeout ?? metadata?.execution_expires_after ?? taskDefaults.timeout,
    seed: typeof metadata?.seed === "number" ? String(metadata.seed) : metadata?.seed ?? taskDefaults.seed
  }, capabilityMap);

  return {
    ...normalized,
    watermark: modeCapability.supportsWatermark && hasWatermarkMetadata ? normalized.watermark : undefined,
    cameraFixed: modeCapability.supportsCameraFixed && hasCameraFixedMetadata ? normalized.cameraFixed : undefined
  };
}

function clampDurationForParams(value: number): GenerationParams["duration"] {
  const normalized = Math.max(4, Math.min(15, Math.round(value)));
  return normalized as GenerationParams["duration"];
}

function getExtendSecondsBounds(model: ModelValue, mode: GenerationMode, capabilityMap: ModelCapabilityMap) {
  const capability = getModeCapability(model, mode, capabilityMap);
  const sortedDurations = [...capability.supportedDurations].sort((left, right) => left - right);
  const min = sortedDurations[0] ?? capability.defaultDuration;
  const max = sortedDurations[sortedDurations.length - 1] ?? min;

  return {
    min,
    max,
    defaultValue: min
  };
}

function clampExtendSeconds(value: number, bounds: { min: number; max: number }) {
  return Math.max(bounds.min, Math.min(bounds.max, Math.round(value)));
}

function buildEditorAssets(
  uploadedAssets: ComposerAsset[],
  baseVideoAsset: ComposerAsset | null,
  operation: GenerationOperation
): ComposerAsset[] {
  if (operation === "generate" || !baseVideoAsset) {
    return uploadedAssets;
  }
  return [baseVideoAsset, ...uploadedAssets];
}

function buildEditorPrompt(
  promptBody: string,
  baseVideoAsset: ComposerAsset | null,
  operation: GenerationOperation
): string {
  if (operation === "generate" || !baseVideoAsset) {
    return promptBody;
  }

  const token = `@${baseVideoAsset.label}`;
  const trimmedPrompt = promptBody.trim();
  if (!trimmedPrompt) {
    return token;
  }
  if (trimmedPrompt.includes(token)) {
    return promptBody;
  }
  return `${token} ${trimmedPrompt}`;
}

export function mergeTaskUpdate(current: TaskItem[], task: TaskItem): TaskItem[] {
  let hasMatch = false;
  const next = current.map((item) => {
    if (item.id !== task.id) {
      return item;
    }
    hasMatch = true;
    return task;
  });
  return hasMatch ? next : current;
}

function mergeHistoryTasks(current: TaskItem[], remoteTasks: TaskItem[], options?: { append?: boolean }): TaskItem[] {
  const append = options?.append ?? false;
  const localDraftTasks = current.filter((item) => item.id.startsWith("draft-") || item.status === "creating");

  if (!append) {
    const merged = [...remoteTasks];
    localDraftTasks.forEach((draftTask) => {
      if (!merged.some((item) => item.id === draftTask.id)) {
        merged.push(draftTask);
      }
    });

    return merged.sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
  }

  const mergedByID = new Map<string, TaskItem>();
  current.forEach((item) => {
    mergedByID.set(item.id, item);
  });
  remoteTasks.forEach((item) => {
    mergedByID.set(item.id, item);
  });

  return Array.from(mergedByID.values()).sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
}

export default function AppPage() {
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const session = useSession();
  const streamRef = useRef<HTMLElement | null>(null);
  const [modelOptions, setModelOptions] = useState(MODEL_OPTIONS);
  const [capabilityMap, setCapabilityMap] = useState<ModelCapabilityMap>(FALLBACK_MODEL_CAPABILITIES);
  const [selectedModel, setSelectedModel] = useState<ModelValue>(defaultModel);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [params, setParams] = useState<GenerationParams>(defaultParams);
  const [composerOperation, setComposerOperation] = useState<GenerationOperation>("generate");
  const [baseVideoAsset, setBaseVideoAsset] = useState<ComposerAsset | null>(null);
  const [extendSeconds, setExtendSeconds] = useState<number>(() => getExtendSecondsBounds(defaultModel, defaultParams.mode, FALLBACK_MODEL_CAPABILITIES).defaultValue);
  const [composerSeedOrigin, setComposerSeedOrigin] = useState<SeedOrigin>("auto");
  const [promptBody, setPromptBody] = useState("");
  const [editorDoc, setEditorDoc] = useState(() => createEmptyRichComposerDoc());
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [uploadedAssets, setUploadedAssets] = useState<ComposerAsset[]>([]);
  const [mentionedAssetIDs, setMentionedAssetIDs] = useState<string[]>([]);
  const promptBodyRef = useRef(promptBody);
  const uploadedAssetsRef = useRef(uploadedAssets);
  const baseVideoAssetRef = useRef(baseVideoAsset);
  const composerOperationRef = useRef(composerOperation);
  const [taskFilters, setTaskFilters] = useState<{
    favorite_only: boolean;
    model: string;
    time_range: string;
  }>(defaultTaskFilters);
  const [persistingTaskIDs, setPersistingTaskIDs] = useState<string[]>([]);
  const [persistSuccessTaskIDs, setPersistSuccessTaskIDs] = useState<string[]>([]);
  const [deletingTaskIDs, setDeletingTaskIDs] = useState<string[]>([]);
  const [refreshingTaskIDs, setRefreshingTaskIDs] = useState<string[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyPage, setHistoryPage] = useState(1);
  const [sideNotice, setSideNotice] = useState("");
  const selectedModelRef = useRef(selectedModel);
  const previousTaskCountRef = useRef(0);
  const historyRequestRef = useRef(0);

  useEffect(() => {
    selectedModelRef.current = selectedModel;
  }, [selectedModel]);

  useEffect(() => {
    promptBodyRef.current = promptBody;
  }, [promptBody]);

  useEffect(() => {
    uploadedAssetsRef.current = uploadedAssets;
  }, [uploadedAssets]);

  useEffect(() => {
    baseVideoAssetRef.current = baseVideoAsset;
  }, [baseVideoAsset]);

  useEffect(() => {
    composerOperationRef.current = composerOperation;
  }, [composerOperation]);

  const activeModeCapability = useMemo(
    () => getModeCapability(selectedModel, params.mode, capabilityMap),
    [capabilityMap, params.mode, selectedModel]
  );
  const activeExtendBounds = useMemo(
    () => getExtendSecondsBounds(selectedModel, params.mode, capabilityMap),
    [capabilityMap, params.mode, selectedModel]
  );

  const tokenEstimate = useMemo(() => calculateTokenEstimate(params), [params]);
  const priceEstimate = useMemo(
    () => `¥${getModelPricePerThousand(selectedModel).toFixed(3)} / ${locale === "en" ? "k Tokens" : "千 Tokens"}`,
    [locale, selectedModel]
  );
  const seedError = useMemo(() => normalizeSeedInput(params.seed).error, [params.seed]);
  const historyFailureMessage = t("app.notice.history");
  const uploadFailureMessage = t("app.notice.upload");
  const persistFailureMessage = t("app.notice.persist");
  const deleteFailureMessage = t("app.notice.delete");
  const refreshFailureMessage = t("app.notice.refresh");
  const logoutFailureMessage = t("app.notice.logout");
  const genericPreflightFailureMessage = getGenericPreflightFailureMessage(locale);
  const genericTaskFailureMessage = getGenericTaskFailureMessage(locale);

  useEffect(() => {
    let active = true;

    async function loadCapabilities() {
      try {
        const payload = await getModelCapabilities();
        if (!active) {
          return;
        }

        const runtime = createCapabilityRuntime(payload);
        const nextModel = runtime.options.some((item) => item.value === selectedModelRef.current)
          ? selectedModelRef.current
          : runtime.options[0]?.value ?? defaultModel;

        setModelOptions(runtime.options);
        setCapabilityMap(runtime.capabilityMap);
        setSelectedModel(nextModel);
        const nextParams = createDefaultParamsForModelAndMode(nextModel, params.mode, undefined, runtime.capabilityMap);
        setParams(nextParams);
        setComposerSeedOrigin(classifySeedOrigin(nextParams.seed));
        setExtendSeconds((current) => clampExtendSeconds(current, getExtendSecondsBounds(nextModel, nextParams.mode, runtime.capabilityMap)));
      } catch {
        if (active) {
          setModelOptions(MODEL_OPTIONS);
          setCapabilityMap(FALLBACK_MODEL_CAPABILITIES);
        }
      }
    }

    void loadCapabilities();
    return () => {
      active = false;
    };
  }, [params.mode]);

  const pushSideNotice = useCallback((message: string) => {
    setSideNotice(message);
    window.setTimeout(() => {
      setSideNotice((current) => (current === message ? "" : current));
    }, 4200);
  }, []);

  useEffect(() => {
    let active = true;
    const requestID = historyRequestRef.current + 1;
    historyRequestRef.current = requestID;
    setHistoryLoading(true);
    setHistoryPage(1);

    async function loadTasks() {
      try {
        const items = await listVideoTasks({
          page: 1,
          page_size: HISTORY_PAGE_SIZE,
          favorite_only: taskFilters.favorite_only,
          model: taskFilters.model,
          time_range: taskFilters.time_range
        });
        if (!active) {
          return;
        }

        const safeItems = Array.isArray(items) ? items : [];
        const nextTasks = safeItems
          .map((item) => mapTask(item, resolveTaskParameters(item, capabilityMap)))
          .sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
        setTasks((current) => mergeHistoryTasks(current, nextTasks));
        setHistoryHasMore(safeItems.length === HISTORY_PAGE_SIZE);
      } catch (error) {
        // Keep the current list rendered on filter reload errors to avoid full-stage flashes.
        if (active && historyRequestRef.current === requestID) {
          pushSideNotice(resolveNoticeMessage(error, historyFailureMessage));
        }
      } finally {
        if (active && historyRequestRef.current === requestID) {
          window.requestAnimationFrame(() => {
            setHistoryLoading(false);
          });
        }
      }
    }

    void loadTasks();
    return () => {
      active = false;
    };
  }, [capabilityMap, historyFailureMessage, pushSideNotice, taskFilters]);

  const handleLoadMoreTasks = useCallback(async () => {
    if (historyLoadingMore || historyLoading || !historyHasMore) {
      return;
    }

    const nextPage = historyPage + 1;
    setHistoryLoadingMore(true);

    try {
      const items = await listVideoTasks({
        page: nextPage,
        page_size: HISTORY_PAGE_SIZE,
        favorite_only: taskFilters.favorite_only,
        model: taskFilters.model,
        time_range: taskFilters.time_range
      });

      const safeItems = Array.isArray(items) ? items : [];
      const nextTasks = safeItems
        .map((item) => mapTask(item, resolveTaskParameters(item, capabilityMap)))
        .sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());

      setTasks((current) => mergeHistoryTasks(current, nextTasks, { append: true }));
      setHistoryPage(nextPage);
      setHistoryHasMore(safeItems.length === HISTORY_PAGE_SIZE);
    } catch (error) {
      pushSideNotice(resolveNoticeMessage(error, historyFailureMessage));
    } finally {
      setHistoryLoadingMore(false);
    }
  }, [capabilityMap, historyFailureMessage, historyHasMore, historyLoading, historyLoadingMore, historyPage, pushSideNotice, taskFilters]);

  const handleTaskUpdate = useCallback((task: TaskItem) => {
    setTasks((current) => mergeTaskUpdate(current, task));
  }, []);

  const hasPendingTasks = useMemo(
    () => tasks.some((task) => task.status === "submitted" || task.status === "processing"),
    [tasks]
  );

  const streamEnabled = session.isAuthenticated && hasPendingTasks;

  const handleStreamTask = useCallback((_: string, payload: VideoTaskPayload) => {
    const parameters = resolveTaskParameters(payload, capabilityMap);
    handleTaskUpdate(mapTask(payload, parameters));
  }, [capabilityMap, handleTaskUpdate]);

  useTaskStream({
    enabled: streamEnabled,
    onTask: handleStreamTask,
    onTransportChange: () => undefined
  });

  useTaskPolling({
    tasks,
    onTaskUpdate: handleTaskUpdate,
    enabled: session.isAuthenticated && hasPendingTasks
  });

  useEffect(() => {
    const node = streamRef.current;
    if (!node) {
      return;
    }
    if (tasks.length > previousTaskCountRef.current) {
      window.requestAnimationFrame(() => {
        node.scrollTop = node.scrollHeight;
      });
    }
    previousTaskCountRef.current = tasks.length;
  }, [tasks.length]);

  async function handleLogout() {
    try {
      await session.logout();
      navigate("/login", { replace: true });
    } catch (error) {
      pushSideNotice(resolveNoticeMessage(error, logoutFailureMessage));
    }
  }

  function handleModelChange(nextModel: ModelValue) {
    setSelectedModel(nextModel);
    const nextParams = createDefaultParamsForModelAndMode(nextModel, params.mode, undefined, capabilityMap);
    setParams(nextParams);
    setComposerSeedOrigin(classifySeedOrigin(nextParams.seed));
    setExtendSeconds((current) => clampExtendSeconds(current, getExtendSecondsBounds(nextModel, nextParams.mode, capabilityMap)));
  }

  function handleModeChange(nextMode: GenerationMode) {
    setUploadedAssets([]);
    uploadedAssetsRef.current = [];
    setMentionedAssetIDs([]);
    setPromptBody("");
    promptBodyRef.current = "";
    setEditorDoc(createEmptyRichComposerDoc());
    setComposerOperation("generate");
    composerOperationRef.current = "generate";
    setBaseVideoAsset(null);
    baseVideoAssetRef.current = null;
    const nextParams = createDefaultParamsForModelAndMode(selectedModel, nextMode, undefined, capabilityMap);
    setExtendSeconds(getExtendSecondsBounds(selectedModel, nextMode, capabilityMap).defaultValue);
    setParams(nextParams);
    setComposerSeedOrigin(classifySeedOrigin(nextParams.seed));
  }

  async function handleUpload(slot: AssetSlot, kind: AssetKind, files: File[]) {
    if (files.length === 0) {
      return;
    }

    const slotLimit = activeModeCapability.assetLimits[slot] ?? 0;
    const currentAssets = uploadedAssetsRef.current.filter((asset) => asset.slot === slot);
    const remaining = Math.max(slotLimit - (slot === "first_frame" || slot === "last_frame" ? 0 : currentAssets.length), 0);
    const nextFiles = (slot === "first_frame" || slot === "last_frame" ? files.slice(0, 1) : files.slice(0, remaining));
    if (nextFiles.length === 0) {
      return;
    }

    let uploadedPayloads;
    try {
      uploadedPayloads = await Promise.all(
        nextFiles.map((file) => uploadAsset(file, resolveUploadUsage({ id: "", slot, kind, label: "", file } as ComposerAsset)))
      );
    } catch (error) {
      pushSideNotice(resolveNoticeMessage(error, uploadFailureMessage));
      return;
    }

    const currentComposerAssets = uploadedAssetsRef.current;
    const nextAssets = uploadedPayloads.map((payload, index) => ({
      id: payload.asset_id || generateUniqueKey(`asset-${slot}-${index}`),
      assetId: payload.asset_id,
      slot,
      kind: (payload.kind as AssetKind) || kind,
      label:
        slot === "first_frame"
            ? "首帧1"
          : slot === "last_frame"
            ? "尾帧1"
            : `${kind === "image" ? "图片" : kind === "video" ? "视频" : "音频"}${currentComposerAssets.filter((asset) => asset.slot === slot).length + index + 1}`,
      source: "uploaded" as const,
      url: payload.url,
      previewUrl: payload.preview_url ?? payload.url,
      objectKey: payload.object_key
    }));

    const uploadedIDSet = new Set(nextAssets.map((asset) => asset.id));
    const mergedAssets = slot === "first_frame" || slot === "last_frame"
      ? normalizeComposerAssets([...currentComposerAssets.filter((asset) => asset.slot !== slot), ...nextAssets])
      : normalizeComposerAssets([...currentComposerAssets, ...nextAssets]);
    const uploadedLabels = mergedAssets
      .filter((asset) => uploadedIDSet.has(asset.id))
      .map((asset) => asset.label);
    const nextPrompt = appendMentionLabels(promptBodyRef.current, uploadedLabels);
    const nextBaseVideoAsset = baseVideoAssetRef.current;
    const nextOperation = composerOperationRef.current;

    setUploadedAssets(mergedAssets);
    uploadedAssetsRef.current = mergedAssets;
    setPromptBody(nextPrompt);
    promptBodyRef.current = nextPrompt;
    setMentionedAssetIDs(collectMentionedAssetIDs(nextPrompt, mergedAssets));
    setEditorDoc(
      deserializePrompt(
        buildEditorPrompt(nextPrompt, nextBaseVideoAsset, nextOperation),
        buildEditorAssets(mergedAssets, nextBaseVideoAsset, nextOperation)
      )
    );
  }

  function handleRemoveAsset(id: string) {
    const target = uploadedAssets.find((asset) => asset.id === id);
    if (!target) {
      return;
    }

    const remaining = normalizeComposerAssets(uploadedAssets.filter((asset) => asset.id !== id));
    const previousByID = new Map(uploadedAssets.map((asset) => [asset.id, asset]));
    const renameMap = new Map<string, string>();
    remaining.forEach((asset) => {
      const previous = previousByID.get(asset.id);
      if (previous && previous.label !== asset.label) {
        renameMap.set(previous.label, asset.label);
      }
    });
    const nextPrompt = replaceMentionLabels(removeMentionFromPrompt(promptBody, target.label), renameMap);

    setUploadedAssets(remaining);
    uploadedAssetsRef.current = remaining;
    setPromptBody(nextPrompt);
    promptBodyRef.current = nextPrompt;
    setMentionedAssetIDs((currentMentioned) => currentMentioned.filter((assetID) => assetID !== id));
    setEditorDoc(
      deserializePrompt(
        buildEditorPrompt(nextPrompt, baseVideoAsset, composerOperation),
        buildEditorAssets(remaining, baseVideoAsset, composerOperation)
      )
    );
  }

  function handlePromptChange(nextPrompt: string) {
    const sanitizedPrompt = baseVideoAsset ? removeMentionFromPrompt(nextPrompt, baseVideoAsset.label) : nextPrompt;
    const currentAssetMap = new Map(uploadedAssets.map((asset) => [asset.id, asset]));
    const tokenSet = extractMentionTokens(sanitizedPrompt);
    const removedMentionedIDs = mentionedAssetIDs.filter((assetID) => {
      const asset = currentAssetMap.get(assetID);
      return asset ? !tokenSet.has(`@${asset.label}`) : true;
    });

    if (removedMentionedIDs.length === 0) {
      setPromptBody(sanitizedPrompt);
      promptBodyRef.current = sanitizedPrompt;
      setMentionedAssetIDs(collectMentionedAssetIDs(sanitizedPrompt, uploadedAssets));
      return;
    }

    const removedSet = new Set(removedMentionedIDs);
    const previousByID = new Map(uploadedAssets.map((asset) => [asset.id, asset]));
    const nextAssets = normalizeComposerAssets(uploadedAssets.filter((asset) => !removedSet.has(asset.id)));
    const renameMap = new Map<string, string>();
    nextAssets.forEach((asset) => {
      const previous = previousByID.get(asset.id);
      if (previous && previous.label !== asset.label) {
        renameMap.set(previous.label, asset.label);
      }
    });

    setUploadedAssets(nextAssets);
    uploadedAssetsRef.current = nextAssets;
    const nextPromptValue = replaceMentionLabels(sanitizedPrompt, renameMap);
    setMentionedAssetIDs(collectMentionedAssetIDs(nextPromptValue, nextAssets));
    setPromptBody(nextPromptValue);
    promptBodyRef.current = nextPromptValue;
    setEditorDoc(
      deserializePrompt(
        buildEditorPrompt(nextPromptValue, baseVideoAsset, composerOperation),
        buildEditorAssets(nextAssets, baseVideoAsset, composerOperation)
      )
    );
  }

  function handleMentionAsset(id: string) {
    setMentionedAssetIDs((current) => (current.includes(id) ? current : [...current, id]));
  }

  function handleClearComposer() {
    setPromptBody("");
    promptBodyRef.current = "";
    setEditorDoc(createEmptyRichComposerDoc());
    setUploadedAssets([]);
    uploadedAssetsRef.current = [];
    setMentionedAssetIDs([]);
    setComposerOperation("generate");
    composerOperationRef.current = "generate";
    setBaseVideoAsset(null);
    baseVideoAssetRef.current = null;
  }

  const submitGeneration = useCallback(
    async (input: {
      selectedModel: ModelValue;
      snapshot: GenerationParams;
      operation: GenerationOperation;
      baseVideoURL: string;
      extendSeconds: number;
      seedOrigin: SeedOrigin;
      promptBody: string;
      assets: ComposerAsset[];
      clearComposer: boolean;
      mentionedIDs: string[];
    }) => {
      const normalizedAssets = normalizeComposerAssets(input.assets);
      const mentionedSet = new Set(input.mentionedIDs);
      const mentionedAssets = normalizedAssets.filter((asset) => mentionedSet.has(asset.id));
      const managedPromptSnapshot = input.promptBody.trimEnd();
      const normalizedSeed = normalizeSeedInput(input.snapshot.seed);
      if (!managedPromptSnapshot || (input.seedOrigin === "manual" && normalizedSeed.error)) {
        return;
      }
      if ((input.operation === "edit" || input.operation === "extend") && !input.baseVideoURL.trim()) {
        return;
      }
      if (input.operation === "extend" && input.extendSeconds <= 0) {
        return;
      }

      if (input.snapshot.mode === "frame") {
        const hasFirstFrame = mentionedAssets.some((asset) => asset.slot === "first_frame");
        const hasLastFrame = mentionedAssets.some((asset) => asset.slot === "last_frame");
        if (!hasFirstFrame || !hasLastFrame) {
          return;
        }
      }

      const effectiveSeedValue = input.seedOrigin === "auto" ? generateAutoSeed() : normalizedSeed.value;
      const effectiveSnapshotBase: GenerationParams = {
        ...input.snapshot,
        seed: effectiveSeedValue !== undefined ? String(effectiveSeedValue) : input.snapshot.seed
      };
      const effectiveSnapshot: GenerationParams = input.operation === "extend"
        ? { ...effectiveSnapshotBase, duration: clampDurationForParams(input.extendSeconds) }
        : effectiveSnapshotBase;
      const modeCapability = getModeCapability(input.selectedModel, effectiveSnapshot.mode, capabilityMap);
      const displaySnapshot: GenerationParams = {
        ...effectiveSnapshot,
        cameraFixed: modeCapability.supportsCameraFixed ? effectiveSnapshot.cameraFixed : undefined,
        watermark: modeCapability.supportsWatermark ? effectiveSnapshot.watermark : undefined
      };
      const requestPayload = buildTaskRequestPayload(
        input.selectedModel,
        managedPromptSnapshot,
        effectiveSnapshot,
        mentionedAssets
          .filter((asset): asset is ComposerAsset & { url: string } => typeof asset.url === "string" && asset.url.trim().length > 0)
          .map((asset) => ({
            asset,
            url: asset.url
          })),
        capabilityMap,
        {
          origin: input.seedOrigin,
          value: effectiveSeedValue
        },
        {
          operation: input.operation,
          baseVideoURL: input.baseVideoURL.trim(),
          extendSeconds: input.operation === "extend" ? input.extendSeconds : undefined
        }
      );

      try {
        await preflightVideoTask(requestPayload);
      } catch (error) {
        const message = error instanceof Error ? sanitizeNoticeMessage(error.message, genericPreflightFailureMessage) : genericPreflightFailureMessage;
        pushSideNotice(message);
        return;
      }

      const batchKey = generateUniqueKey("batch");
      const batchCount = displaySnapshot.count;
      const draftTasks: TaskItem[] = Array.from({ length: batchCount }, () => ({
        id: generateUniqueKey("draft"),
        batchKey,
        status: "creating",
        prompt: managedPromptSnapshot,
        replayPromptBody: managedPromptSnapshot,
        replayAssets: mentionedAssets,
        replaySeedOrigin: input.seedOrigin,
        operation: input.operation,
        baseVideoUrl: input.baseVideoURL.trim(),
        extendSeconds: input.extendSeconds,
        model: input.selectedModel,
        executedModel: input.selectedModel,
        resultVideoUrl: "",
        lastFrameUrl: "",
        fallbackUsed: false,
        fallbackReason: "",
        persistentObjectKey: "",
        persistentStorageProvider: "",
        estimatedTokens: calculateTokenEstimate(displaySnapshot) / Math.max(displaySnapshot.count, 1),
        actualTokens: 0,
        displayTokens: calculateTokenEstimate(displaySnapshot) / Math.max(displaySnapshot.count, 1),
        createdAt: new Date().toISOString(),
        parameters: displaySnapshot
      }));

      setTasks((current) => [...current, ...draftTasks]);
      if (input.clearComposer) {
        setPromptBody("");
        setEditorDoc(createEmptyRichComposerDoc());
      }

      try {
        const results = await Promise.all(
          draftTasks.map(async (draftTask) => {
            try {
              const payload = await (input.operation === "edit"
                ? createEditVideoTask(requestPayload)
                : input.operation === "extend"
                  ? createExtendVideoTask(requestPayload)
                  : createVideoTask(requestPayload)
              );
              return { draftID: draftTask.id, task: mapTask(payload, displaySnapshot, draftTask.batchKey) };
            } catch (error) {
              const message = error instanceof Error && error.message ? sanitizeTaskFailureMessage(error.message, locale) || genericTaskFailureMessage : genericTaskFailureMessage;
              pushSideNotice(message);
              return { draftID: draftTask.id, task: { ...draftTask, status: "failed" as const, fallbackReason: message } };
            }
          })
        );

        setTasks((current) =>
          current.map((item) => results.find((result) => result.draftID === item.id)?.task ?? item)
        );
        if (input.clearComposer) {
          setUploadedAssets([]);
          setMentionedAssetIDs([]);
          setComposerOperation("generate");
          setBaseVideoAsset(null);
          setExtendSeconds(getExtendSecondsBounds(input.selectedModel, input.snapshot.mode, capabilityMap).defaultValue);
        }
      } catch (error) {
        const message = error instanceof Error && error.message ? sanitizeTaskFailureMessage(error.message, locale) || genericTaskFailureMessage : genericTaskFailureMessage;
        pushSideNotice(message);
        setTasks((current) =>
          current.map((item) =>
            draftTasks.some((draftTask) => draftTask.id === item.id)
              ? { ...item, status: "failed", fallbackReason: message }
              : item
          )
        );
      }
    },
    [capabilityMap, genericPreflightFailureMessage, genericTaskFailureMessage, locale, pushSideNotice]
  );

  async function handleSubmit() {
    if (!promptBody.trimEnd() || seedError) {
      return;
    }

    const normalizedSeed = normalizeSeedInput(params.seed);
    const committedSeed = normalizedSeed.value !== undefined ? String(normalizedSeed.value) : params.seed.trim();
    const committedParams = committedSeed === params.seed ? params : { ...params, seed: committedSeed };
    if (committedParams !== params) {
      setParams(committedParams);
    }

    await submitGeneration({
      selectedModel,
      snapshot: { ...committedParams },
      operation: composerOperation,
      baseVideoURL: baseVideoAsset?.url ?? "",
      extendSeconds,
      seedOrigin: composerSeedOrigin,
      promptBody,
      assets: uploadedAssets,
      mentionedIDs: mentionedAssetIDs,
      clearComposer: true
    });
  }

  async function handlePersist(task: TaskItem) {
    setPersistingTaskIDs((current) => [...current, task.id]);
    try {
      const payload = await persistVideoTask(task.id);
      const nextTask = mapTask(payload, resolveTaskParameters(payload, capabilityMap), task.batchKey);
      setTasks((current) => mergeTaskUpdate(current, nextTask));
      setPersistSuccessTaskIDs((current) => [...new Set([...current, task.id])]);
      window.setTimeout(() => {
        setPersistSuccessTaskIDs((current) => current.filter((id) => id !== task.id));
      }, 900);
    } catch (error) {
      pushSideNotice(resolveNoticeMessage(error, persistFailureMessage));
    } finally {
      setPersistingTaskIDs((current) => current.filter((id) => id !== task.id));
    }
  }

  async function handleDelete(task: TaskItem) {
    setDeletingTaskIDs((current) => [...current, task.id]);
    try {
      await deleteVideoTask(task.id);
      setTasks((current) => current.filter((item) => item.id !== task.id));
    } catch (error) {
      pushSideNotice(resolveNoticeMessage(error, deleteFailureMessage));
    } finally {
      setDeletingTaskIDs((current) => current.filter((id) => id !== task.id));
    }
  }

  async function handleRefreshTask(task: TaskItem) {
    setRefreshingTaskIDs((current) => [...current, task.id]);
    try {
      const payload = await getVideoTask(task.id);
      const nextTask = mapTask(payload, resolveTaskParameters(payload, capabilityMap), task.batchKey);
      setTasks((current) => mergeTaskUpdate(current, nextTask));
    } catch (error) {
      pushSideNotice(resolveNoticeMessage(error, refreshFailureMessage));
    } finally {
      setRefreshingTaskIDs((current) => current.filter((id) => id !== task.id));
    }
  }

  const restoreComposerFromTask = useCallback((task: TaskItem, operationOverride?: GenerationOperation) => {
    const replayPromptBody = task.replayPromptBody ?? task.prompt;
    const replayAssets = normalizeComposerAssets(task.replayAssets ?? []);
    const replaySeedOrigin = task.replaySeedOrigin ?? classifySeedOrigin(task.parameters.seed);
    const shouldPromoteReferenceReplayToEdit =
      !operationOverride &&
      (task.operation ?? "generate") === "generate" &&
      task.parameters.mode === "reference" &&
      task.status === "succeeded" &&
      task.resultVideoUrl.trim() !== "";
    const nextOperation = operationOverride ?? (shouldPromoteReferenceReplayToEdit ? "edit" : (task.operation ?? "generate"));
    const nextMode: GenerationMode = nextOperation === "generate" ? task.parameters.mode : "reference";
    const nextModel = (task.model as ModelValue) || selectedModel;
    const nextParams = normalizeParamsForModelAndMode(
      nextModel,
      nextMode,
      { ...task.parameters, mode: nextMode },
      capabilityMap
    );
    const nextBaseVideoURL = nextOperation === "generate"
      ? ""
      : (task.baseVideoUrl || task.resultVideoUrl || "").trim();
    const nextBaseVideoAsset = nextBaseVideoURL
      ? {
        id: "base-video",
        slot: "video" as const,
        kind: "video" as const,
        label: t("chatbox.baseVideo"),
        source: "history" as const,
        url: nextBaseVideoURL,
        previewUrl: nextBaseVideoURL,
        locked: true
      }
      : null;

    setSelectedModel(nextModel);
    setParams(nextParams);
    setComposerSeedOrigin(replaySeedOrigin);
    setPromptBody(replayPromptBody);
    setUploadedAssets(replayAssets);
    setMentionedAssetIDs(collectMentionedAssetIDs(replayPromptBody, replayAssets));
    setComposerOperation(nextOperation);
    setBaseVideoAsset(nextBaseVideoAsset);
    setEditorDoc(
      deserializePrompt(
        buildEditorPrompt(replayPromptBody, nextBaseVideoAsset, nextOperation),
        buildEditorAssets(replayAssets, nextBaseVideoAsset, nextOperation)
      )
    );
    const replayExtendBounds = getExtendSecondsBounds(nextModel, nextParams.mode, capabilityMap);
    setExtendSeconds(
      nextOperation === "extend"
        ? clampExtendSeconds(task.extendSeconds || replayExtendBounds.defaultValue, replayExtendBounds)
        : replayExtendBounds.defaultValue
    );
  }, [capabilityMap, selectedModel]);

  const handleReplayRegenerate = useCallback(async (task: TaskItem) => {
    const replayPromptBody = task.replayPromptBody ?? task.prompt;
    const replayAssets = normalizeComposerAssets(task.replayAssets ?? []);
    const replaySeedOrigin = task.replaySeedOrigin ?? classifySeedOrigin(task.parameters.seed);
    try {
      const replayExtendBounds = getExtendSecondsBounds((task.model as ModelValue) || selectedModel, task.parameters.mode, capabilityMap);
      await submitGeneration({
        selectedModel: (task.model as ModelValue) || selectedModel,
        snapshot: { ...task.parameters },
        operation: task.operation ?? "generate",
        baseVideoURL: task.baseVideoUrl,
        extendSeconds: clampExtendSeconds(task.extendSeconds || replayExtendBounds.defaultValue, replayExtendBounds),
        seedOrigin: replaySeedOrigin,
        promptBody: replayPromptBody,
        assets: replayAssets,
        mentionedIDs: collectMentionedAssetIDs(replayPromptBody, replayAssets),
        clearComposer: false
      });
    } catch {
      // Errors are handled inside submitGeneration.
    }
  }, [capabilityMap, selectedModel, submitGeneration]);

  const handleReuseLastFrame = useCallback((task: TaskItem) => {
    const lastFrameURL = task.lastFrameUrl.trim();
    if (!lastFrameURL) {
      return;
    }

    const nextModel = (task.model as ModelValue) || selectedModel;
    const nextParams = normalizeParamsForModelAndMode(
      nextModel,
      "frame",
      { ...task.parameters, mode: "frame" },
      capabilityMap
    );
    const firstFrameAsset = normalizeComposerAssets([
      {
        id: generateUniqueKey("asset-first-frame"),
        slot: "first_frame",
        kind: "image",
        label: "首帧1",
        source: "history",
        url: lastFrameURL,
        previewUrl: lastFrameURL
      }
    ]);
    const nextPromptBody = "@首帧1";
    const nextExtendBounds = getExtendSecondsBounds(nextModel, "frame", capabilityMap);

    setSelectedModel(nextModel);
    setParams(nextParams);
    setComposerSeedOrigin(classifySeedOrigin(nextParams.seed));
    setPromptBody(nextPromptBody);
    setUploadedAssets(firstFrameAsset);
    setMentionedAssetIDs(collectMentionedAssetIDs(nextPromptBody, firstFrameAsset));
    setComposerOperation("generate");
    setBaseVideoAsset(null);
    setEditorDoc(deserializePrompt(nextPromptBody, firstFrameAsset));
    setExtendSeconds(nextExtendBounds.defaultValue);
  }, [capabilityMap, selectedModel]);

  return (
    <main className="workspace-shell">
      <TopBar
        models={modelOptions}
        selectedModel={selectedModel}
        onModelChange={handleModelChange}
        onParameterClick={() => setDrawerOpen(true)}
        filters={taskFilters}
        onFilterChange={setTaskFilters}
        onAuthClick={handleLogout}
        authLabel={t("topbar.logout")}
      />
      <div className="workspace-shell__results-stage">
        <SideNotice message={sideNotice} onClose={() => setSideNotice("")} />
        <MessageStream
          ref={streamRef}
          tasks={tasks}
          historyLoading={historyLoading}
          historyLoadingMore={historyLoadingMore}
          historyHasMore={historyHasMore}
          refreshingTaskIDs={refreshingTaskIDs}
          persistingTaskIDs={persistingTaskIDs}
          persistSuccessTaskIDs={persistSuccessTaskIDs}
          deletingTaskIDs={deletingTaskIDs}
          onLoadMore={handleLoadMoreTasks}
          onEdit={(task) => restoreComposerFromTask(task)}
          onEditVideo={(task) => restoreComposerFromTask(task, "edit")}
          onExtendVideo={(task) => restoreComposerFromTask(task, "extend")}
          onRegenerate={handleReplayRegenerate}
          onReuseLastFrame={handleReuseLastFrame}
          onRefresh={handleRefreshTask}
          onPersist={handlePersist}
          onDownload={downloadTaskVideo}
          onDelete={handleDelete}
        />
      </div>
      <div className="workspace-shell__composer-stage">
        <Chatbox
          disabled={false}
          condensed={false}
          operation={composerOperation}
          baseVideoAsset={baseVideoAsset}
          extendSeconds={extendSeconds}
          extendSecondsMin={activeExtendBounds.min}
          extendSecondsMax={activeExtendBounds.max}
          mode={params.mode}
          modeCapability={activeModeCapability}
          params={params}
          prompt={promptBody}
          editorDoc={editorDoc}
          uploadedAssets={uploadedAssets}
          referenceableAssets={buildEditorAssets(uploadedAssets, baseVideoAsset, composerOperation)}
          mentionedAssetIDs={mentionedAssetIDs}
          tokenEstimate={tokenEstimate}
          priceEstimate={priceEstimate}
          onModeChange={handleModeChange}
          onPromptChange={handlePromptChange}
          onEditorDocChange={setEditorDoc}
          onMentionAsset={handleMentionAsset}
          onUpload={handleUpload}
          onRemoveAsset={handleRemoveAsset}
          onSubmit={handleSubmit}
          onClearAll={handleClearComposer}
          onOperationReset={() => {
            setComposerOperation("generate");
            setBaseVideoAsset(null);
            setEditorDoc(deserializePrompt(promptBody, uploadedAssets));
            setExtendSeconds(activeExtendBounds.defaultValue);
          }}
          onExtendSecondsChange={(value) => setExtendSeconds(clampExtendSeconds(value, activeExtendBounds))}
          seedError={seedError}
          onOpenParameters={() => setDrawerOpen(true)}
          onToggleAudio={() =>
            setParams((current) =>
              normalizeParamsForModelAndMode(
                selectedModel,
                current.mode,
                { ...current, generateAudio: !current.generateAudio },
                capabilityMap
              )
            )
          }
        />
      </div>
      <ParameterDrawer
        open={drawerOpen}
        selectedModel={selectedModel}
        capabilityMap={capabilityMap}
        onHide={() => setDrawerOpen(false)}
        params={params}
        tokenEstimate={tokenEstimate}
        seedError={seedError}
        onChange={(next) => {
          const normalized = normalizeParamsForModelAndMode(selectedModel, next.mode, next, capabilityMap);
          setParams(normalized);
          if (normalized.seed !== params.seed) {
            setComposerSeedOrigin(classifySeedOrigin(normalized.seed));
          }
        }}
      />
    </main>
  );
}
