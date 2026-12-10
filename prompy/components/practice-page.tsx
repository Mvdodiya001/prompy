"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy } from "lucide-react";
import type { FreePrompt } from "@/lib/domain";

export function PracticePage({ prompt }: { prompt: FreePrompt }) {
  const variables = useMemo(
    () => [
      ...new Set(
        [...prompt.promptText.matchAll(/\{([^{}]+)\}/g)].map(
          (match) => match[1],
        ),
      ),
    ],
    [prompt.promptText],
  );
  const [values, setValues] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const assembled = prompt.promptText.replace(
    /\{([^{}]+)\}/g,
    (_, name: string) => values[name]?.trim() || `{${name}}`,
  );
  return (
    <main className="site-shell standard-page practice-page">
      <Link href={`/prompt/${prompt.slug}`} className="back-link">
        <ArrowLeft size={16} /> Back to prompt
      </Link>
      <div className="page-heading compact">
        <span className="eyebrow">PROMPT PRACTICE / NO AI GENERATION</span>
        <h1>
          Make it your own<em>.</em>
        </h1>
        <p>
          Fill the placeholders for “{prompt.title}”, then copy your completed
          prompt. Nothing is sent to an AI service.
        </p>
      </div>
      <div className="practice-grid">
        <section className="form-card">
          <h2>Your details</h2>
          {variables.length ? (
            variables.map((name) => (
              <label key={name}>
                {name.replaceAll("_", " ")}
                <textarea
                  value={values[name] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [name]: event.target.value,
                    }))
                  }
                  placeholder={`Enter ${name.replaceAll("_", " ")}`}
                  rows={name === "notes" || name === "diff" ? 5 : 2}
                />
              </label>
            ))
          ) : (
            <p>This prompt has no placeholders. You can copy it as written.</p>
          )}
        </section>
        <section className="form-card">
          <h2>Ready to copy</h2>
          <pre className="prompt-text">{assembled}</pre>
          <button
            type="button"
            className="button button-dark"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(assembled);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy completed prompt"}
          </button>
        </section>
      </div>
    </main>
  );
}
