import type { SeedOrigin } from "../types/app";

const MAX_SEED = 2147483647;

export function normalizeSeedInput(raw: string): { value?: number; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { error: "" };
  }
  if (!/^\d+$/.test(trimmed)) {
    return { error: "Seed must be a base-10 integer between 1 and 2147483647." };
  }

  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_SEED) {
    return { error: "Seed must be a base-10 integer between 1 and 2147483647." };
  }

  return { value, error: "" };
}

export function classifySeedOrigin(raw: string): SeedOrigin {
  return raw.trim() ? "manual" : "auto";
}

export function generateAutoSeed(random: () => number = Math.random): number {
  const value = Math.floor(random() * MAX_SEED) + 1;
  if (value < 1) {
    return 1;
  }
  if (value > MAX_SEED) {
    return MAX_SEED;
  }
  return value;
}
