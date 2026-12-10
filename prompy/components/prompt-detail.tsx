"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Flag,
  LockKeyhole,
} from "lucide-react";
import type { PublicPrompt } from "@/lib/domain";
import { getCreator, getHub } from "@/lib/catalog";
import { formatPrice } from "@/lib/config";
import { useDemo } from "@/components/providers/demo-provider";
import { StarButton } from "@/components/star-button";

export function PromptDetail({ prompt }: { prompt: PublicPrompt }) {
  const creator = getCreator(prompt.creatorId);
  const hub = getHub(prompt.hub);
  const { addReport } = useDemo();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [reason, setReason] = useState<
    "inaccurate" | "copied" | "broken" | "other"
  >("inaccurate");
  const [detail, setDetail] = useState("");

  const copyPrompt = async () => {
    if (prompt.access !== "free") return;
    try {
      await navigator.clipboard.writeText(prompt.promptText);
      setCopied(true);
      setCopyError(false);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  };

  const sendReport = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addReport({
      id: crypto.randomUUID(),
      promptId: prompt.id,
      reason,
      detail: detail.trim().slice(0, 1000),
      createdAt: new Date().toISOString(),
      status: "open",
    });
    setReportSent(true);
    setShowReport(false);
    setDetail("");
  };

  return (
    <main className="site-shell detail-page">
      <div className="breadcrumb">
        <Link href="/explore">
          <ArrowLeft size={15} /> Explore
        </Link>
        <span>/</span>
        <Link href={`/hubs/${prompt.hub}`}>{hub?.name ?? "Hub"}</Link>
        <span>/</span>
        <span>{prompt.title}</span>
      </div>
      <div className="detail-heading">
        <div>
          <span className="eyebrow">
            {prompt.type.toUpperCase()} / {hub?.name.toUpperCase()} / SAMPLE
            LISTING
          </span>
          <h1>
            {prompt.title}
            <em>.</em>
          </h1>
          <p>{prompt.description}</p>
        </div>
        <div className="detail-top-actions">
          <StarButton id={prompt.id} />
          <span
            className={
              prompt.access === "free" ? "access-tag free" : "access-tag paid"
            }
          >
            {prompt.access === "free"
              ? "Free to use"
              : `Demo price ${formatPrice(prompt.priceMinor)}`}
          </span>
        </div>
      </div>
      <div className="detail-meta">
        <Link
          href={`/creator/${creator?.id ?? "prompy-studio"}`}
          className="detail-author"
        >
          <span className="avatar small">{creator?.initials ?? "P"}</span>
          <span>
            By <b>{creator?.name ?? "Prompy Studio"}</b>
          </span>
          {creator?.official && (
            <span className="official-badge">Prompy team author</span>
          )}
        </Link>
        <span>
          {prompt.review === "tested"
            ? `Tested with ${prompt.testedModel} · ${prompt.testedAt}`
            : "Sample content · no verified review"}
        </span>
      </div>
      <div className="detail-panels">
        <section className="read-panel">
          <div className="panel-top">
            <div>
              <span className="eyebrow">01 / INPUT</span>
              <h2>Prompt</h2>
            </div>
            {prompt.access === "free" && (
              <button
                type="button"
                className="button button-outline"
                onClick={copyPrompt}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Copied" : "Copy prompt"}
              </button>
            )}
          </div>
          {prompt.access === "free" ? (
            <>
              <p className="panel-helper">
                Replace anything in <code>{"{braces}"}</code> with your own
                information.
              </p>
              <pre className="prompt-text">{prompt.promptText}</pre>
              {copyError && (
                <p role="alert" className="form-error">
                  Clipboard access failed. Select and copy the prompt text
                  manually.
                </p>
              )}
            </>
          ) : (
            <div className="locked-panel">
              <div className="locked-ghost" aria-hidden="true">
                <span>Insert your task details here…</span>
                <span>Follow the guided sequence of questions…</span>
                <span>Adapt the final output for your context…</span>
              </div>
              <div className="lock-card">
                <LockKeyhole size={26} />
                <h3>Prompt locked</h3>
                <p>{prompt.lockedPreview}</p>
                <strong>Demo price {formatPrice(prompt.priceMinor)}</strong>
                <Link
                  href={`/checkout/${prompt.slug}`}
                  className="button button-dark"
                >
                  View purchase details <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          )}
        </section>
        <section className="read-panel example-panel">
          <div className="panel-top">
            <div>
              <span className="eyebrow">02 / SAVED EXAMPLE</span>
              <h2>Example output</h2>
            </div>
          </div>
          <p className="panel-helper">
            An illustrative saved example for prompt version{" "}
            {prompt.exampleRevision}. Results vary by AI tool and the input you
            provide.
          </p>
          <div className="example-text">{prompt.exampleOutput}</div>
          {prompt.sampleInput && (
            <div className="sample-input">
              <h3>Sample input or context</h3>
              <p>{prompt.sampleInput}</p>
            </div>
          )}
          <div className="example-foot">
            {prompt.exampleModel === "Illustrative example"
              ? "Demo example · no AI model claimed"
              : prompt.exampleModel
                ? `AI tool: ${prompt.exampleModel}`
                : "AI tool not recorded"}
            {prompt.exampleDate && <span>Prepared {prompt.exampleDate}</span>}
          </div>
        </section>
      </div>
      <div className="detail-lower">
        <section>
          <span className="eyebrow">ABOUT THIS RESOURCE</span>
          <h2>What to know before using it</h2>
          <dl className="fact-list">
            <div>
              <dt>Intended use</dt>
              <dd>{prompt.intendedUse}</dd>
            </div>
            <div>
              <dt>Requirements</dt>
              <dd>{prompt.requirements}</dd>
            </div>
            <div>
              <dt>How to use</dt>
              <dd>{prompt.usageInstructions}</dd>
            </div>
            <div>
              <dt>Limitations</dt>
              <dd>{prompt.limitations}</dd>
            </div>
            {prompt.attribution && (
              <div>
                <dt>Source / attribution</dt>
                <dd>{prompt.attribution}</dd>
              </div>
            )}
          </dl>
        </section>
        <aside className="detail-aside">
          <h3>At a glance</h3>
          <div>
            <span>Works with</span>
            <b>{prompt.models.join(", ")}</b>
          </div>
          <div>
            <span>Language</span>
            <b>{prompt.language}</b>
          </div>
          <div>
            <span>Access</span>
            <b>
              {prompt.access === "free"
                ? "Free"
                : `Paid · ${formatPrice(prompt.priceMinor)}`}
            </b>
          </div>
          <div>
            <span>Tags</span>
            <b>{prompt.tags.join(" · ")}</b>
          </div>
          {prompt.access === "free" && (
            <Link
              href={`/practice/${prompt.slug}`}
              className="button button-dark"
            >
              Fill placeholders <ArrowRight size={16} />
            </Link>
          )}
          {prompt.access === "paid" && (
            <p className="aside-note">
              Purchase would include access to this prompt version for personal
              use. Checkout and entitlement verification need the backend.
            </p>
          )}
          <button
            type="button"
            className="report-link"
            onClick={() => setShowReport(!showReport)}
          >
            <Flag size={15} /> Report this listing
          </button>
          {reportSent && (
            <p role="status" className="success-text">
              Report saved in this browser demo.
            </p>
          )}
        </aside>
      </div>
      {showReport && (
        <form className="report-form" onSubmit={sendReport}>
          <h3>Report this sample listing</h3>
          <p>
            This demo stores reports in this browser. No moderator is notified
            yet.
          </p>
          <label>
            Reason
            <select
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as typeof reason)
              }
            >
              <option value="inaccurate">Inaccurate or misleading</option>
              <option value="copied">Copied content</option>
              <option value="broken">Broken prompt or example</option>
              <option value="other">Other</option>
            </select>
          </label>
          <label>
            Details
            <textarea
              value={detail}
              onChange={(event) => setDetail(event.target.value)}
              maxLength={1000}
              placeholder="What should a moderator check?"
            />
          </label>
          <div>
            <button type="submit" className="button button-dark">
              Save report
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => setShowReport(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
