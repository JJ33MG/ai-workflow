// The proposal for Dutch Google Search ads (29 Dec): every character limit, the prices against the server's dollars, own
// pages only, and no excluded word that blocks one of our own keywords.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BASE_PRICE, SOURCE_KEYS } from "../src/lib/plotflight.js";

const md = readFileSync("docs/plotflight-google-ads-nl-dec-2026.md", "utf8");
const blocks = (heading: string) => md.split(/\n(?=#{2,4} )/).filter((s) => s.startsWith(`### ${heading}\n`) || s.startsWith(`## ${heading}\n`))
  .map((s) => (/```\n([\s\S]*?)\n```/.exec(s)?.[1] ?? "").split("\n"));
const plain = (k: string) => k.replace(/["[\]]/g, "");
const heads = blocks("Koppen"), descs = blocks("Beschrijvingen"), keys = blocks("Zoekwoorden");

describe("Dutch Google Search ads proposal", () => {
  it("three groups within Google's limits", () => {
    expect([heads.length, descs.length, keys.length]).toEqual([3, 3, 3]);
    for (const k of keys.flat()) expect(k).toMatch(/^("[^"]+"|\[[^\]]+\])$/);
    for (const h of heads) { expect(h.length).toBeGreaterThanOrEqual(10); expect(h.length).toBeLessThanOrEqual(15); expect(new Set(h).size).toBe(h.length); for (const x of h) { expect(x.length, x).toBeLessThanOrEqual(30); expect(x).not.toContain("!"); } }
    for (const d of descs) { expect(d).toHaveLength(4); for (const x of d) expect(x.length, x).toBeLessThanOrEqual(90); }
    const paths = [...md.matchAll(/^Getoond pad: `([^`]+)` \/ `([^`]+)`$/gm)].flatMap((m) => [m[1], m[2]]);
    expect(paths).toHaveLength(6); for (const p of paths) expect(p.length, p).toBeLessThanOrEqual(15);
    for (const l of blocks("Sitelinks")[0]) { const [t, a, b, u] = l.split(" | "); expect(t.length, t).toBeLessThanOrEqual(25); expect(a.length, a).toBeLessThanOrEqual(35); expect(b.length, b).toBeLessThanOrEqual(35); expect(existsSync(`productions/plotflight_site/site${u}/index.html`), u).toBe(true); }
    for (const c of blocks("Callouts")[0]) expect(c.length, c).toBeLessThanOrEqual(25);
  });
  it("only the server's prices, in euro and never in dollars; no promise we cannot keep", () => {
    const ok = [BASE_PRICE.land, BASE_PRICE.bundle10].map((n) => `€${n}`);
    for (const t of [...heads, ...descs, ...blocks("Sitelinks"), ...blocks("Callouts")].flat()) {
      for (const m of t.matchAll(/€\d+/g)) expect(ok, t).toContain(m[0]);
      expect(t).not.toMatch(/\$|dollar|\beste\b|goedkoopste|snelste|garantie|P-score|G-score|informatieplicht|google/i);
    }
  });
  it("links go to our Dutch pages with the five labels", () => {
    const links = [...md.matchAll(/^Link: `([^`]+)`$/gm)].map((m) => new URL(m[1]));
    expect(links).toHaveLength(3);
    for (const u of links) { expect(u.origin).toBe("https://plotflight.com"); expect(existsSync(`productions/plotflight_site/site${u.pathname}/index.html`), u.pathname).toBe(true); expect([...u.searchParams.keys()].sort()).toEqual([...SOURCE_KEYS].sort()); }
  });
  it("no excluded word blocks one of our own keywords, and no keyword twice", () => {
    const neg = blocks("Uitgesloten woorden")[0].map(plain), own = keys.flat().map(plain);
    expect(new Set(neg).size).toBe(neg.length); expect(new Set(own).size).toBe(own.length);
    for (const k of own) for (const n of neg) expect(` ${k} `.includes(` ${n} `), `${n} blocks ${k}`).toBe(false);
  });
  it("says it was approved, runs inside the same total, and that the search volume is unknown", () => {
    expect(md).toMatch(/Goedgekeurd door Jarne op 30 december/); expect(md).toMatch(/dezelfde €8 per dag en dezelfde €168/); expect(md).toMatch(/geen zoekvolume/);
  });
});
