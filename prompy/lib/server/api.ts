import "server-only";
import { auth, type AuthSession } from "@/lib/auth/server";
import { hasPermission, type Permission } from "@/lib/auth/roles";
import { serverEnv } from "./env";
import { HttpError } from "./http-error";

const PRIVATE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
};

/** JSON response that shared caches and CDNs must never store. */
export const privateJson = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: PRIVATE_HEADERS });

export const apiError = (status: number, message: string) =>
  privateJson({ error: message }, status);

export { HttpError };

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function allowedOrigins(request: Request) {
  const origins = new Set(serverEnv.trustedOrigins);
  if (serverEnv.authUrl) origins.add(serverEnv.authUrl);
  else origins.add(new URL(request.url).origin);
  return origins;
}

/**
 * CSRF defence for Prompy's own API routes, on top of SameSite=Lax cookies:
 * state-changing requests must come from a trusted origin.
 */
function isTrustedOrigin(request: Request) {
  if (SAFE_METHODS.has(request.method)) return true;
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  return allowedOrigins(request).has(origin);
}

type Handler<C> = (args: {
  request: Request;
  session: AuthSession;
  context: C;
}) => Promise<Response>;

/**
 * Wraps a route handler so it only runs for a verified, signed-in user with
 * the optional permission. Every response is marked private and uncacheable.
 */
export function withAuth<C>(
  handler: Handler<C>,
  options: { permission?: Permission } = {},
) {
  return async (request: Request, context: C): Promise<Response> => {
    try {
      if (!isTrustedOrigin(request)) return apiError(403, "Untrusted origin.");
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) return apiError(401, "Sign in to continue.");
      if (!session.user.emailVerified) {
        return apiError(403, "Verify your email address to continue.");
      }
      if (
        options.permission &&
        !hasPermission(session.user.role, options.permission)
      ) {
        return apiError(403, "You do not have permission to do that.");
      }
      return await handler({ request, session, context });
    } catch (error) {
      if (error instanceof HttpError) return apiError(error.status, error.message);
      console.error("[prompy] API error:", error);
      return apiError(500, "Something went wrong. Try again.");
    }
  };
}

/**
 * Reads a JSON request body. Rejects bodies over `maxBytes` before parsing,
 * using the declared length and then the real one.
 */
export async function readJson(request: Request, maxBytes = 100_000): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new HttpError(413, "That request is too large.");
  let text: string;
  try {
    text = await request.text();
  } catch {
    throw new HttpError(400, "Request body must be JSON.");
  }
  if (new TextEncoder().encode(text).length > maxBytes) {
    throw new HttpError(413, "That request is too large.");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Request body must be JSON.");
  }
}
