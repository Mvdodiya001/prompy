import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { can } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { displayStatus, STATUS_LABEL } from "@/lib/prompts/filters";
import {
  parseReportFilters,
  REPORT_REASON_LABEL,
  REPORT_REASONS,
  REPORT_STATUS_LABEL,
  REPORT_STATUSES,
  reportQueueQuery,
} from "@/lib/reports/filters";
import { REPORT_ERRORS, REPORT_NOTICES } from "@/lib/reports/actions";
import { GENERIC_ERRORS, messageFor } from "@/lib/review/decision";
import { requireStaff } from "@/lib/server/auth/staff";
import { listReportQueue } from "@/lib/server/reports";

export const metadata: Metadata = { title: "Reports queue", referrer: "no-referrer" };

export default async function ReportsQueuePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff();
  if (!can(staff.role, "report.resolve")) notFound();

  const params = await searchParams;
  const filters = parseReportFilters(params);
  const { groups, totalReports } = await listReportQueue(filters, staff.prompyUserId);
  const notice = messageFor(params.notice, REPORT_NOTICES);
  const error = messageFor(params.error, { ...GENERIC_ERRORS, ...REPORT_ERRORS });

  return (
    <section className="page">
      <span className="eyebrow">MODERATION</span>
      <h1>Reports queue</h1>
      <p className="muted">
        User-filed reports grouped by prompt, oldest first. Reports on your own prompts are hidden from you.
      </p>
      {notice ? <p role="status" className="form-notice">{notice}</p> : null}
      {error ? <p role="alert" className="form-error">{error}</p> : null}

      <form method="get" className="filters">
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={filters.status}>
            {REPORT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {REPORT_STATUS_LABEL[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Reason</span>
          <select name="reason" defaultValue={filters.reason}>
            <option value="all">All reasons</option>
            {REPORT_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {REPORT_REASON_LABEL[reason]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="button">
          Filter
        </button>
        {(filters.status !== "open" || filters.reason !== "all") ? (
          <Link href={`/reports${reportQueueQuery({})}`} className="link-button">
            Reset
          </Link>
        ) : null}
      </form>

      <p className="muted">
        Showing {totalReports} {REPORT_STATUS_LABEL[filters.status].toLowerCase()}{" "}
        {totalReports === 1 ? "report" : "reports"} across {groups.length}{" "}
        {groups.length === 1 ? "prompt" : "prompts"}.
      </p>

      {groups.length === 0 ? (
        <p className="muted">No reports match these filters.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Prompt</th>
                <th scope="col">Listing</th>
                <th scope="col">Reasons</th>
                <th scope="col">Reports</th>
                <th scope="col">Oldest</th>
                <th scope="col">Open</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => {
                const firstReport = group.reports[0];
                return (
                  <tr key={group.promptId}>
                    <td className="break">
                      <Link href={`/reports/${firstReport.reportId}`}>{group.promptTitle}</Link>
                      <div className="muted">
                        {group.slug} · {group.ownerHandle ? `@${group.ownerHandle}` : "creator unknown"}
                        {group.ownerBanned ? " (banned)" : ""}
                      </div>
                    </td>
                    <td className="nowrap">
                      {STATUS_LABEL[displayStatus(group.promptStatus, group.staffTakedown)]}
                    </td>
                    <td className="break">
                      {group.reasons.map((r) => REPORT_REASON_LABEL[r as keyof typeof REPORT_REASON_LABEL] ?? r).join(", ")}
                    </td>
                    <td className="nowrap">
                      {group.reports.length} shown ({group.promptOpenReportCount} open / {group.promptReportCount} total)
                    </td>
                    <td className="nowrap">{formatDateTime(group.oldestAt)}</td>
                    <td className="nowrap">
                      <Link href={`/reports/${firstReport.reportId}`}>Inspect</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
