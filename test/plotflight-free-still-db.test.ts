// The short form for a free still (31 Dec, a buyer walk: the free still asked as much as a paid order, next to "You pay"),
// from the real form and script on /free-preview to the stored request, the message, the mail (stubbed) and the dashboard;
// and the phone versions of the films (the full ones are 24-28 MB).
import { closeSync, openSync, readFileSync, readSync, readdirSync, statSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { deliveryEmail, orderReceivedEmail, validateOrder } from "../src/lib/plotflight.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const alerts: string[] = [];
vi.mock("../src/lib/notify.js", async (real) => ({ ...(await real<object>()), urgent: async (t: string) => { alerts.push(t); } }));

const SITE = "productions/plotflight_site/site";
const page = (p: string) => readFileSync(`${SITE}/${p}/index.html`, "utf8").replace(/^\/+/, "");
const js = (f: string) => readFileSync(`${SITE}/js/${f}`, "utf8");
const EN = /<form id="still-form"[\s\S]*?<\/form>/.exec(page("free-preview"))![0];
const ask = { package: "preview", email: "jane@ranch.test", address: "APN 12-345", country: "United States", county: "Blanco County", state: "Texas" };

/** Runs still.js on a stand-in for the page's own form; gives what it sent and what it showed. */
async function fill(values: Record<string, string>, answer: object = { ok: true, id: "pf_x" }, status = 200, search = "", FORM = EN) {
  type El = Record<string, unknown> & { kids: El[]; textContent: string; hidden: boolean };
  const el = (): El => ({ kids: [], textContent: "", hidden: false, className: "", classList: { add: () => undefined, remove: () => undefined }, appendChild(this: El, k: El) { this.kids.push(k); }, scrollIntoView: () => undefined, focus: () => undefined, addEventListener: () => undefined } as unknown as El);
  const names = [...FORM.matchAll(/ name="(\w+)"/g)].map((m) => m[1]);
  const elements = Object.fromEntries(names.map((n) => [n, Object.assign(el(), { value: values[n] ?? (n === "country" ? "United States" : "") })]));
  const us = [el(), el()], box = Object.assign(el(), { hidden: true }), btn = el(), sent: Record<string, unknown>[] = [];
  let submit: (e: object) => void = () => undefined;
  const form = Object.assign(el(), { elements, querySelectorAll: (q: string) => (q === "[data-us]" ? us : []), getAttribute: (k: string) => new RegExp(`${k}="([^"]+)"`).exec(FORM)?.[1] ?? null, addEventListener: (_t: string, f: typeof submit) => { submit = f; } });
  const fetchStub = async (_u: string, o: { body: string }) => { sent.push(JSON.parse(o.body)); return { ok: status < 400, json: async () => answer }; };
  new Function("document", "location", "fetch", js("still.js"))({ getElementById: (id: string) => ({ "still-form": form, "still-status": box, "s-submit": btn } as Record<string, unknown>)[id], createElement: el }, { search }, fetchStub);
  submit({ preventDefault: () => undefined });
  await new Promise((r) => setTimeout(r, 5));
  return { sent, shown: box.kids.map((k) => k.textContent).join(" "), placeHidden: us.every((x) => x.hidden), formHidden: form.hidden };
}

const NL = /<form id="still-form"[\s\S]*?<\/form>/.exec(page("nl/gratis-beeld"))?.[0] ?? "";
describe("the same short form in Dutch on /nl/gratis-beeld (2 Jan: it asked a whole order form, with a name, a package and a tick)", () => {
  const vraag = { email: "an@veld.test", address: "Zwalm A 12", county: "Zwalm", country: "Belgium" };
  it("asks an email, the address, the municipality and the country, in Dutch, without a word of paying", () => {
    expect([...NL.matchAll(/ name="(\w+)"/g)].map((m) => m[1]).sort()).toEqual(["address", "country", "county", "email", "website"]);
    expect(NL).not.toMatch(/betaal|bestel|\$|checkbox/i); expect(NL).toMatch(/href="\/nl\/privacy"/);
    expect(page("nl/gratis-beeld")).not.toContain("/nl/bestellen?package=preview"); expect(page("nl/gratis-beeld")).toContain("/js/still.js");
  });
  it("sends what the server accepts and answers in Dutch", async () => {
    const r = await fill(vraag, undefined, 200, "?utm_source=google", NL);
    expect(r.sent).toEqual([{ package: "preview", site: "nl", ...vraag, source: { utm_source: "google" } }]);
    expect(validateOrder(r.sent[0])).toEqual({ ok: true, order: expect.objectContaining({ name: "", package: "preview", lang: "nl", county: "Zwalm", country: "Belgium" }) });
    expect(r.shown).toMatch(/Aanvraag ontvangen · pf_x/); expect(r.shown).not.toMatch(/\b(We send|Request|clip)\b/);
    for (const k of ["email", "address", "county"]) { const e = await fill({ ...vraag, [k]: "" }, undefined, 200, "", NL); expect(e.sent, k).toEqual([]); expect(e.shown).toMatch(/Bijna klaar/); }
    expect(validateOrder({ ...(r.sent[0] as object), county: "" })).toMatchObject({ ok: false, error: expect.stringMatching(/gemeente/) });
    expect((await fill(vraag, { ok: false }, 500, "", NL)).shown).toMatch(/Uw aanvraag is niet verstuurd/);
  });
  it("greets without a name in Dutch", () => {
    const o = { ...(validateOrder({ ...vraag, package: "preview", site: "nl" }) as { order: import("../src/lib/plotflight.js").PlotOrder }).order, id: "pf_1" };
    for (const m of [orderReceivedEmail(o), deliveryEmail(o, [{ label: "Filmpje", url: "https://plotflight.com/x.mp4" }])]) { expect(m.text).toMatch(/^Dag,/); expect(m.text).not.toMatch(/undefined|Beste ,/); }
  });
});

describe("the short form on /free-preview", () => {
  const FORM = EN;
  it("asks an email, the address and the place, and says nothing about paying", () => {
    expect([...FORM.matchAll(/ name="(\w+)"/g)].map((m) => m[1]).sort()).toEqual(["address", "country", "county", "email", "state", "website"]);
    expect(FORM).not.toMatch(/\bpay|payment|\border\b|\$|checkbox/i);
    expect(page("free-preview")).not.toMatch(/You pay\b/);
    expect(FORM).toMatch(/href="\/privacy"/);
    const max = (n: string) => Number(new RegExp(`name="${n}"[^>]*maxlength="(\\d+)"`).exec(FORM)![1]);
    expect(max("email")).toBeLessThanOrEqual(200); expect(max("address")).toBeLessThanOrEqual(500); expect(max("county") + 2 + "North Carolina".length).toBeLessThanOrEqual(120);
    for (const c of [...FORM.matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1])) expect(c).not.toMatch(/\(/);
    expect(FORM.match(/<option>/g)).toHaveLength(50 + 8);
  });
  it("sends exactly what the server accepts, with the ad's label; outside the US no county or state", async () => {
    const r = await fill(ask, undefined, 200, "?utm_source=google&utm_medium=cpc&gclid=SECRET");
    expect(r.sent).toEqual([{ ...ask, source: { utm_source: "google", utm_medium: "cpc" } }]);
    expect(validateOrder(r.sent[0])).toEqual({ ok: true, order: { name: "", email: ask.email, role: "other", country: "United States", address: ask.address, package: "preview", county: "Blanco County, Texas", source: { utm_source: "google", utm_medium: "cpc" } } });
    expect(r.formHidden).toBe(true); expect(r.shown).toMatch(/Request received · pf_x/); expect(r.shown).not.toMatch(/\bpay/i);
    const be = await fill({ email: "a@b.test", address: "Zwalm A 12", country: "Belgium" });
    expect(be.placeHidden).toBe(true); expect(be.sent).toEqual([{ package: "preview", email: "a@b.test", address: "Zwalm A 12", country: "Belgium", source: {} }]);
    expect(validateOrder(be.sent[0]).ok).toBe(true);
  });
  it("holds back an empty form and shows the server's own answer", async () => {
    for (const k of ["email", "address", "county", "state"]) expect((await fill({ ...ask, [k]: "" })).sent, k).toEqual([]);
    const full = await fill(ask, { ok: false, error: "Today's free previews are taken." }, 429);
    expect(full.shown).toMatch(/Today's free previews are taken/); expect(full.formHidden).toBe(false);
  });
  it("older links to the order form with the free still go to the short form, with their labels", () => {
    const go = (search: string, path = "/order", lang: string | null = null) => {
      const to: string[] = [];
      const node = { getAttribute: (k: string) => (k === "data-lang" ? lang : null) };
      try { new Function("document", "location", js("order.js"))({ getElementById: () => node }, { search, pathname: path, replace: (u: string) => { to.push(u); } }); } catch { /* the rest of the page is not here */ }
      return to;
    };
    expect(go("?package=preview")).toEqual(["/free-preview#ask"]);
    expect(go("?utm_source=google&package=preview", "/plotflight/order")).toEqual(["/plotflight/free-preview?utm_source=google#ask"]);
    expect(go("?package=land")).toEqual([]); expect(go("?utm_source=google&package=preview", "/nl/bestellen", "nl")).toEqual(["/nl/gratis-beeld?utm_source=google#ask"]);
  });
  it("the counter counts a start of this form too", () => { expect(js("count.js")).toContain("/^(order|still)-form$/"); });
});

describe("the server's rules for it", () => {
  it("needs the county and state in the US, refuses North Carolina, and drops a bot", () => {
    expect(validateOrder({ ...ask, state: "" })).toMatchObject({ ok: false, error: expect.stringMatching(/county/) });
    expect(validateOrder({ ...ask, county: "" }).ok).toBe(false);
    expect(validateOrder({ ...ask, county: "Wake County", state: "North Carolina" })).toMatchObject({ ok: false, error: expect.stringMatching(/North Carolina/) });
    expect(validateOrder({ ...ask, website: "x" })).toMatchObject({ spam: true });
    expect(validateOrder({ ...ask, email: "nope" }).ok).toBe(false);
  });
  it("a paid order, Dutch or not, still needs a name and the tick", () => {
    const land = { ...ask, package: "land", name: "Jane", consent: true };
    expect(validateOrder(land).ok).toBe(true);
    expect(validateOrder({ ...land, name: "" }).ok).toBe(false); expect(validateOrder({ ...land, consent: false }).ok).toBe(false);
    expect(validateOrder({ ...land, site: "nl", name: "" }).ok).toBe(false); expect(validateOrder({ ...land, site: "nl", consent: false }).ok).toBe(false);
  });
  it("greets without a name", () => {
    const v = validateOrder(ask), o = { ...(v as { order: import("../src/lib/plotflight.js").PlotOrder }).order, id: "pf_1" };
    for (const m of [orderReceivedEmail(o), deliveryEmail(o, [{ label: "Still", url: "https://plotflight.com/x.jpg" }])]) { expect(m.text).toMatch(/^Hi there,/); expect(m.text).not.toMatch(/undefined/); }
    expect(orderReceivedEmail(o).text).toContain("APN 12-345, Blanco County, Texas (United States)");
  });
});

describe.skipIf(!url)("a free still request (DB)", () => {
  let base = "", close = () => undefined as void;
  const mails: { to: string[]; subject: string; text: string }[] = [], realFetch = globalThis.fetch;
  const post = async (b: object) => { const r = await realFetch(`${base}/api/plotflight/orders`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }); return { status: r.status, j: await r.json() as { ok: boolean; id?: string; error?: string } }; };
  beforeAll(async () => {
    vi.stubEnv("PLOTFLIGHT_RESEND_KEY", "k");
    vi.stubGlobal("fetch", async (u: string, o: { body: string }) => { expect(String(u)).toContain("api.resend.com"); mails.push(JSON.parse(o.body)); return new Response(JSON.stringify({ id: "m1" }), { status: 200, headers: { "content-type": "application/json" } }); });
    const { config } = await import("../src/config.js");
    Object.assign(config, { dryRun: false });
    const express = (await import("express")).default, { plotflightRoutes } = await import("../src/plotflightHost.js");
    const app = express(); plotflightRoutes(app, (_q, _s, next) => next());
    const s = app.listen(0); base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`; close = () => { s.close(); };
  });
  beforeEach(async () => { mails.length = alerts.length = 0; const { setSetting } = await import("../src/db.js"), { ORDERS_KEY } = await import("../src/plotflightHost.js"); await setSetting(ORDERS_KEY, []); });
  afterAll(async () => { close(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); const { setSetting, db } = await import("../src/db.js"), { ORDERS_KEY } = await import("../src/plotflightHost.js"); await setSetting(ORDERS_KEY, []); await db.$disconnect(); });

  it("is stored, told to us once and confirmed by mail, without a word of payment due", async () => {
    const { plotflightOrders } = await import("../src/plotflightHost.js");
    const r = await post((await fill(ask)).sent[0]);
    expect(r).toMatchObject({ status: 200, j: { ok: true } });
    expect(await plotflightOrders()).toEqual([expect.objectContaining({ id: r.j.id, name: "", email: ask.email, package: "preview", status: "new", county: "Blanco County, Texas" })]);
    expect(alerts).toHaveLength(1); expect(alerts[0]).toMatch(/gratis voorproefje gevraagd.*Blanco County, Texas/); expect(alerts[0]).not.toContain(ask.email);
    expect(mails).toHaveLength(1); expect([mails[0].to].flat()).toEqual([ask.email]); expect(mails[0].text).toMatch(/^Hi there,/); expect(mails[0].text).toMatch(/nothing to pay/);
  });
  it("keeps the daily limit", async () => {
    const { ORDERS_KEY, PREVIEWS_PER_DAY } = await import("../src/plotflightHost.js"), { setSetting } = await import("../src/db.js");
    await setSetting(ORDERS_KEY, Array.from({ length: PREVIEWS_PER_DAY }, (_, i) => ({ id: `pf_${i}`, at: new Date().toISOString(), email: `a${i}@b.test`, package: "preview", status: "new" })));
    expect((await post(ask)).status).toBe(429); expect(mails).toHaveLength(0);
  });
});

describe("the films on a phone", () => {
  const CLIPS = ["free-preview.mp4", "gratis-beeld.mp4"], films = readdirSync(`${SITE}/film`).filter((f) => !CLIPS.includes(f));
  it("the two example previews play by themselves: 6 silent seconds, light, and no film start is counted for them", () => {
    for (const f of CLIPS) { const p = `${SITE}/film/${f}`, all = readFileSync(p), mvhd = all.indexOf("mvhd"); expect(all.length, f).toBeLessThanOrEqual(1_500_000); expect(all.readUInt32BE(mvhd + 20) / all.readUInt32BE(mvhd + 16), f).toBeCloseTo(6, 1); expect(all.indexOf("mp4a"), f).toBe(-1); }
    expect(readFileSync(`${SITE}/js/count.js`, "utf8")).toContain("!e.target.autoplay");
  });
  it("are at most 6 MB each, 720 wide, and start before they are fully loaded", () => {
    expect(films.length).toBeGreaterThanOrEqual(3);
    for (const f of films) {
      const p = `${SITE}/film/${f}`, head = Buffer.alloc(200_000), fd = openSync(p, "r");
      expect(statSync(p).size, f).toBeLessThanOrEqual(6_000_000);
      readSync(fd, head, 0, head.length, 0); closeSync(fd);
      const moov = head.indexOf("moov"), mdat = head.indexOf("mdat"), avc = head.indexOf("avc1", head.indexOf("stsd"));
      expect(moov, f).toBeGreaterThan(0); if (mdat > 0) expect(moov, f).toBeLessThan(mdat);
      expect(head.readUInt16BE(avc + 28), f).toBe(720);
      const mvhd = head.indexOf("mvhd"), seconds = head.readUInt32BE(mvhd + 20) / head.readUInt32BE(mvhd + 16);
      expect(Math.round(seconds), `${f}: the whole film, not a piece of it`).toBe(f.startsWith("house") ? 89 : 46);
    }
  });
  it("are offered first and to narrow screens only, with the full film behind them, on the home page", () => {
    const used = new Set<string>();
    for (const p of ["", "vacant-land-marketing-video", "examples", "real-estate-flyover-video"]) {
      const first = /<video\b[\s\S]*?<\/video>/.exec(page(p))![0];
      const m = /<source src="\/film\/([\w-]+\.mp4)" type="video\/mp4" media="\(max-width: 700px\)"><source src="https:\/\/[^"]+\.mp4" type="video\/mp4"><\/video>/.exec(first);
      expect(m, p).not.toBeNull();
    }
    for (const v of page("").match(/<video\b[\s\S]*?<\/video>/g)!) { const m = /src="\/film\/([\w-]+\.mp4)"/.exec(v); expect(m).not.toBeNull(); used.add(m![1]); }
    expect([...used].sort()).toEqual([...films].sort());
  });
});

describe("the 24 hours on the site", () => {
  it("are said from payment wherever a video is promised", () => {
    const all = (readdirSync(SITE, { recursive: true }) as string[]).filter((f) => f.endsWith("index.html") && !f.startsWith("nl") && !f.startsWith("free-preview")).map((f) => f.replace(/\/?index\.html$/, ""));
    for (const p of all) {
      const text = page(p).replace(/&nbsp;/g, " ");
      for (const m of text.matchAll(/.{0,160}\b24 hours\b.{0,140}/g)) expect(m[0], p).toMatch(/payment|paid|still|sending|sends?|house film/i);
    }
    expect(page("").replace(/&nbsp;/g, " ")).toContain("In your inbox within 24 hours of payment.");
  });
});
