// The page the new mail links to (29 Dec, src/crashExplainer/demo.html): crashexplainer.com/demo.
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { crashHost, SITEMAP_PATHS } from "../src/crashHost.js";
import { crashSettings, DEMO_PATH, renderDemoPage } from "../src/lib/crashExplainer.js";

const s = crashSettings({ postalAddress: "1 Main St, Austin, TX 78701", demos: [
  { title: "Demo 2 · Rear-end at a red light", url: "https://brain.test/files/videos/b.mp4" },
  { title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://brain.test/files/videos/a.mp4" }] });
const page = async (x = s) => renderDemoPage(await readFile("src/crashExplainer/demo.html", "utf8"), x, { assets: "/a", root: "" });

describe("the demo page", () => {
  it("plays the left-turn demo at once, muted and inline, from our own host, past its title card", async () => {
    const h = (await page())!;
    const v = /<video[^>]*>/.exec(h)![0];
    for (const a of ["autoplay", "muted", "playsinline", "controls"]) expect(v).toMatch(new RegExp(`\\s${a}[\\s>]`));
    expect(v).toContain('src="/files/videos/a.mp4#t=3"');
    expect(h).toContain("data-sound");
    expect(h).not.toContain("b.mp4");
  });
  it("says what it is, the price, the term and the limit above the form, with one button", async () => {
    const h = (await page())!, top = h.slice(h.indexOf("<body"), h.indexOf("<form"));
    for (const t of ["$390", "First draft within 72 hours of payment", "An illustration, not an expert reconstruction", "invented"]) expect(top).toContain(t);
    expect(top.match(/class="btn[ "]/g)).toHaveLength(2);            // the sound button and the one call to action
    expect(top.match(/<a class="btn"/g)).toHaveLength(1);
    expect(top).toContain("Get a free still of your crash");
  });
  it("asks only what a preview request needs, through the existing order route", async () => {
    const h = (await page())!, f = /<form[\s\S]*<\/form>/.exec(h)![0];
    expect(f).toContain('action="/crash-explainer/order"');
    expect(f).toMatch(/type="hidden" name="wantPreview" value="on"/);
    expect(f).toMatch(/type="hidden" name="package" value="single"/);
    expect([...f.matchAll(/name="(\w+)"/g)].map((m) => m[1]).sort()).toEqual(["caseSummary", "confirmAuthorised", "confirmMinimised", "confirmTerms", "country", "email", "filesLink", "firmName", "package", "wantPreview", "website"]);
  });
  it("is noindex, not in the sitemap, loads nothing from elsewhere, and reads as American", async () => {
    const h = (await page())!;
    expect(h).toContain('name="robots" content="noindex"');
    expect(SITEMAP_PATHS).not.toContain(DEMO_PATH);
    expect(h).not.toMatch(/(src|href)="https?:/);
    expect(h).not.toContain("{{");
    expect(h.replace(/<[^>]+>/g, " ")).not.toMatch(/labelled|authoris|signalis|centre|metres/i);
  });
  it("gives no page without the left-turn demo", async () => {
    expect(await page(crashSettings({}))).toBeNull();
  });
  it("/demo on crashexplainer.com is this page", () => {
    const req = { headers: { host: "crashexplainer.com" }, url: "/demo?x=1", originalUrl: "/demo?x=1" };
    let on = false;
    crashHost(["crashexplainer.com"])(req as never, {} as never, () => { on = true; });
    expect(on).toBe(true);
    expect(req.url).toBe("/crash-explainer/demo?x=1");
  });
  it("the home page says signalized, as a US lawyer writes it", async () => {
    const h = await readFile("src/crashExplainer/offer.html", "utf8");
    expect(h).not.toMatch(/signalised|[^-]labelled(?!by)|authorised to/i);
  });
});
