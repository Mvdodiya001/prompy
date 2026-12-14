import { withdrawSubmission } from "@/lib/server/publishing";
import { privateJson, withAuth } from "@/lib/server/api";
import { readRevisionId, type PromptRouteContext } from "@/lib/server/workflow-route";

/** POST /api/me/prompts/:id/withdraw with { "revisionId" }: takes a version out of review. Owner only. */
export const POST = withAuth<PromptRouteContext>(async ({ request, session, context }) => {
  const { id } = await context.params;
  await withdrawSubmission(session.user.id, id, await readRevisionId(request));
  return privateJson({ withdrawn: true });
});
