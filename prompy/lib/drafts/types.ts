import type { Access } from "@/lib/domain";

/**
 * A draft as the editor and the API see it: plain strings and arrays, the
 * same shape in both directions. Price is whole rupees as typed.
 */
export type DraftFields = {
  title: string;
  summary: string;
  /** Hub slug, or "" for none. */
  hub: string;
  /** BCP 47 language code. */
  language: string;
  /** Topic tags, by display name. */
  tags: string[];
  /** AI tool names the prompt is meant for. */
  aiTools: string[];
  /** The full prompt text. Only ever sent to its owner. */
  body: string;
  usageInstructions: string;
  requirements: string;
  limitations: string;
  attribution: string;
  exampleInput: string;
  exampleOutput: string;
  /** AI tool or model that produced the example, if any. */
  exampleModel: string;
  access: Access;
  /** Whole rupees as typed; only meaningful when access is "paid". */
  price: string;
};

/** A saved draft: its fields plus identity and timestamps. */
export type DraftRecord = {
  id: string;
  slug: string;
  updatedAt: string;
  fields: DraftFields;
};

/** One line in the "Your drafts" list. No prompt text. */
export type DraftSummary = {
  id: string;
  title: string;
  access: Access;
  updatedAt: string;
};

export const EMPTY_DRAFT: DraftFields = {
  title: "",
  summary: "",
  hub: "",
  language: "en",
  tags: [],
  aiTools: [],
  body: "",
  usageInstructions: "",
  requirements: "",
  limitations: "",
  attribution: "",
  exampleInput: "",
  exampleOutput: "",
  exampleModel: "",
  access: "free",
  price: "",
};
