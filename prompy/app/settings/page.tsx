import type { Metadata } from "next";
import { SettingsPage } from "@/components/settings-page";
import { authFeatures } from "@/lib/auth/features";
import { requireSession } from "@/lib/auth/session";
import { getOwnProfile } from "@/lib/server/profiles";

export const metadata: Metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function Page() {
  const session = await requireSession("/settings");
  const profile = await getOwnProfile(session.user);
  return (
    <SettingsPage
      email={session.user.email}
      profile={profile}
      googleEnabled={authFeatures().google}
      githubEnabled={authFeatures().github}
    />
  );
}
