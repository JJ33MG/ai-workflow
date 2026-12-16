// Jarne, 14 Dec: "zet voorlopig alles uit voor Etsy". With the shop's Facebook and Instagram paused, the weekly shop
// posts are not even written (no Claude cost, no approval card for Jarne).
import { describe, expect, it, vi } from "vitest";

const asked: unknown[] = [];
vi.mock("../src/integrations/meta.js", () => ({
  metaConnection: async () => ({ pageId: "p", pageName: "All You Can Wish", pageToken: "t", instagramId: "ig", instagramUsername: "x" }),
  isMetaConfigured: () => true,
  postToFacebook: async () => "fb1",
  postToInstagram: async () => "ig1",
}));
vi.mock("../src/lib/claude.js", () => ({
  askJson: async () => { asked.push("askJson"); return { posts: [] }; },
  askText: async () => "",
  isClaudeConfigured: () => true,
}));
vi.mock("../src/db.js", () => ({
  db: {
    socialPost: { findMany: async () => [] },
    listing: { findMany: async () => [{ id: "L1", title: "Retro Mountain Sunset Hoodie", niche: "mountain lovers", tags: [], etsyListingId: "99" }] },
    approval: { findFirst: async () => ({ status: "approved" }), count: async () => 0, create: async () => ({ id: "a" }), findMany: async () => [] },
  },
  getSetting: async (k: string) => (k === "social.paused"
    ? { "etsy-pod:facebook": "Jarne 14 dec", "etsy-pod:instagram": "Jarne 14 dec" } : null),
  setSetting: async () => {},
}));

describe("Meta posts while the shop is paused", () => {
  it("skips without writing a post", async () => {
    const { marketingAgent } = await import("../src/agents/marketing.js");
    const log = { info: vi.fn(async () => {}), warn: async () => {}, error: async () => {} };
    const res = (await marketingAgent.handlers.meta_posts({}, { log })) as { skipped?: string };
    expect(res.skipped).toMatch(/gepauzeerd/);
    expect(asked).toEqual([]);
  });
});
