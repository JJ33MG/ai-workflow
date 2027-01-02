// What he owns (sections 19, 20 and 25.12): built from what he bought and sold, priced with the prices we already read. Code only; his
// amounts stay in the database and on his own page.
import { type Kind, KINDS, type Series } from "./wealthMath.js";
import { ProfileError } from "./wealthProfile.js";

export type Side = "buy" | "sell" | "dividend" | "cost";
export interface Trade { id: string; asset: string; name: string; kind: Kind; side: Side; date: string; units: number | null; amountEur: number; feeEur: number }
export interface Known { name: string; kind: Kind }
const DAY = 86_400_000, number = (v: unknown, label: string, lo: number) => { const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); if (!Number.isFinite(n) || n < lo || n > 100_000_000) throw new ProfileError(`${label}: vul een getal in`); return n; };

/** One line he typed in, checked. Something we do not follow needs its own name and kind, and never gets a price from us. */
export function readTrade(b: Record<string, unknown>, known: Map<string, Known>, now = new Date()): Omit<Trade, "id"> {
  const side = String(b.side ?? "buy") as Side, asked = String(b.asset ?? ""), k = known.get(asked), own = String(b.name ?? "").trim().slice(0, 60), date = String(b.date ?? "");
  if (!["buy", "sell", "dividend", "cost"].includes(side)) throw new ProfileError("Kies kopen, verkopen, dividend of kosten");
  if (!k && (asked !== "other" || !own || !KINDS.includes(b.kind as Kind))) throw new ProfileError("Kies een belegging uit de lijst, of geef een naam en een soort");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || date < "1990-01-01" || date > now.toISOString().slice(0, 10)) throw new ProfileError("Kies een datum die al geweest is");
  const amountEur = number(b.amountEur, "Bedrag in euro", 0.01), feeEur = b.feeEur === undefined || b.feeEur === "" ? 0 : number(b.feeEur, "Kosten", 0), trades = side === "buy" || side === "sell";
  // A share can cost 1,234: a point followed by three digits is a decimal here only when nothing else can be meant.
  const units = trades && b.units !== undefined && b.units !== "" ? number(typeof b.units === "string" ? b.units.replace(/\./g, b.units.includes(",") ? "" : ",") : b.units, "Aantal stuks", 1e-9) : null;
  if (trades && k && units == null) throw new ProfileError("Vul het aantal stuks in; dan kennen we elke dag de waarde");
  return { asset: k ? asked : `other:${own.toLowerCase()}`, name: k ? k.name : own, kind: k ? k.kind : (b.kind as Kind), side, date, units, amountEur, feeEur: trades ? feeEur : 0 };
}

export interface PriceNow { eur: number; at: string; splits?: { t: number; ratio: number }[] }
export interface Position { asset: string; name: string; kind: Kind; units: number | null; costEur: number; realisedEur: number; dividendsEur: number; feesEur: number; valueEur: number; /** false: no price, so it counts for what he paid */ priced: boolean; priceAt: string | null; gainEur: number | null; since: string }
const order = (t: Trade[]) => [...t].sort((a, b) => a.date.localeCompare(b.date) || Number(a.side === "sell") - Number(b.side === "sell"));
/** Average cost per piece; a sale takes its share of the cost with it. `given`: a value read elsewhere (Coinbase) wins over pieces times price. */
export function positionsOf(trades: Trade[], price: (asset: string) => PriceNow | null, given = new Map<string, { valueEur: number; at: string }>()): Position[] {
  const by = new Map<string, Trade[]>(); for (const t of order(trades)) by.set(t.asset, [...(by.get(t.asset) ?? []), t]);
  return [...by].map(([asset, l]) => {
    const p = price(asset), g = given.get(asset), all = l.every((t) => t.side === "dividend" || t.side === "cost" || t.units != null); let units = 0, costEur = 0, realisedEur = 0, dividendsEur = 0, feesEur = 0;
    for (const t of l) {
      // Pieces bought before a split count as the pieces they became.
      const n = (t.units ?? t.amountEur) * (all ? (p?.splits ?? []).filter((s) => s.t * 1000 > Date.parse(t.date) + DAY).reduce((x, s) => x * s.ratio, 1) : 1); feesEur += t.feeEur;
      if (t.side === "buy") { units += n; costEur += t.amountEur + t.feeEur; }
      else if (t.side === "sell") { if (n > units * 1.000001 + 1e-9) throw new ProfileError(`${t.name}: je verkoopt op ${t.date} meer dan je had`); const part = Math.min(1, n / units); realisedEur += t.amountEur - t.feeEur - costEur * part; costEur *= 1 - part; units -= n; if (units < 1e-9) units = 0; }
      else if (t.side === "dividend") dividendsEur += t.amountEur; else feesEur += t.amountEur;
    }
    const priced = Boolean(g || (p && all)), valueEur = units === 0 && !g ? 0 : g ? g.valueEur : priced ? units * p!.eur : costEur;
    return { asset, name: l[0].name, kind: l[0].kind, units: all ? units : null, costEur, realisedEur, dividendsEur, feesEur, valueEur, priced: priced || units === 0, priceAt: g?.at ?? (priced ? p!.at : null), gainEur: priced || units === 0 ? valueEur - costEur : null, since: l[0].date };
  });
}

/** Money in (plus) and out (minus) per day, as it left or reached his own account. */
export const flowsOf = (trades: Trade[]) => order(trades).map((t) => ({ date: t.date, eur: t.side === "buy" ? t.amountEur + t.feeEur : t.side === "sell" ? -(t.amountEur - t.feeEur) : t.side === "dividend" ? -t.amountEur : t.amountEur }));
/** The level of world shares on any day, between the month ends we have; `since`: how much they moved after the last one. Null before the start. */
export function levelAt(world: Series, since: number, date: string, now: Date): number | null {
  const ends = Object.keys(world).sort().map((m) => ({ t: Date.parse(`${m}-01T00:00:00Z`), v: world[m] })).map((e) => { const d = new Date(e.t); return { t: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0), v: e.v }; });
  if (now.getTime() > ends.at(-1)!.t + DAY / 2) ends.push({ t: now.getTime(), v: ends.at(-1)!.v * since });
  const t = Math.min(Date.parse(date), ends.at(-1)!.t), i = ends.findIndex((e) => e.t >= t); if (i < 0 || (i === 0 && ends[0].t !== t)) return null; if (i === 0 || ends[i].t === t) return ends[i].v;
  const a = ends[i - 1], b = ends[i]; return a.v * (b.v / a.v) ** ((t - a.t) / (b.t - a.t));
}
/** The yearly return on the money for the time it was really in. Only from a year on: a few good weeks are no yearly figure. */
export function yearlyPct(flows: { date: string; eur: number }[], value: number, now: Date): number | null {
  if (!flows.length || now.getTime() - Date.parse(flows[0].date) < 365 * DAY) return null;
  const at = (r: number) => flows.reduce((n, f) => n - f.eur * (1 + r) ** ((now.getTime() - Date.parse(f.date)) / (365.25 * DAY)), value); let lo = -0.99, hi = 10; if (at(lo) * at(hi) > 0) return null;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (at(lo) * at(m) <= 0) hi = m; else lo = m; } return ((lo + hi) / 2) * 100;
}
export interface Result { paidInEur: number; takenOutEur: number; valueEur: number; gainEur: number; gainPct: number; realisedEur: number; unrealisedEur: number; dividendsEur: number; feesEur: number; yearlyPct: number | null; /** the same money on the same days in a world fund */ worldEur: number | null; unpriced: string[] }
export function resultOf(trades: Trade[], positions: Position[], world: Series, since: number, now: Date): Result | null {
  if (!trades.length) return null;
  const flows = flowsOf(trades), paidInEur = flows.reduce((n, f) => n + Math.max(0, f.eur), 0), takenOutEur = -flows.reduce((n, f) => n + Math.min(0, f.eur), 0), sum = (k: "valueEur" | "realisedEur" | "dividendsEur" | "feesEur") => positions.reduce((n, p) => n + p[k], 0), valueEur = sum("valueEur"), gainEur = valueEur + takenOutEur - paidInEur;
  const end = levelAt(world, since, now.toISOString().slice(0, 10), now), each = flows.map((f) => { const l = levelAt(world, since, f.date, now); return l && end ? (f.eur * end) / l : null; });
  return { paidInEur, takenOutEur, valueEur, gainEur, gainPct: paidInEur ? (gainEur / paidInEur) * 100 : 0, realisedEur: sum("realisedEur"), unrealisedEur: positions.reduce((n, p) => n + (p.gainEur ?? 0), 0), dividendsEur: sum("dividendsEur"), feesEur: sum("feesEur"), yearlyPct: yearlyPct(flows, valueEur, now), worldEur: each.every((x) => x != null) ? each.reduce((n: number, x) => n + x!, 0) : null, unpriced: positions.filter((p) => !p.priced).map((p) => p.name) };
}

// ---------- currency ----------
const EURO = new Set(["Germany", "France", "Netherlands", "Ireland", "Spain", "Italy", "Finland", "Belgium", "Austria", "Portugal", "Greece"]), MONEY: Record<string, string> = { "United States": "dollar", Japan: "yen", "United Kingdom": "pond", Switzerland: "frank" };
/** In which money the things underneath are earned. Gold and crypto trade in dollars; what we cannot see stays "onbekend". */
export function currencies(parts: { pct: number; kind: Kind; hedged?: boolean; countries?: { name: string; weight_pct: number }[]; reports?: string }[]): { name: string; pct: number }[] {
  const sum = new Map<string, number>(), add = (k: string, v: number) => sum.set(k, (sum.get(k) ?? 0) + v);
  for (const p of parts) {
    if (p.hedged || ["govt", "linkers", "corp", "bonds", "cash"].includes(p.kind)) add("euro", p.pct); else if (["gold", "btc", "eth"].includes(p.kind)) add("dollar", p.pct);
    else if (p.reports) add({ USD: "dollar", EUR: "euro", JPY: "yen", GBP: "pond", CHF: "frank" }[p.reports] ?? "andere munten", p.pct);
    else if (p.countries?.length) { let left = p.pct; for (const c of p.countries) { const v = (p.pct * c.weight_pct) / 100; left -= v; add(EURO.has(c.name) ? "euro" : MONEY[c.name] ?? (c.name === "Other" ? "onbekend" : "andere munten"), v); } if (left > 0.05) add("onbekend", left); } else add("onbekend", p.pct);
  }
  return [...sum].map(([name, pct]) => ({ name, pct })).sort((a, b) => b.pct - a.pct);
}

// ---------- what could be better (25.12) ----------
export function improvements(o: { held: { name: string; kind: Kind; pct: number; terPct: number | null; category?: string }[]; currencies: { name: string; pct: number }[]; flags: string[]; lowestWorldTer: number | null }): string[] {
  const out = [...o.flags], world = o.held.filter((h) => h.category && /^Equity, World$/.test(h.category)), nl = (x: number) => x.toFixed(2).replace(".", ",");
  if (world.length > 1) out.push(`${world.length} wereldfondsen naast elkaar (${world.map((w) => w.name).join(", ")}): bijna dezelfde bedrijven. Eén is genoeg om in bij te kopen.`);
  for (const w of world) if (w.terPct != null && o.lowestWorldTer != null && w.terPct - o.lowestWorldTer >= 0.08) out.push(`${w.name} kost ${nl(w.terPct)}% per jaar; het goedkoopste wereldfonds ${nl(o.lowestWorldTer)}%. Nieuw geld kan daarheen; verkopen kan belasting kosten.`);
  if (o.held.length > 8) out.push(`${o.held.length} beleggingen is veel werk. Met drie tot vijf fondsen heb je dezelfde spreiding.`);
  const wild = o.held.filter((h) => h.kind === "btc" || h.kind === "eth").reduce((n, h) => n + h.pct, 0); if (wild > 5) out.push(`Crypto is ${wild.toFixed(0)}% van je geld; wij houden het op hoogstens 5%.`);
  const dollar = o.currencies.find((c) => c.name === "dollar"); if (dollar && dollar.pct > 75) out.push(`${dollar.pct.toFixed(0)}% hangt af van de dollar. Zakt die, dan zakt je geld mee.`);
  for (const h of o.held) if (h.kind === "stocks" && h.pct > 5) out.push(`${h.name} is ${h.pct.toFixed(0)}% van je geld; wij houden één bedrijf op hoogstens 5%.`);
  return out;
}

// ---------- buy, hold, reduce (25.6) ----------
export type Class = "consider" | "hold" | "weakness" | "reduce" | "sell" | "avoid";
export interface Judged { class: Class; why: string; speculative: boolean }
/** One class for something he owns, with its reason. A help to think, never an order; nothing without his own plan. */
export function judge(h: { kind: Kind; pct: number; fundCritical?: string; company?: { verdict: string; critical: string[]; label: string; stance?: "stronger" | "same" | "weaker" } | null }, plan: { mix: Partial<Record<Kind, number>>; kindPct: number }): Judged {
  const speculative = h.kind === "btc" || h.kind === "eth", target = (plan.mix[h.kind] ?? 0) * 100, n = (x: number) => `${x.toFixed(0)}%`, say = (c: Class, why: string): Judged => ({ class: c, why, speculative }), c = h.company;
  if (h.kind === "stocks") {
    if (!c) return say("hold", "Dit bedrijf rekenen wij niet na, dus we weten niet of de prijs klopt. Koop niet bij zonder eigen onderzoek.");
    if (c.verdict === "Avoid") return say("sell", `De cijfers zijn sterk verslechterd. ${c.critical[0] ?? ""}`.trim());
    if (h.pct > 5) return say("reduce", `Eén bedrijf is ${n(h.pct)} van je geld; onze grens is 5%.`);
    if (c.critical.length) return say("hold", `Niet bijkopen: ${c.critical[0]}`);
    if (c.verdict === "Overvalued") return say("weakness", "Duurder dan onze hoogste redelijke prijs. Houden mag, bijkopen pas na een daling.");
    if (c.stance === "weaker") return say("weakness", "Het comité vond het verhaal zwakker dan de berekening. Nu niet bijkopen.");
    if (c.label === "consider" && target > 0 && plan.kindPct < target) return say("consider", "Goede cijfers, een prijs onder onze schatting, en nog plaats in je verdeling.");
    return say(c.label === "weakness" ? "weakness" : "hold", c.label === "weakness" ? "Goed bedrijf, maar nu niet goedkoop genoeg." : "Er is geen reden om te verkopen, en ook geen reden om bij te kopen.");
  }
  if (h.fundCritical) return say("avoid", `Niet bijkopen. ${h.fundCritical}`);
  if (!target) return plan.kindPct > 5 || h.kind === "eth" ? say("reduce", `Dit zit niet in je verdeling en is ${n(h.pct)} van je geld.${speculative ? " Het is speculatief: je kunt bijna alles verliezen." : " Koop niet bij; verkoop pas na een blik op de belasting."}`) : say("hold", "Zit niet in je verdeling, maar is klein. Niet bijkopen.");
  if (plan.kindPct > target + 10 || (target <= 10 && plan.kindPct > target * 2)) return say("reduce", `Dit deel is ${n(plan.kindPct)} van je geld, je plan is ${n(target)}. Eerst de andere delen bijkopen is vaak genoeg.`);
  if (plan.kindPct < target - 1) return say("consider", `Dit deel is ${n(plan.kindPct)} van je geld, je plan is ${n(target)}.`);
  return say("hold", `Zit op zijn plaats: ${n(plan.kindPct)} van je geld, plan ${n(target)}.`);
}
