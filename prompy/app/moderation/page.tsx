import type { Metadata } from "next";
import { ModerationPage } from "@/components/moderation-page";
import { requirePermission } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Review studio" };
export const dynamic = "force-dynamic";

export default async function Page() {
  // Guests go to sign-in; signed-in accounts without the reviewer or admin
  // role get a 404 so the staff area is not advertised.
  await requirePermission({ submission: ["review"] }, "/moderation");
  return <ModerationPage />;
}
