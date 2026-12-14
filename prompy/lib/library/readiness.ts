import type { MissingField } from "./types";

export const MISSING_LABEL: Record<MissingField, string> = {
  summary: "a description",
  body: "the prompt text",
  hub: "a hub",
  preview: "a public preview",
};

/**
 * What is still missing before an owner can submit a prompt for review (or
 * mark it ready). A title always exists (a draft cannot be saved without one).
 * Paid prompts also need the public preview buyers see before paying. The
 * same rule runs on the server before the change and on the list and editor.
 */
export function missingForReady(input: {
  summary: string;
  hasBody: boolean;
  hasActiveHub: boolean;
  paid?: boolean;
  preview?: string | null;
}): MissingField[] {
  const missing: MissingField[] = [];
  if (!input.summary.trim()) missing.push("summary");
  if (!input.hasBody) missing.push("body");
  if (!input.hasActiveHub) missing.push("hub");
  if (input.paid && !input.preview?.trim()) missing.push("preview");
  return missing;
}

export function describeMissing(missing: MissingField[]): string {
  const parts = missing.map((field) => MISSING_LABEL[field]);
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}
