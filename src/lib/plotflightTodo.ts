// PlotFlight: what only Jarne can do (24 Dec, his to-do list for the launch), derived from the real state so a step
// disappears once it is done: the domain answering, the Stripe payment links saved in the Brain, the Resend key set.
// Steps nothing can prove are `manual` (ticked on Mijn to-do). Plain wording per the "Plain to-do wording" rule.
// 25 Dec (full check of Jarne's list): the mailbox is dringend, the three test mails of the proof order and the tax
// question for a bookkeeper are on the list.
import { promises as dns } from "node:dns";
import { getSetting } from "../db.js";
import { FILES_KEY_ENV, keyProblem } from "./crashFiles.js";
import type { JarneTodoItem } from "./jarneTodo.js";
import { HOUSE } from "./plotHouse.js";
import { mailboxProof } from "./plotSending.js";

export const BUSINESS_ID = "plotflight";

const LINK_LABEL: Record<string, string> = {
  home: "Home neighborhood video, $49", home_kit: "Home video + listing kit, $78", land: "Land parcel video, $99", land_kit: "Land video + listing kit, $128",
  bundle10: "10 videos, $390", bundle25: "25 videos, $790", plan5: "Agency plan, $149 per month (terugkerend abonnement)",
};

export interface PlotState { domainLive: boolean; payLinks: Partial<Record<string, string>>; resendKey: boolean; mailbox?: { live: boolean; error: string | null }; /** The house film (29 Dec): undefined = not asked here. */ house?: { live: boolean; filesKey: boolean }; /** PlotFlight's own Stripe key (30 Dec): undefined = not asked here. */ stripe?: { key: boolean; euro: boolean; error: string | null } }

export function plotflightTodo(s: PlotState): JarneTodoItem[] {
  const out: JarneTodoItem[] = [];
  if (!s.domainLive) out.push({
    id: "pf-domain", priority: "dringend", impact: 3, link: "https://domains.cloudflare.com/",
    title: "PlotFlight: koop het domein plotflight.com bij Cloudflare (ongeveer $10,46 per jaar)",
    detail: "Ga naar domains.cloudflare.com, zoek plotflight.com en koop het met je kaart. Zeg het daarna tegen Claude: hij koppelt het domein in Railway aan de Brain en geeft je de twee DNS-records (CNAME en TXT) om in Cloudflare te zetten, met de oranje wolk uit (DNS only).",
  });
  if (s.stripe && (!s.stripe.key || !s.stripe.euro || s.stripe.error)) out.push({
    id: "pf-stripe-key", priority: "dringend", impact: 3, link: "https://dashboard.stripe.com/apikeys",
    title: s.stripe.key ? "PlotFlight: de Stripe-sleutel in Railway werkt nog niet helemaal" : "PlotFlight: maak in Stripe een beperkte sleutel en zet hem in Railway als PLOTFLIGHT_STRIPE_KEY (5 min)",
    detail: `${s.stripe.error ? `Stripe zegt: ${s.stripe.error}. ` : ""}Daarmee zet de Brain zelf het eurobedrag op elke betaallink en ziet hij elke betaling bij PlotFlight meteen. 1. Open de link en kijk linksboven of je in het Stripe-account van PlotFlight zit. 2. Maak een beperkte sleutel (Create restricted key, of Create secret key met eigen rechten; nooit volledige toegang), naam "Agency Brain". 3. Zet alleen deze drie rechten aan: Prices op Write, Payment Links op Read, Checkout Sessions op Read. 4. Maak de sleutel aan, vul de code in die Stripe stuurt en kopieer de sleutel (hij begint met rk_live_). 5. Railway: service ai-workflow → Variables → New Variable, naam PLOTFLIGHT_STRIPE_KEY, waarde die sleutel, daarna Deploy. Nooit in de chat.`,
  });
  const missing = Object.keys(LINK_LABEL).filter((k) => !s.payLinks[k]);
  if (missing.length) out.push({
    id: "pf-stripe", priority: "dringend", impact: 3, link: "https://dashboard.stripe.com/payment-links",
    title: `PlotFlight: maak ${missing.length} ${missing.length === 1 ? "Stripe-betaallink" : "Stripe-betaallinks"} en stuur ze naar Claude`,
    detail: `In Stripe (liefst een eigen account "PlotFlight", linksboven je accountnaam → New account, zodat PlotFlight op het afschrift van de klant staat): Payment links → + New, één per product: ${missing.map((k) => LINK_LABEL[k]).join("; ")}. Stuur de links (gewone webadressen, niets geheims) naar Claude; hij zet ze in de Brain.`,
  });
  // 29 Dec: the house film may only be sold once it has its own payment link; the order route refuses to use another one.
  if (s.house && !s.payLinks.home_inside) out.push({
    id: "pf-stripe-house", priority: s.house.live ? "dringend" : "deze-week", impact: 3, doc: "plotflight-huisfilm-prijs", link: "https://dashboard.stripe.com/payment-links/create/standard-pricing",
    title: `PlotFlight: maak in Stripe de betaallink voor de woningfilm ($${HOUSE.price}) en plak hem op de PlotFlight-pagina (5 min)`,
    detail: `De prijs van $${HOUSE.price} is goedgekeurd (30 dec). 1. Open de link en kijk linksboven of je in hetzelfde Stripe-account zit als bij de andere PlotFlight-links. 2. Laat "Products or subscriptions" staan (niet "Customers choose what to pay"). 3. Kies "Add a new product": naam "House film, outside and inside", prijs ${HOUSE.price}, munt USD, eenmalig (One-off). Vraagt Stripe naar belasting, kies dan inbegrepen (inclusive). Klik op "Add product". 4. Zet geen maximum op het aantal betalingen ("Limit the number of payments" blijft uit) en voeg geen extra velden toe: het bestelnummer en het e-mailadres zet de Brain zelf achter de link. 5. Klik op "Create link" en kopieer het adres (begint met https://buy.stripe.com/). 6. Plak het op de pagina PlotFlight van de Brain, blok Betaallinks, vak "Woningfilm", en klik op Bewaren: https://ai-workflow-production-4c95.up.railway.app/dashboard/#plotflight. Dit punt verdwijnt dan vanzelf.`,
  });
  if (s.house && !s.house.filesKey) out.push({
    id: "pf-files-key", priority: s.house.live ? "dringend" : "deze-week", impact: 3, link: "https://railway.com/dashboard",
    title: `PlotFlight: zet ${FILES_KEY_ENV} in Railway, zodat klanten hun foto's veilig kunnen opladen (5 min)`,
    detail: `Zonder die sleutel bewaart de Brain geen foto's van klanten. 1. Open op je Mac het programma Terminal en typ: openssl rand -base64 32. Er komt één regel van 44 tekens die eindigt op =. 2. Railway → project van de Brain → service ai-workflow → Variables → New Variable: naam ${FILES_KEY_ENV}, waarde die regel → Add → Deploy. 3. Bewaar dezelfde regel in je wachtwoordkluis: zonder die sleutel kan niemand de foto's nog openen. Stuur hem nooit in de chat. Dezelfde sleutel beschermt de dossiers van Crash Explainer. Dit punt verdwijnt vanzelf.`,
  });
  if (!s.resendKey) out.push({
    id: "pf-resend", priority: "dringend", impact: 3, link: "https://resend.com/domains",
    title: "PlotFlight: laat de klantmails vertrekken (Resend: domein toevoegen en sleutel in Railway zetten)",
    detail: "Op resend.com/domains → Add Domain → plotflight.com; stuur de getoonde DNS-records naar Claude of zet ze in Cloudflare (subdomein send, DNS only). Maak daarna op resend.com/api-keys een sleutel met alleen toegang tot plotflight.com en zet die NIET in de chat maar in Railway: service ai-workflow → Variables → PLOTFLIGHT_RESEND_KEY → Deploy.",
  });
  out.push(
    // 25 Dec: the proof order pf_my3fea1ypaqt went through the whole path (confirmation, payment link, delivery); only
    // Jarne can see whether those mails really arrived. His address is never written here.
    { id: "pf-testmail", manual: true, priority: "dringend", impact: 3, section: "plotflight", link: "https://ai-workflow-production-4c95.up.railway.app/dashboard/#plotflight",
      title: "PlotFlight: kijk in de inbox van het adres dat je voor de proefbestelling gaf (ook in spam) of de 3 testmails zijn aangekomen, en zeg het tegen Claude (1 min)",
      detail: "Op 25 dec ging een proefbestelling door de hele klantweg: je hoort 3 mails van PlotFlight te hebben (bevestiging van de aanvraag, de betaallink, de levering met de video). Zeg tegen Claude welke er zijn, welke in spam zaten en of de links werken. Zolang dit niet bevestigd is, weten we niet of een echte klant zijn video krijgt. Druk daarna op Klaar." },
    // 25 Dec: dringend. hello@plotflight.com has no mailbox (the domain has no MX record), so a customer who answers a
    // PlotFlight mail gets a bounce, and no outreach to agents can start.
    // Later that day: no Klaar button any more; it goes once the Railway variables exist and the login test passed (lib/plotSending.ts).
    ...(s.mailbox?.live ? [] : [{ id: "pf-mailbox", priority: "dringend" as const, impact: 3, doc: "plotflight-mailbox",
      link: "https://workspace.google.com/business/signup/welcome?sku=businessstarter",
      title: "PlotFlight: maak de mailbox hello@plotflight.com aan bij Google Workspace Business Starter (40 min over 2 tot 4 dagen; €8,10 per maand, 14 dagen gratis)",
      detail: "Nu bestaat het adres niet: een klant die op een mail van PlotFlight antwoordt krijgt een foutmelding terug, en de Brain kan geen makelaars aanschrijven. Open de link: Business name PlotFlight, Region Czechia, bestaand domein plotflight.com, gebruikersnaam hello, Flexible Plan. Daarna stuurt Google je twee codes (domeinbevestiging en DKIM) die je in de chat aan Claude geeft; Claude zet alle DNS-records zelf in Cloudflare. Het app-wachtwoord zet je alleen in Railway: service ai-workflow → Variables → PLOTFLIGHT_MB1_PASS, nooit in de chat. Alle 7 stappen met links en knoppen staan onder 'Stappen lezen'. Dit punt verdwijnt vanzelf zodra de Brain op de mailbox kan inloggen." + (s.mailbox?.error ? ` Laatste inlogtest mislukt: ${s.mailbox.error}.` : "") }]),
    // 28 Dec: Jarne approved a Google Search test of €8 a day; the account needs the mailbox (its login, and answers to customers).
    // 28 Dec: Jarne switched the campaign on; the Brain cannot read Google Ads, so the clicks come from his screenshot.
    { id: "pf-google-ads", manual: true, priority: "deze-week", impact: 3, doc: "plotflight-ads", link: "https://ads.google.com/aw/campaigns",
      title: "PlotFlight: stuur Claude op woensdag 6 januari één schermafdruk van je Google-campagne (2 min)",
      detail: "De proef loopt sinds 28 dec: €8 per dag, hooguit €168, uiterlijk tot en met 17 januari. De aanvragen ziet de Brain zelf, de klikken en kosten niet. Vraagt Google om je identiteit te bevestigen, doe dat dan meteen: anders kunnen de advertenties stilvallen." },
    // 30 Dec: Google was never told about the site (Bing was); without this we cannot see whether Google shows it at all.
    { id: "pf-gsc", manual: true, priority: "dringend", impact: 3, link: "https://search.google.com/search-console/welcome",
      title: "PlotFlight: meld plotflight.com aan bij Google Search Console (5 min, gratis)",
      detail: "Zo vindt Google onze pagina's sneller en zien we op welke woorden mensen ons vinden. 1) Open de link en log in met hello@plotflight.com. 2) Kies links Domain (Domein), typ plotflight.com en klik Continue. 3) Vraagt Google om een TXT-record, stuur die tekst naar Claude (het is geen geheim): Claude zet hem erin en jij klikt daarna op Verify. 4) Open links Sitemaps, plak https://plotflight.com/sitemap.xml en klik Submit." },
    // 29 Dec: the gig is live (Jarne made it); Claude reads the inbox once the Fiverr connector is signed in.
    { id: "pf-fiverr", manual: true, priority: "deze-week", impact: 3, link: "https://claude.ai/customize/connectors",
      title: "PlotFlight: log de Fiverr-koppeling van Claude in met je PlotFlight-account en zet meldingen aan in de Fiverr-app (5 min)",
      detail: "Je gig staat live. Open de link, kies Fiverr en klik op Connect. Dan kan Claude de berichten van kopers lezen en antwoorden klaarzetten. Een snel antwoord helpt een nieuwe gig; de film afleveren doe jij op Fiverr, Claude maakt hem." },
    { id: "pf-upwork", manual: true, priority: "deze-week", impact: 1, link: "https://www.upwork.com/nx/signup/",
      title: "PlotFlight: maak een Upwork-profiel als agency \"PlotFlight\" (ID-controle, 20 min); Claude levert de teksten",
      detail: "Upwork vraagt je identiteit te bevestigen, daarom doe jij dit. De profieltekst en het aanbod zet Claude klaar om over te nemen." },
    { id: "pf-legal", manual: true, priority: s.mailbox?.live ? "deze-week" : "later", impact: s.mailbox?.live ? 3 : 1, link: "https://plotflight.com/terms",
      title: "PlotFlight: stuur Claude het straatadres (virtueel kantoor) en je IČO voor plotflight.com/terms, en lees de voorwaarden na (10 min, zodra je živnost er is)",
      detail: "Zonder straatadres mag de Brain geen enkele mail naar makelaars sturen (de Amerikaanse wet CAN-SPAM eist het in elke mail). Claude vulde zelf in: 14 dagen om een fout te melden, één gratis nieuwe versie bij een verkeerd perceel, aanvragen zonder bestelling na 12 maanden gewist. Zeg het als iets anders moet." },
    // 25 Dec: prices are tax-inclusive and the home product is renamed (done, not listed); what is left is advice.
    { id: "pf-tax-advice", manual: true, priority: "later", impact: 1, link: "https://dashboard.stripe.com/settings/tax",
      title: "PlotFlight: vraag een boekhouder hoe btw en Amerikaanse sales tax werken op digitale diensten die je vanuit Tsjechië aan klanten in de VS verkoopt (één gesprek, 30 min)",
      detail: "Leg voor: PlotFlight verkoopt video's en feitenbladen (digitale diensten, $49 tot $790, en een abonnement van $149 per maand) vanuit Tsjechië, vooral aan makelaars en particulieren in de VS; de prijzen op de site zijn inclusief belasting. Vraag: (1) moet er Tsjechische btw op, en vanaf welke omzet; (2) wanneer moet je je in een Amerikaanse staat registreren voor sales tax; (3) is Stripe Tax (automatische belastingberekening, in te stellen via de link) voor jou de moeite waard. Neem het mee in het gesprek over je živnost. Druk daarna op Klaar." },
  );
  return out;
}

let domainCache: { at: number; live: boolean } | null = null;
/** Does plotflight.com resolve yet? Cached 10 minutes; a lookup that fails counts as "not yet". */
async function domainLive(now = Date.now()): Promise<boolean> {
  if (domainCache && now - domainCache.at < 600_000) return domainCache.live;
  const live = await Promise.race([
    dns.resolve("plotflight.com").then((a) => a.length > 0, () => false),
    new Promise<boolean>((ok) => setTimeout(() => ok(false), 3000)),
  ]);
  domainCache = { at: now, live };
  return live;
}

export async function jarneTodo(): Promise<JarneTodoItem[]> {
  const settings = (await getSetting<{ payLinks?: Partial<Record<string, string>> }>("plotflight.settings")) ?? {};
  const { PLOT_STRIPE_KEY } = await import("../customers.js"), own = await getSetting<{ euro: { ok: string[]; todo: string[] } | null; error: string | null }>(PLOT_STRIPE_KEY);
  return plotflightTodo({ stripe: { key: Boolean(process.env.PLOTFLIGHT_STRIPE_KEY), euro: Boolean(own?.euro && own.euro.ok.length > 0 && !own.euro.todo.length), error: own?.error ?? null }, domainLive: await domainLive(), payLinks: settings.payLinks ?? {}, resendKey: Boolean(process.env.PLOTFLIGHT_RESEND_KEY), mailbox: await mailboxProof(),
    house: { live: HOUSE.live, filesKey: !keyProblem(process.env[FILES_KEY_ENV]) } });
}
