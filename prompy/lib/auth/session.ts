import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth, type AuthSession } from "./server";
import { signInHref } from "./redirect";
import { hasPermission, type Permission } from "./roles";

/** Current session for server components, deduplicated per request. */
export const getSession = cache(
  async (): Promise<AuthSession | null> =>
    auth.api.getSession({ headers: await headers() }),
);

/** Page guard: sends guests to sign in and back to `returnTo` afterwards. */
export async function requireSession(returnTo: string): Promise<AuthSession> {
  const session = await getSession();
  if (!session) redirect(signInHref(returnTo));
  if (!session.user.emailVerified) redirect("/auth/verify-email");
  return session;
}

/**
 * Page guard for staff areas. Users without the permission get a 404 so the
 * existence of staff tools is not advertised.
 */
export async function requirePermission(
  permission: Permission,
  returnTo: string,
): Promise<AuthSession> {
  const session = await requireSession(returnTo);
  if (!hasPermission(session.user.role, permission)) notFound();
  return session;
}
