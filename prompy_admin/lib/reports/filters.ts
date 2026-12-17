/**
 * Reports queue filters, status/reason labels, query-string helpers, and
 * prompt-grouping logic. Pure, so it is tested without a database.
 */

export const REPORT_STATUSES = ["open", "actioned", "dismissed"] as const;
export type ReportStatusFilter = (typeof REPORT_STATUSES)[number];

export const REPORT_REASONS = ["broken", "misleading", "copied", "unsafe", "spam", "other"] as const;
export type ReportReasonFilter = "all" | (typeof REPORT_REASONS)[number];

export const REPORT_STATUS_LABEL: Record<ReportStatusFilter, string> = {
  open: "Open",
  actioned: "Actioned",
  dismissed: "Dismissed",
};

export const REPORT_REASON_LABEL: Record<(typeof REPORT_REASONS)[number], string> = {
  broken: "Broken",
  misleading: "Misleading",
  copied: "Copied",
  unsafe: "Unsafe",
  spam: "Spam",
  other: "Other",
};

export type ReportQueueFilters = {
  status: ReportStatusFilter;
  reason: ReportReasonFilter;
};

const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] ?? "" : value ?? "");

export function parseReportFilters(params: Record<string, string | string[] | undefined>): ReportQueueFilters {
  const rawStatus = first(params.status);
  const rawReason = first(params.reason);
  const status: ReportStatusFilter = (REPORT_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as ReportStatusFilter)
    : "open";
  const reason: ReportReasonFilter = (REPORT_REASONS as readonly string[]).includes(rawReason)
    ? (rawReason as (typeof REPORT_REASONS)[number])
    : "all";
  return { status, reason };
}

export function reportQueueQuery(filters: Partial<ReportQueueFilters>): string {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "open") params.set("status", filters.status);
  if (filters.reason && filters.reason !== "all") params.set("reason", filters.reason);
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

export type ReportQueueEntry = {
  reportId: string;
  promptId: string;
  revisionId: string | null;
  revisionVersion: number | null;
  slug: string;
  promptTitle: string;
  promptStatus: string;
  promptVisibility: string;
  staffTakedown: boolean;
  publishedRevisionId: string | null;
  ownerId: string | null;
  ownerHandle: string | null;
  ownerBanned: boolean;
  reporterId: string | null;
  reporterHandle: string | null;
  reason: string;
  details: string;
  status: string;
  handledBy: string | null;
  handlerHandle: string | null;
  handledAt: Date | null;
  resolutionNote: string | null;
  createdAt: Date;
  promptReportCount: number;
  promptOpenReportCount: number;
};

export type ReportPromptGroup = {
  promptId: string;
  slug: string;
  promptTitle: string;
  promptStatus: string;
  staffTakedown: boolean;
  ownerId: string | null;
  ownerHandle: string | null;
  ownerBanned: boolean;
  oldestAt: Date;
  promptReportCount: number;
  promptOpenReportCount: number;
  reasons: string[];
  reports: ReportQueueEntry[];
};

/**
 * Groups report rows by prompt, preserving oldest-first order by the earliest
 * matching report on each prompt.
 */
export function groupReportsByPrompt(rows: readonly ReportQueueEntry[]): ReportPromptGroup[] {
  const byPrompt = new Map<string, ReportPromptGroup>();
  const sorted = [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.reportId.localeCompare(b.reportId));

  for (const row of sorted) {
    let group = byPrompt.get(row.promptId);
    if (!group) {
      group = {
        promptId: row.promptId,
        slug: row.slug,
        promptTitle: row.promptTitle,
        promptStatus: row.promptStatus,
        staffTakedown: row.staffTakedown,
        ownerId: row.ownerId,
        ownerHandle: row.ownerHandle,
        ownerBanned: row.ownerBanned,
        oldestAt: row.createdAt,
        promptReportCount: row.promptReportCount,
        promptOpenReportCount: row.promptOpenReportCount,
        reasons: [],
        reports: [],
      };
      byPrompt.set(row.promptId, group);
    }
    group.reports.push(row);
    if (!group.reasons.includes(row.reason)) group.reasons.push(row.reason);
  }

  return [...byPrompt.values()].sort(
    (a, b) => a.oldestAt.getTime() - b.oldestAt.getTime() || a.promptId.localeCompare(b.promptId),
  );
}
