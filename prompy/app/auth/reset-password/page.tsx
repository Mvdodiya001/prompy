import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Reset password",
  referrer: "no-referrer", // the reset token is in the URL
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[]; error?: string | string[] }>;
}) {
  const { token, error } = await searchParams;
  const valid = typeof token === "string" && token.length > 0 && !error;
  return (
    <AuthShell eyebrow="ACCOUNT RECOVERY">
      {valid ? (
        <AuthForm mode="reset" token={token} googleEnabled={false} />
      ) : (
        <>
          <h1>
            Link expired<em>.</em>
          </h1>
          <p role="alert" className="form-error">
            This reset link is invalid or has expired.
          </p>
          <div className="auth-links">
            <Link href="/auth/forgot-password" className="text-link">
              Request a new link
            </Link>
          </div>
        </>
      )}
    </AuthShell>
  );
}
