"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronRight,
  Copy,
  Star,
} from "lucide-react";

import type { Resource } from "@/lib/data";
import { fmt } from "@/lib/format";
import { money } from "@/lib/format";

import { ResourceArt } from "@/components/art/ResourceArt";
import { Portrait } from "@/components/art/Portrait";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ResourceCard } from "@/components/resource/ResourceCard";

export function Detail({
  resource,
  all,
  saved,
  onSave,
  toast,
  onRecent,
}: {
  resource: Resource;
  all: Resource[];
  saved: string[];
  onSave: (slug: string) => void;
  toast: (s: string) => void;
  onRecent: (s: string) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [vars, setVars] = useState<Record<string, string>>({});
  useEffect(() => {
    onRecent(resource.slug);
  }, [resource.slug, onRecent]);
  const assembled = resource.content.replace(
    /\{(.*?)\}/g,
    (_, name: string) => vars[name] || `{${name}}`,
  );
  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    toast("Copied to clipboard");
  };
  const related = all
    .filter(
      (x) =>
        x.slug !== resource.slug &&
        (x.category === resource.category || x.kind === resource.kind),
    )
    .slice(0, 3);
  return (
    <>
      <div className="page-wrap detail-breadcrumb">
        <Link href="/explore">Explore</Link>
        <ChevronRight size={14} />
        <span>{resource.category}</span>
        <ChevronRight size={14} />
        <span>{resource.title}</span>
      </div>
      <section className="detail-hero page-wrap">
        <div className="detail-visual">
          <ResourceArt resource={resource} />
          <span className="art-index">
            ATELIER / {resource.kind.toUpperCase()} /{" "}
            {resource.category.toUpperCase()}
          </span>
        </div>
        <div className="detail-intro">
          <span className="small-label">
            {resource.kind} · {resource.category}
          </span>
          <h1>
            {resource.title}
            <em>.</em>
          </h1>
          <p>{resource.description}</p>
          <Link
            className="creator-byline"
            href={"/creator/" + resource.creatorSlug}
          >
            <Portrait
              slug={resource.creatorSlug}
              initials={resource.creator
                .split(" ")
                .map((x) => x[0])
                .join("")}
              className="mini-avatar"
            />{" "}
            Created by <b>{resource.creator}</b>
            <ArrowUpRight size={14} />
          </Link>
          <div className="detail-stats">
            <span>
              <Star size={15} fill="currentColor" /> {resource.rating} rating
            </span>
            <span>{fmt(resource.uses)} uses</span>
            <span>{resource.difficulty}</span>
          </div>
          <div className="detail-actions">
            <Link
              className="button"
              href={
                resource.kind === "Prompt"
                  ? "/playground?prompt=" + resource.slug
                  : "#resource-content"
              }
            >
              {resource.kind === "Prompt"
                ? "Try in playground"
                : "Explore resource"}
              <ArrowRight size={16} />
            </Link>
            <button
              className="button-outline"
              onClick={() => onSave(resource.slug)}
            >
              <Bookmark
                size={17}
                fill={saved.includes(resource.slug) ? "currentColor" : "none"}
              />
              {saved.includes(resource.slug) ? "Saved" : "Save resource"}
            </button>
          </div>
        </div>
      </section>
      <div className="page-wrap detail-layout">
        <main>
          <div className="detail-tabs">
            {["Overview", "Documentation", "Reviews"].map((x) => (
              <button
                key={x}
                className={tab === x ? "active" : ""}
                onClick={() => setTab(x)}
              >
                {x}
              </button>
            ))}
          </div>
          {tab === "Overview" ? (
            <>
              <h2>Inside the resource</h2>
              <p className="body-copy">
                {resource.description} Designed as a clear, reusable starting
                point, it can be adapted to your context and used across
                compatible AI platforms.
              </p>
              <h3>What you can expect</h3>
              <div className="feature-list">
                <div>
                  <Check size={17} /> A structured, ready-to-use approach
                </div>
                <div>
                  <Check size={17} /> Practical examples and clear guidance
                </div>
                <div>
                  <Check size={17} /> Room to adapt it to your own work
                </div>
              </div>
              {resource.kind === "Workflow" ? (
                <>
                  <h3>The workflow</h3>
                  <div className="steps-visual">
                    {resource.content.split("\n").map((x, i) => (
                      <div key={i}>
                        <span>{String(i + 1).padStart(2, "0")}</span>
                        <p>{x.replace(/^\d+\. /, "")}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : resource.kind === "Prompt" ? (
                <>
                  <h3>Example input</h3>
                  <blockquote>{resource.exampleInput}</blockquote>
                  <h3>Example output</h3>
                  <blockquote>{resource.exampleOutput}</blockquote>
                </>
              ) : (
                <>
                  <h3>Compatibility & requirements</h3>
                  <p className="body-copy">
                    Compatible with {resource.platforms.join(", ")}. No external
                    dependencies are required for this demonstration. Only share
                    materials you are comfortable providing to your selected AI
                    tool.
                  </p>
                  <h3>Version history</h3>
                  <p className="body-copy">Version 1.0 · Initial release</p>
                </>
              )}
            </>
          ) : tab === "Documentation" ? (
            <>
              <h2>
                {resource.kind === "Skill"
                  ? "Installation & usage"
                  : "How to use it"}
              </h2>
              <p className="body-copy">
                {resource.kind === "Skill"
                  ? "Copy the skill instructions below into a compatible AI tool’s skill or custom instruction area. Review permissions before use."
                  : resource.kind === "Workflow"
                    ? "Follow the steps in order and adapt each input to your project."
                    : "Fill in the variables, copy the assembled prompt and paste it into a compatible AI assistant."}
              </p>
              <div className="code-panel">
                <div>
                  <span>
                    {resource.kind === "Skill"
                      ? "SKILL.md"
                      : resource.kind === "Prompt"
                        ? "PROMPT"
                        : "WORKFLOW"}
                  </span>
                  <button onClick={() => copy(resource.content)}>
                    <Copy size={15} /> Copy
                  </button>
                </div>
                <pre>{resource.content}</pre>
              </div>
              <h3>Supported platforms</h3>
              <div className="pill-row">
                {resource.platforms.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2>Community notes</h2>
              <div className="review">
                <div className="review-stars">★★★★★</div>
                <p>
                  “A remarkably clear framework. Easy to adapt and genuinely
                  useful for real projects.”
                </p>
                <span>— Morgan L. · Verified community sample</span>
              </div>
              <div className="review">
                <div className="review-stars">★★★★★</div>
                <p>
                  “The structure makes it much easier to get a useful first
                  result.”
                </p>
                <span>— Avery K. · Verified community sample</span>
              </div>
              <p className="sample-note">
                Reviews are illustrative content for this frontend prototype.
              </p>
            </>
          )}
        </main>
        <aside className="detail-panel" id="resource-content">
          <div className="detail-panel-head">
            <span>
              {resource.kind === "Prompt"
                ? "LIVE PROMPT PREVIEW"
                : resource.kind === "Skill"
                  ? "SKILL INSTRUCTIONS"
                  : "WORKFLOW OUTLINE"}
            </span>
            <strong>{money(resource.price)}</strong>
          </div>
          {resource.kind === "Prompt" && resource.variables.length > 0 && (
            <div className="variable-fields">
              {resource.variables.map((v) => (
                <label key={v}>
                  {v}
                  <input
                    placeholder={"Enter " + v}
                    value={vars[v] || ""}
                    onChange={(e) => setVars({ ...vars, [v]: e.target.value })}
                  />
                </label>
              ))}
            </div>
          )}
          <pre>{assembled}</pre>
          <button
            className="button panel-button"
            onClick={() => copy(assembled)}
          >
            <Copy size={16} /> Copy {resource.kind.toLowerCase()}
          </button>
          {resource.kind === "Prompt" && (
            <Link
              className="panel-sub-link"
              href={"/playground?prompt=" + resource.slug}
            >
              Open in playground <ArrowUpRight size={14} />
            </Link>
          )}
          <div className="panel-meta">
            <span>Platforms</span>
            <b>{resource.platforms.join(" · ")}</b>
          </div>
        </aside>
      </div>
      <section className="section page-wrap">
        <SectionTitle
          title="Continue exploring."
          href="/explore"
          label="Browse all"
        />
        <div className="resource-grid">
          {related.map((r) => (
            <ResourceCard
              key={r.slug}
              resource={r}
              saved={saved.includes(r.slug)}
              onSave={onSave}
            />
          ))}
        </div>
      </section>
    </>
  );
}
