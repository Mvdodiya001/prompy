"use client";

import type { Resource } from "@/lib/data";
import { resourcePlate } from "@/lib/artwork";
import { Art } from "@/components/art/Art";

export const ResourceArt = ({ resource }: { resource: Resource }) => {
  const plate = resourcePlate(resource);
  return (
    <Art
      index={plate ?? resource.image}
      sheet={plate === null ? "categories" : "resources"}
    />
  );
};
