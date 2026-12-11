import "server-only";
import { emailConfigured } from "@/lib/server/email";
import { serverEnv } from "@/lib/server/env";

/** What is actually configured, so the UI never advertises a dead feature. */
export const authFeatures = () => ({
  google: Boolean(serverEnv.google),
  github: Boolean(serverEnv.github),
  email: emailConfigured() || !serverEnv.isProduction,
});
