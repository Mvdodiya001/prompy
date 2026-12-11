"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { isEmail } from "@/lib/auth/validation";

export function ResendVerification({
  defaultEmail = "",
  next,
}: {
  defaultEmail?: string;
  next: string;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!isEmail(email)) {
      setState("error");
      return setMessage("Enter a valid email address.");
    }
    setState("busy");
    const { error } = await authClient.sendVerificationEmail({
      email: email.trim(),
      callbackURL: `/auth/verify-email?status=verified&next=${encodeURIComponent(next)}`,
    });
    if (error?.status === 429) {
      setState("error");
      return setMessage("Too many requests. Wait a few minutes and try again.");
    }
    setState("sent");
    setMessage("If that account needs verification, a new link is on its way.");
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <label>
        Email
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </label>
      {message && (
        <p role={state === "error" ? "alert" : "status"} className={state === "error" ? "form-error" : "auth-note"}>
          {message}
        </p>
      )}
      <button type="submit" className="button button-dark" disabled={state === "busy"}>
        {state === "busy" ? "Sending…" : "Resend verification email"}
      </button>
    </form>
  );
}
