// Mijn to-do, complete (Jarne, 25 Dec: "zorg dat mijn to-do-list gans up-to-date is voor alles, zodat ik weet wat ik nog
// allemaal moet doen voor al mijn bedrijven"). Three kinds of steps no business module knew about:
//  1. what belongs to the whole Brain (group "Agency Brain"): the Anthropic balance while none is set (setting
//     anthropic.credit; the same state as the Systemen check "Anthropic-tegoed") and the pitches that wait for his answer
//     (the same count as the Ideeën page's "N voorstellen wachten"); both derived, gone by themselves;
//  2. decisions with a date that are his (stopping a channel, spending, the ads budget): "later" with the date in the
//     title, "deze week" in the last 7 days; manual, ticked once he decided;
//  3. one-off asks made in the chat that nothing can prove (manual).
// Pure lists and functions first (tests run them on plain data), the database part last.
import { db, getSetting } from "../db.js";
import type { JarneTodoItem } from "./jarneTodo.js";

/** The one to-do group that is no business in src/businesses.ts. */
export const COMPANY_ID = "company";
export const COMPANY_NAME = "Agency Brain";
const DASH = "https://ai-workflow-production-4c95.up.railway.app/dashboard/";
const BILLING_URL = "https://console.anthropic.com/settings/billing";

export interface CompanyState { creditSet: boolean; openPitches: number }

export function companyTodo(s: CompanyState): JarneTodoItem[] {
  const out: JarneTodoItem[] = [];
  if (s.openPitches > 0) out.push({
    id: "ideas-open", priority: "deze-week", impact: 2, section: "ideas", link: `${DASH}#ideas`,
    title: `${s.openPitches === 1 ? "Beantwoord het ene open voorstel" : `Beantwoord de ${s.openPitches} open voorstellen`} op de Ideeën-pagina (Bouwen / Later / Nee; ongeveer 2 min per voorstel)`,
    detail: "Het Ideeënlab staat stil tot je antwoordt; je mag er ook bij typen of inspreken waarom. Een nee met een reden stuurt de volgende voorstellen. Verdwijnt vanzelf als er geen voorstel meer openstaat.",
  });
  if (!s.creditSet) out.push({
    id: "anthropic-balance", priority: "deze-week", impact: 2, section: "routify", link: BILLING_URL,
    title: "Vul je huidige Anthropic-saldo in op de RoamGem-pagina (blok Planner en Anthropic-tegoed), en opnieuw na elke bijvulling (2 min)",
    detail: "Zonder saldo kan de Brain niet vooraf waarschuwen dat het tegoed opraakt; op 23-24 dec plande roamgem.com daardoor 13 uur geen trips terwijl de reclame liep. Open de link, lees je saldo af, typ het bedrag in euro in het vak 'saldo in €' op de RoamGem-pagina en druk op 'Saldo zetten'. Kijk op dezelfde Anthropic-pagina of automatisch bijvullen (auto-reload) echt aanstaat: dat is de echte oplossing. Verdwijnt vanzelf zodra er een saldo staat.",
  });
  return out;
}

export interface Decision { id: string; business: string; date: string; title: string; detail: string; section: string; impact: number }

/** Decisions that are Jarne's, with the day they fall (CLAUDE.md: stopping a channel, spending and the ads budget stay his). */
export const DECISIONS: Decision[] = [
  { id: "decide-roamgem-ads", business: "roadgem", date: "2027-01-12", section: "routify", impact: 2,
    title: "Beslis rond 12 jan 2027 of de RoamGem-reclame doorgaat na de test van 21 dagen, en met welk budget (10 min)",
    detail: "De test op Instagram en Facebook loopt sinds 22 dec: €8 per dag, 21 dagen, hard plafond €168. Zonder nieuw bedrag van jou stopt de reclame vanzelf aan dat plafond; de Brain verhoogt nooit zelf een budget. De cijfers (kliks, geplande trips, aanmeldingen, aankopen per advertentie) staan op de RoamGem-pagina in het blok van de reclametest; Claude zet ze vooraf voor je op een rij." },
  // 29 Dec: decide-wild-logic retired; Jarne stopped the animal Shorts and chose History's Bad Endings.
  { id: "decide-crash-mailboxes", business: "crash-explainer", date: "2027-01-15", section: "crash", impact: 2,
    title: "Beslis op 15 jan 2027 over 1 extra domein en 2 Google Workspace-mailboxen voor Crash Explainer (ongeveer €15 per maand; 5 min)",
    detail: "Afgesproken op 22 dec ('laten we wachten'): alleen als er dan 1 of meer antwoorden per 100 koude mails zijn, stelt de Brain dit voor (ongeveer 130 mails per dag in plaats van 50). De antwoordcijfers staan op de Crash Explainer-pagina. Geld uitgeven blijft jouw beslissing." },
  { id: "decide-youtube-channels", business: "cartoon-content", date: "2027-02-17", section: "youtube", impact: 1,
    title: "Beslis op 17 feb 2027 welke YouTube-kanalen blijven: The Sticks, Black Box en het RoamGem-kanaal (15 min)",
    detail: "Je gaf ze op 17 dec nog ongeveer twee maanden. Een kanaal stopt alleen als het dan nog zwak is, en alleen jij beslist dat. De cijfers per kanaal staan op de YouTube-pagina van de Brain; What If blijft sowieso draaien." },
];

/** Asks made in the chat that no state can prove; he ticks them. */
export const ASKS: (JarneTodoItem & { business: string })[] = [
  // 29 Dec: meta-payment-failed retired; Meta reports the account as active again (account_status 1, 13:17 Prague).
  // 29 Dec: roamgem-ad2-verdict retired; Jarne said yes in the chat ("zet de reclame dingen weer aan met de nieuwe video").
  { id: "yt-roamgem-profile-link", business: "roadgem", manual: true, priority: "deze-week", impact: 2, section: "youtube", link: "https://studio.youtube.com",
    title: "Zet de link naar roamgem.com op het profiel van het YouTube-kanaal roamgem via YouTube Studio → Personalisatie → Profiel → Links (3 min)",
    detail: "In Shorts zijn links in de beschrijving en de reacties niet klikbaar; de link op het kanaalprofiel is dat wel. Titel: Plan your road trip. URL: https://roamgem.com/plan?utm_source=youtube&utm_medium=profile&utm_campaign=launch. Staat er al een link, vervang hem dan door deze. Zorg dat je in het kanaal roamgem zit, niet in een ander kanaal. Druk daarna op Klaar." },
  // 29 Dec: bb-wild-logic-3-voice retired with the animal Shorts.
  { id: "bb-rename", business: "black-box-files", manual: true, priority: "deze-week", impact: 1, section: "youtube", link: "https://studio.youtube.com/channel/UC5DYxiXGSOJ3KqFKuWqyUrg",
    title: "Geef het Black Box-kanaal zijn nieuwe naam, foto en banner in YouTube Studio → Personalisatie → Profiel (5 min)",
    detail: "Naam: History's Bad Endings. Gebruikersnaam: @HistorysBadEndings (bezet? neem @BadEndingsHistory). De profielfoto en de banner kreeg je op 29 dec in de chat. Klik rechtsboven op Publiceren en druk daarna hier op Klaar." },
  // 30 Dec (Jarne: the empty clipzss channel for PlotFlight). Screens checked in YouTube Help on 30 Dec. Nothing is uploaded before the name is changed (renamePending, lib/youtube.ts).
  { id: "pf-yt-rename", business: "plotflight", manual: true, priority: "deze-week", impact: 1, section: "youtube", link: "https://studio.youtube.com/channel/UCxCvZrFRBi13gXM5iwEUnvg/editing/profile",
    title: "Maak van het YouTube-kanaal clipzss het kanaal PlotFlight in YouTube Studio → Personalisatie → Profiel (10 min)",
    detail: "1. Open de link. Kom je ergens anders uit: ga naar studio.youtube.com, klik rechtsboven op je foto → Ander account → clipzss, en kies links Personalisatie → Profiel. Staat er niet clipzss, stop dan: je zit in een ander kanaal. "
      + "2. Naam: PlotFlight. "
      + "3. Gebruikersnaam (handle): @PlotFlight. Bezet? Neem @PlotFlightVideo, en anders @PlotFlightFilms. Je kunt de naam en de gebruikersnaam elk maar 2 keer in 14 dagen wijzigen, dus kijk ze goed na. "
      + "4. Beschrijving: plak deze tekst: “Real pieces of land and homes, seen from above, with the facts the listing photos don't show: how steep it is, where the flood zone runs, whether a road reaches it. Every fact comes from public records, and every video names its sources.\n\nPlotFlight makes these flyover films for estate agents and owners, from official maps and aerial photos, without a drone. The land on this channel is shown as an example and is not for sale. See your own land from above at plotflight.com.” "
      + "5. Links → Link toevoegen, twee keer. Eerst titel: See your own land from above, URL: https://plotflight.com/?utm_source=youtube&utm_medium=profile&utm_campaign=channel. Dan titel: Who we are and how to check us, URL: https://plotflight.com/about/?utm_source=youtube&utm_medium=profile&utm_campaign=channel. "
      + "6. Contactgegevens, e-mail: hello@plotflight.com. "
      + "7. Foto → Wijzigen: avatar.jpg. Bannerafbeelding → Wijzigen: banner.jpg. Je krijgt beide bestanden in de chat. "
      + "8. Klik rechtsboven op Publiceren. De nieuwe naam kan een paar dagen nodig hebben om overal te verschijnen. "
      + "9. Open youtube.com/verify in hetzelfde kanaal en bevestig je telefoonnummer als YouTube erom vraagt; zonder dat kan een video geen eigen thumbnail krijgen. "
      + "Druk daarna hier op Klaar." },
];

const NL_MONTH = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
/** "2027-01-14" -> "14 jan 2027". */
export const nlDate = (day: string) => { const [y, m, d] = day.split("-").map(Number); return `${d} ${NL_MONTH[m - 1]} ${y}`; };

/** The dated decisions and asks of one business; `today` as YYYY-MM-DD (Prague). */
export function decisionTodo(business: string, today: string): JarneTodoItem[] {
  const soon = (day: string) => (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000 <= 7;
  return [
    ...ASKS.filter((a) => a.business === business).map(({ business: _b, ...item }) => item),
    ...DECISIONS.filter((d) => d.business === business).map((d): JarneTodoItem => ({
      id: d.id, manual: true, priority: soon(d.date) ? "deze-week" : "later", impact: d.impact, section: d.section, link: `${DASH}#${d.section}`, title: d.title,
      detail: `${d.detail} Druk op Klaar zodra je beslist hebt.`,
    })),
  ];
}

/** Every business with a dated decision or an ask (one provider each in lib/jarneTodo.ts). */
export const DECISION_BUSINESSES = [...new Set([...DECISIONS, ...ASKS].map((x) => x.business))];

/** Pitches of the idea lab that still wait for his answer: the count the Ideeën page shows (agents/ideaLab.ts openPitches). */
export async function openPitchCount(): Promise<number> {
  const cands = await db.ideaCandidate.findMany({ where: { ideaId: { not: null } }, select: { ideaId: true } });
  const ids = [...new Set(cands.map((c) => c.ideaId).filter((x): x is string => Boolean(x)))];
  return ids.length ? db.idea.count({ where: { id: { in: ids }, status: "new" } }) : 0;
}

const pragueDay = (now: Date) => now.toLocaleDateString("en-CA", { timeZone: "Europe/Prague" });

export async function jarneTodo(business: string = COMPANY_ID, now = new Date()): Promise<JarneTodoItem[]> {
  if (business !== COMPANY_ID) return decisionTodo(business, pragueDay(now));
  const [credit, openPitches] = await Promise.all([getSetting<{ balanceEur?: number }>("anthropic.credit"), openPitchCount()]);
  return companyTodo({ creditSet: typeof credit?.balanceEur === "number", openPitches });
}
