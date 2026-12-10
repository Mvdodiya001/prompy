"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Prompy route error", error);
  }, [error]);

  return (
    <main className="site-shell standard-page">
      <span className="eyebrow">PROMPY / PAGE ERROR</span>
      <h1>Something went wrong.</h1>
      <p>Try loading this page again.</p>
      <button type="button" className="button button-dark" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
