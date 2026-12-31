// PlotFlight's nightly finder, the pure rules (lib/plotListing.ts): which firm, which listing, and the proof of every
// word in the first paragraph. Pages shaped like the ones checked by hand on 29 Dec.
import { describe, expect, it } from "vitest";
import { DROP, contactFor, firmAddress, isIndexUrl, judgeListing, landName, listingLinks, mainlyLand, osmLandQuery, proveIntro, sharedHost } from "../src/lib/plotListing.js";
import { mailIssues, outreachSettings } from "../src/lib/plotOutreach.js";
import { GOOD_ANSWER, HOME, INDEX, LISTING } from "./plotFeedWeb.js";

const URL1 = "https://pinebrookland.test/property/wakelon-road-34-acres/";
const page = (h: string) => h.replaceAll("SITE", "pinebrookland.test");
const judge = (o: Parameters<typeof LISTING>[0] = {}, region: string | null = "SC") => judgeListing(page(LISTING(o)), URL1, region);
const why = (r: ReturnType<typeof judge>) => (r.ok ? "ok" : r.why);

describe("which firm", () => {
  it("a name that points to land, whole words only", () => {
    for (const n of ["Texas Land Brokerage", "Advance Land & Timber", "Hill Country Ranches", "Smith Farm Real Estate", "Rural Realty", "Mossy Oak Acreage", "Whitetail Trophy Properties", "Hill Country Realty", "Hayden Outdoors Real Estate"]) expect(landName(n), n).toBe(true);
    for (const n of ["Cleveland Realty", "Island Homes", "Highland Properties", "State Farm", "First Land Title", "Farmer Bob Realty", "", undefined]) expect(landName(n), String(n)).toBe(false);
  });
  it("asks OpenStreetMap per state, and refuses anything that is no state code", () => {
    expect(osmLandQuery("TX")).toMatch(/US-TX.*estate_agent.*website/s);
    expect(() => osmLandQuery('TX"];')).toThrow();
  });
  it("a page on somebody else's platform is not the firm's own site", () => {
    expect(sharedHost("www.facebook.com")).toBe(true);
    expect(sharedHost("agent.remax.com")).toBe(true);
    expect(sharedHost("mmoffett.com")).toBe(false);
  });
  it("mainly land, not houses", () => {
    expect(mainlyLand([HOME, INDEX])).toBe(true);
    expect(mainlyLand(["<p>Homes, houses, condos and luxury homes with 3 bedrooms. We also have some land and a ranch.</p>"])).toBe(false);
    expect(mainlyLand(["<p>Welcome</p>"])).toBe(false);
  });
});

describe("which listing", () => {
  it("finds the listings and leaves the sold ones and other sites", () => {
    const l = listingLinks(INDEX + '<a href="https://landwatch.com/property/5-acres">5 acres</a><a href="/files/90-acres.pdf">90 acres</a>', "https://pinebrookland.test/listings/");
    expect(l.details).toEqual([URL1]);
    expect(listingLinks(HOME, "https://pinebrookland.test/").indexes).toEqual(["https://pinebrookland.test/listings/"]);
    expect(isIndexUrl("https://x.test/properties.html")).toBe(true);
    expect(isIndexUrl(URL1)).toBe(false);
  });
  it("a current land listing with acres and map data passes; a channel link and a sold neighbour do not count", () => {
    const r = judge();
    expect(r).toMatchObject({ ok: true, listing: { url: URL1, title: "34.62 Acres on Wakelon Road", state: "GA", parcel: "kaartgegevens op de pagina" } });
    if (r.ok) { expect(r.listing.acres).toContain(34.62); expect(r.listing.text).not.toMatch(/88 acres/); }
  });
  it("every drop reason", () => {
    expect(why(judge({ status: "SOLD" }))).toBe(DROP.sold);
    expect(why(judge({ status: "Under Contract" }))).toBe(DROP.sold);
    expect(why(judge({ extra: "<p>Status: Pending</p>" }))).toBe(DROP.sold);
    // An auction is over before our mail and film arrive (30 Dec: a 135-acre auction farm got a draft).
    for (const t of ["Sold as one Tract to the highest bidder", "The auction will be held January 8 at 10 AM", "Auction date: Jan 8"]) expect(why(judge({ extra: `<p>${t}</p>` })), t).toBe(DROP.sold);
    expect(judge({ extra: "<p>Ten minutes from the Millville livestock auction barn</p>" }).ok).toBe(true);
    expect(why(judge({ extra: '<script type="application/ld+json">{"availability":"https://schema.org/SoldOut"}</script>' }))).toBe(DROP.sold);
    for (const v of ['<iframe src="https://www.youtube.com/embed/abc"></iframe>', '<a href="https://youtu.be/abc">x</a>', '<iframe data-src="https://player.vimeo.com/video/1"></iframe>', "<video src='/a.mp4'></video>",
      '<iframe src="https://my.matterport.com/show/?m=1"></iframe>', "<p>Watch the drone video</p>", "<button>Video Tour</button>", '<script>{"videoUrl":"https://cdn.test/x"}</script>'])
      expect(why(judge({ extra: v })), v).toBe(DROP.video);
    expect(judge({ extra: '<script>{"videoUrl":""}</script>' }).ok).toBe(true);
    expect(why(judgeListing("<h1>Lovely tract</h1><p>For sale $90,000</p>", URL1, "TX"))).toBe(DROP.acres);
    expect(why(judgeListing("<h1>12 acres of history</h1><p>Our blog about a farm.</p>", URL1, "TX"))).toBe(DROP.sale);
    expect(why(judgeListing("<h1>Ranch house on 3 acres</h1><p>$400,000, 4 bedrooms and 2 baths</p>", URL1, "TX"))).toBe(DROP.home);
    expect(why(judgeListing("<h1>Hunting lease 300 acres</h1><p>For lease $9,000 a year</p>", URL1, "TX"))).toBe(DROP.lease);
    expect(why(judgeListing("<h1>Our acreage</h1><h3>103 acres near Woodville $5,000</h3><h3>40 acres $90,000</h3><h3>61 acres $80,000</h3>", URL1, "TX"))).toBe(DROP.overview);
  });
  it("the parcel: map data on the page, or a state whose parcels we can look up", () => {
    // 31 Dec, two drafts taken out by hand: a lake house on 0.6 acres and land that still has to be surveyed off.
    expect(why(judgeListing("<h1>180 Pr 8776, Warren, TX</h1><p>LOT 64, ACRES 0.6. Lake front property with a back porch, near a 75 acre lake. $325,000</p>", URL1, "TX"))).toBe(DROP.acres);
    expect(why(judgeListing("<h1>400 Hwy 285, Fairplay, CO</h1><p>This .38-acre commercial parcel is for sale at $250,000.</p>", URL1, "CO"))).toBe(DROP.acres);
    expect(why(judgeListing("<h1>STUNNING 20.01 acres to be surveyed</h1><p>For sale $299,000, two miles west of Leakey.</p>", URL1, "TX"))).toBe(DROP.unsurveyed);
    expect(judgeListing("<h1>40 acres of timber</h1><p>For sale $90,000, Macon, TX. Acres: 40. A new survey is available.</p>", URL1, "TX").ok).toBe(true);
    const bare = (where: string) => judgeListing(`<h1>40 acres of timber</h1><p>For sale at $90,000 in ${where}.</p>`, URL1, "GA");
    expect(why(bare("Macon, GA"))).toBe(DROP.parcel);
    expect(why(bare("Boone, NC 28607"))).toBe(DROP.closed);
    expect(why(judgeListing("<h1>40 acres of timber</h1><p>For sale $90,000. GPS 36.21671, -81.67455</p>", URL1, "NC"))).toBe(DROP.closed);
    expect(bare("Woodville, TX").ok).toBe(true);
    expect(bare("Fort Garland, Colorado").ok).toBe(true);
    expect(judgeListing("<h1>40 acres of timber</h1><p>For sale $90,000, Macon, GA. GPS 32.84071, -83.63240</p>", URL1, "GA").ok).toBe(true);
  });
});

describe("which address and greeting", () => {
  const at = (h: string) => [{ url: "https://pinebrookland.test/contact/", text: page(h) }];
  it("only one that is really shown on their own domain", () => {
    expect(firmAddress(at('<p><a href="mailto:info@SITE">mail</a></p>'), null)).toMatchObject({ email: "info@pinebrookland.test" });
    expect(firmAddress(at("<script>var m='info@SITE'</script>"), null)).toBeNull();
    expect(firmAddress(at("<p>pinebrook@gmail.com</p>"), null)).toBeNull();
    expect(firmAddress(at("<p>careers@SITE</p>"), null)).toBeNull();
    expect(firmAddress([...at('<a href="mailto:info@SITE">mail</a>'), { url: URL1, text: page(LISTING()) }], URL1)).toMatchObject({ email: "carwin@pinebrookland.test", page: URL1 });
  });
  it("a first name only when the page shows that person with that address", () => {
    const c = (h: string, email: string, firm = "Pinebrook Land") => contactFor(page(h), email, firm);
    expect(c("<p>Drew Hedrick, broker</p><a href='mailto:drew@x.test'>Email</a>", "drew@x.test")).toEqual({ first: "Drew", full: "Drew Hedrick" });
    expect(c("<p>Aaron Sutton asutton@x.test</p>", "asutton@x.test")).toEqual({ first: "Aaron", full: "Aaron Sutton" });
    expect(c("<p>Aaron Sutton</p><p>info@x.test</p>", "info@x.test")).toBeNull();
    expect(c(`<p>Drew Hedrick</p>${"<p>words and words</p>".repeat(60)}<p>drew@x.test</p>`, "drew@x.test")).toBeNull();
    expect(c("<p>Land Company land@x.test</p>", "land@x.test")).toBeNull();
    expect(c("<p>Sam Jones, Sam Miller sam@x.test</p>", "sam@x.test")).toBeNull();
  });
});

describe("the first paragraph is proven word by word", () => {
  const r = judge();
  const listing = r.ok ? r.listing : null!;
  const prove = (o: Partial<Omit<typeof GOOD_ANSWER, "noun">> & { noun?: string } = {}) => proveIntro({ ...GOOD_ANSWER, ...o }, listing, { firm: "Pinebrook Land", greeting: "Hello Carwin," });
  const bad = (o: Parameters<typeof prove>[0]) => prove(o).issues.join(" | ");
  const para = (from: string, to: string) => ({ paragraph: GOOD_ANSWER.paragraph.replace(from, to) });

  it("a true paragraph passes, and the whole mail passes the existing checks", () => {
    const p = prove();
    expect(p.issues).toEqual([]);
    expect(p.body).toMatch(/^Hello Carwin,\n\nYour listing for 34\.62 acres.*I did not find a video on the page\.\n\nWe turn a listing/s);
    expect(p.details.length).toBeGreaterThanOrEqual(2);
    for (const d of p.details) { expect(p.body).toContain(d.inMail); expect(d.sourceUrl).toBe(URL1); }
    const s = outreachSettings({ postalAddress: "PlotFlight, Vodickova 12, 110 00 Prague, Czech Republic" });
    expect(mailIssues({ subject: p.subject, body: p.body, details: p.details }, { name: "Pinebrook Land", country: "US", language: "en" }, s)).toEqual([]);
  });
  it("refuses a number that no quote carries, also one of our own numbers, a word for a number and a wrong unit", () => {
    expect(bad(para("835 feet", "935 feet"))).toMatch(/935/);
    expect(bad(para("835 feet", "24 feet"))).toMatch(/24/);
    expect(bad(para("an interior road", "three interior roads"))).toMatch(/three/);
    expect(bad(para("835 feet", "835 acres"))).toMatch(/835 acre/);
    expect(bad({ subject: "The 99 acres on Wakelon Road" })).toMatch(/99/);
  });
  it("refuses a quote that is not on the page, or only in the similar listings", () => {
    expect(bad({ quotes: [GOOD_ANSWER.quotes[0], "a creek runs through the whole tract"] })).toMatch(/citaat.*niet op de pagina/);
    expect(bad({ quotes: [GOOD_ANSWER.quotes[0], "88 acres SOLD"] })).toMatch(/niet op de pagina/);
    expect(bad({ quotes: [GOOD_ANSWER.quotes[0]] })).toMatch(/2 tot 4/);
  });
  it("refuses a place or a fact the page does not have", () => {
    expect(bad(para("Bertie County", "Halifax County"))).toMatch(/Halifax County/);
    expect(bad(para("an interior road", "a beautiful creek"))).toMatch(/beautiful.*creek/s);
    expect(bad(para("an interior road", "no interior road"))).toMatch(/ontkenning/);
  });
  it("refuses names of people, the owner first", () => {
    expect(bad(para("Your listing", "The Jordan Perry listing"))).toMatch(/Jordan Perry/);
    expect(bad({ subject: "Jordan Perry, 34.62 acres" })).toMatch(/Jordan Perry/);
    expect(bad(para("Your listing", "The Carwin Owens listing"))).toMatch(/Carwin Owens/);
  });
  it("keeps the limits: 55 words with greeting, subject 60 characters, a known noun, the listing's own acres", () => {
    expect(bad({ paragraph: `${GOOD_ANSWER.paragraph} ${"The listing shows how those fit together. ".repeat(3)}` })).toMatch(/55/);
    expect(bad({ subject: "34.62 acres on Wakelon Road in Whites Crossroads, Bertie County NC" })).toMatch(/60/);
    expect(bad({ noun: "castle" })).toMatch(/noun/);
    expect(bad({ paragraph: "Your listing on Wakelon Road mentions 33.6 acres of loblolly pine and an interior road on a paved road." })).toMatch(/34.62/);
    expect(bad(para("From photos alone", "There is a video, but from photos alone"))).toMatch(/video/);
  });
});
