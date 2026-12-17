import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { can } from "@/lib/auth/permissions";
import {
  availableReportActions,
  REPORT_ERRORS,
  RESOLUTION_NOTE_MAX,
} from "@/lib/reports/actions";
import { GENERIC_ERRORS, messageFor } from "@/lib/review/decision";
import { hasFreshCode, requireStaff } from "@/lib/server/auth/staff";
import { getReportDetail } from "@/lib/server/reports";
import { bulkDismissReportsAction } from "../../actions";

export const metadata: Metadata = { title: "Bulk-dismiss reports", referrer: "no-referrer" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function BulkDismissPage({
  params,
  searchParams,
}: {
  params: Promise<{ reportId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff();
  if (!can(staff.role, "report.bulk_dismiss")) notFound();

  const { reportId } = await params;
  if (!UUID.test(reportId)) notFound();

  const detail = await getReportDetail(reportId, staff.prompyUserId);
  if (!detail || !detail.report.reporterId) notFound();

  const { report, reporterOpenCount } = detail;
  const available = availableReportActions(
    { userId: staff.prompyUserId, role: staff.role },
    { status: report.status, ownerId: report.ownerId, reporterId: report.reporterId },
  );
  const error = messageFor((await searchParams).error, { ...GENERIC_ERRORS, ...REPORT_ERRORS });
  const fresh = hasFreshCode(staff);
  const here = `/reports/${reportId}/bulk-dismiss`;
  const reporterLabel = report.reporterHandle ? `@${report.reporterHandle}` : report.reporterId;

  return (
    <section className="page review">
      <p>
        <Link href={`/reports/${reportId}`} className="link-button">
          Back to report
        </Link>
      </p>
      <span className="eyebrow">BULK DISMISS</span>
      <h1>Bulk-dismiss open reports from {reporterLabel}</h1>
      <p className="muted">
        {reporterOpenCount} open {reporterOpenCount === 1 ? "report" : "reports"} eligible to dismiss.
      </p>
      {error ? <p role="alert" className="form-error">{error}</p> : null}
      {!fresh ? (
        <p className="form-notice">
          This needs a fresh code.{" "}
          <Link href={`/step-up?next=${encodeURIComponent(here)}`}>Confirm with an emailed code</Link>{" "}
          first; what you typed here is not kept.
        </p>
      ) : null}

      {!available.bulkDismiss || reporterOpenCount === 0 ? (
        <p className="form-error">There are no eligible open reports from this reporter to dismiss.</p>
      ) : (
        <>
          <h2>What happens</h2>
          <ul className="plain-list">
            <li>
              Every open report filed by {reporterLabel} (excluding any prompt you own) is marked{" "}
              <strong>dismissed</strong> with your resolution note.
            </li>
            <li>One audit entry (`report.bulk_dismiss`) records the count and your note.</li>
            <li>The reporter does not see the resolution note.</li>
          </ul>
          <form action={bulkDismissReportsAction} className="form decision">
            <input type="hidden" name="reportId" value={report.reportId} />
            <input type="hidden" name="reporterId" value={report.reporterId!} />
            <label className="field">
              <span>Resolution note (required, up to {RESOLUTION_NOTE_MAX} characters)</span>
              <textarea name="note" rows={3} maxLength={RESOLUTION_NOTE_MAX} required />
            </label>
            <label className="check">
              <input type="checkbox" name="confirm" value="yes" required /> I understand this dismisses all{" "}
              {reporterOpenCount} open {reporterOpenCount === 1 ? "report" : "reports"} from {reporterLabel}.
            </label>
            <button type="submit" className="button danger" disabled={!fresh}>
              Dismiss all open reports
            </button>
          </form>
        </>
      )}
    </section>
  );
}
