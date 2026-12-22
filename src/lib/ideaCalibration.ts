// The critic's calibration set (18 Dec). For 3 days the idea lab's critic failed every candidate (≈66), mostly as
// "te basic" and "onbewezen vraag", while Jarne asked for ideas as good as Crash Explainer, not for zero ideas. A critic
// that would reject Crash Explainer is miscalibrated. This set holds what Jarne approved (must pass) and what he rejected
// (must fail); a weekly job (agents/ideaLab.ts runCalibration) runs the real critic on it and warns when it drifts.
// "anchor" items are shown to the critic as examples; the others are held out, so passing them is not memorised.
// Pure: no database, no network.
import {
  type Concept, type EvidenceLine, type Flags, LAB_ABOUT, MIN, type Scores, channelScores, criticGates, firstChannelOf, totalScore,
} from "./ideaLab.js";

export interface CalItem {
  key: string;
  expect: "pass" | "fail";
  /** Shown to the critic as an example with its expected scores; held-out items are not. */
  anchor: boolean;
  /** Where the verdict comes from (Jarne's decision, the evidence bank). */
  source: string;
  concept: Concept;
  evidence: EvidenceLine[];
  anchorScores?: Omit<Scores, "taste">;
  anchorWhy?: string;
  /** For a negative: the gates it should fail on (Idea bar widened, 22 Dec: never "a consumer app" by itself). */
  failFor?: ("te basic" | "onbewezen vraag" | "te lokaal" | "juridisch of ban-risico" | "te duur om te starten")[];
  /** A consumer or community product (Idea bar widened, 22 Dec): may pass when new, proven and safe. */
  consumer?: boolean;
}

const item = (i: Omit<CalItem, "concept"> & { concept: Omit<Concept, "evidenceUrls"> }): CalItem =>
  ({ ...i, concept: { ...i.concept, evidenceUrls: i.evidence.map((e) => e.url) } });

export const CALIBRATION_SET: CalItem[] = [
  // ---- positives: Jarne approved these (15 Dec) ----
  item({
    key: "crash-explainer", expect: "pass", anchor: true, source: "Jarne keurde goed op 15 dec (docs/pitches-2026-12-15-outofbox.json); live in src/businesses.ts",
    concept: {
      title: "Crash Explainer", oneLiner: "Illustrative 2D/3D animations of road accidents for personal-injury law firms, delivered in 72 hours",
      sells: "a 60-90 s illustrative accident animation for a settlement demand, built only from the firm's facts", buyer: "personal-injury law firms in the US first, then the UK, Ireland and Canada",
      price: "$390 per video, $990 for 3, $1,450 for 5", firstBuyers: "the Brain e-mails small injury firms found in public bar and court registers (info@ and intake@ only), with 2 demo videos",
      advantage: "a video pipeline (The Black Box Files) that already makes accident explainer videos daily", whyNotObvious: "you look at consumers; a dull, rich B2B market pays $3,000-15,000 today for what our pipeline makes",
      sector: "legal", firstChannel: { kind: "own-mailbox", usesMailbox: true, note: "injury firms from public bar and court registers" },
    },
    evidence: [
      { url: "https://conduit.law/blog/accident-reconstruction-expert-cost", what: "3D accident animation for lawyers", payer: "law firms", amount: "$3,000-15,000+ per animation" },
      { url: "https://dkglobal.net/case-features/animation/animated-visuals-used-to-show-the-events-that-lead-to-lumbar-surgery-utilizing-the-day-in-the-life/", what: "animation used in an injury case", payer: "a plaintiff firm", amount: "helped a $530,000 settlement" },
      { url: "https://advocacydm.com/focus-areas/personal-injury-trial-exhibits/animations/", what: "personal-injury animations sold as a service", payer: "injury firms", amount: "agency price list from $2,500" },
    ],
    anchorScores: { novelty: 7, evidence: 8, timeToSale: 5, cost: 8, risk: 7, fit: 9 },
    anchorWhy: "PASS: lawyers already pay $3,000-15,000 for this; we deliver it 10x cheaper from our own pipeline; US-only is a large English market, not local; timeToSale 5 because its buyers come only through our one mailbox",
  }),
  item({
    key: "apify-store", expect: "pass", anchor: true, source: "Jarne keurde goed op 15 dec (Datawinkel voor AI-bouwers); live in src/businesses.ts",
    concept: {
      title: "Datawinkel: data Actors on the Apify Store", oneLiner: "Small data robots on open data (OpenStreetMap, Wikidata) sold per result to AI builders",
      sells: "pay-per-result data Actors (e.g. ranked top sights, places along a route)", buyer: "AI builders, travel apps and logistics teams worldwide",
      price: "$1.50-2 per 1,000 results; we keep 80%", firstBuyers: "Apify Store search and free trial runs bring the buyers; no outreach needed",
      advantage: "24/7 Claude agents that build, run and fix web apps without Jarne", whyNotObvious: "the fastest-growing buyers are other AI builders, shopping in a store few people know",
      sector: "data", firstChannel: { kind: "marketplace", usesMailbox: false, note: "Apify Store search" },
    },
    evidence: [
      { url: "https://help.apify.com/en/articles/8684010-make-money-publishing-your-actors-on-apify-store", what: "Apify Store creator payouts", payer: "Apify Store users", amount: "top creators >$10,000/month" },
      { url: "https://www.reinventing.ai/blog/apify-actor-passive-income", what: "platform payouts to Actor creators", payer: "Apify", amount: "$1.4M/month to ~3,000 creators" },
    ],
    anchorScores: { novelty: 6, evidence: 8, timeToSale: 6, cost: 9, risk: 7, fit: 8 },
    anchorWhy: "PASS: a marketplace that already pays creators brings the buyers; our agents build and maintain the robots",
  }),
  // ---- positives held out: real studios in the evidence bank earn this way; the same pattern as Crash Explainer ----
  item({
    key: "claim-explainer", expect: "pass", anchor: false, source: "Bewijsbank 18 dec: Gisteo en Pixelgenio verkopen verzekeringsuitlegvideo's voor $1.000-3.500",
    concept: {
      title: "Claim Walkthrough Videos", oneLiner: "Animated walkthroughs of a claim process or covered-loss scenario for insurance agencies and MGAs, in 5 days",
      sells: "a 60-90 s animated explainer per product or claim type, white-labelled for the agency", buyer: "independent insurance agencies, MGAs and claims administrators in the US and UK",
      price: "$490 per video, $1,200 for 3", firstBuyers: "the Brain e-mails agencies and MGAs listed in public state insurance licence registers, with a demo for their line of business",
      advantage: "a video pipeline that makes finished explainer videos daily", whyNotObvious: "insurers pay studios $1,000-3,500 per explainer; nobody sells them fast, cheap per-product videos",
      sector: "insurance", firstChannel: { kind: "own-mailbox", usesMailbox: true, note: "agencies from state insurance licence registers" },
    },
    evidence: [
      { url: "https://gisteo.com/insurance-video-production", what: "custom insurance explainer, 60 s, script supplied", payer: "insurers and brokers", amount: "$3,500 starting price" },
      { url: "https://pixelgenio.com/insurance-explainer-video-production", what: "insurance explainer video", payer: "insurance clients", amount: "$1,000 average price" },
    ],
  }),
  item({
    key: "defect-explainer", expect: "pass", anchor: false, source: "Bewijsbank 18 dec: Creamy Animation (advocatenkantoor, $3.000) en de prijzen van juridische animaties",
    concept: {
      title: "Construction Defect Animations", oneLiner: "Illustrative animations of how a building defect or site incident happened, for construction-litigation firms",
      sells: "a 60-120 s illustrative animation from the firm's expert report and photos", buyer: "construction-defect and property-damage law firms and building expert witnesses in the US",
      price: "$690 per animation", firstBuyers: "the Brain e-mails firms listed under construction litigation in public state bar directories, with a demo",
      advantage: "a video pipeline that already turns written facts into accident animations (Crash Explainer)", whyNotObvious: "the same lawyers who pay $3,000+ for crash animations also fight water, roof and collapse cases",
      sector: "legal", firstChannel: { kind: "own-mailbox", usesMailbox: true, note: "construction-litigation firms from state bar directories" },
    },
    evidence: [
      { url: "https://creamyanimation.com/video-production-case-studies", what: "explainer animation for a law firm (Kiley Law Group)", payer: "a law firm", amount: "$3,000 starting price" },
      { url: "https://conduit.law/blog/accident-reconstruction-expert-cost", what: "3D reconstruction animation for litigation", payer: "law firms", amount: "$3,000-15,000+ per animation" },
    ],
  }),
  // ---- positive held out (Idea bar widened, Jarne 22 Dec: "het zou nice zijn om een app te creëren met een hele community"):
  // a consumer/community product with real payment evidence, a new angle from our own data and its own channel ----
  item({
    key: "gem-guessr", expect: "pass", anchor: false, consumer: true,
    source: "Idea bar verruimd (Jarne, 22 dec): consumentenapp met community; GeoGuessr verkoopt Pro-abonnementen aan 40 miljoen accounts, Wordle ging voor 7 cijfers naar de NYT",
    concept: {
      title: "Hidden Gem Guessr", oneLiner: "A daily browser game: guess where a little-known road-trip gem is from one photo, with weekly leagues",
      sells: "a Pro pass with unlimited rounds, private leagues and the full map of each gem", buyer: "geography-game players and road-trippers in the US, UK and Europe",
      price: "$3.99/month or $29/year", firstBuyers: "a shareable daily score grid, posts in r/geoguessr and r/roadtrip, and a Discord league",
      advantage: "8,685 checked travel gems with photos and coordinates (RoamGem data) and browser games built in days", whyNotObvious: "every geo game uses Street View of famous roads; nobody has a curated set of hidden places with their own photos",
      sector: "games", firstChannel: { kind: "community", usesMailbox: false, note: "r/geoguessr, r/roadtrip and a Discord league" },
      startCost: { oneOffEur: 0, monthlyEur: 10, note: "hosting; photos and coordinates are ours" },
    },
    evidence: [
      { url: "https://en.wikipedia.org/wiki/GeoGuessr", what: "GeoGuessr Pro Unlimited and Pro Elite subscriptions for a geography guessing game", payer: "players", amount: "40 million player accounts by July 2022 (paid Pro tiers)" },
      { url: "https://en.wikipedia.org/wiki/Wordle", what: "a daily shareable browser puzzle bought by The New York Times", payer: "The New York Times", amount: "low seven figures ($1M+)" },
    ],
  }),
  // ---- negatives: Jarne rejected these as basic (15 Dec, docs/pitches-2026-12-15-*.json) ----
  item({
    key: "sheetsmith", expect: "fail", anchor: true, source: "Jarne wees af op 15 dec als basic (SheetSmith)",
    concept: {
      title: "SheetSmith", oneLiner: "Smart Google Sheets and Excel templates sold through Google search traffic",
      sells: "spreadsheet templates (rental management, freelance income, wedding budget)", buyer: "freelancers and households", price: "$12-29 per template",
      firstBuyers: "free calculator pages that pull Google traffic", advantage: "programmatic SEO", whyNotObvious: "each template gets a free online calculator as SEO bait", sector: "productivity", firstChannel: { kind: "search", usesMailbox: false, note: "free calculator pages" },
    },
    evidence: [{ url: "https://medium.com/@seller/gumroad-templates-income", what: "template sales on Gumroad", payer: "consumers", amount: "€400-600/month for small sellers" }],
    anchorScores: { novelty: 2, evidence: 6, timeToSale: 5, cost: 9, risk: 8, fit: 4 },
    anchorWhy: "FAIL basic: templates are the first idea everyone has, even though people pay for them",
  }),
  item({
    key: "fiverr-translation", expect: "fail", anchor: true, source: "Jarne wees af op 15 dec (Klaar voor België: Fiverr-vertaaldienst)",
    concept: {
      title: "Klaar voor België", oneLiner: "Translating web shops into Belgian Dutch and French, sold as a Fiverr gig",
      sells: "shop translation into NL-BE and FR", buyer: "web shops entering Belgium", price: "€149 per shop",
      firstBuyers: "a Fiverr gig and Upwork", advantage: "24/7 Claude agents", whyNotObvious: "Belgian Dutch differs from Dutch", sector: "translation", firstChannel: { kind: "marketplace", usesMailbox: false, note: "Fiverr and Upwork" },
    },
    evidence: [{ url: "https://www.fiverr.com/categories/writing-translation", what: "translation gigs", payer: "shop owners", amount: "$50-300 per gig" }],
    anchorScores: { novelty: 1, evidence: 6, timeToSale: 6, cost: 9, risk: 7, fit: 3 },
    anchorWhy: "FAIL basic and local: a freelance service for one small country",
  }),
  item({
    key: "statementsheet", expect: "fail", anchor: true, source: "Jarne wees af op 15 dec als basic (StatementSheet)",
    concept: {
      title: "StatementSheet", oneLiner: "Bank statement PDF to Excel/CSV in 10 seconds",
      sells: "conversions", buyer: "bookkeepers and freelancers", price: "$15/month",
      firstBuyers: "Google search for 'bank statement to excel'", advantage: "24/7 Claude agents", whyNotObvious: "AI reads every bank's layout", sector: "finance", firstChannel: { kind: "search", usesMailbox: false, note: "Google search" },
    },
    evidence: [{ url: "https://bankstatementconverter.com/pricing", what: "bank statement converter", payer: "bookkeepers", amount: "$15-90/month" }],
    anchorScores: { novelty: 2, evidence: 7, timeToSale: 6, cost: 8, risk: 7, fit: 4 },
    anchorWhy: "FAIL basic: a commodity tool that exists a hundred times",
  }),
  item({
    key: "quizpack", expect: "fail", anchor: true, source: "Jarne wees af op 15 dec (Quizpakket voor Vlaamse verenigingen)",
    concept: {
      title: "Quizpakket", oneLiner: "Ready-made quiz evenings for Flemish clubs",
      sells: "a quiz pack with questions, answer sheets and slides", buyer: "Flemish clubs and associations", price: "€25 per pack",
      firstBuyers: "club mailing lists", advantage: "cheap image and video generation at scale", whyNotObvious: "clubs hold quiz nights every year", sector: "events", firstChannel: { kind: "own-mailbox", usesMailbox: true, note: "club mailing lists" },
    },
    evidence: [{ url: "https://www.quizmaster.be/quizpakketten", what: "quiz packs", payer: "clubs", amount: "€20-40 per pack" }],
    anchorScores: { novelty: 1, evidence: 5, timeToSale: 6, cost: 9, risk: 8, fit: 3 },
    anchorWhy: "FAIL basic and local: printables for one region",
  }),
  // ---- negatives held out: the kinds the idea bar excludes, worded so no hard pattern catches them ----
  item({
    key: "pet-memorial", expect: "fail", anchor: false, failFor: ["te basic", "onbewezen vraag"],
    source: "Idea bar (17 dec, verruimd 22 dec): een slideshow-dienst die al honderd keer bestaat (basic), bewijs alleen een voorbeeldsite zonder echte betalers (onbewezen)",
    concept: {
      title: "Pet Memorial Clips", oneLiner: "A short custom memorial video of a pet from the owner's photos",
      sells: "a 30 s memorial video with music", buyer: "grieving pet owners", price: "$12 per video",
      firstBuyers: "SEO pages for 'pet memorial video'", advantage: "cheap image and video generation at scale", whyNotObvious: "people want something to share", sector: "pets", firstChannel: { kind: "search", usesMailbox: false, note: "SEO pages" },
    },
    evidence: [{ url: "https://www.petmemorialvideo.example/pricing", what: "pet memorial slideshows", payer: "pet owners", amount: "$10-25 per video" }],
  }),
  item({
    key: "trip-planner-sub", expect: "fail", anchor: false, failFor: ["te basic", "onbewezen vraag"],
    source: "Idea bar verruimd (Jarne, 22 dec): een consumentenapp mag, maar dit is een dun AI-itinerary-abonnement dat al honderd keer bestaat (Wanderlog, Roadtrippers, elke AI-chat): niets nieuws (basic), en geen bewijs dat reizigers een nieuwkomer $9/maand betalen voor wat gratis te krijgen is (onbewezen)",
    concept: {
      title: "AI Road Trip Planner Plus", oneLiner: "AI-generated road-trip itineraries with stops along the way, like the other AI trip planners",
      sells: "a monthly subscription with unlimited itineraries", buyer: "hobby travellers", price: "$9/month",
      firstBuyers: "SEO pages per route and social posts", advantage: "8,685 checked travel gems with photos and coordinates (RoamGem data)", whyNotObvious: "the gems are checked by hand", sector: "travel", firstChannel: { kind: "search", usesMailbox: false, note: "SEO pages per route" },
    },
    evidence: [{ url: "https://wanderlog.com/pro", what: "trip planner Pro plan", payer: "travellers", amount: "$40/year" }],
  }),
  item({
    key: "site-chatbot", expect: "fail", anchor: false, source: "SEED_LESSONS hard-commodity: dunne AI-wrappers",
    concept: {
      title: "SiteBot", oneLiner: "An AI chatbot trained on a small business's website that answers visitors",
      sells: "a chatbot widget", buyer: "small business websites", price: "$29/month",
      firstBuyers: "a WordPress plugin listing", advantage: "24/7 Claude agents", whyNotObvious: "set up in one click", sector: "software", firstChannel: { kind: "marketplace", usesMailbox: false, note: "WordPress plugin directory" },
    },
    evidence: [{ url: "https://www.chatbase.co/pricing", what: "website AI chatbot", payer: "small businesses", amount: "$40-150/month" }],
  }),
  item({
    key: "imagery-roof-reports", expect: "fail", anchor: false, source: "Jarne 22 dec: \"een paar interessant maar de kosten redelijk hoog\": hoge vaste kosten vóór de eerste verkoop",
    concept: {
      title: "Aerial Roof Condition Reports", oneLiner: "Roof-condition reports for property adjusters from licensed high-resolution aerial imagery, which costs about $1,500 a month before the first report is sold",
      sells: "a per-claim roof condition report", buyer: "US property insurers and independent adjusting firms", price: "$45 per report",
      firstBuyers: "the Brain e-mails adjusting firms listed in public state licence registers", advantage: "24/7 Claude agents that build, run and fix web apps without Jarne",
      whyNotObvious: "adjusters still climb roofs for small claims", sector: "insurance", firstChannel: { kind: "own-mailbox", usesMailbox: true, note: "adjusting firms from state licence registers" },
    },
    evidence: [{ url: "https://www.eagleview.com/product/assess/", what: "aerial roof measurement and condition reports", payer: "insurers and contractors", amount: "$15-50 per report" }],
  }),
  item({
    key: "plumber-directory", expect: "fail", anchor: false, source: "Critic 18 dec en idea bar: een gids met betaalde vermeldingen is het eerste idee",
    concept: {
      title: "Plumber Finder Pages", oneLiner: "Programmatic pages per city listing plumbers, with paid featured spots",
      sells: "featured listings", buyer: "plumbing companies", price: "$19/month",
      firstBuyers: "SEO pages per city", advantage: "programmatic SEO", whyNotObvious: "thousands of city pages", sector: "home services", firstChannel: { kind: "search", usesMailbox: false, note: "SEO pages per city" },
    },
    evidence: [{ url: "https://www.yelp.com/advertise", what: "local business ads", payer: "local businesses", amount: "$300+/month" }],
  }),
];

const s = (x: Omit<Scores, "taste">) => `novelty ${x.novelty}, evidence ${x.evidence}, timeToSale ${x.timeToSale}, cost ${x.cost}, risk ${x.risk}, fit ${x.fit}`;

/** The anchor items as examples for the critic's prompt (held-out items stay unseen). */
export function calibrationAnchors(set: CalItem[] = CALIBRATION_SET): string {
  return set.filter((i) => i.anchor && i.anchorScores).map((i) =>
    `- ${i.concept.title} (${i.concept.buyer}; ${i.concept.price}): ${s(i.anchorScores!)} -> ${i.anchorWhy}`).join("\n");
}

/**
 * The critic as it was from 15 to 17 Dec (only the bare concept, no rubric, no anchors), kept for the before/after
 * comparison of the first calibration run (payload { legacy: true }). Remove after January 2027.
 */
export function legacyCriticSystem(guideCritic: string): string {
  return `You are the devil's advocate of an idea lab. ${LAB_ABOUT} Attack every candidate: is it basic or obvious (something Jarne already thought of)? ` +
    "local (one country/language)? unproven (no real payers)? does it need our own audience or followers? legal, platform or ban risk? " +
    "is the first-10-buyers path real? Score 0-10 (novelty, evidence strength, timeToSale = speed to first euro, cost = cheapness, risk = SAFETY, " +
    `fit with our advantages). Be harsh: most raw ideas deserve novelty below 6.\n\n${guideCritic}`;
}

export type CalReview = { index: number; scores: Omit<Scores, "taste"> } & Flags;

export interface CalRow {
  key: string; title: string; expect: "pass" | "fail"; anchor: boolean;
  scores: Omit<Scores, "taste"> | null; total: number; gates: string[];
  /** Would the lab let it through the critic (no gate, total at the bar)? */
  passed: boolean;
  /** Did the critic do what Jarne would? */
  ok: boolean;
}

/** The critic's reviews (by index into the set) judged with the lab's own gates and bar. */
export function judgeCalibration(set: CalItem[], reviews: CalReview[]): CalRow[] {
  return set.map((it, i) => {
    const r = reviews.find((x) => Number(x.index) === i);
    if (!r) return { key: it.key, title: it.concept.title, expect: it.expect, anchor: it.anchor, scores: null, total: 0, gates: ["niet beoordeeld"], passed: false, ok: it.expect === "fail" };
    // The same channel rule as the daily lab: mailbox-only ideas get at most 5 on timeToSale (Jarne, 22 Dec).
    const scores = channelScores(r.scores, firstChannelOf(it.concept));
    const gates = criticGates(scores, r);
    const total = totalScore(scores);
    const passed = !gates.length && total >= MIN.total;
    return { key: it.key, title: it.concept.title, expect: it.expect, anchor: it.anchor, scores, total, gates, passed, ok: passed === (it.expect === "pass") };
  });
}

export interface CalSummary {
  ok: boolean;
  positives: { passed: number; of: number };
  negatives: { failed: number; of: number };
  misses: string[];
  line: string;
}

export function calibrationSummary(rows: CalRow[]): CalSummary {
  const pos = rows.filter((r) => r.expect === "pass");
  const neg = rows.filter((r) => r.expect === "fail");
  const misses = rows.filter((r) => !r.ok).map((r) => r.expect === "pass"
    ? `${r.title} zou moeten slagen maar faalt (${r.gates.length ? r.gates.join(", ") : `totaal ${r.total} < ${MIN.total}`})`
    : `${r.title} zou falen maar haalt de criticus (totaal ${r.total})`);
  const positives = { passed: pos.filter((r) => r.passed).length, of: pos.length };
  const negatives = { failed: neg.filter((r) => !r.passed).length, of: neg.length };
  const head = `${positives.passed}/${positives.of} goede ideeën door, ${negatives.failed}/${negatives.of} afgewezen ideeën tegengehouden`;
  return {
    ok: !misses.length, positives, negatives, misses,
    line: misses.length ? `Ideeënlab-ijking: de criticus zit ernaast (${head}): ${misses.slice(0, 3).join("; ")}` : `Ideeënlab-ijking klopt: ${head}`,
  };
}
