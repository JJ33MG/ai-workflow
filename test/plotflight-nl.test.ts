// The Dutch path of PlotFlight (29 Dec: the site must also SELL in Flanders and the Netherlands): pages under /nl and
// an order that stays Dutch from the form to the delivery mail. Jarne, 29 Dec: "ik gebruik gewoon dezelfde prijzen" as in
// Stripe, so the dollar prices and the payment links are the same ones as on the English site. Reads the BUILT site.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import express from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ s: {} as Record<string, unknown>, urgent: [] as string[] }));
vi.mock("../src/db.js", () => ({
  db: {},
  getSetting: async (k: string) => store.s[k] ?? null,
  setSetting: async (k: string, v: unknown) => { store.s[k] = v; },
  updateSetting: async (k: string, f: (cur: unknown) => unknown) => (store.s[k] = f(store.s[k] ?? null)),
}));
vi.mock("../src/lib/notify.js", () => ({ urgent: async (t: string) => { store.urgent.push(t); } }));
vi.mock("../src/lib/logger.js", () => ({ agentLogger: () => ({ info: async () => undefined, warn: async () => undefined, error: async () => undefined }) }));

import * as pf from "../src/lib/plotflight.js";
import { ORDERS_KEY, PREVIEWS_PER_DAY, SETTINGS_KEY, type StoredOrder, plotflightRoutes, previewHtml } from "../src/plotflightHost.js";

const SITE = "productions/plotflight_site/site";
const NL = ["/nl", "/nl/bouwgrond-video", "/nl/landbouwgrond-video", "/nl/gids/bouwgrond-verkopen", "/nl/gids/landbouwgrond-verkopen", "/nl/bestellen", "/nl/gratis-beeld", "/nl/voorwaarden", "/nl/privacy"];
const read = (p: string) => readFileSync(`${SITE}${p === "/" ? "" : p}/index.html`, "utf8");
const textOf = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const cfg = (await import(/* @vite-ignore */ pathToFileURL(resolve("productions/plotflight_site/build/config.mjs")).href)) as {
  PRICING: { private: { id: string; price: number }[]; kit: { price: number; for: string[] }; plan: { id: string; price: number }; bundles: { id: string; price: number }[]; preview: { perDay: number } };
};
const body = { site: "nl", name: "Jan Peeters", email: "jan@voorbeeld.be", role: "agent", country: "Belgium", address: "Perceel 59B, Zwalm", package: "land", consent: true };
const order = (over: Record<string, unknown> = {}) => { const v = pf.validateOrder({ ...body, ...over }); if (!v.ok) throw new Error(v.error); return { ...v.order, id: "pf_nl1" }; };
const ENGLISH = /\b(the|your|you|with|within|hours|order here|payment|thanks|questions|reply|we fix)\b/i;
const usd = { home: "h", home_kit: "hk", land: "l", land_kit: "lk", bundle10: "b10", bundle25: "b25", plan5: "p5" };
const USD_LINKS = Object.fromEntries(Object.entries(usd).map(([k, v]) => [k, `https://buy.stripe.com/usd_${v}`]));

describe("the order pages show what you get (31 Dec)", () => {
  it.each([["order", "/examples#blanco", "/sample-fact-sheet.pdf", "/free-preview"], ["nl/bestellen", "/nl#zwalm", "/sample-sheet-zwalm-nl.pdf", "/nl/gratis-beeld"]])("%s: film, fact sheet and free still above the form", (page, film, sheet, free) => {
    const root = resolve("productions/plotflight_site/site"), html = readFileSync(resolve(root, page, "index.html"), "utf8");
    const block = html.slice(html.indexOf('class="osample"'), html.indexOf('id="order-form"'));
    for (const u of [film, sheet, free]) expect(block).toContain(`href="${u}"`);
    for (const m of block.matchAll(/src="([^"]+)"/g)) expect(existsSync(resolve(root, m[1].slice(1))), m[1]).toBe(true);
    expect(existsSync(resolve(root, sheet.slice(1)))).toBe(true);
    const [p, id] = film.split("#");
    expect(readFileSync(resolve(root, p.slice(1), "index.html"), "utf8")).toContain(`id="${id}"`);
  });
});

describe("the first screen asks for nothing that costs money (1 Jan: 32 visits, 0 requests)", () => {
  it.each([["", "/free-preview#ask", "/order?package=land"], ["nl", "/nl/gratis-beeld", "/nl/bestellen"]])("home /%s: the free still is the main button, ordering the second", (page, free, order) => {
    const html = readFileSync(resolve("productions/plotflight_site/site", page, "index.html"), "utf8");
    const btns = html.slice(html.indexOf('class="btns"'), html.indexOf("</div>", html.indexOf('class="btns"')));
    const links = [...btns.matchAll(/<a class="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]);
    expect(links[0][0]).toBe("btn"); expect(links[0][1]).toContain(free);
    expect(links[1][0]).toBe("btn ghost"); expect(links[1][1]).toContain(order);
  });
});

describe("a Dutch order: the language on the order, Dutch messages", () => {
  it("stores nl only for an order from the Dutch form; an English order is stored exactly as before", () => {
    expect(order()).toMatchObject({ lang: "nl", country: "Belgium", package: "land" });
    const en = pf.validateOrder({ ...body, site: undefined, lang: "nl-BE" });          // the browser's language never switches an English order
    expect(en.ok && Object.keys(en.order).sort()).toEqual(["address", "country", "email", "name", "package", "role"]);
    const odd = pf.validateOrder({ ...body, site: "fr" });
    expect(odd.ok && "lang" in odd.order).toBe(false);
  });
  it("says in Dutch what is missing, one message per field, and in English for the English form", () => {
    for (const bad of [{ name: "" }, { email: "x" }, { address: "" }, { country: "" }, { package: "goud" }, { consent: false }]) {
      const nl = pf.validateOrder({ ...body, ...bad }), en = pf.validateOrder({ ...body, site: undefined, ...bad });
      expect(nl.ok || nl.error).toMatch(/^(Vul|Kies|Vink) /); expect(en.ok || en.error).toMatch(/^Please /);
    }
  });
  it("costs the same dollars as the English order, said in Dutch", () => {
    const P = cfg.PRICING, name = (id: string) => ({ agency10: "bundle10", agency25: "bundle25" } as Record<string, string>)[id] ?? id;
    for (const p of [...P.private, P.plan, ...P.bundles]) expect(pf.BASE_PRICE[name(p.id)], p.id).toBe(p.price);
    expect(pf.priceOf(order())).toBe("$99"); expect(pf.priceOf(order({ kit: true }))).toBe("$128");
    expect(pf.priceOf(order({ package: "plan5" }))).toBe("$149 per maand"); expect(pf.priceOf(order({ package: "preview" }))).toBe("gratis");
    expect(pf.priceOf(order({ package: "custom" }))).toBe("op maat");
  });
  it("gets exactly the payment link of the English order for the same package and kit, or none when there is none", () => {
    for (const p of ["home", "land", "agency10", "agency25", "plan5", "preview", "custom"]) for (const kit of [false, true]) {
      const nl = order({ package: p, kit }), en = { ...order({ package: p, kit, site: undefined }) };
      expect(en.lang).toBeUndefined();
      const link = pf.payLinkFor(USD_LINKS, nl);
      expect(link, `${p} ${kit}`).toBe(pf.payLinkFor(USD_LINKS, en));
      if (!["preview", "custom"].includes(p)) expect(link).toMatch(/^https:\/\/buy\.stripe\.com\/usd_\w+\?client_reference_id=pf_nl1/);
      expect(pf.payLinkFor({}, nl)).toBeNull();
    }
    expect(pf.payLinkFor(USD_LINKS, order({ kit: true }))).toContain("usd_lk?");
  });
});

describe("the Dutch mails", () => {
  const mails = (o: ReturnType<typeof order>) => [pf.orderReceivedEmail(o), pf.confirmEmail(o, "https://buy.stripe.com/usd_lk", pf.priceOf(o)), pf.deliveryEmail(o, [{ label: "Video 16:9", url: "https://x.be/a.mp4" }])];
  it("are Dutch from subject to signature, without a euro amount, for every package", () => {
    for (const p of ["land", "home", "agency10", "agency25", "plan5", "preview", "custom"]) for (const kit of [false, true]) for (const m of mails(order({ package: p, kit }))) {
      const own = `${m.subject}\n${m.text}`;
      expect(own, p).not.toMatch(ENGLISH); expect(own, p).not.toContain("€"); expect(m.html).toContain("hello@plotflight.com");
      expect(own).toMatch(/Beste Jan Peeters/);
    }
  });
  it("carry the promises: pay after the check, 24 hours from payment, English texts said before paying only where the film is English, a redo or money back", () => {
    const [got, pay, done] = mails(order({ kit: true }));
    expect(got.text).toMatch(/u betaalt pas/i); expect(got.text).toMatch(/binnen 24 uur na uw betaling/i); expect(got.text).toContain("België"); expect(got.text).toContain("pf_nl1");
    expect(pay.text).toContain("$128"); expect(pay.text).toMatch(/Amerikaanse dollar; uw bank rekent het bedrag om naar euro/); expect(pay.text).toContain("https://buy.stripe.com/usd_lk"); for (const c of ["Belgium", "Netherlands"]) for (const m of mails(order({ country: c }))) expect(m.text).not.toMatch(/Engels/);
    for (const m of mails(order({ country: "Other (tell us in the notes)" })).slice(0, 2)) expect(m.text).toMatch(/ander land is de tekst in de film en op de fiche in het Engels/);
    expect(done.text).toContain("https://x.be/a.mp4"); expect(done.text).toMatch(/geen opmeting/); expect(done.text).toMatch(/geld terug/); expect(done.text).toMatch(/informatieplicht/);
    const nlDone = pf.deliveryEmail(order({ country: "Netherlands" }), [{ label: "V", url: "https://x.be/a.mp4" }]);
    expect(nlDone.text).not.toMatch(/informatieplicht/);                                 // a Flemish duty, not a Dutch one
  });
  it("the free still: no payment asked, the way to the Dutch order form", () => {
    const [got, , done] = mails(order({ package: "preview" }));
    expect(got.text).toMatch(/gratis/); expect(got.text).not.toMatch(/betaallink/);
    expect(done.text).toContain("https://plotflight.com/nl/bestellen?package=land");
    expect(done.text).not.toMatch(/geld terug/);
  });
  it("escapes what the customer typed", () => {
    expect(pf.deliveryEmail(order({ name: "<b>x</b>", address: "<img src=x>" }), [{ label: "V", url: "https://x.be/a" }]).html).not.toMatch(/<img|<b>x/);
  });
});

describe("the order route for a Dutch order", () => {
  let srv: ReturnType<ReturnType<typeof express>["listen"]>, base = "";
  beforeAll(() => { const app = express(); app.set("trust proxy", true); plotflightRoutes(app, (_q, _r, n) => n()); srv = app.listen(0); base = `http://127.0.0.1:${(srv.address() as { port: number }).port}`; });
  afterAll(() => { srv.close(); });
  beforeEach(() => { store.s = {}; store.urgent = []; });
  let ip = 0;
  const post = async (p: string, b: unknown) => { const r = await fetch(base + p, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${++ip}` }, body: JSON.stringify(b) }); return { status: r.status, j: (await r.json()) as Record<string, string> }; };

  it("stores the language and tells Jarne that the mails go out in Dutch; the English message is as before", async () => {
    expect((await post("/api/plotflight/orders", body)).status).toBe(200);
    expect((store.s[ORDERS_KEY] as StoredOrder[])[0]).toMatchObject({ lang: "nl", status: "new" });
    expect(store.urgent[0]).toMatch(/mailt de klant in het Nederlands\.$/);
    await post("/api/plotflight/orders", { ...body, site: undefined });
    expect((store.s[ORDERS_KEY] as StoredOrder[])[1]).not.toHaveProperty("lang");
    expect(store.urgent[1]).toMatch(/mailt de klant\.$/);
  });
  it("the confirm step sends the Dutch mail with the package's own link", async () => {
    store.s[SETTINGS_KEY] = { payLinks: USD_LINKS };
    store.s[ORDERS_KEY] = [{ ...order({ kit: true }), at: "2026-12-29T10:00:00Z", status: "new" }];
    const r = await post("/api/plotflight/orders/pf_nl1/confirm", {});             // no mail key here: nothing is sent
    expect(r.j).toMatchObject({ sent: false, payUrl: pf.payLinkFor(USD_LINKS, order({ kit: true })) });
  });
  it("refusals are Dutch: a missing field, a full day of free stills, too many orders", async () => {
    expect((await post("/api/plotflight/orders", { ...body, address: "" })).j.error).toMatch(/^Vul /);
    const day = new Date().toISOString();
    store.s[ORDERS_KEY] = Array.from({ length: PREVIEWS_PER_DAY }, (_, i) => ({ ...order({ package: "preview" }), id: `pf_${i}`, at: day, status: "new" }));
    const full = await post("/api/plotflight/orders", { ...body, package: "preview" });
    expect(full.status).toBe(429); expect(full.j.error).toMatch(/gratis filmpjes/);
    expect((await post("/api/plotflight/orders", { ...body, site: undefined, package: "preview" })).j.error).toMatch(/^Today's free previews are taken/);
  });
});

describe("the Dutch pages", () => {
  const pages = Object.fromEntries(NL.filter((p) => existsSync(`${SITE}${p}/index.html`)).map((p) => [p, read(p)]));
  it("exist, say they are Dutch, and are in the sitemap", () => {
    expect(Object.keys(pages)).toEqual(NL);
    const sm = readFileSync(`${SITE}/sitemap.xml`, "utf8");
    for (const [p, h] of Object.entries(pages)) { expect(h, p).toContain('<html lang="nl">'); expect(h, p).toContain(`<link rel="canonical" href="https://plotflight.com${p}">`); expect(sm).toContain(`<loc>https://plotflight.com${p}</loc>`); expect(h, p).toContain('<meta property="og:locale" content="nl_BE">'); }
    for (const p of ["/", "/order", "/pricing"]) expect(read(p), p).toContain('<html lang="en">');
  });
  it("hreflang is there both ways for every page that exists in both languages, and nowhere else", () => {
    const pairs = [["/", "/nl"], ["/order", "/nl/bestellen"], ["/free-preview", "/nl/gratis-beeld"], ["/terms", "/nl/voorwaarden"], ["/privacy", "/nl/privacy"]];
    const alts = (h: string) => Object.fromEntries([...h.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="https:\/\/plotflight\.com([^"]*)">/g)].map((m) => [m[1], m[2]]));
    for (const [en, nl] of pairs) for (const p of [en, nl]) expect(alts(read(p)), p).toEqual({ en, nl, "x-default": en });
    for (const p of ["/nl/bouwgrond-video", "/nl/landbouwgrond-video", "/nl/gids/bouwgrond-verkopen", "/nl/gids/landbouwgrond-verkopen", "/land-video/europe", "/land-video/belgium", "/land-video/netherlands", "/guides", "/pricing", "/vacant-land-marketing-video"]) expect(alts(read(p)), p).toEqual({});
  });
  it("one small link in the header leads to the other language", () => {
    const head = (h: string) => h.slice(h.indexOf("<header"), h.indexOf("</header>"));
    expect(head(read("/"))).toContain('<a class="lang" href="/nl" hreflang="nl" lang="nl" aria-label="Nederlands">NL</a>');
    for (const h of Object.values(pages)) expect(head(h)).toContain('<a class="lang" href="/" hreflang="en" lang="en" aria-label="English">EN</a>');
  });
  it("header, menu and footer are the same on every Dutch page and stay in Dutch", () => {
    const part = (h: string, t: string) => h.slice(h.indexOf(`<${t}`), h.indexOf(`</${t}>`)).replace(/ aria-current="page"/g, "");
    for (const h of Object.values(pages)) for (const t of ["header", "footer"]) expect(part(h, t)).toBe(part(pages["/nl"], t));
    for (const t of ["header", "footer"]) for (const m of part(pages["/nl"], t).matchAll(/href="(\/[^"]*)"/g)) expect(m[1] === "/" || m[1].startsWith("/nl") || (t === "footer" && m[1] === "/examples"), m[1]).toBe(true);
    expect(textOf(part(pages["/nl"], "header") + part(pages["/nl"], "footer"))).not.toMatch(ENGLISH);
  });
  it("is Dutch throughout, in hectares: no English sentence, euro amount or acre", () => {
    for (const [p, h] of Object.entries(pages)) {
      // The house film's credits are the English ones on the film itself, marked as such.
      const main = textOf(h.slice(h.indexOf("<main"), h.indexOf("</main>")).replace(/<span lang="en">[\s\S]*?<\/span>/g, " "));
      expect(main, p).not.toMatch(/\b(the|your|within|hours|with|acres?|feet|ft)\b/i); expect(h, p).not.toMatch(/€\s?\d/);
      expect(h, p).not.toMatch(/\$\{|undefined|NaN|\[object /); expect(main, p).not.toMatch(/—|gegarandeerd|garantie|\breviews?\b|klanten zeggen/i);
      for (const v of h.matchAll(/\b(?:aria-label|alt|placeholder)="([^"]+)"/g)) if (v[1] !== "English") expect(v[1], p).not.toMatch(ENGLISH);
    }
  });
  it("every amount on a page is one of the server's dollar prices, and says once per price list that it is in dollars", () => {
    const E = pf.BASE_PRICE, per = (n: number, c: number) => (Number.isInteger(n / c) ? String(n / c) : (n / c).toFixed(2).replace(".", ","));
    const known = new Set([...Object.values(E).map(String), String(pf.KIT_PRICE), per(E.bundle10!, 10), per(E.bundle25!, 25)]);
    let n = 0;
    expect(textOf(pages["/nl"])).toContain("Uw grond of woning van boven. Per mail, 24 uur na betaling.");
    for (const [p, h] of Object.entries(pages)) {
      expect(textOf(h), p).not.toMatch(/nbsp|undefined|NaN|\$\{/);
      const amounts = [...h.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/\$\s?(\d+(?:[.,]\d+)?)/g)];
      for (const m of amounts) { n++; expect(known.has(m[1]), `${p}: $${m[1]}`).toBe(true); }
      if (amounts.length) expect(textOf(h), p).toMatch(/in Amerikaanse dollar/);
      for (const m of h.matchAll(/"priceCurrency":"([^"]+)"/g)) expect(m[1], p).toBe("USD");
    }
    expect(n).toBeGreaterThan(15);
    for (const p of [E.land, E.home, E.plan5, E.bundle10, E.bundle25]) expect(pages["/nl"]).toContain(`<b>$${p}`);
    for (const p of ["/nl", "/nl/bestellen"]) expect(textOf(pages[p]), p).toMatch(/uw bank rekent het bedrag om naar euro/);
  });
  it("the form and the server agree: every option, the kit, the limits; prices from the same list", () => {
    const f = pages["/nl/bestellen"];
    const opts = (id: string) => [...(new RegExp(`<select[^>]*id="${id}"[\\s\\S]*?</select>`).exec(f)?.[0] ?? "").matchAll(/<option value="([^"]+)"(?: data-price="([^"]*)")?/g)].map((m) => [m[1], m[2]]);
    expect(f).toMatch(/<form id="order-form"[^>]*data-lang="nl"/); expect(f).toContain('data-symbol="$"');
    expect(opts("f-package").length).toBe(8); expect(opts("f-role").length).toBeGreaterThanOrEqual(5); expect(opts("f-country").map((o) => o[0]).slice(0, 2)).toEqual(["Belgium", "Netherlands"]);
    for (const [p, price] of opts("f-package")) {
      const o = order({ package: p, ...(p === "home_inside" ? { address: "Dorpsstraat 1, Zwalm", photoRights: true } : {}) });
      if (price) expect(pf.priceOf(o), p).toBe(Number(price) ? `$${price}${p === "plan5" ? " per maand" : ""}` : "gratis");
    }
    for (const [r] of opts("f-role")) expect(order({ role: r }).role === "other", r).toBe(r === "other");
    for (const [c] of opts("f-country")) expect(order({ country: c }).country).toBe(c);
    expect(f).toContain(`data-price="${pf.KIT_PRICE}" data-for="${cfg.PRICING.kit.for.join(" ")}"`);
    const max = (n: string) => Number(new RegExp(`name="${n}"[^>]*maxlength="(\\d+)"`).exec(f)?.[1] ?? NaN);
    expect(max("name")).toBeLessThanOrEqual(120); expect(max("address")).toBeLessThanOrEqual(500); expect(max("county")).toBeLessThanOrEqual(120); expect(max("notes")).toBeLessThanOrEqual(2000);
    expect(cfg.PRICING.preview.perDay).toBe(PREVIEWS_PER_DAY); expect(pages["/nl/gratis-beeld"]).toContain(`${PREVIEWS_PER_DAY} gratis filmpjes per dag`);
  });
  it("every link, anchor, picture and package leads somewhere, also in the preview under /plotflight/", () => {
    for (const [p, h] of Object.entries(pages)) {
      for (const m of h.matchAll(/<a\b[^>]*\bhref="(\/[^"]*|#[^"]*)"/g)) {
        const [path, hash] = m[1].split("?")[0].split("#"), target = path ? read0(path) : h;
        expect(target, `${p} -> ${m[1]}`).not.toBeNull();
        if (hash) expect(target, `${p} -> ${m[1]}`).toContain(`id="${hash}"`);
        const pkg = /[?&]package=(\w+)/.exec(m[1])?.[1];
        if (pkg) { expect(path, m[1]).toBe("/nl/bestellen"); expect(pages["/nl/bestellen"]).toContain(`<option value="${pkg}"`); }
      }
      for (const m of h.matchAll(/(?:src|poster)="(\/[^"]+)"/g)) expect(existsSync(SITE + m[1]), `${p}: ${m[1]}`).toBe(true);
      expect(previewHtml(h)).not.toMatch(/(?:href|src|poster)="\/(?!plotflight\/|files\/|api\/)/);
    }
  });
  const read0 = (path: string) => { const f = /\.[a-z0-9]{2,5}$/.test(path) ? SITE + path : `${SITE}${path === "/" ? "" : path}/index.html`; return existsSync(f) ? (/\.html$/.test(f) ? readFileSync(f, "utf8") : "") : null; };
  it("shows our own Flemish and Dutch examples first, and says there is no building plot among them", () => {
    const films = [...pages["/nl"].matchAll(/<video data-ex="([a-z]+)"/g)].map((m) => m[1]);
    expect(new Set(films)).toEqual(new Set(["zwalm", "tieltwinge", "beemster"]));
    expect(pages["/nl"]).toContain('<div class="hero">'); expect(/data-ex="([a-z]+)"/.exec(pages["/nl"])![1]).toBe("zwalm");
    expect(textOf(pages["/nl/bouwgrond-video"])).toMatch(/nog geen eigen voorbeeld van een bouwgrond/);
    for (const m of textOf(pages["/nl"]).matchAll(/(\d[\d.,]*) (ha|m²)/g)) expect(["2,73 ha", "4,25 ha", "1.186 m²", "27.342 m²", "42.460 m²", "143 m²"], m[0]).toContain(m[0]);
  });
  it("plays the Dutch films and opens the Dutch sheets, and the English pages keep the English ones", async () => {
    const { EXAMPLES, EXAMPLES_NL } = (await import(/* @vite-ignore */ pathToFileURL(resolve("productions/plotflight_site/build/config.mjs")).href)) as unknown as { EXAMPLES: { slug: string; wide: string; tall: string; sheet: string | null; facts: string[][] }[]; EXAMPLES_NL: Record<string, { wide: string; tall: string; sheet: string | null }> };
    const files = (list: { wide: string; tall: string; sheet: string | null }[]) => list.flatMap((e) => [e.wide, e.tall, e.sheet]).filter((x): x is string => !!x);
    const english = files(EXAMPLES), dutch = files(Object.values(EXAMPLES_NL)), all = Object.values(pages).join("\n");
    expect(new Set([...english, ...dutch]).size).toBe(english.length + dutch.length);
    for (const u of dutch) { expect(all, u).toContain(u); if (u.endsWith(".pdf")) expect(existsSync(SITE + u), u).toBe(true); }
    for (const u of english) expect(all, u).not.toContain(u);
    for (const p of ["/", "/examples"]) { const h = read0(p)!; for (const u of dutch) expect(h, `${p} ${u}`).not.toContain(u); expect(h).not.toContain("-poster-nl.jpg"); }
    for (const m of all.matchAll(/poster="([^"]+)"/g)) expect(m[1]).toMatch(/-poster-nl\.jpg$|^\/img\/house\/poster\.jpg$|^\/img\/gratis-beeld-1280\.jpg$/);
    expect(EXAMPLES_NL.tieltwinge.sheet).toBeNull();                                      // a home's sheet names its address
  });
  it("the home gives its municipality only", () => {
    const PRIVATE = /haldertstraat|24044B|houwaart|grote motte|50\.937|4\.866|sample-sheet-tieltwinge/i;
    for (const [p, h] of Object.entries(pages)) expect(h, p).not.toMatch(PRIVATE);
    expect(readFileSync(`${SITE}/js/order.js`, "utf8")).not.toMatch(PRIVATE);
  });
  it("promises only what the data gives: no P- or G-score, no information duty fulfilled, no soil certificate, film and sheet in Dutch, no word about VAT", () => {
    for (const p of ["/nl", "/nl/bouwgrond-video", "/nl/landbouwgrond-video"]) {
      const t = textOf(pages[p]);
      expect(t, p).toMatch(/vervult de informatieplicht niet/); expect(t, p).toMatch(/P-score/); expect(t, p).toMatch(/bodemattest/); expect(t, p).toMatch(/geen opmeting/);
      for (const m of t.matchAll(/[^.]*\b[PG]-score[^.]*\./g)) expect(m[0], p).toMatch(/\b(niet|geen|nooit|gratis overstromingsrapport)\b/);
    }
    for (const p of ["/nl", "/nl/bouwgrond-video", "/nl/landbouwgrond-video", "/nl/bestellen"]) expect(textOf(pages[p]).replace("De tekst in deze film is in het Engels.", ""), p).not.toMatch(/in het Engels|PDF, Engels/); // only the house example is English
    expect(textOf(pages["/nl"])).toMatch(/In het Nederlands, voor elk perceel in Vlaanderen en Nederland/);
    for (const [p, h] of Object.entries(pages)) expect(textOf(h), p).not.toMatch(/\bbtw\b/i);
    expect(textOf(pages["/nl"])).toMatch(/Wallonië en Brussel/);
  });
  it("counts an opened Dutch form, and the form tells the server it is the Dutch one", () => {
    expect(readFileSync(`${SITE}/js/count.js`, "utf8")).toContain("nl\\/bestellen");
    const js = readFileSync(`${SITE}/js/order.js`, "utf8");
    expect(js).toMatch(/payload\.site = 'nl'/);
    for (const t of ["Vul de gemarkeerde velden in.", "Bestelling ontvangen", "Er wordt nu niets aangerekend"]) expect(js).toContain(t);
    expect(pages["/nl/bestellen"]).toContain('<script src="/js/order.js" defer></script>');
    for (const h of Object.values(pages)) expect(h).toContain('<script src="/js/source.js" defer></script>');
  });
});
