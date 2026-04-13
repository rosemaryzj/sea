import { classifySeedOrigin, generateAutoSeed, normalizeSeedInput } from "./seed";

test("normalizeSeedInput accepts a valid base-10 integer in range", () => {
  expect(normalizeSeedInput(" 2147483647 ")).toEqual({ value: 2147483647, error: "" });
});

test("normalizeSeedInput allows blank seed input", () => {
  expect(normalizeSeedInput("   ")).toEqual({ error: "" });
});

test("normalizeSeedInput rejects invalid values", () => {
  expect(normalizeSeedInput("0").error).toBeTruthy();
  expect(normalizeSeedInput("-1").error).toBeTruthy();
  expect(normalizeSeedInput("1.5").error).toBeTruthy();
  expect(normalizeSeedInput("abc").error).toBeTruthy();
  expect(normalizeSeedInput("2147483648").error).toBeTruthy();
});

test("classifySeedOrigin marks non-blank seed input as manual", () => {
  expect(classifySeedOrigin(" 42 ")).toBe("manual");
});

test("classifySeedOrigin marks blank seed input as auto", () => {
  expect(classifySeedOrigin("")).toBe("auto");
  expect(classifySeedOrigin("   ")).toBe("auto");
});

test("generateAutoSeed keeps values in accepted range", () => {
  expect(generateAutoSeed(() => 0)).toBe(1);
  expect(generateAutoSeed(() => 0.5)).toBe(1073741824);
  expect(generateAutoSeed(() => 0.999999999)).toBe(2147483645);
});
