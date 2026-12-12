import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PromptCard } from "@/components/prompt-card";
import type { PromptCardData } from "@/lib/discovery/types";

const base: PromptCardData = {
  id: "1",
  slug: "client-brief-decoder",
  type: "skill",
  title: "Decode a client brief",
  summary: "See what is missing.",
  hub: { slug: "work", name: "Work & productivity", image: "/images/observatory.webp" },
  tags: ["planning", "brief", "extra"],
  access: "paid",
  priceMinor: 60000,
  currency: "INR",
  starCount: 7,
  author: { handle: "maya", href: null, name: "Maya Shah", initials: "MS", official: false },
  isSample: true,
};

describe("PromptCard", () => {
  it("shows price, real star count, sample label, author and two tags", () => {
    const html = renderToStaticMarkup(<PromptCard prompt={base} />);
    expect(html).toContain("₹600");
    expect(html).toContain("7 stars");
    expect(html).toContain("Sample");
    expect(html).toContain("Maya Shah");
    expect(html).toContain("#planning");
    expect(html).not.toContain("#extra");
    expect(html).toContain('href="/prompt/client-brief-decoder"');
    expect(html).toContain('href="/hubs/work"');
  });

  it("never prints a made-up star count", () => {
    const html = renderToStaticMarkup(<PromptCard prompt={{ ...base, starCount: null }} />);
    expect(html).toContain("not available");
    expect(html).not.toContain("0 stars");
  });

  it("labels free prompts and hides the sample tag for real content", () => {
    const html = renderToStaticMarkup(
      <PromptCard prompt={{ ...base, access: "free", priceMinor: null, currency: null, isSample: false }} />,
    );
    expect(html).toContain("Free");
    expect(html).not.toContain("Sample");
  });
});
