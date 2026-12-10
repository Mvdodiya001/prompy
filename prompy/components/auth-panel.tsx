"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useDemo } from "@/components/providers/demo-provider";

export function AuthPanel({ next }: { next?: string }) {
  const router = useRouter();
  const { ready, signedIn, signIn } = useDemo();
  const [error, setError] = useState("");
  const destination =
    next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
      ? next
      : "/library";
  return (
    <main className="site-shell standard-page auth-page">
      <div className="auth-card">
        <span className="eyebrow">YOUR PROMPY SPACE / FRONTEND DEMO</span>
        <h1>
          {signedIn ? "Your demo space is ready" : "Step into your space"}
          <em>.</em>
        </h1>
        <p>
          Browse public prompts without signing in. Use this local demo profile
          to try starring, saving private prompts, and preparing a submission.
        </p>
        <div className="notice-panel">
          <ShieldCheck size={24} />
          <div>
            <h2>Prototype account</h2>
            <p>
              This is not real authentication. Data is stored only in this
              browser. Do not enter private, client, or sensitive information
              until the backend and authorization are connected.
            </p>
          </div>
        </div>
        {!ready ? (
          <p>Loading your demo space…</p>
        ) : (
          <button
            type="button"
            className="button button-dark"
            onClick={() => {
              if (!signedIn && !signIn()) {
                setError(
                  "Browser storage is unavailable. Enable it to use the demo profile.",
                );
                return;
              }
              router.push(destination);
            }}
          >
            {signedIn ? "Continue to library" : "Use demo profile"}
            <ArrowRight size={16} />
          </button>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <Link href="/explore" className="text-link">
          Continue browsing publicly
        </Link>
      </div>
    </main>
  );
}
