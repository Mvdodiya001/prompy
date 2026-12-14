import type { DraftFields, DraftRecord } from "./types";
import type { FieldErrors } from "./validation";

export type SaveResult =
  | { ok: true; draft: DraftRecord }
  | { ok: false; message: string; errors?: FieldErrors };

/** Browser side of the draft API: creates the draft when it has no id yet, else updates it. */
export async function saveDraft(id: string | null, fields: DraftFields, revisionId: string | null = null): Promise<SaveResult> {
  const version = revisionId ? `?revision=${encodeURIComponent(revisionId)}` : "";
  try {
    const response = await fetch(id ? `/api/me/prompts/${encodeURIComponent(id)}${version}` : "/api/me/prompts", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    const data = (await response.json().catch(() => ({}))) as {
      draft?: DraftRecord;
      error?: string;
      errors?: FieldErrors;
    };
    if (response.ok && data.draft) return { ok: true, draft: data.draft };
    if (response.status === 401) {
      return { ok: false, message: "You were signed out. Sign in again, then save." };
    }
    return { ok: false, message: data.error ?? "Could not save. Try again.", errors: data.errors };
  } catch {
    return { ok: false, message: "No connection. Your changes are still here; try again." };
  }
}
