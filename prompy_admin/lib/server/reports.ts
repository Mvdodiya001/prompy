import "server-only";

import { db } from "@/lib/db";
import { Prisma } from "@/lib/generated/prisma/client";
import { REPORT_ERRORS, reportErrorKey } from "@/lib/reports/actions";
import {
  groupReportsByPrompt,
  type ReportPromptGroup,
  type ReportQueueEntry,
  type ReportQueueFilters,
} from "@/lib/reports/filters";
import { ActionError } from "@/lib/server/action-core";
import type { Creator, Duplicate } from "@/lib/server/review";

type ReportQueueSql = {
  report_id: string;
  prompt_id: string;
  revision_id: string | null;
  revision_version: number | null;
  slug: string;
  prompt_title: string;
  prompt_status: string;
  prompt_visibility: string;
  staff_takedown: boolean;
  published_revision_id: string | null;
  owner_id: string | null;
  owner_handle: string | null;
  owner_banned: boolean;
  reporter_id: string | null;
  reporter_handle: string | null;
  reason: string;
  details: string;
  status: string;
  handled_by: string | null;
  handler_handle: string | null;
  handled_at: Date | null;
  resolution_note: string | null;
  created_at: Date;
  prompt_report_count: number;
  prompt_open_report_count: number;
};

const toEntry = (r: ReportQueueSql): ReportQueueEntry => ({
  reportId: r.report_id,
  promptId: r.prompt_id,
  revisionId: r.revision_id,
  revisionVersion: r.revision_version,
  slug: r.slug,
  promptTitle: r.prompt_title,
  promptStatus: r.prompt_status,
  promptVisibility: r.prompt_visibility,
  staffTakedown: r.staff_takedown,
  publishedRevisionId: r.published_revision_id,
  ownerId: r.owner_id,
  ownerHandle: r.owner_handle,
  ownerBanned: r.owner_banned,
  reporterId: r.reporter_id,
  reporterHandle: r.reporter_handle,
  reason: r.reason,
  details: r.details,
  status: r.status,
  handledBy: r.handled_by,
  handlerHandle: r.handler_handle,
  handledAt: r.handled_at,
  resolutionNote: r.resolution_note,
  createdAt: r.created_at,
  promptReportCount: r.prompt_report_count,
  promptOpenReportCount: r.prompt_open_report_count,
});

const SELECT_COLUMNS = Prisma.sql`
  "report_id", "prompt_id", "revision_id", "revision_version", "slug", "prompt_title",
  "prompt_status", "prompt_visibility", "staff_takedown", "published_revision_id",
  "owner_id", "owner_handle", "owner_banned", "reporter_id", "reporter_handle",
  "reason", "details", "status", "handled_by", "handler_handle", "handled_at",
  "resolution_note", "created_at", "prompt_report_count", "prompt_open_report_count"
`;

/**
 * Lists reports matching the active status and reason filters, excluding any
 * prompt owned by the viewing staff member, grouped by prompt oldest-first.
 */
export async function listReportQueue(
  filters: ReportQueueFilters,
  actorPrompyUserId: string,
): Promise<{ groups: ReportPromptGroup[]; totalReports: number }> {
  const where: Prisma.Sql[] = [
    Prisma.sql`"status" = ${filters.status}`,
    Prisma.sql`("owner_id" IS NULL OR "owner_id" <> ${actorPrompyUserId})`,
  ];
  if (filters.reason !== "all") {
    where.push(Prisma.sql`"reason" = ${filters.reason}`);
  }

  const rows = await db.$queryRaw<ReportQueueSql[]>`
    SELECT ${SELECT_COLUMNS}
      FROM "admin_report_queue"
     WHERE ${Prisma.join(where, " AND ")}
     ORDER BY "created_at" ASC, "report_id" ASC
     LIMIT 500`;

  const entries = rows.map(toEntry);
  return { groups: groupReportsByPrompt(entries), totalReports: entries.length };
}

export type ReportDetail = {
  report: ReportQueueEntry;
  otherReports: ReportQueueEntry[];
  creator: Creator | null;
  duplicates: Duplicate[];
  reporterOpenCount: number;
  bodyRevisionId: string | null;
};

/**
 * Loads one report and its moderation context (sibling reports, creator
 * history, content_hash duplicates, reporter open count). Refuses reports
 * targeting the viewer's own prompt so reporter identities stay hidden from
 * reported creators.
 */
export async function getReportDetail(
  reportId: string,
  actorPrompyUserId: string,
): Promise<ReportDetail | null> {
  const rows = await db.$queryRaw<ReportQueueSql[]>`
    SELECT ${SELECT_COLUMNS}
      FROM "admin_report_queue"
     WHERE "report_id" = ${reportId}::uuid`;

  const row = rows[0];
  if (!row) return null;
  if (row.owner_id !== null && row.owner_id === actorPrompyUserId) return null;

  const report = toEntry(row);
  const bodyRevisionId = report.revisionId ?? report.publishedRevisionId;

  const [otherRows, creatorRows, duplicateRows, reporterCountRows] = await Promise.all([
    db.$queryRaw<ReportQueueSql[]>`
      SELECT ${SELECT_COLUMNS}
        FROM "admin_report_queue"
       WHERE "prompt_id" = ${report.promptId}::uuid
         AND "report_id" <> ${report.reportId}::uuid
       ORDER BY "created_at" DESC
       LIMIT 50`,
    report.ownerId
      ? db.$queryRaw<Record<string, unknown>[]>`
          SELECT "handle", "display_name", "is_official", "member_since",
                 "published_prompts", "all_prompts", "approvals", "changes_requested", "rejections"
            FROM "admin_creator_summary"
           WHERE "owner_id" = ${report.ownerId}`
      : Promise.resolve([]),
    bodyRevisionId
      ? db.$queryRaw<Record<string, unknown>[]>`
          SELECT "duplicate_slug", "duplicate_title", "duplicate_version",
                 "duplicate_state"::text AS "duplicate_state",
                 "duplicate_status"::text AS "duplicate_status",
                 "duplicate_owner_handle"
            FROM "admin_review_duplicates"
           WHERE "revision_id" = ${bodyRevisionId}::uuid
           ORDER BY "duplicate_title"
           LIMIT 10`
      : Promise.resolve([]),
    report.reporterId
      ? db.$queryRaw<{ count: number }[]>`
          SELECT count(*)::integer AS "count"
            FROM "admin_report_queue"
           WHERE "reporter_id" = ${report.reporterId}
             AND "status" = 'open'
             AND ("owner_id" IS NULL OR "owner_id" <> ${actorPrompyUserId})`
      : Promise.resolve([{ count: 0 }]),
  ]);

  const c = creatorRows[0];
  return {
    report,
    otherReports: otherRows.map(toEntry),
    creator: c
      ? {
          handle: c.handle as string,
          displayName: c.display_name as string,
          isOfficial: c.is_official as boolean,
          memberSince: c.member_since as Date,
          publishedPrompts: c.published_prompts as number,
          allPrompts: c.all_prompts as number,
          approvals: c.approvals as number,
          changesRequested: c.changes_requested as number,
          rejections: c.rejections as number,
        }
      : null,
    duplicates: duplicateRows.map((d) => ({
      slug: d.duplicate_slug as string,
      title: d.duplicate_title as string,
      version: d.duplicate_version as number,
      state: d.duplicate_state as string,
      status: d.duplicate_status as string,
      ownerHandle: (d.duplicate_owner_handle as string | null) ?? null,
    })),
    reporterOpenCount: reporterCountRows[0]?.count ?? 0,
    bodyRevisionId,
  };
}

function mapReportError(error: unknown): never {
  const key = reportErrorKey(error);
  if (key) throw new ActionError(key, REPORT_ERRORS[key]);
  throw error;
}

export async function resolveReport(input: {
  reportId: string;
  actorId: string;
  status: "actioned" | "dismissed";
  note: string;
}): Promise<void> {
  try {
    await db.$executeRaw`
      SELECT "prompy_admin_resolve_report"(
        ${input.reportId}::uuid,
        ${input.actorId},
        ${input.status}::"report_status",
        ${input.note}
      )`;
  } catch (error) {
    mapReportError(error);
  }
}

export async function bulkDismissReports(input: {
  reporterId: string;
  actorId: string;
  note: string;
}): Promise<number> {
  try {
    const rows = await db.$queryRaw<{ dismissed: number }[]>`
      SELECT "prompy_admin_bulk_dismiss_reports"(
        ${input.reporterId},
        ${input.actorId},
        ${input.note}
      ) AS "dismissed"`;
    return rows[0]?.dismissed ?? 0;
  } catch (error) {
    mapReportError(error);
  }
}
