// Previews made ahead for a land office (29 Dec): reachable by link only, with a real picture and honest words.
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const SITE = "productions/plotflight_site/site";
describe("PlotFlight previews made ahead", async () => {
  const { PREVIEWS } = (await import(/* @vite-ignore */ pathToFileURL(resolve("productions/plotflight_site/build/previews.mjs")).href)) as { PREVIEWS: { slug: string; acres: string }[] };
  it.each(PREVIEWS)("$slug: hidden from search, own still, says it is no survey, orders the land video", (p) => {
    const html = readFileSync(`${SITE}/for/${p.slug}/index.html`, "utf8");
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(readFileSync(`${SITE}/sitemap.xml`, "utf8")).not.toContain(p.slug);
    expect(p.slug).toMatch(/-[a-z0-9]{4}$/);   // not guessable from the listing's name
    const img = `${SITE}/img/for/${p.slug}.jpg`;
    expect(existsSync(img)).toBe(true); expect(statSync(img).size).toBeLessThan(400_000);
    expect(html).toContain("This is not a survey"); expect(html).toContain('href="/order?package=land"');
    expect(html).toContain(p.acres);
  });
});
