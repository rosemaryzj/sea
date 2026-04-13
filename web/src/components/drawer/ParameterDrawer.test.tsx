import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FALLBACK_MODEL_CAPABILITIES } from "../../lib/modelCapabilities";
import ParameterDrawer from "./ParameterDrawer";
import { renderWithPrime } from "../../test/setup";

test("renders the official-style seedance parameter structure", () => {
  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={() => undefined}
    />
  );

  expect(document.querySelector(".parameter-drawer.parameter-drawer--right.is-open")).toBeTruthy();
  expect(screen.getByText("模型参数")).toBeInTheDocument();
  expect(screen.getByText("选择模式")).toBeInTheDocument();
  expect(screen.getByText("视频比例")).toBeInTheDocument();
  expect(screen.getByText("分辨率")).toBeInTheDocument();
  expect(screen.getByText("视频时长")).toBeInTheDocument();
  expect(screen.getByText("选择生成数量")).toBeInTheDocument();
  expect(screen.getByText("输出声音")).toBeInTheDocument();
  expect(screen.getByText("种子值")).toBeInTheDocument();
  expect(screen.getByText("高级参数设置")).toBeInTheDocument();
  expect(screen.getByText("联网搜索")).toBeInTheDocument();
  expect(screen.getByText("生成超时时间")).toBeInTheDocument();
  expect(screen.getByText("21:9")).toBeInTheDocument();
  expect(screen.getAllByText("720p").length).toBeGreaterThan(0);
  expect(screen.queryByText("预估消耗")).not.toBeInTheDocument();
  expect(screen.queryByText("基础参数")).not.toBeInTheDocument();
  expect(screen.queryByText("输出控制")).not.toBeInTheDocument();
  expect(screen.getByText("隐式水印")).toBeInTheDocument();
  expect(screen.getByText("渲染")).toBeInTheDocument();
  expect(screen.getByText("开启后生成时间变长。解锁背景分层建模、精细化降噪、纹理渲染")).toBeInTheDocument();
  expect(screen.queryByText("固定镜头")).not.toBeInTheDocument();
  expect(screen.getByText("返回最后一帧")).toBeInTheDocument();
  expect(screen.queryByText("智能时长")).not.toBeInTheDocument();

  expect(screen.getByLabelText("时长")).toHaveAttribute("min", "4");
  expect(screen.getByLabelText("时长")).toHaveAttribute("max", "15");
  expect(screen.getByLabelText("生成数量")).toHaveAttribute("min", "1");
  expect(screen.getByLabelText("生成数量")).toHaveAttribute("max", "8");
  expect(screen.getByLabelText("生成超时时间")).toHaveAttribute("min", "1");
  expect(screen.getByLabelText("生成超时时间")).toHaveAttribute("max", "72");
  expect(screen.getByText("5 秒")).toBeInTheDocument();
  expect(screen.getByText("1 条")).toBeInTheDocument();
  expect(screen.getByText("48小时")).toBeInTheDocument();
  expect(document.querySelectorAll(".parameter-toggle-row .toggle-pill-refined")).toHaveLength(5);
});

test("renders drawer copy in english when locale is set to en", () => {
  window.localStorage.setItem("seedance.locale", "en");

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={() => undefined}
    />
  );

  expect(screen.getByText("Model Params")).toBeInTheDocument();
  expect(screen.getByText("Mode")).toBeInTheDocument();
  expect(screen.getByText("Reference")).toBeInTheDocument();
  expect(screen.getByText("Aspect Ratio")).toBeInTheDocument();
  expect(screen.getByText("Adaptive Ratio")).toBeInTheDocument();
  expect(screen.getByText("Video Duration")).toBeInTheDocument();
  expect(screen.getByText("Output Count")).toBeInTheDocument();
  expect(screen.getByText("Audio Output")).toBeInTheDocument();
  expect(screen.getByText("Seed")).toBeInTheDocument();
  expect(screen.getByText("Advanced")).toBeInTheDocument();
  expect(screen.getByText("Web Search")).toBeInTheDocument();
  expect(screen.getByText("Execution Timeout")).toBeInTheDocument();
  expect(screen.getByText("Rendering")).toBeInTheDocument();
  expect(screen.getByText("When enabled, generation takes longer. Unlocks layered background modeling, finer denoising, and richer texture rendering.")).toBeInTheDocument();
  expect(screen.getByPlaceholderText("Leave empty for random")).toBeInTheDocument();
});

test("renders and toggles watermark when the active mode supports it", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  const capabilityMap = structuredClone(FALLBACK_MODEL_CAPABILITIES);
  capabilityMap["Doubao-Seedance-2.0"].modes.reference.supportsWatermark = true;

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={capabilityMap}
      onHide={() => undefined}
      params={{
        mode: "reference",
        ratio: "adaptive",
        resolution: "720p",
        duration: 5,
        count: 1,
        generateAudio: true,
        watermark: false,
        seed: "",
        webSearch: false,
        timeout: 172800
      } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  expect(screen.getByText("隐式水印")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "隐式水印" }));
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ watermark: true }));
});

test("renders and toggles return-last-frame when the active mode supports it", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{
        mode: "reference",
        ratio: "adaptive",
        resolution: "720p",
        duration: 5,
        count: 1,
        generateAudio: true,
        returnLastFrame: false,
        seed: "",
        webSearch: false,
        timeout: 172800
      } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  expect(screen.getByText("返回最后一帧")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "返回最后一帧" }));
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ returnLastFrame: true }));
});

test("renders and toggles service tier when the active mode supports it", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{
        mode: "reference",
        ratio: "adaptive",
        resolution: "720p",
        duration: 5,
        count: 1,
        generateAudio: true,
        serviceTier: false,
        seed: "",
        webSearch: false,
        timeout: 172800
      } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  expect(screen.getByText("渲染")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "渲染" }));
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ serviceTier: true }));
});

test("keeps the same count slider in frame mode", () => {
  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0-fast"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "frame", ratio: "16:9", resolution: "720p", duration: 5, count: 4, generateAudio: true, seed: "", webSearch: true, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={() => undefined}
    />
  );

  expect(screen.getAllByText("首尾帧").length).toBeGreaterThan(0);
  expect(screen.getByLabelText("生成数量")).toHaveAttribute("max", "8");
  expect(screen.getByText("4 条")).toBeInTheDocument();
  expect(screen.queryByText("固定镜头")).not.toBeInTheDocument();
});

test("updates duration through the slider with 1s step", () => {
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  fireEvent.change(screen.getByLabelText("时长"), { target: { value: "11" } });
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ duration: 11 }));
});

test("updates count through the slider up to eight", () => {
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  fireEvent.change(screen.getByLabelText("生成数量"), { target: { value: "8" } });
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ count: 8 }));
});

test("updates timeout through the slider in hour steps", () => {
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  fireEvent.change(screen.getByLabelText("生成超时时间"), { target: { value: "72" } });
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ timeout: 259200 }));
});

test("keeps raw seed while typing and trims it on blur", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  const seedInput = screen.getByPlaceholderText("留空则随机");
  await user.type(seedInput, " 28351 ");
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ seed: " 28351 " }));

  await user.tab();
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ seed: "28351" }));
});

test("fills a random seed when clicking the dice button", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();

  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={onChange}
    />
  );

  await user.click(screen.getByRole("button", { name: "随机种子" }));
  expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ seed: expect.stringMatching(/^\d+$/) }));
});

test("renders inline seed error copy when provided", () => {
  renderWithPrime(
    <ParameterDrawer
      open
      selectedModel="Doubao-Seedance-2.0"
      capabilityMap={FALLBACK_MODEL_CAPABILITIES}
      onHide={() => undefined}
      params={{ mode: "reference", ratio: "adaptive", resolution: "720p", duration: 5, count: 1, generateAudio: true, seed: "0", webSearch: false, timeout: 172800 } as any}
      tokenEstimate={120}
      onChange={() => undefined}
      seedError="请输入 1..2147483647 的整数"
    />
  );

  expect(screen.getByText("请输入 1..2147483647 的整数")).toBeInTheDocument();
  expect(document.querySelector(".parameter-section__error")).toBeTruthy();
});
