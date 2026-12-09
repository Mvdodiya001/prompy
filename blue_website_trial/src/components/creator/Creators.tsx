"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { creators } from "@/lib/data";
import { Art } from "@/components/art/Art";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { CreatorCard } from "@/components/creator/CreatorCard";

export function Creators() {
  return (
    <div className="page-wrap standard-page">
      <div className="page-intro">
        <span className="small-label">THE PEOPLE BEHIND THE WORK</span>
        <h1>
          Meet the <em>makers.</em>
        </h1>
        <p>
          Creators sharing practical knowledge and a more thoughtful way to work
          with AI.
        </p>
      </div>
      <div className="creator-directory">
        <SectionTitle title="Popular creators" />
        <div className="creator-grid">
          {creators.map((x) => (
            <CreatorCard key={x.slug} creator={x} />
          ))}
        </div>
        <div className="editorial-note">
          <Art index={2} />
          <div>
            <h2>Good tools begin with generous minds.</h2>
            <p>
              Each resource in the archive is shaped by someone who has tested
              an idea, refined a process and made it useful for others.
            </p>
            <Link className="text-link" href="/submit">
              Become a creator <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
