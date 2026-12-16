// Every post goes to Jarne on Telegram first, with the photo, the captions and the platforms (rule of 27 Nov);
// it goes online only after his Approve.
import { describe, expect, it, vi } from "vitest";

const posted: string[] = [];
const asked: { kind: string; title: string; details: string; payload: Record<string, unknown> }[] = [];
const executors = new Map<string, (p: Record<string, unknown>) => Promise<string>>();
vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: { ...real.config, dryRun: false } };
});
vi.mock("../src/integrations/meta.js", () => ({
  metaConnection: async () => ({ pageId: "p", pageName: "Shop", pageToken: "t", instagramId: "ig", instagramUsername: "shop" }),
  isMetaConfigured: () => true,
  postToFacebook: async () => { posted.push("facebook"); return "fb1"; },
  postToInstagram: async () => { posted.push("instagram"); return "ig1"; },
}));
vi.mock("../src/lib/claude.js", () => ({
  askJson: async () => ({ posts: [{ listingId: "L1", facebook: "FB text https://www.etsy.com/listing/99", instagram: "IG text. Link in bio #gift" }] }),
  askText: async () => "",
  isClaudeConfigured: () => true,
}));
vi.mock("../src/integrations/etsy.js", () => ({ getLargeImageUrl: async () => "https://i.etsystatic.com/x.jpg" }));
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: (typeof asked)[number]) => { asked.push(a); return { id: "a1" }; },
  registerApprovalExecutor: (kind: string, fn: (p: Record<string, unknown>) => Promise<string>) => executors.set(kind, fn),
}));
vi.mock("../src/db.js", () => ({
  db: {
    socialPost: { findMany: async () => [], create: async () => { posted.push("db"); return {}; } },
    listing: { findMany: async () => [{ id: "L1", title: "Retro Mountain Sunset Hoodie", niche: "mountain lovers", tags: [], etsyListingId: "99" }, { id: "L9", title: "Snowplow Hoodie", niche: "snowplow", tags: [], etsyListingId: "98" }] },
    approval: { findFirst: async () => ({ status: "approved" }), count: async () => 0, findMany: async () => [] },
  },
  getSetting: async () => true,
  setSetting: async () => {},
}));

describe("social posts wait for Jarne's approval, one by one", () => {
  it("asks on Telegram with the photo and both captions, and posts nothing yet", async () => {
    const { marketingAgent } = await import("../src/agents/marketing.js");
    const log = { info: vi.fn(async () => {}), warn: async () => {}, error: async () => {} };
    const res = await marketingAgent.handlers.meta_posts({ kind: "product" }, { log });
    expect(res).toMatchObject({ asked: 1 });
    expect(posted).toEqual([]);
    expect(asked[0]).toMatchObject({ kind: "social_post", payload: { listingId: "L1", photoUrl: "https://i.etsystatic.com/x.jpg", platforms: ["facebook", "instagram"] } });
    expect(asked[0].details).toContain("FB text");
    expect(asked[0].details).toContain("IG text");
  });

  it("posts to each platform only after the approval", async () => {
    const out = await executors.get("social_post")!(asked[0].payload);
    expect(posted).toEqual(["facebook", "db", "instagram", "db"]);
    expect(out).toMatch(/2 post/);
  });
});
