"use client";

export const Art = ({
  index,
  className = "",
  sheet = "categories",
}: {
  index: number;
  className?: string;
  sheet?: "categories" | "resources";
}) => (
  <div
    aria-hidden="true"
    className={
      "engraving " +
      (sheet === "resources" ? "resource-engraving " : "") +
      className
    }
    style={{
      backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%`,
    }}
  />
);
