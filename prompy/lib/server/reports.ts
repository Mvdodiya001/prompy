import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { listingSelect } from "@/lib/prompt-detail/serialize";
import { canReportPrompt } from "@/lib/reports/eligibility";
import {
  REPORT_MESSAGES,
  REPORT_WINDOW_SECONDS,
  REPORTS_PER_DAY,
  REPORTS_PER_PROMPT_PER_DAY,
  validateReportInput,
} from "@/lib/reports/validation";
import { HttpError } from "./http-error";
import { decidePromptAccess } from "./prompt-access";
import { addToAnchoredWindow } from "./rate-limit";

/**
 * Prompt reporting (issue 17).
 *
 * - Reporter identity always comes from the verified session.
 * - revisionId is pinned server-side to the approved revision the viewer sees.
 * - Unknown, private, draft, staff-taken-down, hidden-sample and banned-creator
 *   prompts all return the same 404 so existence is never revealed.
 * - Rolling 24-hour limits (10 reports per user, 2 per same prompt) are
 *   anchored to the first report in the window (timezone-independent) and
 *   committed atomically with the report row.
 * - Reporter details are never logged or returned to prompt owners.
 */

export type FiledReport = {
  id: string;
  status: "open";
  createdAt: string;
};

function isUniqueOpenConflict(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return true;
  }
  return error instanceof Error && error.message.includes("report_one_open_idx");
}

function mapTriggerError(error: unknown): HttpError | null {
  if (!(error instanceof Error)) return null;
  if (error.message.includes("prompy_report_own_prompt")) {
    return new HttpError(403, REPORT_MESSAGES.ownPrompt);
  }
  if (error.message.includes("prompy_report_not_allowed")) {
    return new HttpError(404, REPORT_MESSAGES.notFound);
  }
  if (error.message.includes("prompy_report_details_required")) {
    return new HttpError(400, REPORT_MESSAGES.detailsRequired);
  }
  return null;
}

/** Whether the viewer already has an open report on this prompt. */
export async function hasOpenReport(viewerId: string | null, promptId: string): Promise<boolean> {
  if (!viewerId) return false;
  const row = await db.report.findFirst({
    where: { reporterId: viewerId, promptId, status: "open" },
    select: { id: true },
  });
  return row !== null;
}

/** Files a new open report for the signed-in user. */
export async function filePromptReport(userId: string, rawInput: unknown): Promise<FiledReport> {
  const parsed = validateReportInput(rawInput);
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  const { promptId, reason, details } = parsed.data;

  const listing = await db.prompt.findUnique({ where: { id: promptId }, select: listingSelect });
  if (!listing) throw new HttpError(404, REPORT_MESSAGES.notFound);

  const access = await decidePromptAccess(listing, userId);
  if (!access) throw new HttpError(404, REPORT_MESSAGES.notFound);
  if (access.isOwner) throw new HttpError(403, REPORT_MESSAGES.ownPrompt);
  if (!canReportPrompt(access)) throw new HttpError(404, REPORT_MESSAGES.notFound);

  try {
    const created = await db.$transaction(async (tx) => {
      // Fixed lock order: user daily counter -> per-prompt counter -> report insert (locks prompt FOR SHARE).
      const userWindow = await addToAnchoredWindow(`reports:user:${userId}`, REPORT_WINDOW_SECONDS, 1, tx);
      if (userWindow.count > REPORTS_PER_DAY) {
        throw new HttpError(429, REPORT_MESSAGES.rateLimitedDay);
      }

      const promptWindow = await addToAnchoredWindow(
        `reports:prompt:${userId}:${promptId}`,
        REPORT_WINDOW_SECONDS,
        1,
        tx,
      );
      if (promptWindow.count > REPORTS_PER_PROMPT_PER_DAY) {
        throw new HttpError(429, REPORT_MESSAGES.rateLimitedPrompt);
      }

      return tx.report.create({
        data: {
          promptId: listing.id,
          revisionId: access.revisionId,
          reporterId: userId,
          reason,
          details,
        },
        select: { id: true, createdAt: true },
      });
    });

    return {
      id: created.id,
      status: "open",
      createdAt: created.createdAt.toISOString(),
    };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (isUniqueOpenConflict(error)) throw new HttpError(409, REPORT_MESSAGES.alreadyOpen);
    const mapped = mapTriggerError(error);
    if (mapped) throw mapped;
    throw error;
  }
}
