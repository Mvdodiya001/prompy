"use client";

import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, roles } from "./roles";

// Sessions live in an HTTP-only cookie; nothing is kept in localStorage.
export const authClient = createAuthClient({
  plugins: [adminClient({ ac, roles })],
});
