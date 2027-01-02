// The Crash Explainer SEO proposals of 16 Dec, judged by the Brain's own scorer (lib/siteAudit.ts) on the pages as the
// real routes serve them on crashexplainer.com (real PostgreSQL for the settings; skipped without TEST_DATABASE_URL):
// the home page, the demonstrative evidence page and (21 Dec) the how-it-works page all score at least 98, every internal link they carry works.
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("crashexplainer.com SEO score (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const express = (await import("express")).default;
  const { crashHost } = await import("../src/crashHost.js");
  const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
  const { auditPage, extractPage, markDuplicates, parseSitemap } = await import("../src/lib/siteAudit.js");

  const SITE = "https://crashexplainer.com";
  let base = "", server: { close: () => void } | null = null;
  const get = (p: string, host = "crashexplainer.com") => fetch(base + p, { headers: { "x-forwarded-host": host } });
  beforeAll(async () => {
    await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } });
    await setSetting(ce.SETTINGS_KEY, {
      postalAddress: "500 Congress Ave, Austin, TX 78701",
      demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://video.example.test/left.mp4" }, { title: "Demo 2 · Rear-end at a red light", url: "https://video.example.test/rear.mp4" }, { title: "Demo 6 · Left turn across a motorcycle", url: "https://video.example.test/moto.mp4" }, { title: "Demo 5 · Truck right turn, car alongside", url: "https://video.example.test/truck.mp4" }],
    });
    const app = express();
    app.use(crashHost(["crashexplainer.com"]));
    crashExplainerRoutes(app, (_q, _s, next) => next(), { ordersPerHour: 1000, addsPerHour: 1000 });
    const s = app.listen(0);
    server = s;
    base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  });
  afterAll(async () => { server?.close(); await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } }); await db.$disconnect(); });

  it("every page in the sitemap scores at least 98 on the strategist's own audit", async () => {
    const { urls } = parseSitemap(await (await get("/sitemap.xml")).text());
    expect(urls).toEqual([`${SITE}/`, `${SITE}${ce.GUIDE_PATH}`, `${SITE}${ce.PROCESS_PATH}`, `${SITE}${ce.TRUCK_PATH}`, `${SITE}${ce.MOTO_PATH}`]);
    const pages = [];
    for (const u of urls) {
      const r = await get(new URL(u).pathname);
      const html = await r.text();
      pages.push(auditPage(extractPage(html, u), { status: r.status, bytes: Buffer.byteLength(html), moneyPaths: ["#order"], multilingual: false }));
    }
    for (const p of markDuplicates(pages)) {
      expect(p.issues, p.url).toEqual([]);
      expect(p.score, p.url).toBeGreaterThanOrEqual(98);
      expect(p.basicsOk).toBe(true);
    }
    expect(pages[0].title).toBe("Illustrative Crash Animations for Injury Lawyers");
  });

  it("the home page links to the guide, and every internal link on both pages works", async () => {
    const home = await (await get("/")).text();
    expect(home).toContain(`href="${ce.GUIDE_PATH}"`);
    expect(home).toContain(`href="${ce.PROCESS_PATH}"`);
    for (const path of ["/", ce.GUIDE_PATH, ce.PROCESS_PATH, ce.TRUCK_PATH, ce.MOTO_PATH]) {
      const html = await (await get(path)).text();
      const f = extractPage(html, `${SITE}${path}`);
      for (const link of f.internalLinks) {
        const u = new URL(link);
        expect((await get(u.pathname + u.search)).status, `${path} -> ${link}`).toBe(200);
      }
    }
  });

  it("the guide is served with a CSP that needs no inline script, and works under /crash-explainer on other hosts", async () => {
    const r = await get(ce.GUIDE_PATH);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-security-policy")).toMatch(/script-src 'self' ;|script-src 'self';/);
    const other = await (await get(`/crash-explainer${ce.GUIDE_PATH}`, "brain.example.test")).text();
    expect(other).toContain('href="/crash-explainer?package=single#order"');
    const otherHome = await (await get("/crash-explainer", "brain.example.test")).text();
    expect(otherHome).toContain(`href="/crash-explainer${ce.GUIDE_PATH}"`);
  });

  // Proposal mkt-crash-explainer~cf17b8cf (Jarne approved 21 Dec).
  it("the how-it-works page is served the same way: no inline script, and under /crash-explainer on other hosts", async () => {
    const r = await get(ce.PROCESS_PATH);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-security-policy")).toMatch(/script-src 'self' ;|script-src 'self';/);
    const html = await r.text();
    expect(html).toContain("<h1>How an illustrative crash animation is made</h1>");
    expect(html).not.toMatch(/\{\{/);
    const other = await (await get(`/crash-explainer${ce.PROCESS_PATH}`, "brain.example.test")).text();
    expect(other).toContain('href="/crash-explainer?package=single#order"');
    expect(other).toContain(`href="/crash-explainer${ce.GUIDE_PATH}"`);
  });
});
