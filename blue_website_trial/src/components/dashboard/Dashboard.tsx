"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bookmark } from "lucide-react";

import type { Resource } from "@/lib/data";
import { store } from "@/lib/storage";
import { get } from "@/lib/storage";
import { Draft } from "@/lib/submission";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ResourceCard } from "@/components/resource/ResourceCard";

export function Dashboard({
  route,
  all,
  saved,
  recent,
  onSave,
  toast,
}: {
  route: string;
  all: Resource[];
  saved: string[];
  recent: string[];
  onSave: (s: string) => void;
  toast: (s: string) => void;
}) {
  const mine = all.filter((x) => x.creatorSlug === "you");
  const isSaved = route === "/dashboard/saved",
    isCreator = route === "/dashboard/creator";
  const [localDraft, setLocalDraft] = useState<Draft | null>(null);
  useEffect(() => setLocalDraft(get(store.draft, null)), []);
  const shown = isSaved
    ? all.filter((x) => saved.includes(x.slug))
    : isCreator
      ? mine
      : recent
          .map((s) => all.find((x) => x.slug === s))
          .filter((x): x is Resource => Boolean(x));
  return (
    <div className="page-wrap standard-page dashboard-page">
      <div className="page-intro">
        <span className="small-label">YOUR ATELIER</span>
        <h1>
          {isSaved
            ? "Saved resources"
            : isCreator
              ? "Creator studio"
              : "Your space"}
          <em>.</em>
        </h1>
        <p>
          {isSaved
            ? "A personal shelf of useful discoveries."
            : isCreator
              ? "See your work, drafts and illustrative performance at a glance."
              : "Your ideas, discoveries and next steps in one place."}
        </p>
      </div>
      <div className="dashboard-layout">
        <aside className="dashboard-nav">
          <Link
            className={route === "/dashboard" ? "active" : ""}
            href="/dashboard"
          >
            Overview <ArrowRight size={14} />
          </Link>
          <Link className={isSaved ? "active" : ""} href="/dashboard/saved">
            Saved resources <span>{saved.length}</span>
          </Link>
          <Link className={isCreator ? "active" : ""} href="/dashboard/creator">
            Creator studio <ArrowRight size={14} />
          </Link>
          <Link href="/collections">
            Collections <ArrowRight size={14} />
          </Link>
          <Link href="/submit">
            Publish resource <ArrowRight size={14} />
          </Link>
        </aside>
        <main>
          {!isSaved && !isCreator && (
            <>
              <div className="welcome-panel">
                <span>GOOD TO SEE YOU AGAIN</span>
                <h2>What will you discover today?</h2>
                <p>
                  Explore the archive, revisit a favorite or give your own
                  method a place to live.
                </p>
                <Link className="button button-light" href="/explore">
                  Explore resources <ArrowRight size={16} />
                </Link>
              </div>
              <div className="dashboard-metrics">
                <div>
                  <b>{saved.length}</b>
                  <span>Saved resources</span>
                </div>
                <div>
                  <b>{recent.length}</b>
                  <span>Recently viewed</span>
                </div>
                <div>
                  <b>{mine.length}</b>
                  <span>Your publications</span>
                </div>
              </div>
              <SectionTitle
                title="Recently viewed"
                href="/explore"
                label="Discover more"
              />
            </>
          )}
          {isSaved && (
            <SectionTitle
              title="Your saved shelf"
              description="Everything you have bookmarked for later."
            />
          )}
          {isCreator && (
            <>
              <div className="dashboard-metrics">
                <div>
                  <b>{mine.length}</b>
                  <span>Published resources</span>
                </div>
                <div>
                  <b>{mine.reduce((a, x) => a + x.uses, 0)}</b>
                  <span>Total uses</span>
                </div>
                <div>
                  <b>{mine.length ? 0 : "—"}</b>
                  <span>Average rating</span>
                </div>
              </div>
              <div className="chart-panel">
                <div>
                  <h3>Resource activity</h3>
                  <span>Illustrative monthly activity</span>
                </div>
                <div className="bar-chart">
                  {[28, 42, 35, 58, 50, 69, 62, 85, 74, 92, 81, 100].map(
                    (v, i) => (
                      <div key={i}>
                        <span style={{ height: v + "%" }} />
                        <small>
                          {
                            [
                              "J",
                              "F",
                              "M",
                              "A",
                              "M",
                              "J",
                              "J",
                              "A",
                              "S",
                              "O",
                              "N",
                              "D",
                            ][i]
                          }
                        </small>
                      </div>
                    ),
                  )}
                </div>
              </div>
              <SectionTitle
                title="Published resources"
                href="/submit"
                label="Add new"
              />
            </>
          )}
          {shown.length ? (
            <div className="resource-grid dashboard-grid">
              {shown.map((r) => (
                <ResourceCard
                  key={r.slug}
                  resource={r}
                  saved={saved.includes(r.slug)}
                  onSave={onSave}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <Bookmark size={30} />
              <h3>
                {isSaved
                  ? "Your shelf is ready."
                  : isCreator
                    ? "Your first resource starts here."
                    : "No recent discoveries yet."}
              </h3>
              <p>
                {isSaved
                  ? "Save something interesting from the marketplace."
                  : isCreator
                    ? "Publish a prompt, skill or workflow to see it here."
                    : "Explore resources to start your reading history."}
              </p>
              <Link
                className="button"
                href={isCreator ? "/submit" : "/explore"}
              >
                {isCreator ? "Publish a resource" : "Explore the archive"}{" "}
                <ArrowRight size={16} />
              </Link>
            </div>
          )}
          {isCreator && (
            <div className="draft-panel">
              <div>
                <h3>Local draft</h3>
                <p>{localDraft?.title || "No draft saved yet"}</p>
              </div>
              <Link className="text-link" href="/submit">
                {localDraft ? "Continue editing" : "Start a resource"}{" "}
                <ArrowUpRight size={15} />
              </Link>
            </div>
          )}
          {!isSaved && !isCreator && (
            <div className="account-panel">
              <h3>Account settings</h3>
              <p>
                This local prototype keeps bookmarks and drafts in your browser.
              </p>
              <button
                className="text-link"
                onClick={() =>
                  toast("Your settings are stored locally in this prototype")
                }
              >
                View storage information <ArrowUpRight size={15} />
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
