// Holes in the Brain itself (Jarne, 31 Dec: "dan moet de onderzoeker ook constant zoeken naar deze gaten die sowieso in ons
// agency brain zitten en deze proberen oplossen en sluiten, zodat dat niet meer gebeurt"). His example: findings waited
// ten hours because nobody was there to solve them. Looked for afresh at every read, without a model; a gap closes by itself
// once it is gone, and its fix always asks for a guard so it cannot come back.
import type { Finding } from "./selfImprove.js";

const HOUR = 3_600_000;
export interface GapInput {
  now: Date;
  /** Every scheduled job that should run, when it last finished and since when we know it. */
  jobs: { key: string; label: string; staleAfterMin: number; lastDone: Date | null; knownSince: Date }[];
  /** Tasks that should have started already. */
  waiting: { key: string; since: Date }[];
  /** Open work on the Verbeterlijst that needs nobody's answer. */
  work: { key: string; title: string; impact: string; status: string; since: Date; cameBack: boolean }[];
  /** Per business the steps of its chain nobody measures; and active businesses without any chain. */
  unmeasured: { businessId: string; name: string; steps: string[] }[];
  chainless: { businessId: string; name: string }[];
}
export interface Gap { key: string; title: string; problem: string; fix: string; impact: "high" | "medium" | "low"; businessId: string | null }
const GUARD = "Zoek de oorzaak, los die op en leg er een test of bewaking bij, zodat hetzelfde gat niet terugkomt.";
const hours = (now: Date, d: Date) => Math.floor((now.getTime() - d.getTime()) / HOUR);

export function findGaps(i: GapInput): Gap[] {
  const out: Gap[] = [];
  for (const j of i.jobs) {
    const since = j.lastDone ?? j.knownSince;
    // A quarter of extra room: a job that is a few minutes late is no gap.
    if (i.now.getTime() - since.getTime() <= j.staleAfterMin * 60_000 * 1.25) continue;
    out.push({ key: `job:${j.key}`, businessId: null, impact: "medium", title: `Vaste taak draait niet: ${j.key}`, problem: `${j.lastDone ? `Laatst klaar ${hours(i.now, j.lastDone)} uur geleden` : "Nog nooit klaar geraakt"}, terwijl de planning zegt: ${j.label}.`, fix: GUARD });
  }
  const stuck = i.waiting.filter((w) => i.now.getTime() - w.since.getTime() > 2 * HOUR);
  if (stuck.length) out.push({ key: "queue", businessId: null, impact: "high", title: "Taken staan vast in de wachtrij", problem: `${stuck.length} taken hadden al meer dan 2 uur geleden moeten starten: ${[...new Set(stuck.map((w) => w.key))].slice(0, 5).join(", ")}.`, fix: GUARD });
  const old = i.work.filter((w) => w.status === "open" && w.impact === "high" && hours(i.now, w.since) >= 48);
  if (old.length) out.push({ key: "unsolved", businessId: null, impact: "high", title: "Zware vondsten blijven liggen", problem: `${old.length} punten met grote invloed staan al 2 dagen of langer open: ${old.slice(0, 4).map((w) => w.title).join("; ")}.`, fix: "Los de oudste nu op of zet ze met reden op dropped, en kijk waarom niemand ze opnam." });
  const half = i.work.filter((w) => w.status === "doing" && hours(i.now, w.since) >= 72);
  if (half.length) out.push({ key: "half", businessId: null, impact: "medium", title: "Begonnen werk raakt niet af", problem: `${half.length} punten staan al 3 dagen of langer op bezig: ${half.slice(0, 4).map((w) => w.title).join("; ")}.`, fix: "Maak ze af, of zet ze met reden terug." });
  for (const w of i.work.filter((x) => x.cameBack && x.status === "open").slice(0, 5)) out.push({ key: `back:${w.key}`, businessId: null, impact: w.impact === "high" ? "high" : "medium", title: `Kwam terug na de oplossing: ${w.title}`, problem: "Dit stond op opgelost en is er weer. De vorige oplossing nam de oorzaak niet weg.", fix: GUARD });
  for (const c of i.chainless) out.push({ key: `nochain:${c.businessId}`, businessId: c.businessId, impact: "medium", title: `${c.name} heeft geen weg van bezoeker naar euro`, problem: "Het bedrijf is actief, maar de Brain volgt niet waar zijn bezoekers vandaan komen en waar het geld zou komen.", fix: "Voeg de keten toe in src/moneyChain.ts met echte cijfers." });
  for (const u of i.unmeasured) out.push({ key: `blind:${u.businessId}`, businessId: u.businessId, impact: "medium", title: `${u.name}: stap wordt niet gemeten`, problem: `Zonder cijfer weet niemand of het werkt: ${u.steps.join(", ")}.`, fix: "Laat deze stap meten, of zeg waarom dat niet kan." });
  return out;
}

export const gapFindings = (gaps: Gap[]): Finding[] => gaps.map((g) => ({
  key: `gap:${g.key}`, source: "gap" as const, businessId: g.businessId, title: g.title, problem: g.problem, fix: g.fix, autonomy: "zelf" as const,
  rule: "Onderzoeker (Jarne, 31 Dec): constant de gaten in de Brain zoeken en sluiten, zodat het niet meer gebeurt", impact: g.impact, impactWhy: "de Brain werkt pas als niets blijft liggen", effort: 2 as const, link: null, data: {},
}));
