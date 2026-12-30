// The Google Search and Fiverr texts of PlotFlight (28 Dec): every character limit, the prices against the server's, and no
// excluded word that blocks one of our own keywords.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BASE_PRICE, KIT_PRICE, SOURCE_KEYS } from "../src/lib/plotflight.js";

const ads = readFileSync("docs/plotflight-google-ads-dec-2026.md", "utf8");
const fiverr = readFileSync("docs/plotflight-fiverr-dec-2026.md", "utf8");
/** The lines of every ``` block that directly belongs to a heading with this text. */
const blocks = (md: string, heading: string) => md.split(/\n(?=#{2,4} )/).filter((s) => s.startsWith(`### ${heading}\n`) || s.startsWith(`## ${heading}\n`))
  .map((s) => (/```\n([\s\S]*?)\n```/.exec(s)?.[1] ?? "").split("\n"));
const plain = (k: string) => k.replace(/["[\]]/g, "");
const PRICES = new Set([BASE_PRICE.land, BASE_PRICE.bundle10, BASE_PRICE.bundle25].map((n) => `$${n}`));
const pricesOk = (t: string) => { for (const m of t.matchAll(/\$\d+/g)) expect(PRICES, t).toContain(m[0]); };

describe("Google Search ads document", () => {
  const heads = blocks(ads, "Koppen"), descs = blocks(ads, "Beschrijvingen"), keys = blocks(ads, "Zoekwoorden");
  it("has three groups: 5-40 phrase or exact keywords, 10-15 headlines of 30, 4 descriptions of 90", () => {
    expect([heads.length, descs.length, keys.length]).toEqual([3, 3, 3]);
    for (const k of keys) { expect(k.length).toBeGreaterThanOrEqual(5); expect(k.length).toBeLessThanOrEqual(40); for (const x of k) expect(x).toMatch(/^("[^"]+"|\[[^\]]+\])$/); }
    for (const h of heads) { expect(h.length).toBeGreaterThanOrEqual(10); expect(h.length).toBeLessThanOrEqual(15); expect(new Set(h).size).toBe(h.length); for (const x of h) { expect(x.length, x).toBeLessThanOrEqual(30); expect(x).not.toContain("!"); } }
    for (const d of descs) { expect(d).toHaveLength(4); for (const x of d) expect(x.length, x).toBeLessThanOrEqual(90); }
    expect(new Set(keys.flat()).size).toBe(keys.flat().length);
  });
  it("paths 15, sitelinks 25/35 on real pages, callouts 25", () => {
    const paths = [...ads.matchAll(/^Getoond pad: `([^`]+)` \/ `([^`]+)`$/gm)].flatMap((m) => [m[1], m[2]]);
    expect(paths).toHaveLength(6); for (const p of paths) expect(p.length, p).toBeLessThanOrEqual(15);
    const [sl] = blocks(ads, "Sitelinks");
    for (const l of sl) { const [t, a, b, u] = l.split(" | "); expect(t.length, t).toBeLessThanOrEqual(25); expect(a.length, a).toBeLessThanOrEqual(35); expect(b.length, b).toBeLessThanOrEqual(35); expect(existsSync(`productions/plotflight_site/site${u}/index.html`), u).toBe(true); }
    for (const c of blocks(ads, "Callouts")[0]) expect(c.length, c).toBeLessThanOrEqual(25);
  });
  it("prices are the server's; no superlatives, nothing about Google, no home offer", () => {
    const text = [...heads, ...descs, ...blocks(ads, "Sitelinks"), ...blocks(ads, "Callouts")].flat();
    for (const t of text) { pricesOk(t); expect(t, t).not.toMatch(/\b(best|fastest|cheapest|leading|top|guaranteed|#1|google|homes?|houses?)\b/i); }
  });
  it("every ad link is the landing page with the five labels, one per group", () => {
    const links = [...ads.matchAll(/^Link: `([^`]+)`$/gm)].map((m) => new URL(m[1]));
    expect(links.map((u) => u.searchParams.get("utm_content"))).toEqual(["land-video", "land-marketing", "land-drone"]);
    for (const u of links) { expect(u.origin + u.pathname).toBe("https://plotflight.com/vacant-land-marketing-video"); expect([...u.searchParams.keys()].sort()).toEqual([...SOURCE_KEYS].sort()); }
  });
  it("no excluded word blocks one of our own keywords", () => {
    const neg = blocks(ads, "Uitgesloten woorden")[0].map(plain);
    expect(neg.length).toBeGreaterThan(20); expect(new Set(neg).size).toBe(neg.length);
    for (const k of keys.flat().map(plain)) for (const n of neg) expect(` ${k} `.includes(` ${n} `), `${n} blocks ${k}`).toBe(false);
  });
});

// 30 Dec: the script in Google Ads reads this file every hour, so new keywords need no clicks from Jarne.
describe("ads-plan.json, what the script in Google Ads reads", () => {
  const plan = JSON.parse(readFileSync("productions/plotflight_site/site/ads-plan.json", "utf8"));
  const js = readFileSync("productions/plotflight_ads/google_ads_script.js", "utf8");
  const built = JSON.parse(/var PLAN = (\{[\s\S]*?\n\});/.exec(js)![1]);
  type G = { name: string; url: string; path1: string; path2: string; keywords: string[]; headlines: string[]; descriptions: string[] };
  const nlDoc = readFileSync("docs/plotflight-google-ads-nl-dec-2026.md", "utf8");
  const us = plan.groups.filter((g: G) => !g.name.startsWith("nl-")), nl: G[] = plan.groups.filter((g: G) => g.name.startsWith("nl-"));
  it("carries the keywords and excluded words of both documents, and is not stopped", () => {
    expect(us.map((g: G) => g.keywords)).toEqual(blocks(ads, "Zoekwoorden"));
    expect(plan.negatives).toEqual([...new Set([...blocks(ads, "Uitgesloten woorden")[0], ...blocks(nlDoc, "Uitgesloten woorden")[0]])]);
    expect(plan.stop).toBe(false);
  });
  it("changes nothing Jarne approved: the same groups, texts and links as the script itself", () => {
    const same = (list: G[]) => list.map((g) => ({ ...g, keywords: 0 }));
    expect(same(us)).toEqual(same(built.groups));
  });
  it("bids on land only, never on homes", () => {
    for (const k of us.flatMap((g: { keywords: string[] }) => g.keywords)) { expect(k).toMatch(/land|acreage|ranch|farm|parcel|property|vacant lot/); expect(k).not.toMatch(/home|house|real estate/); }
  });
  it("the Dutch groups are exactly the texts Jarne approved on 30 December, in the same campaign", () => {
    expect(nl.map((g) => g.name)).toEqual(["nl-bouwgrond", "nl-landbouwgrond", "nl-perceel"]);
    expect(nl.map((g) => g.keywords)).toEqual(blocks(nlDoc, "Zoekwoorden")); expect(nl.map((g) => g.headlines)).toEqual(blocks(nlDoc, "Koppen")); expect(nl.map((g) => g.descriptions)).toEqual(blocks(nlDoc, "Beschrijvingen"));
    for (const g of nl) {
      const u = new URL(g.url); expect(u.pathname).toMatch(/^\/nl/); expect(u.searchParams.get("utm_campaign")).toBe("pf-land-us-jan"); expect(u.searchParams.get("utm_content")).toBe(g.name);
      expect(Math.max(g.path1.length, g.path2.length)).toBeLessThanOrEqual(15);
    }
  });
  it("no excluded word blocks a keyword of any group", () => {
    const bare = (k: string) => ` ${k.replace(/["[\]]/g, "")} `;
    for (const k of plan.groups.flatMap((g: G) => g.keywords)) for (const n of plan.negatives) expect(bare(k).includes(bare(n)), `${n} blocks ${k}`).toBe(false);
  });
});

describe("Fiverr gig document", () => {
  const one = (h: string) => blocks(fiverr, h)[0].join("\n");
  it("title 80, description 1,200, five tags of 20, package texts of 100", () => {
    expect(one("Titel").length).toBeLessThanOrEqual(80); expect(one("Titel")).toMatch(/^I will /);
    expect(one("Beschrijving").length).toBeLessThanOrEqual(1200);
    const tags = blocks(fiverr, "Tags")[0]; expect(tags).toHaveLength(5); for (const t of tags) expect(t.length, t).toBeLessThanOrEqual(20);
    const packs = blocks(fiverr, "Pakketten")[0]; expect(packs).toHaveLength(3);
    for (const p of packs) expect(p.split(" | ")[2].length, p).toBeLessThanOrEqual(100);
  });
  it("after Fiverr's 20% each package nets our site price or a little less", () => {
    const site = [BASE_PRICE.land!, BASE_PRICE.land! + KIT_PRICE, BASE_PRICE.bundle10!];
    blocks(fiverr, "Pakketten")[0].forEach((p, i) => { const net = Number(/\$(\d+)/.exec(p.split(" | ")[1])![1]) * 0.8; expect(net, p).toBeLessThanOrEqual(site[i]); expect(net, p).toBeGreaterThan(site[i] * 0.95); });
  });
  it("no website, email or brand address in anything a buyer reads, and never sold as drone footage", () => {
    const text = ["Titel", "Pakketten", "Beschrijving", "Tags", "Vragen en antwoorden", "Wat de koper invult"].map(one).join("\n");
    expect(text).not.toMatch(/https?:|www\.|\.com\b|@|whatsapp|\bPlotFlight\b/i);
    expect(text).toContain("not drone footage"); expect(text).toMatch(/Do you use AI/);
  });
});

describe("the page behind the ads", () => {
  it("plays the Texas land film before the long text, with the $99 order button", () => {
    const html = readFileSync("productions/plotflight_site/site/vacant-land-marketing-video/index.html", "utf8");
    const film = html.indexOf('<video data-ex="blanco"');
    expect(film).toBeGreaterThan(0);
    expect(film).toBeLessThan(html.indexOf("The problem with remote land buyers"));
    expect(html).toContain("/order?package=land");
  });
});
