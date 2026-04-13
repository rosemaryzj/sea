import { useEffect, useRef } from "react";
import type { VideoTaskPayload } from "../types/api";

export type TaskStreamTransport = "idle" | "connecting" | "sse" | "polling";

type UseTaskStreamArgs = {
  enabled: boolean;
  onTask: (event: string, payload: VideoTaskPayload) => void;
  onTransportChange: (transport: TaskStreamTransport) => void;
};

const STREAM_URL = "/api/v1/video-tasks/stream";
const RETRY_DELAY_MS = 3000;

export default function useTaskStream({ enabled, onTask, onTransportChange }: UseTaskStreamArgs) {
  const eventSourceRef = useRef<EventSource | null>(null);
  const retryTimeoutRef = useRef<number | null>(null);
  const enabledRef = useRef(enabled);
  const onTaskRef = useRef(onTask);
  const onTransportChangeRef = useRef(onTransportChange);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    onTaskRef.current = onTask;
  }, [onTask]);

  useEffect(() => {
    onTransportChangeRef.current = onTransportChange;
  }, [onTransportChange]);

  useEffect(() => {
    function clearRetry() {
      if (retryTimeoutRef.current !== null) {
        window.clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
    }

    function closeStream() {
      clearRetry();
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    }

    function connect() {
      closeStream();
      onTransportChangeRef.current("connecting");
      if (typeof EventSource === "undefined") {
        onTransportChangeRef.current("polling");
        return;
      }
      const source = new EventSource(STREAM_URL, { withCredentials: true });
      eventSourceRef.current = source;

      source.onopen = () => {
        onTransportChangeRef.current("sse");
      };

      source.onerror = () => {
        closeStream();
        onTransportChangeRef.current("polling");
        if (enabledRef.current) {
          retryTimeoutRef.current = window.setTimeout(() => {
            retryTimeoutRef.current = null;
            if (enabledRef.current) {
              connect();
            }
          }, RETRY_DELAY_MS);
        }
      };

      const bindTaskEvent = (eventName: string) => {
        source.addEventListener(eventName, (event) => {
          try {
            const payload = JSON.parse(event.data) as VideoTaskPayload;
            onTaskRef.current(eventName, payload);
          } catch {
            // Ignore malformed SSE payloads.
          }
        });
      };

      bindTaskEvent("task.updated");
      bindTaskEvent("task.completed");
      bindTaskEvent("task.failed");
      source.addEventListener("heartbeat", () => {
        // Heartbeats only keep the stream healthy.
      });
    }

    if (!enabled) {
      closeStream();
      onTransportChangeRef.current("idle");
      return () => {
        closeStream();
      };
    }

    connect();

    return () => {
      closeStream();
    };
  }, [enabled]);
}
