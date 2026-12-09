"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { creators } from "@/lib/data";
import { Portrait } from "@/components/art/Portrait";

export function CreatorCard({
  creator,
}: {
  creator: (typeof creators)[number];
}) {
  return (
    <Link className="creator-card" href={"/creator/" + creator.slug}>
      <Portrait slug={creator.slug} initials={creator.initials} />
      <div>
        <h3>{creator.name}</h3>
        <p>{creator.role}</p>
        <span>
          {creator.resources} resources · {creator.followers} followers
        </span>
      </div>
      <ArrowUpRight size={18} />
    </Link>
  );
}
