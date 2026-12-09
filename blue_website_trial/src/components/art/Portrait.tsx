"use client";

import { creators } from "@/lib/data";

export const Portrait = ({
  slug,
  initials,
  className = "",
}: {
  slug: string;
  initials: string;
  className?: string;
}) => {
  const i = creators.findIndex((c) => c.slug === slug);
  return i < 0 ? (
    <div className={"avatar " + className}>{initials}</div>
  ) : (
    <div
      role="img"
      aria-label={"Engraved portrait of " + creators[i].name}
      className={"avatar portrait " + className}
      style={{
        backgroundPosition: `${(i % 2) * 100}% ${Math.floor(i / 2) * 100}%`,
      }}
    />
  );
};
