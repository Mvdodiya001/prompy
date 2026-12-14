import { archivePrompt } from "@/lib/server/publishing";
import { privateJson, withAuth } from "@/lib/server/api";
import type { PromptRouteContext } from "@/lib/server/workflow-route";

/** POST /api/me/prompts/:id/archive: unlists a published prompt. Owner only. */
export const POST = withAuth<PromptRouteContext>(async ({ session, context }) => {
  const { id } = await context.params;
  await archivePrompt(session.user.id, id);
  return privateJson({ archived: true });
});
