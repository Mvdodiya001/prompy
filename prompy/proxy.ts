import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";
import { signInHref } from "@/lib/auth/redirect";
import { hasPermission } from "@/lib/auth/roles";

/**
 * Early gate so account and staff pages answer with real status codes (307 to
 * sign-in, 404 for non-staff) instead of streaming a 200 page shell first.
 * Convenience only: every page and API route also checks the session itself.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session || !session.user.emailVerified) {
    return NextResponse.redirect(new URL(signInHref(pathname + search), request.url));
  }
  if (
    pathname.startsWith("/moderation") &&
    !hasPermission(session.user.role, { submission: ["review"] })
  ) {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

export const config = { matcher: ["/settings/:path*", "/moderation/:path*"] };
