import { calculatePriceEstimate, calculateTokenEstimate, formatPriceEstimate, getModelPricePerThousand } from "./estimate";

test("calculates token estimate from width height fps duration and count", () => {
  expect(calculateTokenEstimate({ mode: "reference", ratio: "16:9", resolution: "720p", duration: 5, count: 2, generateAudio: true, seed: "" })).toBe(216000);
  expect(calculateTokenEstimate({ mode: "reference", ratio: "1:1", resolution: "480p", duration: 4, count: 1, generateAudio: true, seed: "" })).toBe(21600);
});

test("returns the configured model price per thousand tokens", () => {
  expect(getModelPricePerThousand("Doubao-Seedance-2.0")).toBe(0.046);
  expect(getModelPricePerThousand("Doubao-Seedance-2.0-fast")).toBe(0.037);
});

test("formats RMB estimates from model token pricing", () => {
  expect(calculatePriceEstimate("Doubao-Seedance-2.0", 340)).toBeCloseTo(0.01564, 5);
  expect(formatPriceEstimate("Doubao-Seedance-2.0", 340)).toBe("¥0.0156");
  expect(formatPriceEstimate("Doubao-Seedance-2.0-fast", 120)).toBe("¥0.0044");
});
