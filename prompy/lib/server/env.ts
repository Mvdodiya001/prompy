import "server-only";

const read = (name: string) => {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
};

const isProduction = process.env.NODE_ENV === "production";

/** Central, typed access to server configuration. Never import in client code. */
export const serverEnv = {
  isProduction,
  databaseUrl: read("DATABASE_URL"),
  authUrl: read("BETTER_AUTH_URL"),
  authSecret: read("BETTER_AUTH_SECRET"),
  trustedOrigins: (read("BETTER_AUTH_TRUSTED_ORIGINS") ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  google:
    read("GOOGLE_CLIENT_ID") && read("GOOGLE_CLIENT_SECRET")
      ? {
          clientId: read("GOOGLE_CLIENT_ID")!,
          clientSecret: read("GOOGLE_CLIENT_SECRET")!,
        }
      : null,
  /** Better Auth Infra key: enables the dashboard plugin and hosted email. */
  infraApiKey: read("BETTER_AUTH_API_KEY"),
  email: {
    from: read("EMAIL_FROM"),
    resendApiKey: read("RESEND_API_KEY"),
  },
  rateLimitEnabled: read("AUTH_RATE_LIMIT") !== "off",
};
