// PlotFlight visit counter (29 Dec: the Google ads run at €8 a day and nobody could see whether a click leaves at once,
// starts a film or opens the form). Counts only: no cookie, no id, no IP or browser stored.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addVisit, readVisit, visitSummary, type VisitLog } from "../src/lib/plotflightVisits.js";
// @ts-expect-error plain JS module without types
import { visitRows, visitLine } from "../src/dashboard/js/plotflightSource.js";

const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const utm = { utm_source: "google", utm_medium: "cpc", utm_campaign: "pf-land-us-jan", utm_content: "land-video", utm_term: "land video" };
const now = new Date("2026-12-29T12:00:00Z");

describe("readVisit", () => {
  it("takes the five known steps with a cleaned source and nothing else", () => {
    for (const step of ["visit", "stay_10s", "play", "order_open", "form_start"])
      expect(readVisit({ step, source: utm, email: "a@b.co" }, UA)).toEqual({ step, source: utm });
    expect(readVisit({ step: "visit" }, UA)).toEqual({ step: "visit" });
  });
  it("refuses unknown steps, bots, link previews and scripts", () => {
    for (const step of ["paid", "", null, "__proto__", "constructor"]) expect(readVisit({ step }, UA)).toBeNull();
    for (const ua of ["", "Googlebot/2.1", "AdsBot-Google (+http://www.google.com/adsbot.html)", "Mozilla/5.0 HeadlessChrome/140", "curl/8.5", "python-requests/2", "facebookexternalhit/1.1", "Mozilla/5.0 (compatible; bingbot/2.0)"])
      expect(readVisit({ step: "visit" }, ua), ua).toBeNull();
    expect(readVisit(null, UA)).toBeNull();
  });
});

describe("addVisit and visitSummary", () => {
  it("counts per day and source, and remembers when counting began", () => {
    let log: VisitLog | null = null;
    log = addVisit(log, { step: "visit", source: utm }, now);
    log = addVisit(log, { step: "visit", source: utm }, new Date("2026-12-30T12:00:00Z"));
    log = addVisit(log, { step: "play", source: utm }, now);
    log = addVisit(log, { step: "visit" }, now);
    const s = visitSummary(log);
    expect(s.since).toBe(now.toISOString());
    expect(s.ads).toMatchObject({ visit: 2, play: 1, order_open: 0 });
    expect(s.other).toMatchObject({ visit: 1, play: 0 });
    expect(s.byKeyword).toEqual([{ keyword: "land video", steps: expect.objectContaining({ visit: 2, play: 1 }) }]);
    expect(JSON.stringify(log)).not.toMatch(/iPhone|Mozilla/);
  });
  it("only a paid label counts as an ad", () => {
    const s = visitSummary(addVisit(null, { step: "visit", source: { utm_source: "fiverr", utm_medium: "social" } }, now));
    expect(s.ads.visit).toBe(0); expect(s.other.visit).toBe(1);
    expect(s.byLink).toEqual([{ link: "fiverr", steps: expect.objectContaining({ visit: 1 }) }]);
  });
  it("stays small: at most 100 sources a day, the rest together, and 90 days", () => {
    let log: VisitLog | null = addVisit(null, { step: "visit" }, new Date("2026-01-01T00:00:00Z"));
    for (let i = 0; i < 130; i++) log = addVisit(log, { step: "visit", source: { ...utm, utm_term: `k ${i}` } }, now);
    expect(Object.keys(log!.days)).toEqual(["2026-12-29"]);
    expect(Object.keys(log!.days["2026-12-29"]).length).toBeLessThanOrEqual(102);
    expect(visitSummary(log).ads.visit).toBe(130);
  });
  it("is empty before the first visit", () => expect(visitSummary(null)).toMatchObject({ since: null, byKeyword: [] }));
});

describe("the site's counter", () => {
  const js = readFileSync("productions/plotflight_site/site/js/count.js", "utf8");
  type L = Record<string, ((e: unknown) => void)[]>;
  const open = (o: { path?: string; search?: string; referrer?: string; host?: string }) => {
    const sent: { step: string; source?: object }[] = [], on: L = {}, timers: { fn: () => void; ms: number }[] = [];
    const host = o.host ?? "plotflight.com";
    const document = { referrer: o.referrer ?? "", visibilityState: "visible", addEventListener: (t: string, f: (e: unknown) => void) => { (on[t] ??= []).push(f); } };
    const location = { hostname: host, origin: `https://${host}`, pathname: o.path ?? "/", search: o.search ?? "" };
    const navigator = { sendBeacon: (u: string, b: string) => { expect(u).toBe("/api/plotflight/visit"); sent.push(JSON.parse(b)); return true; } };
    new Function("document", "location", "navigator", "setInterval", "clearInterval", js)(document, location, navigator, (fn: () => void, ms: number) => { timers.push({ fn, ms }); return 1; }, () => { timers.length = 0; });
    return { sent, document, fire: (t: string, target: object) => (on[t] ?? []).forEach((f) => f({ target })), tick: (n: number) => { for (let i = 0; i < n; i++) timers[0]?.fn(); } };
  };
  it("counts an arrival from outside with its labels, not a click within the site", () => {
    expect(open({ search: "?utm_source=google&utm_medium=cpc&gclid=X", referrer: "https://www.google.com/" }).sent).toEqual([{ step: "visit", source: { utm_source: "google", utm_medium: "cpc" } }]);
    expect(open({ path: "/examples", referrer: "https://plotflight.com/" }).sent).toEqual([]);
  });
  it("counts the order page, 10 visible seconds, one film start and one form start, each once", () => {
    const p = open({ path: "/order", referrer: "https://plotflight.com/" });
    expect(p.sent.map((x) => x.step)).toEqual(["order_open"]);
    const q = open({});
    q.document.visibilityState = "hidden"; q.tick(20); expect(q.sent).toHaveLength(1);
    q.document.visibilityState = "visible"; q.tick(20);
    for (let i = 0; i < 2; i++) { q.fire("play", { tagName: "VIDEO" }); q.fire("input", { form: { id: "order-form" } }); }
    expect(q.sent.map((x) => x.step)).toEqual(["visit", "stay_10s", "play", "form_start"]);
  });
  it("does nothing on the preview host", () => expect(open({ host: "ai-workflow-production-4c95.up.railway.app" }).sent).toEqual([]));
  it("is on every page, stores nothing, and the privacy page tells it", () => {
    expect(readFileSync("productions/plotflight_site/site/index.html", "utf8")).toContain('<script src="/js/count.js" defer></script>');
    expect(js).not.toMatch(/localStorage|sessionStorage|document\.cookie|userAgent/);
    const p = readFileSync("productions/plotflight_site/site/privacy/index.html", "utf8");
    expect(p).toMatch(/We count/); expect(p).toContain("sets no cookies"); expect(p).not.toContain("uses no analytics"); expect(p).not.toContain("no trackers");
  });
});

describe("the dashboard", () => {
  const s = { since: now.toISOString(), ads: { visit: 40, stay_10s: 10, play: 6, order_open: 2, form_start: 1 }, other: { visit: 3, stay_10s: 0, play: 0, order_open: 0, form_start: 0 }, byKeyword: [{ keyword: "land video", steps: { visit: 40, stay_10s: 10, play: 6, order_open: 2, form_start: 1 } }] };
  it("says it in plain Dutch, with the start of counting", () => {
    expect(visitLine(s, "ads")).toBe("Via advertenties: 40 keer geopend · 10 bleven 10 seconden (25%) · 6 startten een film (15%) · 2 openden het bestelformulier (5%) · 1 begon met invullen");
    expect(visitLine({ since: null }, "ads")).toMatch(/nog niets geteld/i);
    expect(visitRows(s)).toEqual([["land video", 40, 10, 6, 2, 1]]);
  });
});
