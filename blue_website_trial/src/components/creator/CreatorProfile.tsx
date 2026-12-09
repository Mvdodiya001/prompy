"use client";

import { creators } from "@/lib/data";
import type { Resource } from "@/lib/data";
import { Portrait } from "@/components/art/Portrait";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ResourceCard } from "@/components/resource/ResourceCard";
import { NotFound } from "@/components/ui/NotFound";

export function CreatorProfile({
  slug,
  all,
  saved,
  onSave,
}: {
  slug: string;
  all: Resource[];
  saved: string[];
  onSave: (s: string) => void;
}) {
  const creator =
    creators.find((x) => x.slug === slug) ||
    (slug === "you"
      ? {
          slug: "you",
          name: "You",
          role: "Atelier creator",
          bio: "Your locally published resources live here.",
          resources: all.filter((x) => x.creatorSlug === "you").length,
          followers: "—",
          usage: "—",
          rating: "—",
          initials: "YO",
          social: "Local profile",
        }
      : undefined);
  if (!creator) return <NotFound />;
  const owned = all.filter((x) => x.creatorSlug === slug);
  return (
    <div className="page-wrap standard-page">
      <div className="profile-hero">
        <Portrait
          slug={creator.slug}
          initials={creator.initials}
          className="large"
        />
        <div>
          <span className="small-label">ATELIER CREATOR</span>
          <h1>
            {creator.name}
            <em>.</em>
          </h1>
          <p className="profile-role">{creator.role}</p>
          <p>{creator.bio}</p>
          <div className="profile-social">
            <span>{creator.social}</span>
            <span>{creator.resources} published resources</span>
          </div>
        </div>
      </div>
      <div className="profile-stats">
        <div>
          <b>{creator.followers}</b>
          <span>Followers</span>
        </div>
        <div>
          <b>{creator.usage}</b>
          <span>Total uses</span>
        </div>
        <div>
          <b>{creator.rating}</b>
          <span>Average rating</span>
        </div>
      </div>
      <section className="section">
        <SectionTitle
          title={"From " + creator.name.split(" ")[0] + "’s desk"}
          description="Explore resources made by this creator."
        />
        <div className="resource-grid">
          {owned.map((r) => (
            <ResourceCard
              key={r.slug}
              resource={r}
              saved={saved.includes(r.slug)}
              onSave={onSave}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
