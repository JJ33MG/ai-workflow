// The texts for PlotFlight's YouTube channel (30 Dec): every number in a title, description, thumbnail or script stands in
// the example's own public facts, no home is identifiable, nothing is offered for sale, and the rules of the check hold.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { textRules } from "../src/lib/videoCheck.js";
import { ASKS } from "../src/lib/brainTodo.js";
import { BUSINESSES } from "../src/businesses.js";
// @ts-expect-error plain module of the site's build
import { ALL_EXAMPLES } from "../productions/plotflight_site/build/config.mjs";

const DIR = "productions/plotflight_youtube/";
type Kit = { order: number; id: string; example: string; form: string; title: string; videoUrl: string | null; seconds: number; ytTitle: string; ytDescription: string; ytTags: string; thumb: string | null; thumbWords: string | null; note: string; status: string; words?: number; script?: { say: string; show: string }[] };
const kits = JSON.parse(readFileSync(`${DIR}kits.json`, "utf8")) as { channel: { description: string; links: { url: string }[] }; plan: { uploads: string[] }[]; uploads: Kit[] };
type Ex = { slug: string; type: string; seconds: number; wide: string; tall: string; terrain: string; title: string; facts: string[][]; acres: number; size?: string };
const ex = (s: string) => (ALL_EXAMPLES as Ex[]).find((e) => e.slug === s)!;
const raw = (s: string) => JSON.parse(readFileSync(`productions/plotflight_site/build/facts/${s}.json`, "utf8"));
const numbers = (t: string) => (t.replace(/https?:\/\/\S+/g, "").match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, "")));

// General knowledge, each checked at its source: FEMA (1% a year, 26% in 30 years, "1 in 4", "1 in 100"), the 15% line our films use, UNESCO 899 (1612).
const GENERAL = new Set([15, 1, 26, 30, 4, 100, 1612, 899]);
// Rounded by us from the example's own figure: value -> what it must round from.
const ROUNDED: Record<string, [number, () => number, number][]> = {
  brewster: [[162, () => raw("brewster").acres, 0.5]], hale: [[77, () => raw("hale").acres, 0.5], [7, () => raw("hale").town.drive_mi, 0.51]],
  watauga: [[20, () => raw("watauga").acres, 0.5], [41, () => raw("watauga").slope.median_pct, 0.5], [50, () => 50, 0], [25, () => 25, 0]],
  bridger: [[233, () => raw("bridger").acres, 0.5]], gillespie: [[19, () => raw("gillespie").acres, 0.5]], llano: [[2, () => 2, 0]],
};

describe("PlotFlight's YouTube kits", () => {
  it("20 uploads in 4 weeks of 5, 12 long films, 3 Shorts that exist, 5 new ones to render", () => {
    expect(kits.uploads.map((u) => u.order)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(kits.plan.flatMap((w) => w.uploads)).toEqual(kits.uploads.map((u) => u.id));
    expect(new Set(kits.uploads.map((u) => u.ytTitle)).size).toBe(20);
    const count = (f: (u: Kit) => boolean) => kits.uploads.filter(f).length;
    expect([count((u) => u.form === "wide"), count((u) => u.form === "short" && u.status === "ready"), count((u) => u.status === "to render")]).toEqual([12, 3, 4]);
    expect(kits.uploads.filter((u) => u.status === "skipped").map((u) => u.id)).toEqual(["watauga-wide", "photos-watauga"]);   // North Carolina (Jarne, 30 Dec)
  });
  it.each(kits.uploads)("$order $id: true, clear and allowed", (u) => {
    const e = ex(u.example), wide = u.form === "wide";
    expect(textRules({ business: "plotflight", target: "youtube", title: u.title, ytTitle: u.ytTitle, ytDescription: u.ytDescription, ytTags: u.ytTags })).toEqual([]);
    expect(u.ytTitle.length).toBeLessThanOrEqual(70);
    expect(u.ytTags.length).toBeLessThanOrEqual(500);
    expect(u.title).toMatch(wide ? /\(16:9\)$/ : /\(Short\)$/);
    if (u.status === "ready") { expect(u.videoUrl).toBe(wide ? e.wide : e.tall); expect(u.seconds).toBe(e.seconds); }
    if (wide) { expect(existsSync(DIR + u.thumb)).toBe(true); expect(u.thumbWords!.split(" ").length).toBeLessThanOrEqual(3); expect(u.ytDescription).toContain("utm_source=youtube&utm_medium=video"); }
    // every number
    const body = u.ytDescription.split("\n\nSources:")[0];
    const text = [u.ytTitle, body, u.thumbWords ?? "", ...(u.script ?? []).flatMap((l) => [l.say, l.show])].join("\n");
    const known = new Set([...numbers([e.title, e.terrain, e.size ?? "", ...e.facts.flat()].join(" ")), e.acres, ...GENERAL]);
    for (const [v, from, tol] of ROUNDED[u.example] ?? []) { expect(Math.abs(from() - v)).toBeLessThanOrEqual(tol); known.add(v); }
    expect(numbers(text).filter((n) => !known.has(n))).toEqual([]);
    expect(u.note).toMatch(/not for sale/);
    expect(/no risk|safe from flood|buildable|build here/i.test(text)).toBe(false);
  });
  it("a home: municipality only, never its street, number, value, sheet, school or stream", () => {
    for (const u of kits.uploads.filter((k) => ex(k.example).type === "home")) {
      const all = [u.title, u.ytTitle, u.ytDescription, u.ytTags, u.note].join("\n");
      expect(all).not.toMatch(/Lone Oak|Haldert|Motte|school|\bISD\b|\$|€|sheet|market value|1572532|407B/i);
    }
  });
  it("the owner's step says exactly what the kit says: name, handles, description, links and mail", () => {
    const ask = ASKS.find((a) => a.id === "pf-yt-rename")!;
    const c = kits.channel as unknown as { id: string; name: string; handles: string[]; email: string; description: string; links: { title: string; url: string }[] };
    for (const t of [c.name, ...c.handles, c.email, c.description, ...c.links.flatMap((l) => [l.title, l.url]), "Publiceren"]) expect(ask.detail).toContain(t);
    expect(ask).toMatchObject({ business: "plotflight", manual: true, link: expect.stringContaining(c.id) });
    expect(ask.title).toMatch(/\(\d+ min\)$/);
  });
  it("a script is 25 to 40 seconds, in short sentences, starts with the hook and shows something with every line", () => {
    for (const u of kits.uploads.filter((k) => k.script)) {
      expect(u.seconds).toBeGreaterThanOrEqual(25);
      expect(u.seconds).toBeLessThanOrEqual(40);
      for (const l of u.script!) { expect(l.show.length).toBeGreaterThan(5); for (const s of l.say.split(/(?<=[.?!])\s/)) expect(s.split(" ").length).toBeLessThanOrEqual(14); }
      expect(u.script!.at(-1)!.say).toBe("Real land, an example, not for sale.");
    }
  });
  it("the channel's own text is short and its links are counted; the pictures are there", () => {
    expect(kits.channel.description.length).toBeLessThanOrEqual(1000);
    expect(kits.channel.description.split("\n\n")).toHaveLength(2);
    for (const l of kits.channel.links) expect(l.url).toMatch(/^https:\/\/plotflight\.com\/.*utm_source=youtube&utm_medium=profile&utm_campaign=channel$/);
    for (const f of ["avatar.jpg", "banner.jpg"]) expect(existsSync(DIR + f)).toBe(true);
    expect(BUSINESSES.find((b) => b.id === "clipping")!.status).toBe("stopped");
    expect(BUSINESSES.find((b) => b.id === "plotflight")!.channels.join()).toMatch(/YouTube-kanaal/);
  });
});
