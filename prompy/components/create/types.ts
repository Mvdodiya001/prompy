import type { DraftFields } from "@/lib/drafts/types";
import type { FieldErrors } from "@/lib/drafts/validation";

/** Props every editor section takes. */
export type SectionProps = {
  fields: DraftFields;
  errors: FieldErrors;
  update: (patch: Partial<DraftFields>) => void;
};

export type EditorOptions = {
  hubs: { slug: string; name: string }[];
  aiTools: string[];
  topics: string[];
};
