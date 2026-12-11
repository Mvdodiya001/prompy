import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { authFeatures } from "@/lib/auth/features";

export const metadata: Metadata = { title: "Forgot password" };

export const dynamic = "force-dynamic";

export default function Page() {
  return (
    <AuthShell eyebrow="ACCOUNT RECOVERY">
      {!authFeatures().email && (
        <p role="alert" className="form-error">
          Email delivery is not configured on this server, so password reset emails cannot be sent.
        </p>
      )}
      <AuthForm mode="forgot" googleEnabled={false} />
    </AuthShell>
  );
}
