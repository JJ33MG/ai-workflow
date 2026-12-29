// PlotFlight's cold mail with one inline still of another property (29 Dec): the caption is true and in both parts, the
// two halves differ in the still alone, no building or street name, and the wording passes the same checks as ever.
import { existsSync, readFileSync, statSync } from "node:fs";
import nodemailer from "nodemailer";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import * as po from "../src/lib/plotOutreach.js";
import * as st from "../src/lib/plotStills.js";
// @ts-expect-error plain JS module without types
import { ALL_EXAMPLES } from "../productions/plotflight_site/build/config.mjs";

const S = po.outreachSettings({ postalAddress: "Vodickova 12, 110 00 Prague, Czech Republic" });
const BODY = `Hello,\n\nYour listing near Monte Vista borders National Forest land. A buyer may wonder where it ends.\n\n${st.standardText("property")}`;
const DETAILS = [{ inMail: "borders National Forest land", quote: "this property borders National Forest lands", sourceUrl: "https://x-realty.com/l/1" }];
const build = (variant: string | null, o: object = {}) =>
  po.buildPlotMessage({ to: "a@x.com", from: "hello@plotflight.com", subject: "Your land", body: BODY, token: "tok_1234567890", mailId: "m1", language: "en", region: "CO", s: S, variant, ...o });
const seen = (html: string) => po.visibleText(html).replace(/\u0000/g, "").replace(/\s+/g, " ").trim();
const plain = (t: string) => t.replace(/\n--\n/, "\n").replace(/https:\/\//g, "").replace(/\s+/g, " ").trim();

describe("the examples", () => {
  it.each(Object.entries(st.PLOT_STILLS))("%s: live land example, figures of the site, a light 960 px file", async (slug, x) => {
    const e = ALL_EXAMPLES.find((y: { slug: string }) => y.slug === slug);
    expect(e).toMatchObject({ live: true, type: "land", acres: x.acres, where: x.county, region: x.state });
    const facts = JSON.parse(readFileSync(new URL(`../productions/plotflight_site/build/facts/${slug}.json`, import.meta.url), "utf8"));
    expect(Math.abs(facts.acres - x.acres)).toBeLessThan(0.051);
    expect(st.caption(slug as st.StillSlug)).toBe(`Example of another property: ${x.acres} acres in ${x.county}, ${x.state}.`);
    for (const road of facts.access_roads ?? []) expect(st.caption(slug as st.StillSlug) + x.alt).not.toContain(road);
    const f = new URL(`../src/plotflight/mail/${slug}.jpg`, import.meta.url);
    expect(existsSync(f)).toBe(true);
    expect(statSync(f).size).toBeLessThanOrEqual(62_000);
    const meta = await sharp(readFileSync(f)).metadata();
    expect(meta).toMatchObject({ width: 960, format: "jpeg", height: x.height * 2 });
    expect(meta.exif).toBeUndefined();
  });
  it("never a home, a lake lot with houses around it, or the hill with a building on it", () => {
    for (const s of ["gregg", "tieltwinge", "llano", "crescent", "gillespie"]) expect(Object.keys(st.PLOT_STILLS)).not.toContain(s);
  });
  it("picks the nearest in state and kind", () => {
    expect(st.stillFor("NC", "")).toBe("watauga");
    expect(st.stillFor("TX", "a wooded tract")).toBe("blanco");
    expect(st.stillFor("TX", "a desert canyon near Terlingua")).toBe("brewster");
    expect(st.stillFor("CO", "")).toBe("bridger");
    expect(st.stillFor("AZ", "")).toBe("brewster");
    expect(st.stillFor("KS", "")).toBe("hale");
    expect(st.stillFor("NC", "42 acres of cropland")).toBe("hale");
    expect(st.stillFor("TX", "off Farm Road 12")).toBe("blanco");
    expect(st.stillFor(null, "")).toBe("blanco");
  });
});

describe("the two halves", () => {
  it("about half each, always the same for one prospect", () => {
    const n = Array.from({ length: 2000 }, (_, i) => st.plotVariant(`cmprospect${i}`));
    expect(n.filter((v) => v === "still").length).toBeGreaterThan(900);
    expect(n.filter((v) => v === "still").length).toBeLessThan(1100);
    expect(st.plotVariant("cmprospect7")).toBe(st.plotVariant("cmprospect7"));
  });
  it("differ in the still and its caption alone: same words, same layout, same headers", () => {
    const a = build("still"), b = build("plain"), c = st.caption("bridger");
    expect(a.text.replace(`${c}\n\n`, "")).toBe(b.text);
    expect(a.html!.replace(/<p[^>]*><img[^>]*>.*?<\/p>/, "")).toBe(b.html);
    expect(a.headers).toEqual(b.headers);
    expect(b.attachments).toBeUndefined();
    expect(b.html).not.toContain("<img");
  });
  it("a mail without a variant stays plain text, as before; a Dutch mail gets no English caption", () => {
    expect(build(null).html).toBeUndefined();
    expect(build(null).text).not.toContain("Example of another");
    const nl = build("still", { language: "nl" });
    expect(nl.text).not.toContain("Example of another");
    expect(nl.attachments).toBeUndefined();
  });
});

describe("the message with the still", () => {
  const m = build("still"), html = m.html!;
  it("both parts say the same, and the still stands under the line about the flyover", () => {
    expect(seen(html)).toBe(plain(m.text));
    expect(m.text).toMatch(/flyover[^\n]*\n\nExample of another property: 233\.4 acres in Gallatin County, Montana\.\n\n/);
    expect(html.indexOf("<img")).toBeGreaterThan(html.indexOf("flyover"));
  });
  it("one inline picture, no remote one, no tracking, only our own links", () => {
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).toMatch(/<img src="cid:bridger@plotflight\.com" width="480" height="270" alt="[^"]+"/);
    expect(html).not.toMatch(/src="http|utm_|<script|<style|background/i);
    expect([...html.matchAll(/href="([^"]+)"/g)].map((x) => x[1])).toEqual(["https://plotflight.com", "https://plotflight.com/about", "https://plotflight.com/u/tok_1234567890"]);
    expect(m.attachments).toHaveLength(1);
    expect(m.attachments![0]).toMatchObject({ filename: "example-bridger.jpg", cid: "bridger@plotflight.com", contentType: "image/jpeg", contentDisposition: "inline" });
  });
  it("sets no text colour, so a dark mail program keeps it readable", () => expect(html).not.toMatch(/color:(?!inherit)/));
  it("escapes, and keeps punctuation out of a link", () => {
    const x = build("plain", { body: "Hi <b>\"you\"</b> & co, see https://plotflight.com.\n\nBye" }).html!;
    expect(x).toContain("&lt;b&gt;&quot;you&quot;&lt;/b&gt; &amp; co");
    expect(x).toContain('href="https://plotflight.com"');
    expect(x).toContain("</a>.");
  });
  it("as a real message: an answer that quotes it is an answer, not an opt-out", async () => {
    const t = nodemailer.createTransport({ streamTransport: true, buffer: true });
    const raw = String((await t.sendMail(m)).message);
    expect(raw).toMatch(/multipart\/alternative/);
    expect(raw).toMatch(/Content-Id: <bridger@plotflight\.com>/i);
    expect(raw.length).toBeLessThan(100_000);
    expect(po.readableText(raw).replace(/\s+/g, " ")).toBe(m.text.replace(/\s+/g, " ").trim());
    const r = po.readInbound(`From: a@x.com\r\nSubject: Re: Your land\r\nContent-Type: text/html\r\n\r\n<p>Yes please</p><p>On Mon, Jan 4, 2027 PlotFlight wrote:</p><blockquote>${html}</blockquote>`);
    expect(r).toMatchObject({ kind: "reply", text: "Yes please" });
  });
});

describe("the standard wording", () => {
  it.each(st.NOUNS)("%s: passes every check, under 90 words, one question, one link", (noun) => {
    const t = st.standardText(noun), body = `Hello,\n\nYour listing near Monte Vista borders National Forest land.\n\n${t}`;
    expect(po.mailIssues({ subject: "Your land near Monte Vista", body, details: DETAILS }, { name: "X Realty", country: "US", language: "en" }, S)).toEqual([]);
    expect(t.split(/\s+/).length).toBeLessThanOrEqual(90);
    expect(t.match(/\?/g)).toHaveLength(1);
    expect(t.match(/https:/g)).toHaveLength(1);
    expect(t).toMatch(/not a survey/);
  });
});
