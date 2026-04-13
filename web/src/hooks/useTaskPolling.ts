import { useEffect, useRef } from "react";
import { getVideoTask } from "../lib/api";
import { sanitizeTaskFailureMessage } from "../lib/errorCopy";
import type { TaskItem } from "../types/app";

function isPending(status: TaskItem["status"]) {
  return status === "submitted" || status === "processing";
}

function mapPayloadStatus(status: string): TaskItem["status"] {
  if (status === "succeeded" || status === "failed" || status === "submitted") {
    return status;
  }
  return "processing";
}

function createNextTask(task: TaskItem, payload: Awaited<ReturnType<typeof getVideoTask>>): TaskItem {
  return {
    ...task,
    status: mapPayloadStatus(payload.status),
    executedModel: payload.executed_model,
    resultVideoUrl: payload.result_video_url,
    lastFrameUrl: payload.last_frame_url ?? task.lastFrameUrl,
    fallbackUsed: payload.fallback_used,
    fallbackReason: sanitizeTaskFailureMessage(payload.fallback_reason),
    persistentObjectKey: payload.persistent_object_key ?? "",
    persistentStorageProvider: payload.persistent_storage_provider ?? "",
    estimatedTokens: payload.estimated_tokens ?? task.estimatedTokens,
    actualTokens: payload.actual_tokens ?? task.actualTokens,
    displayTokens: payload.display_tokens ?? task.displayTokens,
    polledAt: payload.polled_at ?? task.polledAt,
    refreshHint: payload.refresh_hint
      ? {
        phase: payload.refresh_hint.phase,
        nextPollAfterMs: payload.refresh_hint.next_poll_after_ms
      }
      : task.refreshHint,
    createdAt: payload.created_at
  };
}

function hasVisibleChanges(current: TaskItem, next: TaskItem) {
  return (
    current.status !== next.status ||
    current.executedModel !== next.executedModel ||
    current.resultVideoUrl !== next.resultVideoUrl ||
    current.lastFrameUrl !== next.lastFrameUrl ||
    current.fallbackUsed !== next.fallbackUsed ||
    current.fallbackReason !== next.fallbackReason ||
    current.persistentObjectKey !== next.persistentObjectKey ||
    current.persistentStorageProvider !== next.persistentStorageProvider ||
    current.estimatedTokens !== next.estimatedTokens ||
    current.actualTokens !== next.actualTokens ||
    current.displayTokens !== next.displayTokens ||
    current.polledAt !== next.polledAt ||
    current.refreshHint?.phase !== next.refreshHint?.phase ||
    current.refreshHint?.nextPollAfterMs !== next.refreshHint?.nextPollAfterMs ||
    current.createdAt !== next.createdAt
  );
}

type UseTaskPollingArgs = {
  tasks: TaskItem[];
  onTaskUpdate: (task: TaskItem) => void;
  enabled?: boolean;
};

export default function useTaskPolling({ tasks, onTaskUpdate, enabled = true }: UseTaskPollingArgs) {
  const tasksRef = useRef(new Map<string, TaskItem>());
  const onTaskUpdateRef = useRef(onTaskUpdate);
  const schedulersRef = useRef(new Map<string, {
    timeoutId?: number;
    pollCount: number;
    inFlight: boolean;
  }>());

  function resolveNextDelay(task: TaskItem | undefined, pollCount: number) {
    const hintedDelay = task?.refreshHint?.nextPollAfterMs;
    if (typeof hintedDelay === "number" && hintedDelay > 0) {
      return hintedDelay;
    }
    if (pollCount < 3) {
      return 1500;
    }
    if (pollCount < 6) {
      return 2500;
    }
    if (pollCount < 12) {
      return 4000;
    }
    return 6000;
  }

  function clearScheduler(taskID: string) {
    const scheduler = schedulersRef.current.get(taskID);
    if (!scheduler) {
      return;
    }
    if (scheduler.timeoutId) {
      window.clearTimeout(scheduler.timeoutId);
    }
    schedulersRef.current.delete(taskID);
  }

  function scheduleTask(taskID: string) {
    const scheduler = schedulersRef.current.get(taskID);
    if (!scheduler || scheduler.inFlight || scheduler.timeoutId) {
      return;
    }

    const currentTask = tasksRef.current.get(taskID);

    scheduler.timeoutId = window.setTimeout(async () => {
      scheduler.timeoutId = undefined;
      const latestTask = tasksRef.current.get(taskID);
      if (!latestTask || !isPending(latestTask.status)) {
        clearScheduler(taskID);
        return;
      }

      scheduler.inFlight = true;
      try {
        const payload = await getVideoTask(taskID);
        scheduler.pollCount += 1;

        const nextTask = createNextTask(latestTask, payload);
        tasksRef.current.set(taskID, nextTask);
        if (hasVisibleChanges(latestTask, nextTask)) {
          onTaskUpdateRef.current(nextTask);
        }

        if (isPending(nextTask.status)) {
          scheduler.inFlight = false;
          scheduleTask(taskID);
          return;
        }

        scheduler.inFlight = false;
        clearScheduler(taskID);
      } catch {
        scheduler.pollCount += 1;
        scheduler.inFlight = false;
        if (tasksRef.current.has(taskID)) {
          scheduleTask(taskID);
        }
      }
    }, resolveNextDelay(currentTask, scheduler.pollCount));
  }

  useEffect(() => {
    onTaskUpdateRef.current = onTaskUpdate;
  }, [onTaskUpdate]);

  useEffect(() => {
    if (!enabled) {
      tasksRef.current.clear();
      schedulersRef.current.forEach((scheduler) => {
        if (scheduler.timeoutId) {
          window.clearTimeout(scheduler.timeoutId);
        }
      });
      schedulersRef.current.clear();
      return;
    }

    tasksRef.current = new Map(tasks.map((task) => [task.id, task]));
    const nextPendingIDs = new Set(
      tasks
        .filter((task) => isPending(task.status) && typeof task.id === "string" && !task.id.startsWith("draft-"))
        .map((task) => task.id)
    );

    schedulersRef.current.forEach((_scheduler, taskID) => {
      if (!nextPendingIDs.has(taskID)) {
        clearScheduler(taskID);
      }
    });

    nextPendingIDs.forEach((taskID) => {
      if (!schedulersRef.current.has(taskID)) {
        schedulersRef.current.set(taskID, {
          pollCount: 0,
          inFlight: false
        });
      }
      scheduleTask(taskID);
    });
  }, [enabled, tasks]);

  useEffect(() => () => {
    schedulersRef.current.forEach((scheduler) => {
      if (scheduler.timeoutId) {
        window.clearTimeout(scheduler.timeoutId);
      }
    });
    schedulersRef.current.clear();
  }, []);
}
