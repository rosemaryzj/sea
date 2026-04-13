import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithPrime } from "../../test/setup";
import ModeUploadSlots from "./ModeUploadSlots";

const baseProps = {
  mode: "reference" as const,
  assetLimits: { image: 9, video: 3, audio: 3 },
  uploadedAssets: [],
  disabled: false,
  onUpload: () => undefined,
  onRemoveAsset: () => undefined
};

test("counts history-restored assets in the matching slot", () => {
  renderWithPrime(
    <ModeUploadSlots
      {...baseProps}
      uploadedAssets={[
        {
          id: "history-image-1",
          slot: "image",
          kind: "image",
          label: "图片1",
          source: "history",
          url: "https://example.com/image.png",
          previewUrl: "https://example.com/image.png"
        }
      ]}
    />
  );

  expect(screen.getByText("1 个文件")).toBeInTheDocument();
});

test("remove action for restored asset calls shared handler with asset id", async () => {
  const user = userEvent.setup();
  const onRemoveAsset = vi.fn();

  renderWithPrime(
    <ModeUploadSlots
      {...baseProps}
      uploadedAssets={[
        {
          id: "history-image-1",
          slot: "image",
          kind: "image",
          label: "图片1",
          source: "history",
          url: "https://example.com/image.png",
          previewUrl: "https://example.com/image.png"
        }
      ]}
      onRemoveAsset={onRemoveAsset}
    />
  );

  await user.click(screen.getAllByRole("button", { name: "删除图片1" })[0] as HTMLButtonElement);
  expect(onRemoveAsset).toHaveBeenCalledWith("history-image-1");
});

test("renders uploaded video assets with a real preview element", () => {
  const { container } = renderWithPrime(
    <ModeUploadSlots
      {...baseProps}
      uploadedAssets={[
        {
          id: "history-video-1",
          slot: "video",
          kind: "video",
          label: "视频1",
          source: "history",
          url: "https://example.com/video.mp4",
          previewUrl: "https://example.com/video.mp4"
        }
      ]}
    />
  );

  expect(container.querySelector(".chatbox-upload__asset-thumb video")).toBeTruthy();
});
