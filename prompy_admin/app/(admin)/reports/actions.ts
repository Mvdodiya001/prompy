"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { bulkDismissSchema, resolveReportSchema, type REPORT_NOTICES } from "@/lib/reports/actions";
import { adminFormAction, finish } from "@/lib/server/admin-action";
import { bulkDismissReports, resolveReport } from "@/lib/server/reports";

const UUID = /^[0-9a-f-]{36}$/i;

const resolve = adminFormAction({
  permission: "report.resolve",
  schema: resolveReportSchema,
  async handler({ reportId, status, note }, actor) {
    await resolveReport({ reportId, actorId: actor.prompyUserId, status, note });
    revalidatePath("/reports");
    revalidatePath(`/reports/${reportId}`);
    return status;
  },
});

const bulkDismiss = adminFormAction({
  permission: "report.bulk_dismiss",
  schema: bulkDismissSchema,
  async handler({ reportId, reporterId, note }, actor) {
    const count = await bulkDismissReports({ reporterId, actorId: actor.prompyUserId, note });
    revalidatePath("/reports");
    revalidatePath(`/reports/${reportId}`);
    return count;
  },
});

const reportIdOf = (formData: FormData) => {
  const id = formData.get("reportId");
  return typeof id === "string" && UUID.test(id) ? id : null;
};

export async function resolveReportAction(formData: FormData): Promise<void> {
  const id = reportIdOf(formData);
  const result = await resolve(formData);
  if (!id) redirect("/reports");
  if (result.ok) {
    const notice: keyof typeof REPORT_NOTICES = result.data === "actioned" ? "actioned" : "dismissed";
    redirect(`/reports/${id}?notice=${notice}`);
  }
  return finish(result, `/reports/${id}`, "dismissed");
}

export async function bulkDismissReportsAction(formData: FormData): Promise<void> {
  const id = reportIdOf(formData);
  const result = await bulkDismiss(formData);
  if (!id) redirect("/reports");
  if (result.ok) {
    redirect(`/reports/${id}?notice=bulk_dismissed`);
  }
  return finish(result, `/reports/${id}/bulk-dismiss`, "bulk_dismissed");
}
