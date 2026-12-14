import { restorePrompt } from "@/lib/server/publishing";
import { privateJson, withAuth } from "@/lib/server/api";
import type { PromptRouteContext } from "@/lib/server/workflow-route";

/** POST /api/me/prompts/:id/restore: lists a prompt the owner archived again. Owner only. */
export const POST = withAuth<PromptRouteContext>(async ({ session, context }) => {
  const { id } = await context.params;
  await restorePrompt(session.user.id, id);
  return privateJson({ restored: true });
});
