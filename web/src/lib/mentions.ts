import type { ComposerAsset } from "../types/app";

const MENTION_PATTERN = /@(图片\d+|视频\d+|音频\d+|首帧\d+|尾帧\d+|基准视频)/g;

export function extractMentionTokens(prompt: string): Set<string> {
  const tokens = new Set<string>();
  if (!prompt) {
    return tokens;
  }

  for (const match of prompt.matchAll(MENTION_PATTERN)) {
    if (match[0]) {
      tokens.add(match[0]);
    }
  }
  return tokens;
}

export function mentionToken(label: string): string {
  return `@${label}`;
}

export function appendMentionLabels(prompt: string, labels: string[]): string {
  if (labels.length === 0) {
    return prompt;
  }

  const tokenSet = extractMentionTokens(prompt);
  const pendingTokens = labels
    .map((label) => mentionToken(label))
    .filter((token) => !tokenSet.has(token));

  if (pendingTokens.length === 0) {
    return prompt;
  }

  const trimmedPrompt = prompt.trimEnd();
  const suffix = pendingTokens.join(" ");
  if (!trimmedPrompt) {
    return suffix;
  }
  return `${trimmedPrompt} ${suffix}`;
}

export function collectMentionedAssetIDs(prompt: string, assets: ComposerAsset[]): string[] {
  const tokenSet = extractMentionTokens(prompt);
  return assets
    .filter((asset) => tokenSet.has(mentionToken(asset.label)))
    .map((asset) => asset.id);
}

export function replaceMentionLabels(prompt: string, labelMap: Map<string, string>): string {
  if (!prompt || labelMap.size === 0) {
    return prompt;
  }

  return prompt.replace(MENTION_PATTERN, (token, label: string) => {
    const nextLabel = labelMap.get(label);
    return nextLabel ? `@${nextLabel}` : token;
  });
}

function escapeRegExp(source: string): string {
  return source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function removeMentionFromPrompt(prompt: string, label: string): string {
  if (!prompt || !label) {
    return prompt;
  }

  const pattern = new RegExp(`@${escapeRegExp(label)}(?=\\s|$|[，。,.!?！？；;:：])`, "g");
  return prompt
    .replace(pattern, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

export function insertMentionAtSelection(
  prompt: string,
  selectionStart: number,
  selectionEnd: number,
  label: string
): { nextPrompt: string; cursor: number } {
  const safeStart = Math.max(0, Math.min(prompt.length, selectionStart));
  const safeEnd = Math.max(0, Math.min(prompt.length, selectionEnd));
  const token = mentionToken(label);
  const before = prompt.slice(0, safeStart);
  const after = prompt.slice(safeEnd);
  const needsLeadingSpace = before.length > 0 && !/\s$/.test(before);
  const needsTrailingSpace = after.length === 0 || !/^\s/.test(after);
  const insertion = `${needsLeadingSpace ? " " : ""}${token}${needsTrailingSpace ? " " : ""}`;
  const nextPrompt = `${before}${insertion}${after}`;
  const cursor = before.length + insertion.length;
  return { nextPrompt, cursor };
}
