/**
 * Report resolution and bulk-dismiss form schemas, permission checks, and
 * fixed error/notice messages. Pure, so it is tested without a database.
 */
import { z } from "zod";

import { can } from "../auth/permissions";
import type { StaffRole } from "../auth/roles";

export const RESOLUTION_NOTE_MAX = 2000;

/** Counts Unicode code points to match Postgres char_length(). */
export const unicodeLength = (value: string): number => Array.from(value).length;

const resolutionNote = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => unicodeLength(value) >= 1, { message: "A resolution note is required." })
  .refine((value) => unicodeLength(value) <= RESOLUTION_NOTE_MAX, {
    message: `Resolution notes can be at most ${RESOLUTION_NOTE_MAX} characters.`,
  });

export const resolveReportSchema = z.strictObject({
  reportId: z.uuid(),
  status: z.enum(["actioned", "dismissed"]),
  note: resolutionNote,
});

export const bulkDismissSchema = z.strictObject({
  reportId: z.uuid(),
  reporterId: z.string().trim().min(1).max(128),
  note: resolutionNote,
  confirm: z.literal("yes"),
});

export type ReportActionTarget = {
  status: string;
  ownerId: string | null;
  reporterId: string | null;
};

export function availableReportActions(
  actor: { userId: string; role: StaffRole | null },
  target: ReportActionTarget,
): { resolve: boolean; bulkDismiss: boolean } {
  const ownPrompt = target.ownerId !== null && target.ownerId === actor.userId;
  return {
    resolve: can(actor.role, "report.resolve") && !ownPrompt && target.status === "open",
    bulkDismiss: can(actor.role, "report.bulk_dismiss") && !ownPrompt && target.reporterId !== null,
  };
}

export const REPORT_ERRORS = {
  report_stale: "This report was already handled by another staff member. The page has been reloaded.",
  report_not_found: "That report no longer exists.",
  report_own_prompt: "This report is on your own prompt. Another staff member must handle it.",
  report_note_invalid: `A resolution note is required (at most ${RESOLUTION_NOTE_MAX} characters).`,
  report_status_invalid: "Choose either Actioned or Dismissed.",
  report_none_open: "There are no open reports from this reporter to dismiss.",
} as const;
export type ReportErrorKey = keyof typeof REPORT_ERRORS;

const CODES: [string, ReportErrorKey][] = [
  ["prompy_report_stale", "report_stale"],
  ["prompy_report_not_found", "report_not_found"],
  ["prompy_report_own_prompt", "report_own_prompt"],
  ["prompy_report_note_invalid", "report_note_invalid"],
  ["prompy_report_status_invalid", "report_status_invalid"],
  ["prompy_report_none_open", "report_none_open"],
];

export function reportErrorKey(error: unknown): ReportErrorKey | null {
  const text = error instanceof Error ? error.message : String(error);
  for (const [code, key] of CODES) if (text.includes(code)) return key;
  return null;
}

export const REPORT_NOTICES = {
  actioned: "Report marked as actioned.",
  dismissed: "Report dismissed.",
  bulk_dismissed: "All open reports from that reporter have been dismissed.",
} as const;
