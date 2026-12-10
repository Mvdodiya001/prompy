import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { creators } from "@/lib/catalog";

export default function Creators() {
  return (
    <main className="site-shell standard-page">
      <div className="page-heading compact">
        <span className="eyebrow">AUTHORSHIP MATTERS</span>
        <h1>
          Meet the creators<em>.</em>
        </h1>
        <p>
          Know who made the prompt before you use it. These profiles are
          illustrative; Prompy Studio marks team authored examples.
        </p>
      </div>
      <div className="creator-grid full">
        {creators.map((creator) => (
          <Link
            key={creator.id}
            href={`/creator/${creator.id}`}
            className="creator-card"
          >
            <span className="avatar">{creator.initials}</span>
            <span className="creator-card-text">
              <strong>{creator.name}</strong>
              <small>
                {creator.handle}{" "}
                {creator.official
                  ? "· Prompy team author"
                  : "· Sample community creator"}
              </small>
              <em>{creator.bio}</em>
            </span>
            <ArrowUpRight size={18} />
          </Link>
        ))}
      </div>
    </main>
  );
}
