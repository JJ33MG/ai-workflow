import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { priceCentsOf, validateOrder } from "../src/lib/plotflight.js";
import { HOUSE, HOUSE_PACKAGE, KEEP_DAYS, UNFINISHED_HOURS, sendLink } from "../src/lib/plotHouse.js";

// The house film on the site (29 Dec): off, nothing of it is there; on, the page, the form and the server agree.
const SITE = "productions/plotflight_site/site", BUILD = "productions/plotflight_site/build";
const files = (dir: string, base = ""): string[] => readdirSync(join(dir, base), { withFileTypes: true }).flatMap((d) => d.isDirectory() ? files(dir, join(base, d.name)) : [join(base, d.name)]);
const textOf = (h: string) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ");
const FILM = { wide: "https://ai-workflow-production-4c95.up.railway.app/files/videos/aaaaaaaaaaaaaaaa.mp4", tall: "https://ai-workflow-production-4c95.up.railway.app/files/videos/bbbbbbbbbbbbbbbb.mp4", poster: "/img/house/poster.jpg", seconds: 80, made: "2026-12-30", credit: "Drawings: HABS FL-612-A, Library of Congress" };
const build = (out: string, env: Record<string, string>) => spawnSync(process.execPath, [`${BUILD}/build.mjs`], { env: { ...process.env, PF_SITE: out, ...env }, encoding: "utf8" });

describe("while the house film is off", () => {
  it("nothing of it can be seen or ordered on the built site", () => {
    expect(HOUSE.live, "live: rebuild the site and change this test on purpose").toBe(false);
    for (const p of ["send-photos", "nl/fotos-sturen", "nl/woningvideo", "js/house.js"]) expect(existsSync(`${SITE}/${p}`), p).toBe(false);
    for (const f of files(SITE).filter((x) => /\.(html|js|xml)$/.test(x))) {
      expect(readFileSync(`${SITE}/${f}`, "utf8"), f).not.toMatch(/home_inside|house film|woningfilm|send-photos|fotos-sturen|photoRights" type|museum house|48 hours|48 uur/i);
    }
  });
  it("the server refuses such an order too", () => {
    expect(validateOrder({ name: "A B", email: "a@example.com", role: "agent", country: "United States", address: "1 Main St", package: HOUSE_PACKAGE, consent: true, photoRights: true }).ok).toBe(false);
  });
  it("the house page and the free still speak of homes without promising the inside", () => {
    const h = textOf(readFileSync(`${SITE}/real-estate-flyover-video/index.html`, "utf8")), f = textOf(readFileSync(`${SITE}/free-preview/index.html`, "utf8")), nl = textOf(readFileSync(`${SITE}/nl/gratis-beeld/index.html`, "utf8"));
    expect(h).toContain("It does not go inside"); expect(h).not.toContain("not its architecture up close");
    expect(f).toContain("your land or home from above"); expect(f).toContain("not the inside"); expect(nl).toContain("uw grond of woning van boven");
    expect(textOf(readFileSync(`${SITE}/index.html`, "utf8"))).toContain("Your land or home, from above.");
  });
});

describe("the build with the switch on", () => {
  const dir = mkdtempSync(join(tmpdir(), "pfhouse-")), out = join(dir, "site");
  const read = (p: string) => readFileSync(join(out, p, "index.html"), "utf8");
  beforeAll(async () => {
    mkdirSync(join(out, "img/house"), { recursive: true });
    copyFileSync(`${BUILD}/images.json`, join(dir, "images.json"));
    await sharp({ create: { width: 1920, height: 1080, channels: 3, background: "#777" } }).jpeg().toFile(join(out, "img/house/poster.jpg"));
    await sharp({ create: { width: 1280, height: 720, channels: 3, background: "#777" } }).jpeg().toFile(join(out, "img/house/small.jpg"));
    execFileSync(process.execPath, [`${BUILD}/build.mjs`], { env: { ...process.env, PF_SITE: out, PF_HOUSE_LIVE: "1", PF_HOUSE_FILM: JSON.stringify(FILM) } });
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("refuses while any part of the film is missing, or its poster is not sharp", () => {
    const nothing = build(join(dir, "x"), { PF_HOUSE_LIVE: "1" });
    expect(nothing.status).not.toBe(0); expect(nothing.stderr).toContain("no wide, tall, poster, seconds, made, credit");
    for (const k of ["wide", "tall", "poster", "seconds", "credit"]) expect(build(join(dir, "x"), { PF_HOUSE_LIVE: "1", PF_HOUSE_FILM: JSON.stringify({ ...FILM, [k]: "" }) }).stderr, k).toContain(`no ${k}`);
    expect(build(out, { PF_HOUSE_LIVE: "1", PF_HOUSE_FILM: JSON.stringify({ ...FILM, poster: "/img/house/small.jpg" }) }).stderr).toContain("1280 px wide");
  });
  it("cannot be switched on for the real site by an environment variable", () => {
    const js = "import('./productions/plotflight_site/build/config.mjs').then((c)=>console.log(c.houseLive))", env = { ...process.env, PF_HOUSE_LIVE: "1" } as Record<string, string>;
    delete env.PF_SITE;
    expect(execFileSync(process.execPath, ["-e", js], { env, encoding: "utf8" }).trim()).toBe("false");
  });

  it("price, rooms and hours are the server's, everywhere", () => {
    expect(priceCentsOf({ package: HOUSE_PACKAGE } as never)).toBe(HOUSE.price * 100);
    for (const p of ["real-estate-flyover-video", "order", "pricing", "nl/woningvideo", "nl/bestellen", "nl"]) expect(textOf(read(p)), p).toContain(`$${HOUSE.price}`);
    expect(read("order")).toContain(`value="home_inside" data-price="${HOUSE.price}"`);
    for (const p of ["real-estate-flyover-video", "terms"]) expect(textOf(read(p)), p).toContain(`within ${HOUSE.hours} hours of payment, once all photos are in`);
    for (const p of ["privacy", "send-photos", "real-estate-flyover-video"]) { expect(textOf(read(p)), p).toContain(`${KEEP_DAYS} days after delivery`); expect(textOf(read(p)), p).toContain(`${UNFINISHED_HOURS} hours`); }
    for (const p of ["nl/privacy", "nl/fotos-sturen", "nl/woningvideo"]) { expect(textOf(read(p)), p).toContain(`${KEEP_DAYS} dagen na de levering`); expect(textOf(read(p)), p).toContain(`${UNFINISHED_HOURS} uur`); }
  });

  it("what the form sends is what the server takes, in both languages", () => {
    for (const [p, site] of [["order", undefined], ["nl/bestellen", "nl"]] as const) {
      const h = read(p);
      expect(h).toContain('name="photoRights"'); expect(h).toContain(`data-package="${HOUSE_PACKAGE}"`);
      const next = /data-next="([^"]+)"/.exec(h)![1];
      expect(sendLink({ id: "pf_abcdef1", lang: site, house: { nonce: "n", files: [] } }, Buffer.alloc(32, 1))).toContain(`https://plotflight.com${next}#pf_abcdef1.`);
      const names = [...h.matchAll(/<(?:input|select|textarea)[^>]*\bname="(\w+)"/g)].map((m) => m[1]);
      const country = /<select id="f-country"[\s\S]*?<option value="">[^<]*<\/option><option(?: value="([^"]*)")?>([^<]*)/.exec(h)!;
      const values: Record<string, unknown> = { name: "Ann Lee", email: "ann@example.com", role: "agent", country: country[1] || country[2], address: "1 Main St", package: HOUSE_PACKAGE, consent: true, photoRights: true, ...(site ? { site } : {}) };
      for (const k of Object.keys(values).filter((x) => x !== "site")) expect(names, k).toContain(k);
      expect(validateOrder(values, true).ok).toBe(true);
      expect(validateOrder({ ...values, photoRights: undefined }, true).ok).toBe(false);
    }
  });

  it("says what differs without a floor plan, and never that the open house comes from photos alone", () => {
    const en = textOf(read("real-estate-flyover-video")), nl = textOf(read("nl/woningvideo"));
    for (const x of ["The roof comes off", "No open house and no layout", "No room sizes", "Have one? Add it. Your buyers will then see the whole layout in 3D, with the size of every room.", "A version without our name in it", "museum house", "Not a survey and not an appraisal", "farmhouse, a ranch or a house on acreage"]) expect(en).toContain(x);
    for (const x of ["Het dak gaat eraf", "Geen open huis en geen indeling", "Geen oppervlaktes", "Een versie zonder onze naam", "museumhuis", "Geen opmeting en geen schatting"]) expect(nl).toContain(x);
    for (const p of ["", "examples", "real-estate-flyover-video"]) expect(textOf(read(p)), p).toContain("not a customer's listing");
  });

  it("every page still passes the basics: titles, descriptions, links, anchors, one h1, words, valid JSON-LD; the send pages stay out of search", () => {
    const pages = files(out).filter((f) => f.endsWith("index.html")), titles = new Set<string>();
    const has = (u: string) => [out, SITE].some((r) => existsSync(join(r, u)) || existsSync(join(r, u, "index.html")));
    for (const f of pages) {
      const h = readFileSync(join(out, f), "utf8"), t = /<title>([^<]*)/.exec(h)![1], d = /name="description" content="([^"]*)"/.exec(h)![1], plain = (x: string) => x.replace(/&amp;/g, "&").replace(/&quot;/g, '"');
      if (!f.startsWith("for/")) { expect(plain(t).length, `${f}: ${t}`).toBeLessThanOrEqual(65); expect(plain(d).length, `${f}: ${d}`).toBeLessThanOrEqual(160); expect(plain(d).length, f).toBeGreaterThanOrEqual(70); }
      expect(titles.has(t), t).toBe(false); titles.add(t);
      expect(h.match(/<h1/g)!.length, f).toBe(1);
      expect(textOf(h), f).not.toMatch(/undefined|NaN|\$\{|guarantee|gegarandeerd|★|testimonials? from/i);
      for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
      const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size, `${f}: double id`).toBe(ids.length);
      for (const m of h.matchAll(/(?:href|src)="(\/[^"]*|#[^"]*)"/g)) {
        const [p, hash] = m[1].split("?")[0].split("#");
        if (p && p !== "/") expect(has(p), `${f} -> ${m[1]}`).toBe(true);
        if (hash) expect(p ? read(p.slice(1)) : h, `${f} -> ${m[1]}`).toContain(`id="${hash}"`);
      }
    }
    for (const p of ["send-photos", "nl/fotos-sturen"]) expect(read(p)).toContain('content="noindex"');
    const map = readFileSync(join(out, "sitemap.xml"), "utf8");
    expect(map).toContain("/nl/woningvideo<"); expect(map).not.toMatch(/send-photos|fotos-sturen/);
    expect(read("nl/woningvideo")).toContain('hreflang="en" href="https://plotflight.com/real-estate-flyover-video"');
  });

  it("switched off again, a new build takes the pages away", () => {
    const again = join(dir, "again"); mkdirSync(join(again, "send-photos"), { recursive: true });
    expect(build(again, {}).status).toBe(0);
    expect(existsSync(join(again, "send-photos"))).toBe(false);
  });
});
