"use client";

import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, roles } from "./roles";

// Sessions live in an HTTP-only cookie; nothing is kept in localStorage.
// The auth API is always same-origin. Passing the base URL explicitly stops
// the client from reading BETTER_AUTH_URL from the environment, which may be
// a bare host (or the production URL on a preview) and fails at build time.
// During server rendering the client never fetches, so a placeholder is fine.
export const authClient = createAuthClient({
  baseURL: typeof window === "undefined" ? "http://localhost" : window.location.origin,
  plugins: [adminClient({ ac, roles })],
});
