// PlotFlight's cold mail with a still of the recipient's OWN listing (29 Dec): only for a parcel that was proven, with an
// honest caption, words that no longer offer what is already there, both parts the same, and every old check still on.
import nodemailer from "nodemailer";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import * as po from "../src/lib/plotOutreach.js";
import * as st from "../src/lib/plotStills.js";

const S = po.outreachSettings({ postalAddress: "Vodickova 12, 110 00 Prague, Czech Republic" });
const P = { name: "X Realty", country: "US", language: "en" };
const PLACE = "34.62 acres on Wakelon Road";
const DETAILS = [{ inMail: "835 feet of paved road frontage", quote: "tract offers 34.62 acres on Wakelon Road and includes 835 feet of frontage on a paved road", sourceUrl: "https://x-realty.com/l/1" }];
const FIRST = "Hello,\n\nYour tract in Bertie County has 835 feet of paved road frontage. A buyer from away may wonder where it ends.";
const jpeg = await sharp({ create: { width: 960, height: 540, channels: 3, background: "#567" } }).jpeg().toBuffer();
const own: st.OwnStill = { place: PLACE, height: 270, jpeg };
const draft = (body: string) => ({ subject: "34.62 acres on Wakelon Road", body, details: DETAILS });
const build = (o: object = {}) => po.buildPlotMessage({ to: "a@x.com", from: "hello@plotflight.com", subject: "Your land", body: `${FIRST}\n\n${st.ownText("tract")}`, token: "tok_1234567890", mailId: "m1", language: "en", region: "NC", s: S, variant: "own", own, ...o });
const seen = (html: string) => po.visibleText(html).replace(/\u0000/g, "").replace(/\s+/g, " ").trim();
const plain = (t: string) => t.replace(/\n--\n/, "\n").replace(/https:\/\//g, "").replace(/\s+/g, " ").trim();

describe("the wording with their own still", () => {
  it("the caption says whose land, where the line comes from and that it is no survey", () =>
    expect(st.ownCaption(PLACE)).toBe("Your 34.62 acres on Wakelon Road, drawn from the public parcel map. Preview, not a survey."));
  it("an outline moved onto the listing's own map says so", () =>
    expect(st.ownCaption("144 acres in Shawmut", "listing_map")).toBe("Your 144 acres in Shawmut: outline from the public parcel map, placed to match the map on your listing. Preview, not a survey."));
  it.each(st.NOUNS)("%s: passes every check, offers the film and not the still, one question, one link", (noun) => {
    const t = st.ownText(noun);
    expect(po.mailIssues(draft(`${FIRST}\n\n${t}`), P, S, { place: PLACE })).toEqual([]);
    expect(t).not.toMatch(/I can make you|send you the still/i);
    expect(t).toMatch(/full video/);
    expect(t).toMatch(/\$99.*after|\$99.*of payment/);
    expect(t.match(/\?/g)).toHaveLength(1);
    expect(t.match(/https:/g)).toHaveLength(1);
  });
  it("swaps only our standard paragraphs, there and back; the personal part stays", () => {
    for (const noun of st.NOUNS) {
      const a = `${FIRST}\n\n${st.standardText(noun)}`, b = `${FIRST}\n\n${st.ownText(noun)}`;
      expect(st.swapStandard(a, true)).toBe(b);
      expect(st.swapStandard(b, false)).toBe(a);
      expect(st.swapStandard(b, true)).toBe(b);
    }
    expect(st.swapStandard("Something else", true)).toBe("Something else");
  });
});

describe("the checks", () => {
  it("text and picture must fit: an offer of a still that is already there, or words about a still that is not", () => {
    expect(po.mailIssues(draft(`${FIRST}\n\n${st.standardText("tract")}`), P, S, { place: PLACE }).join()).toMatch(/biedt nog een beeld aan/);
    expect(po.mailIssues(draft(`${FIRST}\n\n${st.ownText("tract")}`), P, S).join()).toMatch(/beeld dat er niet bij zit/);
    expect(po.mailIssues(draft(`${FIRST}\n\n${st.standardText("tract")}`), P, S)).toEqual([]);
  });
  it("the caption goes through the same checks: a figure without a source and a claim are refused", () => {
    const body = `${FIRST}\n\n${st.ownText("tract")}`;
    expect(po.mailIssues(draft(body), P, S, { place: "39.5 acres on Wakelon Road" }).join()).toMatch(/39\.5 staat in geen enkele bron/);
    expect(po.mailIssues(draft(body), P, S, { place: "34.62 acres, survey accurate" }).join()).toMatch(/landmeter/);
  });
});

describe("which still is accepted", () => {
  const ok = { place: PLACE, listedAcres: 34.62, officialAcres: 33.68, parcelIds: ["6838608632"], proof: "tax_id" };
  it("a proven parcel whose acres fit", async () => expect(await st.checkOwnStill(ok, jpeg)).toMatchObject({ ok: true, height: 270 }));
  it.each([
    ["acres 3% or more apart", { officialAcres: 33.4 }, /3%/], ["an unknown placing", { placed: "guess" }, /placed/], ["no proof", { proof: "looks right" }, /proof/], ["no parcel number", { parcelIds: [] }, /parcelIds/],
    ["a name instead of a number", { parcelIds: ["SMITH JOHN"] }, /parcelIds/], ["another acreage in the caption", { place: "30 acres on Wakelon Road" }, /place/],
    ["a caption of several lines", { place: "34.62 acres\n\nBuy now" }, /place/], ["a link", { place: "34.62 acres www.x.com" }, /place/],
  ])("refuses %s", async (_n, o, re) => expect(await st.checkOwnStill({ ...ok, ...o }, jpeg)).toMatchObject({ ok: false, error: expect.stringMatching(re) }));
  it("refuses a file that is no 960 px JPEG, or too heavy for a mail", async () => {
    const png = await sharp(jpeg).png().toBuffer(), small = await sharp(jpeg).resize(480).jpeg().toBuffer();
    for (const f of [png, small, Buffer.from("x"), Buffer.concat([jpeg, Buffer.alloc(st.OWN_MAX_BYTES)])]) expect(await st.checkOwnStill(ok, f)).toMatchObject({ ok: false });
  });
});

describe("the message", () => {
  const m = build(), html = m.html!;
  it("both parts say the same; the picture and its caption stand under the line about the flyover", () => {
    expect(seen(html)).toBe(plain(m.text));
    expect(m.text).toMatch(/flyover[^\n]*\n\nYour 34\.62 acres on Wakelon Road, drawn from the public parcel map\. Preview, not a survey\.\n\n/);
    expect(m.text).not.toMatch(/Example of another/);
  });
  it("one inline picture: theirs, never an example", async () => {
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).toMatch(/<img src="cid:own-m1@plotflight\.com" width="480" height="270" alt="[^"]+"/);
    expect(m.attachments).toHaveLength(1);
    expect(m.attachments![0]).toMatchObject({ filename: "your-land-preview.jpg", cid: "own-m1@plotflight.com", contentType: "image/jpeg", contentDisposition: "inline" });
    expect(m.attachments![0].content.equals(jpeg)).toBe(true);
    const raw = String((await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(m)).message);
    expect(po.readableText(raw).replace(/\s+/g, " ")).toBe(m.text.replace(/\s+/g, " ").trim());
  });
  it("never leaves as 'own' without the picture", () => expect(() => build({ own: null })).toThrow(/eigen beeld/));
  it("without an own still the mail is what it was", () => {
    const body = `${FIRST}\n\n${st.standardText("tract")}`;
    expect(build({ variant: "still", own: null, body })).toEqual(build({ variant: "still", own: undefined, body }));
    expect(build({ variant: "still", own: null, body }).attachments![0].filename).toBe("example-watauga.jpg");
  });
});
