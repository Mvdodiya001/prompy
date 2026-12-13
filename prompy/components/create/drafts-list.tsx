"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DraftSummary } from "@/lib/drafts/types";

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/**
 * The signed-in user's own drafts, newest first (titles only). `guard` lets the
 * editor ask before a link would throw away unsaved changes.
 */
export function DraftsList({
  drafts,
  currentId,
  guard,
}: {
  drafts: DraftSummary[];
  currentId?: string | null;
  guard: (href: string) => (event: { preventDefault: () => void }) => void;
}) {
  return (
    <>
      <h3>Your drafts</h3>
      {drafts.length ? (
        <ul className="drafts-list">
          {drafts.map((draft) => {
            const href = `/create?edit=${draft.id}`;
            return (
              <li key={draft.id}>
                <Link href={href} onNavigate={guard(href)} aria-current={draft.id === currentId ? "page" : undefined}>
                  <span>{draft.title}</span>
                  <small>
                    {draft.access === "paid" ? "Paid" : "Free"} · {when(draft.updatedAt)}
                  </small>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>No drafts yet. Add a title and your first draft saves itself.</p>
      )}
      {currentId && (
        <Link href="/create" className="text-link" onNavigate={guard("/create")}>
          New draft <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
      <p>
        Drafts are private to you. Submitting for review comes next; until then a
        draft cannot be published or found by anyone else.
      </p>
    </>
  );
}
