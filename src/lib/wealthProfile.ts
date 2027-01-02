// The investor (sections 4, 21 phase 1): what he fills in on the page, what is still missing, and what follows from it. His amounts
// stay in our own database: never in a log, never in a message, never in a prompt for a model. Nothing unknown is filled in for him.
import { type Kind, stress } from "./wealthMath.js";

export type Residency = "CZ" | "BE" | "unsure";
export interface Holding { name: string; kind: Kind; valueEur: number }
export interface Debt { name: string; amountEur: number; ratePct: number }
export interface Investor {
  netIncome?: number; fixedCosts?: number; savings?: number; buffer?: number; debts?: Debt[]; holdings?: Holding[]; startCapital?: number; monthly?: number;
  years?: number; maxFallPct?: number; reaction?: "sell" | "wait" | "buy"; jobSure?: "sure" | "unsure"; bigExpense?: number; bigExpenseYears?: number; residency?: Residency; backToBelgium?: "yes" | "no" | "maybe"; broker?: string; pension?: "none" | "state" | "private"; /** largest part in companies he picks himself, in percent */ ownPicks?: "0" | "10" | "20"; savedAt?: string;
}
export class ProfileError extends Error {}
const KIND_OK = new Set<Kind>(["world", "em", "small", "tech", "defensive", "stocks", "reit", "bonds", "govt", "linkers", "corp", "cash", "gold", "btc", "eth"]);
const NUM: Record<string, [string, number, number]> = { netIncome: ["Netto-inkomen per maand", 0, 1_000_000], fixedCosts: ["Vaste kosten per maand", 0, 1_000_000], savings: ["Spaargeld", 0, 100_000_000], buffer: ["Noodpot", 0, 100_000_000], startCapital: ["Bedrag om mee te beginnen", 0, 100_000_000], monthly: ["Bedrag per maand", 0, 1_000_000], years: ["Aantal jaren", 1, 60], maxFallPct: ["Grootste daling", 1, 100], bigExpense: ["Grote uitgave", 0, 100_000_000], bigExpenseYears: ["Over hoeveel jaar", 0, 60] };
const PICK: Record<string, string[]> = { reaction: ["sell", "wait", "buy"], jobSure: ["sure", "unsure"], residency: ["CZ", "BE", "unsure"], backToBelgium: ["yes", "no", "maybe"], pension: ["none", "state", "private"], ownPicks: ["0", "10", "20"] };
const read = (v: unknown, label: string, lo: number, hi: number) => { const n = typeof v === "number" ? v : Number(String(v).replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); if (!Number.isFinite(n) || n < lo || n > hi) throw new ProfileError(`${label}: vul een getal in tussen ${lo.toLocaleString("nl-BE")} en ${hi.toLocaleString("nl-BE")}`); return n; };
const text = (v: unknown) => String(v ?? "").trim().slice(0, 60);

/** Only known fields, each within what can be true. An empty field is "not answered", never zero. */
export function readInvestor(b: Record<string, unknown>): Investor {
  const out: Record<string, unknown> = {};
  for (const [k, [label, lo, hi]] of Object.entries(NUM)) if (b[k] !== undefined && b[k] !== null && b[k] !== "") out[k] = read(b[k], label, lo, hi);
  for (const [k, ok] of Object.entries(PICK)) if (b[k] !== undefined && b[k] !== null && b[k] !== "") { if (!ok.includes(String(b[k]))) throw new ProfileError(`${k}: kies een van de antwoorden`); out[k] = b[k]; }
  if (text(b.broker)) out.broker = text(b.broker);
  if (Array.isArray(b.holdings)) out.holdings = b.holdings.slice(0, 60).map((h) => { const x = h as Record<string, unknown>; if (!text(x.name) || !KIND_OK.has(x.kind as Kind)) throw new ProfileError("Geef elke belegging een naam en een soort"); return { name: text(x.name), kind: x.kind, valueEur: read(x.valueEur, text(x.name), 0, 100_000_000) }; });
  if (Array.isArray(b.debts)) out.debts = b.debts.slice(0, 30).map((d) => { const x = d as Record<string, unknown>; if (!text(x.name)) throw new ProfileError("Geef elke schuld een naam"); return { name: text(x.name), amountEur: read(x.amountEur, text(x.name), 0, 100_000_000), ratePct: read(x.ratePct, `${text(x.name)}, rente`, 0, 100) }; });
  return out as Investor;
}

/** The questions, in the order that changes the advice most. */
export const QUESTIONS: { id: keyof Investor; ask: string; why: string }[] = [
  { id: "fixedCosts", ask: "Hoeveel vaste kosten heb je per maand?", why: "Daarmee rekenen we je noodpot uit." },
  { id: "buffer", ask: "Hoeveel geld staat apart voor noodgevallen?", why: "Dat geld beleggen we nooit." },
  { id: "debts", ask: "Heb je schulden of leningen, en tegen welke rente?", why: "Een dure lening aflossen brengt vaak meer op dan beleggen." },
  { id: "monthly", ask: "Hoeveel kun je elke maand beleggen?", why: "Dat bepaalt hoeveel fondsen zinvol zijn." },
  { id: "years", ask: "Hoeveel jaar kun je het geld missen?", why: "Hoe langer, hoe meer aandelen je aankunt." },
  { id: "maxFallPct", ask: "Hoeveel procent mag je geld tijdelijk dalen voor je er slecht van slaapt?", why: "Dat is de harde grens van je portefeuille." },
  { id: "reaction", ask: "Je belegging zakt 30%. Wat doe je?", why: "Verkopen in een daling kost het meest van al." },
  { id: "netIncome", ask: "Hoeveel verdien je netto per maand?", why: "Dan zien we of het maandbedrag haalbaar blijft." },
  { id: "startCapital", ask: "Met welk bedrag wil je beginnen?", why: "Dat kun je in één keer of in delen beleggen." },
  { id: "holdings", ask: "Wat heb je nu al belegd?", why: "Zo kopen we niets dubbel. Je Coinbase lezen we zelf." },
  { id: "residency", ask: "In welk land betaal je belasting op je inkomen?", why: "Dat bepaalt de belasting op winst en dividend." },
  { id: "backToBelgium", ask: "Denk je binnen tien jaar terug naar België te gaan?", why: "Dan gelden andere regels, ook voor het soort fonds." },
  { id: "jobSure", ask: "Hoe zeker is je werk?", why: "Minder zeker betekent een grotere noodpot." },
  { id: "bigExpense", ask: "Komt er een grote uitgave aan, zoals een woning?", why: "Geld dat je snel nodig hebt, hoort niet in aandelen." },
  { id: "savings", ask: "Hoeveel spaargeld heb je in totaal?", why: "Om te zien hoeveel je kunt missen." },
  { id: "pension", ask: "Bouw je ergens pensioen op?", why: "Telt mee in het geheel." },
  { id: "ownPicks", ask: "Wil je naast de fondsen ook losse bedrijven?", why: "De meeste mensen halen daarmee minder dan de wereld-ETF. Hoogstens 20%, per bedrijf 5%." },
  { id: "broker", ask: "Bij welke broker beleg je al, of welke wil je?", why: "Om kosten te vergelijken." },
];
const MUST: (keyof Investor)[] = ["fixedCosts", "buffer", "debts", "monthly", "years", "maxFallPct", "reaction", "residency"];
export function assess(p: Investor) {
  const open = QUESTIONS.filter((q) => p[q.id] === undefined);
  return { answered: QUESTIONS.length - open.length, of: QUESTIONS.length, open, blocking: open.filter((q) => MUST.includes(q.id)).map((q) => q.id), personal: MUST.every((k) => p[k] !== undefined) };
}

export type Mix = Partial<Record<Kind, number>>;
export interface Advice { bufferTarget: number; bufferShort: number; expensiveDebts: Debt[]; equityCap: { pct: number; why: string }[]; mix: Mix; fallPct: number; steps: string[]; warnings: string[] }
const round5 = (x: number) => Math.floor(x / 5 + 1e-9) * 5;

/** What his own answers allow. The strictest limit wins; each limit says why. Null while a needed answer is missing. */
export function advise(p: Investor): Advice | null {
  if (!assess(p).personal) return null;
  const monthsNeeded = p.jobSure === "sure" ? 4 : 6, bufferTarget = p.fixedCosts! * monthsNeeded, bufferShort = Math.max(0, bufferTarget - p.buffer!);
  const expensiveDebts = p.debts!.filter((d) => d.amountEur > 0 && d.ratePct >= 5);
  const caps = [
    { pct: p.years! < 3 ? 0 : p.years! < 5 ? 30 : p.years! < 10 ? 60 : p.years! < 15 ? 80 : 90, why: `je kunt het geld ${p.years} jaar missen` },
    { pct: p.reaction === "sell" ? 40 : 90, why: p.reaction === "sell" ? "je zou verkopen bij een daling van 30%" : "je zou niet verkopen bij een daling van 30%" },
  ];
  // The biggest share of world equity whose mix stays within the fall he can stand when shares lose 40%.
  const picks = p.years! >= 10 && p.reaction !== "sell" ? Number(p.ownPicks ?? 0) : 0;
  const build = (eq: number): Mix => {
    const rest = 100 - eq, gold = eq >= 50 ? Math.min(10, rest) : Math.min(5, rest), btc = eq >= 70 && p.years! >= 10 && p.reaction !== "sell" ? Math.min(5, rest - gold) : 0, safe = rest - gold - btc;
    const cash = p.years! < 5 ? safe : Math.round(safe / 2), stocks = eq >= 50 ? Math.min(picks, Math.floor(eq / 4)) : 0, m: Mix = { world: eq - stocks, stocks, gold, btc, govt: safe - cash, cash };
    return Object.fromEntries(Object.entries(m).filter(([, v]) => v! > 0).map(([k, v]) => [k, v! / 100]));
  };
  const fallOf = (m: Mix) => -stress(m).find((s) => s.id === "eq40")!.pct;
  let byFall = 0; for (let e = 0; e <= 90; e += 5) if (fallOf(build(e)) <= p.maxFallPct!) byFall = e;
  caps.push({ pct: byFall, why: `bij een beursval van 40% verlies je dan hoogstens de ${p.maxFallPct}% die je aankunt` });
  const eq = round5(Math.min(...caps.map((c) => c.pct))), mix = build(eq), steps: string[] = [], warnings: string[] = [];
  if (bufferShort > 0) steps.push(`Vul eerst je noodpot aan: nog ${euro(bufferShort)} te gaan tot ${monthsNeeded} maanden vaste kosten (${euro(bufferTarget)}).`);
  for (const d of expensiveDebts) steps.push(`Los daarna “${d.name}” af: ${String(d.ratePct).replace(".", ",")}% rente is zekerder dan een rendement op de beurs.`);
  steps.push(p.monthly! > 0 ? `Beleg dan elke maand ${euro(p.monthly!)} volgens de verdeling hieronder.` : "Kies een bedrag per maand dat je nooit hoeft terug te halen.");
  if (p.bigExpense && p.bigExpense > 0 && (p.bigExpenseYears ?? 0) < 5) warnings.push(`Houd ${euro(p.bigExpense)} voor je grote uitgave buiten de beurs: die komt binnen vijf jaar.`);
  if (p.netIncome !== undefined && p.monthly! > p.netIncome - p.fixedCosts!) warnings.push("Je maandbedrag is hoger dan wat er na je vaste kosten overblijft. Neem een lager bedrag.");
  if (p.residency === "unsure") warnings.push("Zoek eerst uit in welk land je belasting betaalt; de belasting op winst verschilt sterk.");
  if (Number(p.ownPicks ?? 0) && !mix.stocks) warnings.push("Losse bedrijven passen nu niet: daarvoor moet je het geld minstens tien jaar kunnen missen en een grote daling aankunnen.");
  if (p.backToBelgium && p.backToBelgium !== "no" && p.residency !== "BE") warnings.push("Ga je terug naar België, dan geldt daar een andere belasting op winst, dividend en obligaties. Kies fondsen die dividend herbeleggen, en laat voor je verhuist nakijken wat er met je winst gebeurt.");
  if (p.pension && p.pension !== "private" && p.residency === "CZ") warnings.push("Je hebt geen eigen pensioenplan. Kijk bij Belasting naar het DIP: dat geeft in Tsjechië belastingvoordeel, maar het geld zit lang vast.");
  return { bufferTarget, bufferShort, expensiveDebts, equityCap: caps, mix, fallPct: fallOf(mix), steps, warnings };
}
const euro = (n: number) => `€${Math.round(n).toLocaleString("nl-BE")}`;

// ---------- this month (sections 10 and 25.9) ----------
export interface Buy { kind: Kind; eur: number; why: string }
/** Splits this month's money over what lies furthest below its share. Never sells; few lines for small amounts; a line under €25 is not worth its cost. */
export function monthlyBuys(monthly: number, target: Mix, holdings: { kind: Kind; valueEur: number }[]): { buys: Buy[]; lines: number; total: number } {
  const lines = monthly < 250 ? 1 : monthly < 750 ? 2 : monthly < 1500 ? 3 : 4, have = new Map<Kind, number>();
  for (const h of holdings) have.set(h.kind, (have.get(h.kind) ?? 0) + h.valueEur);
  const total = [...have.values()].reduce((a, b) => a + b, 0) + monthly;
  const gaps = (Object.entries(target) as [Kind, number][]).map(([kind, w]) => ({ kind, w, gap: Math.max(0, w * total - (have.get(kind) ?? 0)) })).filter((g) => g.gap > 0).sort((a, b) => b.gap - a.gap);
  let pick = gaps.slice(0, lines), sum = pick.reduce((n, g) => n + g.gap, 0), buys = pick.map((g) => ({ ...g, eur: (monthly * g.gap) / sum }));
  while (buys.length > 1 && buys.at(-1)!.eur < 25) { pick = pick.slice(0, -1); sum = pick.reduce((n, g) => n + g.gap, 0); buys = pick.map((g) => ({ ...g, eur: (monthly * g.gap) / sum })); }
  const out = buys.map((b) => ({ kind: b.kind, eur: Math.floor(b.eur), why: `doel ${Math.round(b.w * 100)}%, nu ${total > monthly ? Math.round(((have.get(b.kind) ?? 0) / (total - monthly)) * 100) : 0}%` }));
  if (out.length) out[0].eur += Math.round(monthly - out.reduce((n, b) => n + b.eur, 0));
  return { buys: out, lines, total };
}
/** Where the mix has wandered off: more than 5 points, or more than a quarter of a small share. */
export function drift(target: Mix, holdings: { kind: Kind; valueEur: number }[]): { kind: Kind; nowPct: number; targetPct: number }[] {
  const total = holdings.reduce((n, h) => n + h.valueEur, 0); if (total <= 0) return [];
  const kinds = new Set([...Object.keys(target), ...holdings.map((h) => h.kind)] as Kind[]);
  return [...kinds].map((kind) => ({ kind, nowPct: (holdings.filter((h) => h.kind === kind).reduce((n, h) => n + h.valueEur, 0) / total) * 100, targetPct: (target[kind] ?? 0) * 100 }))
    .filter((d) => Math.abs(d.nowPct - d.targetPct) > Math.min(5, Math.max(2.5, d.targetPct * 0.25))).sort((a, b) => Math.abs(b.nowPct - b.targetPct) - Math.abs(a.nowPct - a.targetPct));
}
