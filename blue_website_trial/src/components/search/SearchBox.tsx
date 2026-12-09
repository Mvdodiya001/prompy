"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { resources } from "@/lib/data";

export function SearchBox({
  compact = false,
  initial = "",
}: {
  compact?: boolean;
  initial?: string;
}) {
  const [q, setQ] = useState(initial);
  const [focused, setFocused] = useState(false);
  const router = useRouter();
  const matches =
    q.trim().length > 1
      ? resources
          .filter((r) =>
            (r.title + " " + r.category + " " + r.description)
              .toLowerCase()
              .includes(q.toLowerCase()),
          )
          .slice(0, 4)
      : [];
  return (
    <div className="search-shell">
      <form
        className={"search-box " + (compact ? "compact" : "")}
        onSubmit={(e) => {
          e.preventDefault();
          setFocused(false);
          router.push("/explore" + (q ? "?q=" + encodeURIComponent(q) : ""));
        }}
      >
        <Search size={20} />
        <input
          aria-label="Search resources"
          placeholder="What would you like your AI to accomplish?"
          value={q}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 140)}
          onChange={(e) => setQ(e.target.value)}
        />
        <button type="submit">
          Search <ArrowRight size={17} />
        </button>
      </form>
      {focused && matches.length > 0 && (
        <div className="search-suggestions">
          <span>IN THE ARCHIVE</span>
          {matches.map((r) => (
            <Link
              key={r.slug}
              href={"/resource/" + r.slug}
              onClick={() => setFocused(false)}
            >
              <b>{r.title}</b>
              <small>
                {r.kind} · {r.category}
              </small>
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
