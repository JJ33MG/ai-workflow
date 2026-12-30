import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { config } from "./config.js";
import { PRINTABLE, productType } from "./lib/catalog.js";
import { designUrl } from "./lib/design.js";
import { db } from "./db.js";

/** The Etsy downloads' names (their code, lib/digital.ts, is archived since 16 Dec; old listings still show them). */
const DIGITAL_LABELS: Record<string, string> = {
  coloring: "Kleurplaten (download)",
  activity: "Activiteitenpakket kids (download)",
  planner: "Planner (download)",
};

/** Dutch name of a product type for the dashboard, including printables and downloads. */
function productLabel(type: string): string {
  if (type === PRINTABLE.id) return PRINTABLE.label;
  const kind = type.startsWith("digital-") ? DIGITAL_LABELS[type.slice(8)] : undefined;
  return kind ?? productType(type)?.label ?? type;
}

// Every business the company runs or plans to run (from the build brief).
// Agents point at a business with `businessId`; revenue and costs of a business
// are the sales and costs recorded by its agents.

export interface Product {
  id: string;
  title: string;
  status: string; // draft | uploaded | active | failed …
  priceCents: number;
  currency: string;
  /** Inline image (sanitised SVG design) or URL. */
  image?: string;
  detail?: string;
  createdAt: Date;
  salesCount: number;
}

export type BusinessStatus = "active" | "parked" | "stopped";

/**
 * A business's own website or store listing (Jarne, 15 Dec: "alle bedrijvenwebsites moeten gepusht worden op ieder zijn
 * eigen manier"). Every business with one gets its own marketing & SEO strategist (lib/siteMarketing.ts), without edits
 * elsewhere. "website": the strategist reads the site's robots.txt, sitemap and a capped sample of pages on this host only.
 * "store-listing": `url` is the publisher's page; the listings are derived (the Datawinkel: our public Actors, from
 * productions/apify/actors.json and Apify's public API under `owner`).
 */
export interface SiteDef {
  kind: "website" | "store-listing";
  url: string;
  /** Paths (or "#fragment") of the pages that earn: the planner, the order form. Other pages should link to one. */
  moneyPaths?: string[];
  /** Store listings: the publisher's user name on the store. */
  owner?: string;
  /** Only these pages (no sitemap crawl), e.g. a game's page on a portal. */
  pages?: string[];
}

export interface BusinessDefinition {
  id: string;
  name: string;
  kind: string;
  description: string;
  phase: number;
  /** Channels it sells or publishes on. */
  channels: string[];
  /** Monthly revenue target range from the brief, in EUR cents. */
  targetCents: [number, number];
  /** What its agent will do; shown for planned businesses. */
  plan: string;
  /**
   * Jarne decides what runs (15 Dec, pitch "Opruimen"). "stopped": no more work at all; "parked": on hold, its code kept
   * for later. Missing = active. Agents of a business that is not active are paused at startup (lib/businessGate.ts),
   * the scheduler, the worker and chat skip their tasks, and the dashboard shows it apart with the reason. Its history
   * (sales, costs, products) stays. Reversible: remove the status (or set "active") and restart.
   */
  status?: BusinessStatus;
  /** With a status: the day it took effect (YYYY-MM-DD) and why, one Dutch line ("Jarne 15 dec: …"). */
  statusSince?: string;
  statusReason?: string;
  /**
   * Tasks ("agentId:type") that keep running while the business is stopped, e.g. handling an order that still comes in
   * through listings that stay online. Everything else of its agents is skipped.
   */
  keepRunning?: string[];
  /** Still launching (why, in Dutch): costs without revenue count as an investment, not as a stop candidate. */
  launching?: string;
  /** Online without an agent of its own (e.g. a YouTube channel Jarne posts to): the day it went live. */
  liveSince?: string;
  /** Where to see it online. */
  links?: { label: string; url: string }[];
  /** Its own website or store listing, for its marketing & SEO strategist. */
  site?: SiteDef;
  products?: () => Promise<Product[]>;
  /** Exact count per status over all products (products() shows only the newest). */
  productCounts?: () => Promise<Record<string, number>>;
}

function countBy(rows: { status: string }[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) out[r.status] = (out[r.status] ?? 0) + 1;
  return out;
}

export const BUSINESSES: BusinessDefinition[] = [
  {
    id: "etsy-pod",
    name: "Etsy-winkel",
    kind: "Print-on-demand",
    description: "Tekstontwerpen voor cadeau-niches op mokken, shirts, hoodies, tassen, posters en printbare posters; verkocht op Etsy, gedrukt en verstuurd door Printful.",
    phase: 1,
    channels: ["Etsy", "Printful"],
    targetCents: [1_000_00, 2_000_00],
    plan: "Niches zoeken, ontwerpen en listings maken, publiceren via Etsy, laten drukken door Printful.",
    status: "stopped",
    statusSince: "2026-12-15",
    statusReason: "Jarne 15 dec: Etsy gestopt; geen nieuwe listings, SEO, posts of pins meer. De listings blijven staan; een bestelling wordt nog afgehandeld.",
    // Listings stay online on Etsy (nothing deleted), so a buyer can still order: the order is still picked up, sent to
    // Printful and its tracking passed on. Nothing else of the shop runs.
    keepRunning: ["etsy-pod:sync_sales", "etsy-pod:fulfil_receipt", "etsy-pod:sync_shipments"],
    productCounts: async () => countBy(await db.listing.findMany({ select: { status: true } })),
    products: async () => {
      const listings = await db.listing.findMany({ orderBy: { createdAt: "desc" }, take: 120 });
      const sales = await db.sale.findMany({ where: { source: "etsy" }, select: { data: true } });
      const soldByListing = new Map<string, number>();
      for (const s of sales) {
        const tx = (s.data as { transactions?: { listing_id: number; quantity: number }[] } | null)?.transactions ?? [];
        for (const t of tx) soldByListing.set(String(t.listing_id), (soldByListing.get(String(t.listing_id)) ?? 0) + t.quantity);
      }
      return listings.map((l) => ({
        id: l.id,
        title: l.title,
        status: l.status,
        priceCents: l.priceCents,
        currency: l.currency,
        image: l.designSvg
          ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(l.designSvg)}`
          : l.productType.startsWith("digital-") && l.designFile
            ? designUrl(l.designFile)
            : (l.imageUrl ?? undefined),
        detail: l.source === "etsy" ? "Uit je Etsy-winkel" : `${productLabel(l.productType)} · ${l.niche}`,
        createdAt: l.createdAt,
        salesCount: l.etsyListingId ? (soldByListing.get(l.etsyListingId) ?? 0) : 0,
      }));
    },
  },
  {
    id: "copy-trade",
    name: "Copy-trade (test op papier)",
    kind: "Trading-test",
    description: "Volgt de beste traders van FOMO 21 dagen op papier en vergelijkt 4 strategieën met gewoon SOL vasthouden. Er gaat geen geld in.",
    phase: 1,
    channels: ["FOMO (alleen lezen)", "DexScreener-prijzen"],
    targetCents: [0, 0],
    plan: "3 weken papieren test met een dagrapport op Telegram. Alleen als een strategie duidelijk wint, vraagt de Brain Jarne om live te gaan met het minimumbedrag en een harde limiet.",
    // Jarne, 22 Dec ("Ja, bouw deze belegger"): parked as money manager; the robo-investor under `beleggen` replaces it
    // (docs/robo-belegger-ontwerp-dec-2026.md). This pauses copytrade, learner and swing (FOMO feed, wallet and
    // Hyperliquid polls, the Helius-heavy wallet refresh, the memecoin paper portfolio). Code and history stay.
    status: "parked",
    statusSince: "2026-12-22",
    statusReason:
      "Jarne 22 dec: geparkeerd als geldbeheerder. Na 3+ weken papier geen winst na kosten (alle strategieën in het rood, model AUC 0,53 = gokken), memecoins vol oplichting, en de wallets-bron vond 0 van 131 goede wallets voor ~4.200 Helius-credits per dag. De rustige robo-belegger onder Beleggen neemt het over. Code en geschiedenis blijven; echt geld blijft uit.",
    // live_stop keeps the emergency stop for real money usable; advice_review checks the radar's stock and crypto
    // calls (business beleggen) that the learner's journal holds.
    keepRunning: ["copytrade:live_stop", "learner:advice_review"],
  },
  {
    id: "beleggen",
    name: "Beleggingsradar (eigen beleggingen)",
    kind: "Beleggen",
    description: "De rustige belegger (sinds 22 dec, eerst op papier, dan de Trading 212-demo): een bedrag in brede euro-ETF's volgens een vast profiel, in balans gehouden, met een trendfilter, en elke beslissing met een reden; echt geld pas na jouw akkoord. Daarnaast scant de Brain alle grote beursbedrijven in de VS en Europa op groei, winst, prijs, trend en aankopen door bestuurders, en legt de top uit met de risico's. Hij verdeelt je stortingen volgens je plan (85% brede ETF, hoogstens 15% losse bedrijven, 4% per bedrijf) en waarschuwt bij wat je hebt. Hij koopt nooit zelf; geen advies.",
    phase: 1,
    liveSince: "2026-12-01",
    channels: ["SEC (officiële cijfers VS)", "Yahoo (koersen en Europese cijfers)"],
    targetCents: [0, 0],
    plan: "Elke zondag een scan met de top op Telegram en in Beleggen; elke werkdag een controle van wat je hebt. Jij beslist en koopt zelf bij je broker.",
  },
  {
    id: "kdp-coloring",
    name: "Kleurboeken",
    kind: "Zelfpublicatie",
    description: "Kinderkleurboeken, gedrukt op bestelling en verkocht op Amazon via Kindle Direct Publishing.",
    phase: 2,
    channels: ["Amazon KDP"],
    targetCents: [0, 0],
    plan:
      "Thema's kiezen, kleurplaten tekenen, het printklare binnenwerk en de omslag maken, plus titel, beschrijving en zoekwoorden. " +
      "Jarne uploadt elk boek in KDP (geen koppeling mogelijk; KDP staat een paar nieuwe boeken per dag toe).",
    status: "parked",
    statusSince: "2026-12-15",
    statusReason: "Jarne 15 dec: geparkeerd; de tekenstraat (kleurplaten, binnenwerk, omslag) blijft voor een nieuw product.",
    productCounts: async () => countBy(await db.coloringBook.findMany({ select: { status: true } })),
    products: async () => {
      const books = await db.coloringBook.findMany({ orderBy: { createdAt: "desc" }, take: 40 });
      return Promise.all(
        books.map(async (b) => {
          let image: string | undefined;
          try {
            const cover = await readFile(path.resolve(config.storageDir, "books", b.id, "cover-front.jpg"));
            const thumb = await sharp(cover).resize(360).jpeg({ quality: 70 }).toBuffer();
            image = `data:image/jpeg;base64,${thumb.toString("base64")}`;
          } catch {
            // no cover yet (still drawing, or failed)
          }
          const pages = (b.pages as { status: string }[]).filter((p) => p.status === "ok").length;
          return {
            id: b.id,
            title: b.title,
            status: b.status,
            priceCents: b.priceCents,
            currency: b.currency,
            image,
            detail: `${b.theme} · ages ${b.ageRange} · ${pages} pictures`,
            createdAt: b.createdAt,
            salesCount: 0, // KDP has no sales API; sales are entered from the KDP report
          };
        }),
      );
    },
  },
  {
    id: "dropshipping",
    name: "Dropshipping",
    kind: "Webwinkel",
    description: "Webwinkels met trending producten die de leverancier zelf verstuurt.",
    phase: 3,
    channels: ["Shopify (or alternative)", "Ads"],
    targetCents: [5_000_00, 6_000_00],
    plan: "Producten kiezen, de winkel bouwen en bijhouden, teksten en advertenties schrijven, marges bewaken.",
    status: "stopped",
    statusSince: "2026-12-15",
    statusReason: "Jarne 15 dec: geschrapt; nooit gestart.",
  },
  {
    // Jarne, 12 Dec: eBay dropped (its agent is retired, agents/retired.ts); kept here only so it shows as stopped.
    id: "ebay",
    name: "eBay",
    kind: "Marktplaats",
    description: "Dezelfde producten als de Etsy-winkel, ook op eBay; Printful drukte en verstuurde.",
    phase: 1,
    channels: ["eBay"],
    targetCents: [0, 0],
    plan: "Gestopt.",
    status: "stopped",
    statusSince: "2026-12-12",
    statusReason: "Jarne 12 dec: eBay gestopt.",
  },
  {
    // Jarne, 1 Dec: two YouTube channels, made by Claude in the night sessions; Jarne approves and uploads.
    id: "cartoon-content",
    name: "The Sticks (YouTube)",
    kind: "YouTube-kanaal",
    description: "Een tekenfilmserie over één vaste familie (Rob, Lena, Mia, Finn en hond Biscuit), verteld door de kleine Finn (6). Shorts van ongeveer 1 minuut die op elkaar voortbouwen; elke aflevering heeft een afloop en een betekenis.",
    phase: 4,
    liveSince: "2026-12-01",
    links: [{ label: "Kanaal @TheSticksuk", url: "https://www.youtube.com/@TheSticksuk" }],
    channels: ["YouTube Shorts", "TikTok", "Instagram Reels"],
    targetCents: [0, 0],
    plan: "21 dec: elke dag één Short om 18:45 (Praag), gecontroleerd door de tweede agent en dan vanzelf geplaatst (autonomie, 12 dec); seriebijbel in docs/the-sticks. Beslismoment 17 feb 2027 (Jarne, 17 dec): stoppen alleen als het kanaal dan nog zwak is. Hoeveel er online kwam en hoeveel weergaven staat hierboven uit de echte cijfers.",
  },
  {
    id: "black-box-files",
    name: "History's Bad Endings (YouTube, was The Black Box Files)",
    kind: "YouTube-kanaal",
    description: "Lange, getekende geschiedenisvideo's over hoe beruchte mensen (tirannen, corrupte pausen, piraten, verraders) aan hun einde kwamen: spannend, met droge humor en zo in beeld verteld dat je het ook zonder geluid begrijpt.",
    phase: 4,
    liveSince: "2026-12-01",
    links: [{ label: "Het kanaal", url: "https://www.youtube.com/channel/UC5DYxiXGSOJ3KqFKuWqyUrg" }],
    channels: ["YouTube (lange video's)"],
    targetCents: [0, 0],
    plan: "29 dec (Jarne): nieuw onderwerp en nieuwe naam; de dierenvideo's zijn gestopt. Eerst een korte proef in de nieuwe beeldstijl, na zijn ja de lange video's. Beslismoment 17 feb 2027.",
  },
  {
    id: "whatif",
    name: "What If (YouTube)",
    kind: "YouTube-kanaal",
    description: "Gezichtsloos YouTube-kanaal met 'What if…'-video's: één vraag, echt uitgerekend (natuurkunde, aarde, ruimte), als simulatie in een eigen stijl. Show-format, werkt in elke taal.",
    phase: 4,
    links: [{ label: "Kanaal What If", url: "https://www.youtube.com/channel/UCXzgf3aW18FJpQ-9ZVr-m3w" }],
    channels: ["YouTube Shorts", "YouTube (lange compilatie per week, sinds 21 dec)"],
    targetCents: [0, 5000],
    plan: "Het sterkste kanaal (sinds 18-19 dec rond 1.000 weergaven per Short). 21 dec (Jarne): 3 Shorts per dag, elke berekening nagerekend en met de aannames en bronnen; elke Short eindigt met een abonneer-zin; elke week één lange 16:9-compilatie van die week (hoofdstukken, thumbnail, bronnen) voor kijkuren. Na de controle van de tweede agent vanzelf online (autonomie, 12 dec).",
  },
  {
    id: "clipping",
    name: "Clipping (Content Rewards)",
    kind: "Korte video's tegen betaling per weergave",
    description: "Korte clips uit het materiaal van betaalde campagnes op Content Rewards (Whop), gepost op een eigen kanaal; betaald per 1.000 geverifieerde weergaven (meestal $0,50 tot $2).",
    phase: 4,
    channels: ["YouTube Shorts (clipzss)"],
    targetCents: [0, 5000],
    plan: "21 dec: elke nacht YouTube-clips (privé geüpload) en Instagram-reels, elke clip een ander moment met eigen tekst, binnen de regels van de campagne; welke campagnes nu lopen staat op Clips indienen. Jarne zet een YouTube-clip openbaar en dient hem in binnen 30 minuten; de reels gaan na de controle vanzelf online om 12:50, 17:50 en 20:50 (Praag). Aparte accounts, nooit RoamGem of de YouTube-kanalen.",
    // Jarne, 29 Dec ("Ja, houdt gewoon vrij voor een nieuw onderwerp"): no new clips, reels or submissions; the channel waits.
    status: "stopped",
    statusSince: "2026-12-29",
    statusReason: "Jarne 29 dec: clipping gestopt. 868 YouTube-weergaven, 0 abonnees, geen inkomsten, en het campagnemateriaal was op. Het YouTube-kanaal clipzss gaat sinds 30 dec naar PlotFlight; de oude clips tellen daar niet mee.",
  },
  {
    // Jarne, 9 Dec: browser games built with Claude, published on CrazyGames (ad revenue share after Full Launch).
    id: "games",
    name: "Browsergames (CrazyGames)",
    kind: "Spellen",
    description: "Eigen kleine browsergames, met Claude gebouwd en gepubliceerd op CrazyGames. Eerste spel: Gravity Toss (een rode bal op 8 werelden met hun echte zwaartekracht, 24 levels).",
    phase: 4,
    links: [{ label: "Gravity Toss (speelbaar)", url: "https://claude.ai/artifact/GhhcDK9DyQf7U4QiPwZ6wW" }],
    channels: ["CrazyGames (Basic Launch, dan Full Launch)", "Later eventueel Poki"],
    targetCents: [0, 5000],
    plan: "Welk spel ingediend, afgewezen of klaar is, staat hierboven uit games.json. Basic Launch = 7 tot 21 dagen bij een klein publiek zonder inkomsten; goede cijfers geven Full Launch en een deel van de advertentie-inkomsten. Daarna één goed spel tegelijk, gekozen op de cijfers van het vorige.",
  },
  {
    // Jarne, 30 Dec ("A voor stem"; put episode 1 online himself): English history sleep podcast on Spotify.
    id: "slow-lamplighter",
    name: "The Slow Lamplighter (slaappodcast)",
    kind: "Podcast",
    description: "Engelse slaappodcast op Spotify: echte geschiedenis, traag verteld met een gratis AI-stem (dat staat er eerlijk bij). Aflevering 1 staat sinds 30 december online.",
    phase: 4,
    links: [
      { label: "De show op Spotify", url: "https://open.spotify.com/show/5s930yygRZZJcok0FwjuJP" },
      { label: "Nieuwe aflevering of cijfers (Spotify for Creators)", url: "https://creators.spotify.com" },
    ],
    channels: ["Spotify"],
    targetCents: [0, 5000],
    plan: "Betaalde abonnementen kunnen vanaf 3 afleveringen, 100 luisteraars en 100 luisteruren in 30 dagen. Aflevering 2 wordt geschreven. Oordeel op 28 februari: minder dan 100 luisteraars en 100 uur per maand, dan stoppen we.",
  },
  {
    // Jarne, 15 Dec (pitch "Datawinkel voor AI-bouwers"): "begin met de datawinkel … dat ik geen koper zelf moet benaderen".
    id: "apify-store",
    name: "Datawinkel (Apify Store)",
    kind: "Data-robots (Actors) voor AI-bouwers",
    description: "Kleine data-robots op de Apify Store: kopers (AI-bouwers, reisapps, logistiek) vinden ze zelf in de Store en betalen per resultaat; Apify houdt 20% en de rekenkosten, wij krijgen de rest. Alleen open data met toelatende voorwaarden (OpenStreetMap, Wikipedia/Wikidata), geen persoonsgegevens, geen logins.",
    phase: 4,
    channels: ["Apify Store (betalen per resultaat)"],
    targetCents: [5_000, 50_000],
    liveSince: "2026-12-15",
    site: { kind: "store-listing", url: "https://apify.com/waypoint-data", owner: "waypoint-data" },
    plan: "Eerst Top Sights Ranked ($2 per 1.000) en Places Along a Route ($1,50 per 1.000). Na publicatie elke week de gebruikers en runs bekijken; wat aanslaat krijgt broertjes (zelfde bron, andere vraag). Onderhoud: de testen draaien bij elke wijziging; de bronnen zijn officiële API's die zelden veranderen.",
  },
  {
    // Jarne, 15 Dec (pitch "Crash Explainer"): "we kunnen het gewoon met e-mails doen … maar eerst de eerste paar zelf bekijken".
    id: "crash-explainer",
    name: "Crash Explainer",
    kind: "B2B-dienst (animaties)",
    description: "Illustratieve 2D/3D-animaties van verkeersongevallen voor Engelstalige letselschadekantoren (VS eerst): $390 per video, binnen 72 uur, altijd gelabeld \"Illustrative animation\" en alleen gebouwd uit de feiten van het kantoor.",
    phase: 4,
    channels: ["crashexplainer.com", "Koude e-mail VS, VK, Ierland, Canada volgens de landentabel (sinds 21 dec weer aan: 20 per dag per mailbox, naar 50 in 14 dagen)"],
    targetCents: [0, 180_000],
    liveSince: "2026-12-15",
    plan: "21 dec (Jarne): versturen weer aan na de pauze (de cijfers beginnen opnieuw op 21 dec). Elk adres eerst gecontroleerd (adres op de eigen site van het kantoor, MX, geen gebouncet domein) en elke conceptmail gelezen voor hij vertrekt; eerste mail v2 voor letselschadeadvocaten in A/B tegen v1. 20 mails per dag per mailbox, naar 50 in 14 dagen; automatische pauze bij 3% harde bounces per mailbox of 5% samen. Stripe-betalingen staan bovenaan Jarnes to-do.",
    links: [{ label: "Aanbodpagina", url: "https://crashexplainer.com" }],
    // #quote: the product failure page's own quote form is its money path (SEO audit 22 Dec flagged it as "no money link").
    site: { kind: "website", url: "https://crashexplainer.com", moneyPaths: ["#order", "#quote"] },
    // The 30-day deletion of case files is a promise to the firms: it keeps running if the business is stopped or parked.
    keepRunning: ["crash-explainer:purge_files"],
  },
  {
    // Jarne, 24 Dec (on the drone-free flyover proof): "begin maar te bouwen aan de website; heel veel mensen kunnen dit
    // gebruiken, zowel grote vastgoedbedrijven als particulieren; de marketing en de SEO gaan heel belangrijk zijn; cold
    // e-mails ook; en Fiverr en Upwork". Name chosen by Jarne: "Plot flight is good." `site` is added once plotflight.com
    // is live, so its marketing + SEO strategist starts on a real site.
    id: "plotflight",
    name: "PlotFlight",
    kind: "Dienst (3D-perceelvideo's)",
    description: "3D-flyovervideo's van percelen en woningen zonder drone, gemaakt uit officiële open kaartdata (kadaster, lidar-hoogte, luchtfoto's), met een fiche van 1 pagina met per feit de bron (overstromingszone, bebouwbaar deel, wegfront, bodem, waarde en belasting, voorzieningen). Per land de eigen bronnen en regels. Bundels voor makelaars en grondbeleggers, per woning of perceel voor particulieren.",
    phase: 3,
    site: { kind: "website", url: "https://plotflight.com", moneyPaths: ["/order", "/nl/bestellen"] },
    channels: ["plotflight.com (live sinds 25 dec)", "Google Ads voor grond in 4 Amerikaanse staten (sinds 28 dec, €8 per dag, hoogstens €168)", "Koude e-mail naar kleine grondkantoren vanuit hello@plotflight.com (sinds 28 dec, 5 per dag)", "Fiverr (gig live sinds 29 dec), Upwork later", "SEO (land listing video, drone video for land, per staat en per land)", "YouTube-kanaal PlotFlight (het vroegere kanaal clipzss; start 30 dec)", "Instagram @plotflight (het vroegere clipssz83, sinds 30 dec)", "Meta- en YouTube-reclame binnen een budget van Jarne"],
    targetCents: [0, 150_000],
    liveSince: "2026-12-25",
    plan: "Proefvideo Blanco County (Texas) goedgekeurd als basis (24 dec); v2 met extra perceelinfo en fiche in de maak. Daarna: site (Jarne kiest uit 3 stijlen), Stripe-betaallinks, bestelformulier, voorbeeldgalerij, SEO-pagina's; Fiverr/Upwork-gigs; koude mail; per bestelling een volledig dossier volgens de regels van dat land (CLAUDE.md, Parcel videos).",
  },
  {
    id: "roadgem",
    name: "RoamGem",
    kind: "App",
    description: "RoamGem (voorheen Routify en RoadGem): de roadtrip-planner met gems onderweg, Plus-abonnementen en affiliate-links.",
    phase: 5,
    channels: ["RoamGem website/app", "Plus-abonnementen en Trip pass", "Affiliates (Travelpayouts: Tiqets, Klook, Localrent, GetRentacar, Airalo; DiscoverCars; SafetyWing-reisverzekering, 10% per aankoop, live sinds 5 dec; Booking.com via CJ in aanvraag)", "Betalingen via Stripe Managed Payments", "Sociale media (5 dec): YouTube RoamGem, Facebook-pagina RoamGem, Instagram @roam_gem, Pinterest (roamgem.com geclaimd); TikTok en X volgen", "Zoekmachines: Bing Webmaster Tools (5 dec, ChatGPT zoekt via Bing)"],
    targetCents: [0, 0],
    launching: "soft launch half december, harde lancering eind januari of februari",
    site: { kind: "website", url: "https://roamgem.com", moneyPaths: ["/plan", "/pricing"] },
    plan: "Soft launch half december met testers, harde lancering eind januari of februari; de stappen (en Jarnes 5 stappen van deze week, 21 dec) staan op de RoamGem-pagina. De RoamGem-agent haalt elk uur gebruikers, trips, Plus, kliks en de gem-bibliotheek op; elke dag 2 Shorts van 30-38 s op YouTube (beslismoment 17 feb 2027).",
  },
];

export const businessById = (id: string | null | undefined) => BUSINESSES.find((b) => b.id === id);

/** "active" unless the business says otherwise; unknown ids (and company-wide work, null) count as active. */
export const statusOf = (id: string | null | undefined): BusinessStatus => businessById(id)?.status ?? "active";

/** True unless Jarne stopped or parked the business. */
export const isActiveBusiness = (id: string | null | undefined) => statusOf(id) === "active";

/** Dutch, for the dashboard and logs: "Gestopt sinds 15 dec: Jarne 15 dec: …". Empty for an active business. */
export function statusLine(b: Pick<BusinessDefinition, "status" | "statusSince" | "statusReason">): string {
  if (!b.status || b.status === "active") return "";
  const word = b.status === "stopped" ? "Gestopt" : "Geparkeerd";
  const months = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(b.statusSince ?? "");
  const since = m ? ` sinds ${Number(m[2])} ${months[Number(m[1]) - 1]}` : "";
  return `${word}${since}${b.statusReason ? `: ${b.statusReason}` : ""}`;
}
