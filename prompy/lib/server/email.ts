import "server-only";
import { sendEmail as sendInfraEmail } from "@better-auth/infra";
import { after } from "next/server";
import { serverEnv } from "./env";

/**
 * Transactional auth email (verification and password reset).
 *
 * Delivery, in order of preference:
 * 1. Better Auth Infra hosted templates, when BETTER_AUTH_API_KEY is set.
 * 2. Resend's HTTP API, when RESEND_API_KEY and EMAIL_FROM are set.
 * 3. Local development only: printed to the server console with a clear
 *    "NOT SENT" banner. In production this throws instead of pretending.
 */
export type AuthEmailKind = "verify-email" | "reset-password";

export type AuthEmail = {
  kind: AuthEmailKind;
  to: string;
  name?: string;
  url: string;
  /** Minutes until the link expires. */
  expiresInMinutes: number;
};

export class EmailNotConfiguredError extends Error {
  constructor() {
    super(
      "Email delivery is not configured. Set BETTER_AUTH_API_KEY, or RESEND_API_KEY and EMAIL_FROM.",
    );
  }
}

const resendConfigured = () =>
  Boolean(serverEnv.email.resendApiKey && serverEnv.email.from);

export const emailConfigured = () =>
  Boolean(serverEnv.infraApiKey) || resendConfigured();

export const emailProvider = () =>
  serverEnv.infraApiKey ? "better-auth-infra" : resendConfigured() ? "resend" : "none";

const COPY: Record<AuthEmailKind, { subject: string; intro: string; action: string }> = {
  "verify-email": {
    subject: "Verify your email for Prompy",
    intro: "Confirm this email address to finish setting up your Prompy account.",
    action: "Verify email",
  },
  "reset-password": {
    subject: "Reset your Prompy password",
    intro: "We received a request to reset the password for your Prompy account.",
    action: "Choose a new password",
  },
};

export async function sendAuthEmail(message: AuthEmail): Promise<void> {
  const copy = COPY[message.kind];
  const expiry = humanDuration(message.expiresInMinutes);

  if (serverEnv.infraApiKey) {
    const common = {
      userEmail: message.to,
      userName: message.name,
      appName: "Prompy",
      expirationMinutes: String(message.expiresInMinutes),
    };
    const result =
      message.kind === "verify-email"
        ? await sendInfraEmail(
            {
              template: "verify-email",
              to: message.to,
              subject: copy.subject,
              variables: { ...common, verificationUrl: message.url },
            },
            { apiKey: serverEnv.infraApiKey },
          )
        : await sendInfraEmail(
            {
              template: "reset-password",
              to: message.to,
              subject: copy.subject,
              variables: { ...common, resetLink: message.url },
            },
            { apiKey: serverEnv.infraApiKey },
          );
    if (!result.success) {
      throw new Error(`Better Auth Infra could not send the email: ${result.error ?? "unknown error"}`);
    }
    return;
  }

  const text = `${copy.intro}\n\n${copy.action}: ${message.url}\n\nThis link expires in ${expiry}. If you did not request this, you can ignore this email.`;

  if (!resendConfigured()) {
    if (serverEnv.isProduction) throw new EmailNotConfiguredError();
    console.warn(
      [
        "",
        "[prompy:email] EMAIL NOT SENT: no email provider is configured.",
        `[prompy:email] To: ${message.to}`,
        `[prompy:email] Subject: ${copy.subject}`,
        `[prompy:email] ${text}`,
        "",
      ].join("\n"),
    );
    return;
  }

  const html = `<div style="font-family:Arial,sans-serif;color:#191e12;line-height:1.5">
<p>${escapeHtml(copy.intro)}</p>
<p><a href="${escapeHtml(message.url)}" style="display:inline-block;background:#191e12;color:#f3f1ec;padding:10px 18px;border-radius:999px;text-decoration:none">${escapeHtml(copy.action)}</a></p>
<p style="font-size:13px;color:#5b6150">This link expires in ${escapeHtml(expiry)}. If you did not request this, you can ignore this email.</p>
<p style="font-size:13px;color:#5b6150">Prompy</p></div>`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serverEnv.email.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: serverEnv.email.from,
      to: [message.to],
      subject: copy.subject,
      text,
      html,
    }),
  });
  if (!response.ok) {
    throw new Error(`Email provider rejected the message (${response.status}).`);
  }
}

const humanDuration = (minutes: number) =>
  minutes % 60 === 0
    ? `${minutes / 60} hour${minutes === 60 ? "" : "s"}`
    : `${minutes} minutes`;

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );

/** Runs work after the response when inside a Next.js request, else detached. */
export function runInBackground(task: Promise<unknown>, label: string) {
  const guarded = task.catch((error: unknown) => {
    console.error(`[prompy] ${label} failed:`, error);
  });
  try {
    after(guarded);
  } catch {
    // Outside a request scope (scripts, tests): the promise is already running.
  }
}
