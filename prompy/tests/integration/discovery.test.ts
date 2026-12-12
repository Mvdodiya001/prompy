// Needs a migrated database seeded with: npm run db:seed -- --samples --owner=<email>
import { config } from "dotenv";
import { describe, expect, it } from "vitest";

config({ path: ".env.local", quiet: true });
config({ quiet: true });
process.env.SHOW_SAMPLE_CONTENT = "true";

const { listFilterOptions, listHubs, listPublicPrompts } = await import("@/lib/server/discovery");
const { parseBrowseParams } = await import("@/lib/discovery/query");

const query = (search = "") => parseBrowseParams(new URLSearchParams(search));

describe("discovery against the database", () => {
  it("lists hubs with counts", async () => {
    const hubs = await listHubs();
    expect(hubs.length).toBeGreaterThanOrEqual(8);
    expect(hubs.reduce((sum, hub) => sum + hub.promptCount, 0)).toBeGreaterThan(0);
  });

  it("never returns prompt text or locked previews, even for paid prompts", async () => {
    const page = await listPublicPrompts(query("access=paid"));
    expect(page.prompts.length).toBeGreaterThan(0);
    const json = JSON.stringify(page);
    expect(json).not.toContain("full text is not part of the demo catalog");
    expect(json).not.toContain("reserved for entitled buyers");
    for (const prompt of page.prompts) {
      expect(prompt.access).toBe("paid");
      expect(prompt.priceMinor).toBeGreaterThan(0);
    }
  });

  it("pages forward and back through both sorts without gaps or repeats", async () => {
    for (const sort of ["newest", "stars"] as const) {
      const all = await listPublicPrompts(query(`sort=${sort}`), 100);
      const ids: string[] = [];
      let cursor: string | null = null;
      let guard = 0;
      do {
        const page = await listPublicPrompts(
          parseBrowseParams(new URLSearchParams(`sort=${sort}${cursor ? `&cursor=${cursor}` : ""}`)),
          3,
        );
        ids.push(...page.prompts.map((p) => p.id));
        cursor = page.nextCursor;
      } while (cursor && ++guard < 20);
      expect(ids).toEqual(all.prompts.map((p) => p.id));

      // Walk back from the last page.
      const back: string[] = [];
      let prev: string | null = null;
      const last = await listPublicPrompts(
        parseBrowseParams(new URLSearchParams(`sort=${sort}`)),
        3,
      );
      let current = last;
      let walked = [...current.prompts.map((p) => p.id)];
      // go to the last page first
      let next = current.nextCursor;
      while (next) {
        current = await listPublicPrompts(
          parseBrowseParams(new URLSearchParams(`sort=${sort}&cursor=${next}`)),
          3,
        );
        next = current.nextCursor;
      }
      back.unshift(...current.prompts.map((p) => p.id));
      prev = current.prevCursor;
      while (prev) {
        current = await listPublicPrompts(
          parseBrowseParams(new URLSearchParams(`sort=${sort}&cursor=${prev}`)),
          3,
        );
        back.unshift(...current.prompts.map((p) => p.id));
        prev = current.prevCursor;
      }
      expect(back).toEqual(ids);
      expect(walked.length).toBeGreaterThan(0);
    }
  });

  it("filters by hub, type, tool and keyword", async () => {
    const hub = await listPublicPrompts(query("hub=students"));
    expect(hub.total).toBe(2);
    expect(hub.prompts.every((p) => p.hub?.slug === "students")).toBe(true);
    expect((await listPublicPrompts(query("type=workflow"))).prompts.map((p) => p.type)).toEqual(["workflow"]);
    expect((await listPublicPrompts(query("tool=cursor"))).total).toBe(1);
    expect((await listPublicPrompts(query("q=reconciliation"))).total).toBeGreaterThan(0);
    expect((await listPublicPrompts(query("q=zzzznothing"))).total).toBe(0);
  });

  it("offers filter options that published prompts use", async () => {
    const options = await listFilterOptions();
    expect(options.aiTools.map((t) => t.slug)).toContain("chatgpt");
    expect(options.languages).toContain("en");
  });
});
