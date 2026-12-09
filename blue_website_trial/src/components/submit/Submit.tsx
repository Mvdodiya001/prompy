"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronLeft,
} from "lucide-react";
import type { Resource } from "@/lib/data";
import { get, put, store } from "@/lib/storage";
import {
  blankDraft,
  draftToResource,
  validateDraftStep,
  type Draft,
} from "@/lib/submission";
import { TypeStep } from "./steps/TypeStep";
import { EssentialsStep } from "./steps/EssentialsStep";
import { ContentStep } from "./steps/ContentStep";
import { CompatibilityStep } from "./steps/CompatibilityStep";
import { PricingStep } from "./steps/PricingStep";
import { PreviewStep } from "./steps/PreviewStep";

export function Submit({
  onPublish,
  toast,
}: {
  onPublish: (r: Resource) => void;
  toast: (s: string) => void;
}) {
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [published, setPublished] = useState<string | null>(null);
  useEffect(() => setDraft(get(store.draft, blankDraft)), []);
  const update = (patch: Partial<Draft>) =>
    setDraft((d) => {
      const next = { ...d, ...patch };
      put(store.draft, next);
      return next;
    });
  const steps = [
    "Type",
    "The essentials",
    "Content",
    "Compatibility",
    "Pricing",
    "Preview",
  ];
  const next = () => {
    const issue = validateDraftStep(draft, step);
    if (issue) {
      setError(issue);
      return;
    }
    setError("");
    setStep(Math.min(step + 1, 5));
  };
  const publish = () => {
    const resource = draftToResource(draft);
    onPublish(resource);
    setPublished(resource.slug);
    setDraft(blankDraft);
    localStorage.removeItem(store.draft);
    toast("Your resource is published locally");
  };
  if (published)
    return (
      <div className="page-wrap publish-success">
        <div className="success-symbol">✳</div>
        <h1>A new idea joins the archive.</h1>
        <p>
          Your resource is published in this browser. You can find it in your
          creator studio.
        </p>
        <div>
          <Link href={"/resource/" + published} className="button">
            View resource <ArrowRight size={16} />
          </Link>
          <Link href="/dashboard/creator" className="button-outline">
            Creator studio
          </Link>
        </div>
      </div>
    );
  return (
    <div className="page-wrap standard-page submit-page">
      <div className="page-intro">
        <span className="small-label">SHARE YOUR METHOD</span>
        <h1>
          Publish a <em>resource.</em>
        </h1>
        <p>
          Give your best ideas a useful home. Your work is saved as a local
          draft while you build it.
        </p>
      </div>
      <div className="submit-layout">
        <aside className="step-list">
          {steps.map((x, i) => (
            <button
              key={x}
              onClick={() => {
                if (i < step) {
                  setStep(i);
                  setError("");
                }
              }}
              className={i === step ? "active" : i < step ? "complete" : ""}
            >
              <span>
                {i < step ? (
                  <Check size={15} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              {x}
            </button>
          ))}
        </aside>
        <div className="submit-card">
          <div className="step-caption">STEP {step + 1} OF 6</div>
          <h2>
            {
              [
                "Choose your format",
                "Start with the essentials",
                "Show us how it works",
                "Where does it work?",
                "Make it accessible",
                "One last look",
              ][step]
            }
          </h2>
          {step === 0 && <TypeStep draft={draft} update={update} />}
          {step === 1 && <EssentialsStep draft={draft} update={update} />}
          {step === 2 && (
            <ContentStep draft={draft} update={update} toast={toast} />
          )}
          {step === 3 && <CompatibilityStep draft={draft} update={update} />}
          {step === 4 && <PricingStep draft={draft} update={update} />}
          {step === 5 && (
            <PreviewStep draft={draft} setStep={setStep} />
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="submit-actions">
            {step > 0 ? (
              <button
                className="button-outline"
                onClick={() => {
                  setStep(step - 1);
                  setError("");
                }}
              >
                <ChevronLeft size={16} /> Back
              </button>
            ) : (
              <span />
            )}
            <button className="button" onClick={step === 5 ? publish : next}>
              {step === 5 ? "Publish resource" : "Continue"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
          <button
            className="save-draft"
            onClick={() => {
              put(store.draft, draft);
              toast("Draft saved in this browser");
            }}
          >
            Save draft
          </button>
        </div>
      </div>
    </div>
  );
}
