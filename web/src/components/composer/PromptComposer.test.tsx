import { screen } from "@testing-library/react";
import PromptComposer from "./PromptComposer";
import { renderWithPrime } from "../../test/setup";

test("renders image video and audio upload entry points", () => {
  renderWithPrime(
    <PromptComposer
      disabled={false}
      prompt=""
      uploadedAssets={[]}
      onPromptChange={() => undefined}
      onUpload={() => undefined}
      onRemoveAsset={() => undefined}
      onSubmit={() => undefined}
      priceEstimate="¥0.046 / 千 Tokens"
    />
  );
  expect(screen.getByText("图片")).toBeInTheDocument();
  expect(screen.getByText("视频")).toBeInTheDocument();
  expect(screen.getByText("音频")).toBeInTheDocument();
  expect(screen.getByText("模型单价")).toBeInTheDocument();
  expect(screen.getByText("¥0.046 / 千 Tokens")).toBeInTheDocument();
  expect(screen.queryByText("120 Tokens")).not.toBeInTheDocument();
});
