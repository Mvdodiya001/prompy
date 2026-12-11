import type { Metadata } from "next";
import Link from "next/link";
import { ResendVerification } from "@/components/auth/resend-verification";
import { AuthShell } from "@/components/auth/auth-shell";
import { safeRedirect } from "@/lib/auth/redirect";
import { getSession } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Verify email" };
export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string | string[];
    error?: string | string[];
    next?: string | string[];
  }>;
}) {
  const query = await searchParams;
  const next = safeRedirect(typeof query.next === "string" ? query.next : undefined);
  const session = await getSession();
  const failed = typeof query.error === "string";
  const verified = Boolean(session?.user.emailVerified);
  return (
    <AuthShell eyebrow="EMAIL VERIFICATION">
      {verified ? (
        <>
          <h1>
            Email verified<em>.</em>
          </h1>
          <p className="auth-note" role="status">
            Your email is confirmed. You can star prompts, keep a private library and share your own.
          </p>
          <div className="auth-links">
            <Link href={next} className="button button-dark">
              Continue
            </Link>
          </div>
        </>
      ) : (
        <>
          <h1>
            {failed ? "Link expired" : "Verify your email"}
            <em>.</em>
          </h1>
          {failed ? (
            <p role="alert" className="form-error">
              This verification link is invalid or has expired. Request a new one below.
            </p>
          ) : (
            <p>
              Open the link we emailed you to finish setting up your account. Until then you can
              browse, but not star, save or publish.
            </p>
          )}
          <ResendVerification
            defaultEmail={session?.user.email}
            next={next}
          />
          <div className="auth-links">
            <Link href="/auth" className="text-link">
              Back to sign in
            </Link>
          </div>
        </>
      )}
    </AuthShell>
  );
}
