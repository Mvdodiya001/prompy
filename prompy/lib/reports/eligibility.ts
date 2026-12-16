/**
 * Pure eligibility rule for filing a report on a prompt.
 *
 * A signed-in user may report a prompt they do not own when it is either:
 * - publicly listed, OR
 * - an owner-archived paid prompt they hold an active entitlement for
 *   (buyers keep reading those approved versions).
 *
 * Drafts, private prompts, staff takedowns, banned creators' prompts and the
 * owner's own prompts are never reportable here.
 */
export function canReportPrompt(access: {
  isOwner: boolean;
  listed: boolean;
  entitled: boolean;
}): boolean {
  if (access.isOwner) return false;
  return access.listed || access.entitled;
}
