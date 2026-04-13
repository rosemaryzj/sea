import { screen } from "@testing-library/react";
import ResultList from "./ResultList";
import { renderWithPrime } from "../../test/setup";

test("renders skeleton card for processing task and gallery card shell for completed task", () => {
  const { container } = renderWithPrime(
    <ResultList
      tasks={[
        {
          id: "task-processing",
          status: "submitted",
          prompt: "processing",
          model: "Doubao-Seedance-2.0",
          executedModel: "Doubao-Seedance-2.0-fast",
          resultVideoUrl: "",
          lastFrameUrl: "",
          fallbackUsed: true,
          fallbackReason: "fallback",
          persistentObjectKey: "",
          persistentStorageProvider: "",
          createdAt: "2026-04-07T00:00:00Z",
          parameters: { mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "" }
        },
        {
          id: "task-success",
          status: "succeeded",
          prompt: "done",
          model: "Doubao-Seedance-2.0-fast",
          executedModel: "Doubao-Seedance-2.0-fast",
          resultVideoUrl: "https://example.com/video.mp4",
          lastFrameUrl: "",
          fallbackUsed: true,
          fallbackReason: "fallback",
          persistentObjectKey: "",
          persistentStorageProvider: "",
          createdAt: "2026-04-07T00:00:00Z",
          parameters: { mode: "reference", ratio: "9:16", resolution: "720p", duration: 10, count: 1, generateAudio: true, seed: "" }
        }
      ]}
      onRegenerate={() => undefined}
    />
  );

  expect(screen.getByTestId("result-skeleton-card")).toBeInTheDocument();
  expect(container.querySelector(".result-card__gallery-shell")).toBeInTheDocument();
  expect(container.querySelector(".result-card__action-row")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "重新生成" })).toBeInTheDocument();
});
