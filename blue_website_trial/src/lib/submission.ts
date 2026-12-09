import type { Kind, Resource } from "@/lib/data";
import { artworkIndex } from "@/lib/data";
export type Draft = {
  kind: Kind;
  title: string;
  description: string;
  category: string;
  tags: string;
  content: string;
  exampleInput: string;
  exampleOutput: string;
  platforms: string[];
  dependencies: string;
  difficulty: Resource["difficulty"];
  priceType: "Free" | "Paid";
  price: string;
};
export const blankDraft: Draft = {
  kind: "Prompt",
  title: "",
  description: "",
  category: "Coding",
  tags: "",
  content: "",
  exampleInput: "",
  exampleOutput: "",
  platforms: ["ChatGPT"],
  dependencies: "",
  difficulty: "Beginner",
  priceType: "Free",
  price: "",
};

export function validateDraftStep(draft: Draft, step: number): string {
  if (step === 1 && (!draft.title.trim() || !draft.description.trim()))
    return "Add a title and description before continuing.";
  if (step === 2 && !draft.content.trim())
    return "Add the resource content before continuing.";
  if (step === 3 && !draft.platforms.length)
    return "Choose at least one compatible platform.";
  if (
    step === 4 &&
    draft.priceType === "Paid" &&
    (!Number(draft.price) || Number(draft.price) < 1)
  )
    return "Enter a price of at least $1.";
  return "";
}

export function draftToResource(draft: Draft, now = Date.now()): Resource {
  const slug =
    draft.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-") +
    "-" +
    now.toString().slice(-5);

  return {
    slug,
    title: draft.title,
    kind: draft.kind,
    category: draft.category,
    creator: "You",
    creatorSlug: "you",
    description: draft.description,
    platforms: draft.platforms,
    difficulty: draft.difficulty,
    price: draft.priceType === "Paid" ? Number(draft.price) : 0,
    rating: 0,
    uses: 0,
    image: artworkIndex(draft.category),
    added: now,
    tags: draft.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    content: draft.content,
    variables: [...draft.content.matchAll(/\{(.*?)\}/g)].map(
      (match) => match[1],
    ),
    exampleInput: draft.exampleInput,
    exampleOutput: draft.exampleOutput,
  };
}
