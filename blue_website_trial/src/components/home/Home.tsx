"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { creators } from "@/lib/data";
import type { Resource } from "@/lib/data";
import { Art } from "@/components/art/Art";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ResourceCard } from "@/components/resource/ResourceCard";
import { TrendingList } from "@/components/resource/TrendingList";
import { SearchBox } from "@/components/search/SearchBox";
import { CreatorCard } from "@/components/creator/CreatorCard";

export function Home({
  all,
  saved,
  onSave,
}: {
  all: Resource[];
  saved: string[];
  onSave: (slug: string) => void;
}) {
  return (
    <>
      <section className="hero page-wrap">
        <div className="hero-copy">
          <div className="hero-ornament">
            ✳ &nbsp; AN ATLAS OF INTELLIGENCE &nbsp; ✳
          </div>
          <h1>
            Discover the Art of Making AI <em>More Powerful.</em>
          </h1>
          <p>
            A curated universe of prompts, skills and intelligent workflows.
            Explore ideas, unlock possibilities and discover what AI can do.
          </p>
          <SearchBox />
          <div className="suggestions">
            <span>Begin with</span>
            {[
              "Build something",
              "Research anything",
              "Create something beautiful",
              "Automate your work",
              "Learn something new",
            ].map((item, i) => (
              <Link
                href={
                  "/explore?category=" +
                  encodeURIComponent(
                    ["Coding", "Research", "Design", "Automation", "Education"][
                      i
                    ],
                  )
                }
                key={item}
              >
                {item}
                <ArrowUpRight size={13} />
              </Link>
            ))}
          </div>
        </div>
        <div className="hero-scene">
          <div className="hero-plate">
            <div className="plate-top">
              <span>THE ATELIER ARCHIVE</span>
              <span>VOL. I / 2026</span>
            </div>
            <div className="hero-image" />
            <div className="plate-bottom">
              <span>Fig. 01 — The Observatory of Possibility</span>
              <span>ATELIER AI</span>
            </div>
          </div>
          <div className="floating-note note-one">
            <span>✳</span> A new world of work
          </div>
          <div className="floating-note note-two">
            <span>01 / 03</span> PROMPTS · SKILLS · WORKFLOWS
          </div>
        </div>
      </section>
      <div className="marquee-rule">
        <span>Curated with intention</span>
        <span>✳</span>
        <span>Built for exploration</span>
        <span>✳</span>
        <span>Made to be used</span>
      </div>
      <section className="section page-wrap">
        <SectionTitle
          title="Discover Something Extraordinary."
          description="A few remarkable starting points from the archive."
          href="/explore"
        />
        <div className="featured-grid">
          {all.slice(0, 6).map((r) => (
            <ResourceCard
              key={r.slug}
              resource={r}
              saved={saved.includes(r.slug)}
              onSave={onSave}
            />
          ))}
        </div>
      </section>
      <section className="category-section">
        <div className="page-wrap">
          <SectionTitle
            title="What are you looking to create?"
            description="Follow your curiosity. There is a starting point for every ambition."
          />
          <div className="category-grid">
            {[
              ["Development", "Coding"],
              ["Research", "Research"],
              ["Creativity", "Design"],
              ["Productivity", "Productivity"],
              ["Automation", "Automation"],
              ["Business", "Business"],
            ].map(([label, category], i) => (
              <Link
                className="category-card"
                href={"/explore?category=" + category}
                key={label}
              >
                <Art index={i} />
                <span>
                  <b>{label}</b>
                  <ArrowUpRight size={18} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section page-wrap">
        <SectionTitle
          title="The pages everyone is turning."
          description="Highly regarded resources, ready for your next project."
          href="/explore"
          label="Explore archive"
        />
        <TrendingList items={all.slice(6, 11)} saved={saved} onSave={onSave} />
      </section>
      <section className="collection-feature page-wrap">
        <div className="collection-copy">
          <span className="small-label">A COLLECTION TO GET LOST IN</span>
          <h2>
            The Developer&apos;s <em>Library.</em>
          </h2>
          <p>
            A considered shelf of tools for building better software, from the
            first sketch to the final review.
          </p>
          <Link href="/collections" className="button">
            Browse collections <ArrowUpRight size={16} />
          </Link>
        </div>
        <Art index={0} />
      </section>
      <section className="section page-wrap">
        <SectionTitle
          title="The minds behind the methods."
          description="Meet the makers turning hard-won experience into useful resources."
          href="/creators"
          label="Meet all creators"
        />
        <div className="creator-grid">
          {creators.slice(0, 3).map((x) => (
            <CreatorCard key={x.slug} creator={x} />
          ))}
        </div>
      </section>
      <section className="closing page-wrap">
        <span>THE NEXT IDEA STARTS HERE</span>
        <h2>Make more of what&apos;s possible.</h2>
        <Link className="button button-light" href="/explore">
          Explore the marketplace <ArrowRight size={17} />
        </Link>
      </section>
    </>
  );
}
