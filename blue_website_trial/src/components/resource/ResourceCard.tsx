"use client";

import Link from "next/link";
import { Bookmark, Star } from "lucide-react";
import type { Resource } from "@/lib/data";
import { fmt } from "@/lib/format";
import { money } from "@/lib/format";
import { ResourceArt } from "@/components/art/ResourceArt";

export function ResourceCard({
  resource,
  saved,
  onSave,
}: {
  resource: Resource;
  saved: boolean;
  onSave: (slug: string) => void;
}) {
  return (
    <article className="resource-card">
      <Link href={"/resource/" + resource.slug} className="resource-art">
        <ResourceArt resource={resource} />
        <span className="art-index">
          ATELIER / {resource.kind.toUpperCase()}
        </span>
      </Link>
      <div className="resource-main">
        <div className="resource-topline">
          <span>
            {resource.kind} · {resource.category}
          </span>
          <button
            className={"icon-button save-button " + (saved ? "is-saved" : "")}
            title={saved ? "Remove from saved" : "Save resource"}
            aria-label={saved ? "Remove from saved" : "Save resource"}
            onClick={() => onSave(resource.slug)}
          >
            <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
          </button>
        </div>
        <Link href={"/resource/" + resource.slug}>
          <h3>{resource.title}</h3>
        </Link>
        <p>{resource.description}</p>
        <div className="card-bottom">
          <span>by {resource.creator}</span>
          <span className="rating">
            <Star size={13} fill="currentColor" /> {resource.rating || "New"}
          </span>
        </div>
        <div className="card-footer">
          <span>{fmt(resource.uses)} uses</span>
          <strong>{money(resource.price)}</strong>
        </div>
      </div>
    </article>
  );
}
