import "server-only";
import { ACTION_BODY_BYTES, parseRevisionBody } from "@/lib/publishing/rules";
import { HttpError, readJson } from "./api";

export type PromptRouteContext = { params: Promise<{ id: string }> };

/**
 * Reads the version id a workflow action applies to. The body is tiny, so
 * anything bigger is refused unread, and a missing or malformed id is a 400.
 */
export async function readRevisionId(request: Request): Promise<string> {
  const revisionId = parseRevisionBody(await readJson(request, ACTION_BODY_BYTES));
  if (!revisionId) throw new HttpError(400, "Reload the page and try again.");
  return revisionId;
}
