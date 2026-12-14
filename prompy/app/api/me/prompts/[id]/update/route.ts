import { discardUpdate, startUpdate } from "@/lib/server/publishing";
import { privateJson, withAuth } from "@/lib/server/api";
import { readRevisionId, type PromptRouteContext } from "@/lib/server/workflow-route";

/**
 * POST /api/me/prompts/:id/update: opens an update of a published prompt (or
 * returns the one already open). The live version stays listed. Owner only.
 */
export const POST = withAuth<PromptRouteContext>(async ({ session, context }) => {
  const { id } = await context.params;
  return privateJson({ revisionId: await startUpdate(session.user.id, id) });
});

/** DELETE /api/me/prompts/:id/update with { "revisionId" }: discards an update not in review. Owner only. */
export const DELETE = withAuth<PromptRouteContext>(async ({ request, session, context }) => {
  const { id } = await context.params;
  await discardUpdate(session.user.id, id, await readRevisionId(request));
  return privateJson({ discarded: true });
});
