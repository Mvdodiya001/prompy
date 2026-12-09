"use client";

import Link from "next/link";
import { ArrowUpRight, Bookmark, Star } from "lucide-react";
import type { Resource } from "@/lib/data";
import { fmt } from "@/lib/format";
import { money } from "@/lib/format";
import { ResourceArt } from "@/components/art/ResourceArt";

export function TrendingList({
  items,
  saved,
  onSave,
}: {
  items: Resource[];
  saved: string[];
  onSave: (s: string) => void;
}) {
  return (
    <div className="trending-list">
      {items.map((r, i) => (
        <div className="trending-row" key={r.slug}>
          <span className="trend-number">{String(i + 1).padStart(2, "0")}</span>
          <Link className="trend-art" href={"/resource/" + r.slug}>
            <ResourceArt resource={r} />
          </Link>
          <div className="trend-name">
            <span>
              {r.kind} / {r.category}
            </span>
            <Link href={"/resource/" + r.slug}>
              <h3>{r.title}</h3>
            </Link>
            <small>by {r.creator}</small>
          </div>
          <div className="trend-data">
            <span>
              <Star size={13} fill="currentColor" /> {r.rating}
            </span>
            <span>{fmt(r.uses)} uses</span>
          </div>
          <strong>{money(r.price)}</strong>
          <button
            className="icon-button"
            aria-label={
              saved.includes(r.slug) ? "Remove from saved" : "Save resource"
            }
            onClick={() => onSave(r.slug)}
          >
            <Bookmark
              size={18}
              fill={saved.includes(r.slug) ? "currentColor" : "none"}
            />
          </button>
          <Link
            className="trend-arrow"
            href={"/resource/" + r.slug}
            aria-label={"View " + r.title}
          >
            <ArrowUpRight size={19} />
          </Link>
        </div>
      ))}
    </div>
  );
}
