// Instagram and Facebook statistics next to YouTube's (Jarne, 6 Dec): per business that has its own Page, the followers,
// and per post its likes, comments and (when Meta allows insights) views or reach. Read-only.
import { beforeEach, describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); } }));

const ms = await import("../src/integrations/metaStats.js");
const { socialStatsTask } = await import("../src/lib/socialStats.js");
const log = { info: async () => undefined, warn: async () => undefined, error: async () => undefined } as never;
const conn = { pageId: "P1", pageName: "RoamGem", pageToken: "tok", instagramId: "IG1", instagramUsername: "roam_gem" };

beforeEach(() => settings.clear());

function graph(routes: Record<string, unknown | ((u: URL) => unknown)>) {
  return (async (url: string) => {
    const u = new URL(url);
    const path = u.pathname.replace(/^\/v[\d.]+/, "");
    const r = routes[path];
    if (r === undefined) return Response.json({ error: { message: `no route ${path}` } }, { status: 400 });
    const body = typeof r === "function" ? (r as (u: URL) => unknown)(u) : r;
    if (body instanceof Response) return body;
    return Response.json(body);
  }) as typeof fetch;
}

describe("Instagram", () => {
  it("reads followers and each post's likes, comments, and views and reach from insights", async () => {
    const f = graph({
      "/IG1": { followers_count: 120, media_count: 2, username: "roam_gem" },
      "/IG1/media": { data: [
        { id: "m1", caption: "Six markets, one road trip #roadtrip", media_type: "VIDEO", media_product_type: "REELS", permalink: "https://www.instagram.com/reel/a/", timestamp: "2026-12-06T11:15:00+0000", thumbnail_url: "https://cdn/t1.jpg", like_count: 14, comments_count: 3 },
        { id: "m2", caption: "Photo", media_type: "IMAGE", media_product_type: "FEED", permalink: "https://www.instagram.com/p/b/", timestamp: "2026-12-05T11:15:00+0000", media_url: "https://cdn/m2.jpg", like_count: 2, comments_count: 0 },
      ] },
      "/m1/insights": { data: [{ name: "views", values: [{ value: 950 }] }, { name: "reach", total_value: { value: 700 } }] },
      "/m2/insights": Response.json({ error: { message: "(#10) Application does not have permission for this action" } }, { status: 400 }),
    });
    const a = await ms.instagramStats(conn, f);
    expect(a.followers).toBe(120);
    expect(a.posts[0]).toEqual({ id: "m1", title: "Six markets, one road trip #roadtrip", kind: "Reel", url: "https://www.instagram.com/reel/a/", at: "2026-12-06T11:15:00+0000", thumb: "https://cdn/t1.jpg", likes: 14, comments: 3, views: 950, reach: 700 });
    // no permission for insights: still the likes and comments, views unknown
    expect(a.posts[1]).toMatchObject({ kind: "Foto", likes: 2, views: null, reach: null });
    expect(a.insights).toBe(true);
  });
});

describe("Facebook", () => {
  it("uses Meta's newer media-views metric for reach when it is there", async () => {
    const f = graph({
      "/P1": { followers_count: 40 },
      "/P1/posts": { data: [{ id: "P1_9", message: "m" }] },
      "/P1_9/insights": (u: URL) => (u.searchParams.get("metric") === "post_total_media_view_unique"
        ? { data: [{ name: "post_total_media_view_unique", values: [{ value: 77 }] }] }
        : Response.json({ error: { message: "deprecated" } }, { status: 400 })),
    });
    const p = await ms.facebookStats(conn, f);
    expect(p.posts[0].reach).toBe(77);
    expect(p.insights).toBe(true);
  });

  it("reads the Page's followers and each post's reactions, comments, shares and reach", async () => {
    const f = graph({
      "/P1": { followers_count: 40, fan_count: 38, name: "RoamGem" },
      "/P1/posts": { data: [{ id: "P1_9", message: "Tuscany with kids", created_time: "2026-12-06T18:45:00+0000", permalink_url: "https://www.facebook.com/x/9", full_picture: "https://cdn/f.jpg", shares: { count: 2 }, reactions: { summary: { total_count: 11 } }, comments: { summary: { total_count: 1 } } }] },
      "/P1_9/insights": { data: [{ name: "post_impressions_unique", values: [{ value: 400 }] }] },
    });
    const p = await ms.facebookStats(conn, f);
    expect(p.followers).toBe(40);
    expect(p.posts[0]).toEqual({ id: "P1_9", title: "Tuscany with kids", kind: "Post", url: "https://www.facebook.com/x/9", at: "2026-12-06T18:45:00+0000", thumb: "https://cdn/f.jpg", likes: 11, comments: 1, shares: 2, views: null, reach: 400 });
  });
});

describe("the stats task", () => {
  it("collects every business with its own Page, and one failing does not stop the others", async () => {
    settings.set("meta.connection", { ...conn, pageId: "SHOP", pageName: "All You Can Wish", instagramId: null, instagramUsername: null });
    settings.set("meta.connection.routify", conn);
    const deps = {
      instagram: async () => ({ followers: 120, posts: [{ id: "m1", title: "t", kind: "Reel", url: "u", at: "2026-12-06T11:15:00Z", thumb: "", likes: 1, comments: 0, views: 900, reach: 600 }], insights: true }),
      facebook: async (c: { pageId: string }) => { if (c.pageId === "SHOP") throw new Error("token expired"); return { followers: 40, posts: [], insights: false }; },
    };
    settings.set("social.stats.history", { "2026-12-05": { m1: 500 } });
    await socialStatsTask({}, { log }, deps, new Date("2026-12-06T20:00:00Z"));
    const s = settings.get("social.stats") as { at: string; pages: { business: string; page: string; facebook?: { error?: string }; instagram?: { username: string; posts: { id: string; day: number | null }[] } | null }[] };
    const roam = s.pages.find((p) => p.business === "routify")!;
    expect(roam.page).toBe("RoamGem");
    expect(roam.instagram?.username).toBe("roam_gem");
    expect(roam.instagram?.posts[0].day).toBe(400);
    const shop = s.pages.find((p) => p.business === "etsy-pod")!;
    expect(shop.facebook?.error).toMatch(/token expired/);
    expect(shop.instagram).toBeNull();  // no Instagram on the shop's Page
    expect((settings.get("social.stats.history") as Record<string, Record<string, number>>)["2026-12-06"]).toEqual({ m1: 900 });
  });
});
