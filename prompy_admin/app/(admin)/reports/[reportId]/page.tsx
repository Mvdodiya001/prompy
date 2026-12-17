import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { can } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { displayStatus, STATUS_LABEL } from "@/lib/prompts/filters";
import {
  availableReportActions,
  REPORT_ERRORS,
  REPORT_NOTICES,
  RESOLUTION_NOTE_MAX,
} from "@/lib/reports/actions";
import { REPORT_REASON_LABEL, REPORT_STATUS_LABEL } from "@/lib/reports/filters";
import { GENERIC_ERRORS, messageFor } from "@/lib/review/decision";
import { requireStaff } from "@/lib/server/auth/staff";
import { getReportDetail } from "@/lib/server/reports";
import { readBodies } from "@/lib/server/review";
import { resolveReportAction } from "../actions";

export const metadata: Metadata = { title: "Report", referrer: "no-referrer" };

const UUID = /^[0-9a-f-]{36}$/i;

export default async function ReportDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ reportId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const staff = await requireStaff();
  if (!can(staff.role, "report.resolve")) notFound();

  const { reportId } = await params;
  if (!UUID.test(reportId)) notFound();

  const detail = await getReportDetail(reportId, staff.prompyUserId);
  if (!detail) notFound();

  const { report, otherReports, creator, duplicates, reporterOpenCount, bodyRevisionId } = detail;
  const query = await searchParams;
  const notice = messageFor(query.notice, REPORT_NOTICES);
  const error = messageFor(query.error, { ...GENERIC_ERRORS, ...REPORT_ERRORS });

  const available = availableReportActions(
    { userId: staff.prompyUserId, role: staff.role },
    { status: report.status, ownerId: report.ownerId, reporterId: report.reporterId },
  );

  // Reading prompt text goes through the audited function (writes revision.body_view).
  const bodies =
    can(staff.role, "prompt.read_text") && bodyRevisionId
      ? await readBodies(bodyRevisionId, staff.prompyUserId)
      : [];

  const reasonLabel = REPORT_REASON_LABEL[report.reason as keyof typeof REPORT_REASON_LABEL] ?? report.reason;
  const statusLabel = REPORT_STATUS_LABEL[report.status as keyof typeof REPORT_STATUS_LABEL] ?? report.status;

  return (
    <section className="page review">
      <p>
        <Link href="/reports" className="link-button">
          Back to reports
        </Link>
      </p>
      <span className="eyebrow">REPORT</span>
      <h1>
        {reasonLabel}: {report.promptTitle}
      </h1>
      <p className="muted">
        {report.slug} · {report.reportId}
      </p>
      {notice ? <p role="status" className="form-notice">{notice}</p> : null}
      {error ? <p role="alert" className="form-error">{error}</p> : null}
      {report.ownerBanned ? <p className="form-error">The creator is banned, so this prompt is unlisted.</p> : null}

      <h2>Report details</h2>
      <dl className="facts">
        <div>
          <dt>Status</dt>
          <dd>{statusLabel}</dd>
        </div>
        <div>
          <dt>Reason</dt>
          <dd>{reasonLabel}</dd>
        </div>
        <div>
          <dt>Filed</dt>
          <dd>{formatDateTime(report.createdAt)}</dd>
        </div>
        <div>
          <dt>Reported version</dt>
          <dd>{report.revisionVersion !== null ? `v${report.revisionVersion}` : "Not pinned"}</dd>
        </div>
        <div>
          <dt>Reporter (staff only)</dt>
          <dd>
            {report.reporterId ? (
              can(staff.role, "user.view") ? (
                <Link href={`/users/${report.reporterId}`}>
                  {report.reporterHandle ? `@${report.reporterHandle}` : report.reporterId}
                </Link>
              ) : (
                report.reporterHandle ? `@${report.reporterHandle}` : report.reporterId
              )
            ) : (
              "Account deleted"
            )}
          </dd>
        </div>
        {report.handledAt ? (
          <div>
            <dt>Handled</dt>
            <dd>
              {formatDateTime(report.handledAt)} by{" "}
              {report.handlerHandle ? `@${report.handlerHandle}` : "staff"}
            </dd>
          </div>
        ) : null}
      </dl>

      <h3>What the reporter wrote</h3>
      <pre className="prompt-text">{report.details}</pre>

      {report.resolutionNote ? (
        <>
          <h3>Resolution note</h3>
          <p className="break">{report.resolutionNote}</p>
        </>
      ) : null}

      <h2>Listing and moderation links</h2>
      <dl className="facts">
        <div>
          <dt>Listing status</dt>
          <dd>
            {STATUS_LABEL[displayStatus(report.promptStatus, report.staffTakedown)]}
            {report.promptVisibility === "private" ? " (private)" : ""}
          </dd>
        </div>
        <div>
          <dt>Total reports on prompt</dt>
          <dd>
            {report.promptOpenReportCount} open / {report.promptReportCount} total
          </dd>
        </div>
        <div>
          <dt>Prompt page</dt>
          <dd>
            <Link href={`/prompts/${report.promptId}`}>Open in prompt directory</Link>
          </dd>
        </div>
      </dl>

      <p>
        {can(staff.role, "prompt.takedown") && report.promptStatus === "published" ? (
          <>
            <Link href={`/prompts/${report.promptId}/takedown`} className="button danger">
              Take down prompt
            </Link>{" "}
          </>
        ) : null}
        {can(staff.role, "user.ban") && report.ownerId && !report.ownerBanned ? (
          <>
            <Link href={`/users/${report.ownerId}/ban`} className="button">
              Ban creator
            </Link>{" "}
          </>
        ) : null}
        {available.bulkDismiss && reporterOpenCount > 0 ? (
          <Link href={`/reports/${report.reportId}/bulk-dismiss`} className="button">
            Bulk-dismiss reporter&apos;s {reporterOpenCount} open{" "}
            {reporterOpenCount === 1 ? "report" : "reports"}
          </Link>
        ) : null}
      </p>

      <h2>Resolve this report</h2>
      {available.resolve ? (
        <form action={resolveReportAction} className="form decision">
          <input type="hidden" name="reportId" value={report.reportId} />
          <label className="field">
            <span>Outcome</span>
            <select name="status" defaultValue="actioned" required>
              <option value="actioned">Actioned (violation confirmed or action taken)</option>
              <option value="dismissed">Dismissed (no violation or invalid report)</option>
            </select>
          </label>
          <label className="field">
            <span>Resolution note (required, internal staff record, up to {RESOLUTION_NOTE_MAX} characters)</span>
            <textarea name="note" rows={4} maxLength={RESOLUTION_NOTE_MAX} required />
          </label>
          <button type="submit" className="button">
            Save resolution
          </button>
        </form>
      ) : (
        <p className="muted">
          This report is already {statusLabel.toLowerCase()} and cannot be resolved again.
        </p>
      )}

      <h2>Prompt text (audited)</h2>
      {bodies.length === 0 ? (
        <p className="muted">No prompt body available for this report.</p>
      ) : (
        bodies.map((part, index) => (
          <div key={part.variantId ?? `${part.kind}-${index}`} className="review-field">
            <h3>{part.modelName ? `Model variant: ${part.modelName}` : "Main prompt body"}</h3>
            <pre className="prompt-text">{part.body || "(empty)"}</pre>
          </div>
        ))
      )}

      <h2>Possible duplicates by content hash</h2>
      {duplicates.length === 0 ? (
        <p className="muted">No other prompts share the same content hash.</p>
      ) : (
        <ul className="plain-list">
          {duplicates.map((dup, index) => (
            <li key={`${dup.slug}-${dup.version}-${index}`} className="break">
              <strong>{dup.title}</strong> ({dup.slug}, v{dup.version}, {dup.status}/{dup.state}) by{" "}
              {dup.ownerHandle ? `@${dup.ownerHandle}` : "unknown"}
            </li>
          ))}
        </ul>
      )}

      <h2>Creator history</h2>
      {creator ? (
        <dl className="facts">
          <div>
            <dt>Creator</dt>
            <dd>
              {report.ownerId && can(staff.role, "user.view") ? (
                <Link href={`/users/${report.ownerId}`}>
                  @{creator.handle} ({creator.displayName})
                </Link>
              ) : (
                `@${creator.handle} (${creator.displayName})`
              )}
              {creator.isOfficial ? " · Official" : ""}
            </dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{formatDateTime(creator.memberSince)}</dd>
          </div>
          <div>
            <dt>Prompts</dt>
            <dd>
              {creator.publishedPrompts} published / {creator.allPrompts} total
            </dd>
          </div>
          <div>
            <dt>Past review decisions</dt>
            <dd>
              {creator.approvals} approved · {creator.changesRequested} changes requested ·{" "}
              {creator.rejections} rejected
            </dd>
          </div>
        </dl>
      ) : (
        <p className="muted">Creator profile is unavailable.</p>
      )}

      <h2>Other reports on this prompt</h2>
      {otherReports.length === 0 ? (
        <p className="muted">No other reports on this prompt.</p>
      ) : (
        <ul className="plain-list">
          {otherReports.map((other) => (
            <li key={other.reportId} className="break">
              <Link href={`/reports/${other.reportId}`}>
                {REPORT_REASON_LABEL[other.reason as keyof typeof REPORT_REASON_LABEL] ?? other.reason}
              </Link>{" "}
              ({REPORT_STATUS_LABEL[other.status as keyof typeof REPORT_STATUS_LABEL] ?? other.status}) · by{" "}
              {other.reporterHandle ? `@${other.reporterHandle}` : "deleted account"} ·{" "}
              {formatDateTime(other.createdAt)}
              <br />
              {other.details}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
