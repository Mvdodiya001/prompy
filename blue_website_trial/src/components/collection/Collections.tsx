"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { collections } from "@/lib/data";
import type { Resource } from "@/lib/data";

import { Art } from "@/components/art/Art";
import { ResourceCard } from "@/components/resource/ResourceCard";

export function Collections({
  all,
  saved,
  onSave,
}: {
  all: Resource[];
  saved: string[];
  onSave: (s: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = collections.find((x) => x.slug === selected);
  return (
    <div className="page-wrap standard-page">
      <div className="page-intro">
        <span className="small-label">CURATED PATHS</span>
        <h1>
          Collections to <em>get lost in.</em>
        </h1>
        <p>Thoughtful groups of resources for every kind of curiosity.</p>
      </div>
      <div className="collections-grid">
        {collections.map((x, i) => (
          <button
            key={x.slug}
            className={"collection-card collection-" + i}
            onClick={() => setSelected(x.slug)}
          >
            <Art index={x.image} />
            <div>
              <span>{x.count} curated resources</span>
              <h2>{x.title}</h2>
              <p>{x.description}</p>
              <b>
                Open collection <ArrowUpRight size={16} />
              </b>
            </div>
          </button>
        ))}
      </div>
      {current && (
        <div className="collection-drawer">
          <div className="drawer-head">
            <div>
              <span className="small-label">CURATED COLLECTION</span>
              <h2>{current.title}</h2>
              <p>{current.description}</p>
            </div>
            <button
              aria-label="Close collection"
              onClick={() => setSelected(null)}
            >
              <X />
            </button>
          </div>
          <div className="resource-grid">
            {all
              .filter(
                (x) =>
                  x.category === current.category ||
                  x.tags.includes(current.category.toLowerCase()),
              )
              .slice(0, 4)
              .map((r) => (
                <ResourceCard
                  key={r.slug}
                  resource={r}
                  saved={saved.includes(r.slug)}
                  onSave={onSave}
                />
              ))}
          </div>
          <Link
            className="text-link"
            href={"/explore?category=" + current.category}
          >
            Explore all {current.category} resources <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
