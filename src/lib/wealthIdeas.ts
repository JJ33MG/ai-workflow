// The twelve rankings (25.3), the labels (25.6) and the alerts (25.14) of the investment agent. All counted from the same figures.
import type { Fund, StockScore } from "./wealthScore.js";
import type { Scored } from "./wealthScore.js";
import { scoreFund } from "./wealthScore.js";
import { numbersIn } from "./wealthText.js";
import type { Kind } from "./wealthMath.js";
import { median, type Company, type Valuation } from "./wealthStocks.js";

export interface Quote { value: number; currency: string; at: string; offTopPct: number; monthPct: number | null; yearPct: number | null; /** splits we have seen, to count old pieces as new ones */ splits?: { t: number; ratio: number }[] }
/** `world`: how much world shares in euro moved since the last month end of the history. */
export interface Quotes { at: string; list: Record<string, Quote>; failed?: string[]; world?: { month: string; ratio: number } | null }
export interface StockRow { symbol: string; name: string; sector: string; themes: string[]; at: string; priceAt: string; figures: Omit<Company, "peYears">; valuation: Valuation; score: StockScore; source: string }

export type Label = "consider" | "weakness" | "hold" | "research" | "avoid";
/** What a company he does not own gets: never stronger than the calculation, and weaker when the committee found it weaker. */
export function stockLabel(r: StockRow, stance?: "stronger" | "same" | "weaker"): Label {
  if (r.score.action === "Avoid") return "avoid";
  if (r.score.action === "Research further") return "research";
  if (r.score.action === "Wait for better valuation") return r.score.verdict === "Overvalued" && (r.score.score ?? 0) < 55 ? "avoid" : "weakness";
  // Nothing counts as a candidate before somebody argued against it.
  return !stance ? "research" : stance === "weaker" ? "weakness" : "consider";
}

export interface Pick { id: string; name: string; score: number; verdict: string; why: string }
const sec = (r: StockRow, ...s: string[]) => s.includes(r.sector), pt = (r: StockRow, id: string) => { const p = r.score.parts.find((x) => x.id === id); return p?.points == null ? 0 : p.points / p.weight; };
const pick = (r: StockRow, why: string): Pick => ({ id: r.symbol, name: r.name, score: r.score.score!, verdict: r.score.verdict, why });
const d = (x: number | null | undefined, n = 0) => (x == null ? "onbekend" : x.toFixed(n).replace(".", ","));
/** Only companies with a score; one with a critical risk is never in a list of best. */
export function rankings(rows: StockRow[], funds: Fund[], _q: Quotes | null, other: { crypto: Pick[]; metals: Pick[] } = { crypto: [], metals: [] }) {
  const ok = rows.filter((r) => r.score.score != null && !r.score.critical.length && r.score.verdict !== "Avoid"), by = (f: (r: StockRow) => number, l = ok) => [...l].sort((a, b) => f(b) - f(a));
  const total = (r: StockRow) => r.score.score!, off = (r: StockRow) => (r.valuation.base ? (1 - r.valuation.price / r.valuation.base) * 100 : -Infinity), cheap = (r: StockRow) => `${d(Math.abs(off(r)))}% ${off(r) >= 0 ? "onder" : "boven"} onze middelste schatting`;
  const etf = (l: Fund[]): Pick[] => l.map((f) => ({ f, s: scoreFund(f) })).filter((x) => x.s.score != null).sort((a, b) => b.s.score! - a.s.score!).map(({ f, s }) => ({ id: f.isin, name: f.name, score: s.score!, verdict: "", why: s.parts.filter((p) => p.points != null).sort((a, b) => b.points! / b.weight - a.points! / a.weight)[0].why }));
  const covered = (r: StockRow) => r.figures.fcf != null && r.valuation.dividendYieldPct > 0 && (r.valuation.fcfYieldPct ?? 0) > r.valuation.dividendYieldPct * 1.2;
  return {
    etfs: etf(funds.filter((f) => /^Equity, World$/.test(f.category))),
    stocks: by(total).slice(0, 10).map((r) => pick(r, cheap(r))),
    dividend: by((r) => total(r) + r.valuation.dividendYieldPct * 5, ok.filter((r) => r.valuation.dividendYieldPct >= 2 && covered(r))).slice(0, 10).map((r) => pick(r, `${d(r.valuation.dividendYieldPct, 1)}% dividend, ruim gedekt door de kasstroom`)),
    growth: by((r) => total(r) + pt(r, "growth") * 30, ok.filter((r) => (r.figures.growth5 ?? 0) >= 8)).slice(0, 10).map((r) => pick(r, `omzet groeide ${d(r.figures.growth5)}% per jaar`)),
    undervalued: by(off, ok.filter((r) => off(r) > 0 && r.score.score! >= 55)).slice(0, 10).map((r) => pick(r, cheap(r))),
    technology: by(total, ok.filter((r) => sec(r, "tech", "internet", "cyber"))).slice(0, 10).map((r) => pick(r, cheap(r))),
    ai: by(total, ok.filter((r) => r.themes.includes("ai"))).slice(0, 10).map((r) => pick(r, cheap(r))),
    semis: by(total, ok.filter((r) => sec(r, "semis"))).slice(0, 10).map((r) => pick(r, cheap(r))),
    emerging: etf(funds.filter((f) => /Emerging/.test(f.category))),
    defensive: by((r) => total(r) + pt(r, "risk") * 20, ok.filter((r) => sec(r, "consumer", "health", "telecom", "utilities"))).slice(0, 10).map((r) => pick(r, r.score.parts.find((p) => p.id === "risk")!.why)),
    crypto: [...other.crypto].sort((a, b) => b.score - a.score), metals: [...other.metals].sort((a, b) => b.score - a.score),
  };
}

// ---------- a class for what he does not own (23) ----------
export interface General { label: Label; why: string; speculative: boolean }
/** General, not for him: funds, gold and coins. `small`: never more than a side dish. */
export function generalClass(kind: "world" | "side" | "bond" | "gold" | "coin", s: Scored, belowCash = false): General {
  const say = (label: Label, why: string, speculative = false): General => ({ label, why, speculative });
  if (kind === "coin") return say("research", "Speculatief: hoogstens 5% van je geld, of niets. Je kunt bijna alles verliezen.", true);
  if (s.critical.length) return say("avoid", s.critical[0]); if (s.score == null) return say("research", "We weten te weinig om hier iets over te zeggen.");
  if (kind === "world") return s.score >= 65 ? say("consider", "Kan de kern van een langetermijnplan zijn.") : say("weakness", "Er zijn betere wereldfondsen.");
  if (kind === "gold") return say("consider", "Alleen als klein deel voor de spreiding, tot ongeveer 10%.");
  if (kind === "bond" && belowCash) return say("weakness", "Betaalt nu minder dan de geldmarkt, en schommelt meer.");
  if (kind === "bond") return s.score >= 55 ? say("consider", "Voor rust, of voor geld dat je binnen tien jaar nodig hebt.") : say("weakness", "Betaalt weinig voor het risico.");
  return s.score >= 65 ? say("consider", "Kan een klein deel naast de wereld-ETF zijn; nodig is het niet.") : say("weakness", "Smal en schommelt veel. Het meeste zit al in de wereld-ETF.");
}

// ---------- what the committee must also ask (25.8, 25.15), answered by code ----------
export interface Challenge { base: string; portfolio: string; better: string; worldWins: boolean | null; horizon: string }
export function challenge(r: StockRow, o: { worldMid: number; cashPct: number | null }): Challenge {
  const i = r.score.implied?.base ?? null, fit = r.score.parts.find((p) => p.id === "fit")?.why ?? "gewicht onbekend", worldWins = i == null ? null : i < o.worldMid + 2;
  return { base: i == null ? "Niet te berekenen: er is te weinig vrije kasstroom om een rendement uit de prijs te halen." : `Groeit het bedrijf zoals wij aannemen, dan hoort bij de prijs van vandaag ongeveer ${d(i, 1)}% per jaar, in ${r.valuation.currency === "USD" ? "dollar" : r.valuation.currency}.`,
    portfolio: `${fit[0].toUpperCase()}${fit.slice(1)}. Een los bedrijf maakt je geld niet veiliger; hoogstens 5% per bedrijf.`,
    better: i == null ? "Zonder berekend rendement is de wereld-ETF de betere keuze." : `De wereld-ETF: wij rekenen met ${d(o.worldMid, 1)}% per jaar${o.cashPct != null ? `, de geldmarkt geeft nu ${d(o.cashPct, 1)}%` : ""}. ${worldWins ? "Het verschil is te klein voor het extra risico van één bedrijf." : "Dit bedrijf belooft op papier minstens 2 punten meer; daar staat meer risico tegenover."}`, worldWins, horizon: "Minstens tien jaar. Kun je het geld eerder nodig hebben, koop dan geen los bedrijf." };
}

// ---------- does a theme deserve a place? (25.4) ----------
const THEME: Record<string, string> = { ai: "ai", datacentres: "datacenter", semiconductors: "semis", cloud: "cloud", cybersecurity: "cyber", robotics: "robotics", defence: "defence", aerospace: "aerospace", renewables: "renewable", nuclear: "nuclear", energy_infrastructure: "energyinfra", grid: "grid", batteries: "battery", healthcare_innovation: "healthinnovation", biotech: "biotech", ageing: "ageing", water: "water", critical_minerals: "minerals", digital_payments: "payments", industrial_automation: "automation", space: "space" };
export interface ThemeCheck { companies: { symbol: string; name: string; score: number | null; offPct: number | null }[]; medianPe: number | null; medianOffPct: number | null; place: boolean; maxPct: number; why: string }
/** Yes only when the trend is not overheated, is well founded, and the companies behind it do not cost more than our middle estimate. */
export function themeCheck(t: { id: string; stage: string; certainty: string }, rows: StockRow[]): ThemeCheck {
  const l = rows.filter((r) => THEME[t.id] && r.themes.includes(THEME[t.id])), off = (r: StockRow) => (r.valuation.base ? (r.valuation.price / r.valuation.base - 1) * 100 : null), pes = l.flatMap((r) => (r.valuation.pe != null ? [r.valuation.pe] : [])), offs = l.flatMap((r) => { const x = off(r); return x == null ? [] : [x]; });
  const medianPe = pes.length >= 2 ? median(pes) : null, medianOffPct = offs.length >= 2 ? median(offs) : null, no = (why: string) => ({ place: false, maxPct: 0, why });
  const v = t.id === "emerging_markets" ? { place: true, maxPct: 10, why: "Een wereld-ETF heeft er al een deel van. Iets extra kan, als je meer schommeling aankunt." } : t.stage === "overheated" ? no("Te populair nu: de verwachtingen zitten al in de prijs. Via de wereld-ETF doe je al mee.") : t.stage === "declining" ? no("De trend krimpt.") : t.certainty === "low" ? no("Te onzeker wie eraan verdient.") : medianOffPct == null ? no("We rekenen te weinig van deze bedrijven na om te weten of de prijs klopt.")
    : medianOffPct > 10 ? no(`De bedrijven erachter kosten in het midden ${d(medianOffPct)}% meer dan onze schatting.`) : { place: true, maxPct: 5, why: "De prijs is niet overdreven en de trend is goed onderbouwd. Nodig is het niet: de wereld-ETF heeft er al iets van." };
  return { companies: l.map((r) => ({ symbol: r.symbol, name: r.name, score: r.score.score, offPct: off(r) })).sort((a, b) => (b.score ?? -1) - (a.score ?? -1)), medianPe, medianOffPct, ...v };
}

export interface Alert { key: string; asset: string; title: string; what: string; line: string; /** the other questions every alert answers (25.14) */ why: string; thesis: string; act: string; need: string }
const LIMIT: Partial<Record<Kind, string>> = { world: "aandelen", btc: "bitcoin", eth: "andere munten", gold: "goud", cash: "geldmarkt", govt: "staatsobligaties", stocks: "losse bedrijven", em: "opkomende markten", small: "kleine bedrijven", tech: "technologie" };
export interface Changes { /** the scan before this one */ before?: StockRow[]; /** companies he owns or that stood high */ watch?: Set<string>; rates?: { id: string; name: string; was: unknown; is: unknown }[]; funds?: { symbol: string; name: string }[]; rules?: { title: string; what: string; url: string }[] }
/** Only what would make him look at the plan again. No euro amounts: the line goes to Telegram. */
export function alertsFor(q: Quotes, rows: StockRow[], wandered: { kind: Kind; nowPct: number; targetPct: number }[], c: Changes = {}): Alert[] {
  const out: Alert[] = [], add = (key: string, asset: string, title: string, what: string, five: Pick4) => out.push({ key, asset, title, what, line: `${title}. ${what}`, ...five });
  const step = (x: number | undefined, steps: number[]) => (x == null ? null : [...steps].sort((a, b) => b - a).find((s) => -x >= s) ?? null);
  const w = step(q.list.ACWI?.offTopPct, [10, 15, 20, 30, 40, 50]), b = step(q.list["BTC-USD"]?.offTopPct, [30, 50, 70]), g = step(q.list["GC=F"]?.offTopPct, [20, 30]);
  if (w) add(`world${w}`, "world", `Wereldaandelen staan ${w}% of meer onder hun top van het jaar`, w >= 20 ? "Het plan verandert niet: blijf elke maand kopen. Kijk op Beleggen wat je bij deze daling kunt doen." : "Dit komt geregeld voor. Gewoon doorgaan met je maandbedrag.", { why: "Het grootste deel van een langetermijnplan zit in aandelen.", thesis: "Nee. Dalingen horen erbij; over tien jaar of langer telt de groei van bedrijven.", act: w >= 20 ? "Alleen extra geld dat je al klaar had, in delen." : "Nee.", need: "Is het de hele markt of maar één land of sector? En is je noodpot vol?" });
  if (b) add(`btc${b}`, "btc", `Bitcoin staat ${b}% of meer onder zijn top van het jaar`, "Koop niet meer dan je vaste deel; dit kan nog jaren dalen.", { why: "Bitcoin is het meest schommelende deel van een plan.", thesis: "Nee, zo diepe dalingen kwamen vaker voor. Een herstel is niet zeker.", act: "Alleen tot je vaste deel, nooit meer.", need: "Is er iets mis met het netwerk of met een grote beurs?" });
  if (g) add(`gold${g}`, "gold", `Goud staat ${g}% of meer onder zijn top van het jaar`, "Goud blijft spreiding, geen koopje op zich.", { why: "Goud hoort te dempen als aandelen dalen.", thesis: "Nee. Het nut van goud is dat het anders beweegt, niet dat het stijgt.", act: "Alleen als je onder je vaste deel zit.", need: "Stijgt de rente boven de inflatie? Dat drukt goud langer." });
  for (const r of rows) {
    const now = q.list[r.symbol]?.value, v = r.valuation;
    if (now && v.entry && now <= v.entry && v.price > v.entry && !r.score.critical.length && (r.score.score ?? 0) >= 60 && r.score.confidence !== "Low") add(`entry:${r.symbol}`, `stock:${r.symbol}`, `${r.name} is onder onze instapprijs gezakt`, "Kijk eerst waarom: een lagere prijs kan ook een slechter bedrijf betekenen.", { why: "De prijs ligt nu 15% of meer onder onze middelste schatting.", thesis: "Dat weten we pas als duidelijk is waarom de prijs daalt.", act: "Misschien, hoogstens 5% van je geld, en alleen als losse bedrijven in je plan zitten.", need: "Het nieuws van de laatste weken en het volgende kwartaalcijfer." });
    const was = c.before?.find((x) => x.symbol === r.symbol), newRisk = was ? r.score.critical.find((t) => !was.score.critical.some((o) => o.slice(0, 14) === t.slice(0, 14))) : undefined, fell = was?.score.score != null && r.score.score != null ? was.score.score - r.score.score : 0;
    if (was && c.watch?.has(r.symbol) && was.figures.asOf !== r.figures.asOf && (newRisk || fell >= 10)) add(`worse:${r.symbol}:${r.figures.asOf}`, `stock:${r.symbol}`, `De cijfers van ${r.name} zijn slechter geworden`, newRisk ?? `Van ${d(was.score.score)} naar ${d(r.score.score)} punten na de nieuwe jaarcijfers.`, { why: "De waarde van een bedrijf hangt aan zijn cijfers, niet aan zijn koers.", thesis: "Mogelijk wel.", act: "Koop niet bij tot duidelijk is of het tijdelijk is.", need: "De uitleg van het bedrijf bij de cijfers." });
  }
  for (const r of c.rates ?? []) { const a = numbersIn(r.was).at(-1), z = numbersIn(r.is).at(-1); if (a == null || z == null || a === z) continue; add(`rate:${r.id}:${String(r.is)}`, "world", `${r.name} ${z > a ? "verhoogde" : "verlaagde"} de rente`, `Van ${d(a, 2)}% naar ${d(z, 2)}%.`, { why: z > a ? "Sparen brengt meer op; obligaties die je al hebt dalen." : "Sparen brengt minder op; obligaties die je al hebt stijgen.", thesis: "Nee, een langetermijnplan hangt niet aan één rentebesluit.", act: "Nee. Wel handig om de rente op je spaargeld na te kijken.", need: "Wat de bank voor de volgende maanden verwacht." }); }
  const world = q.list.ACWI?.monthPct ?? 0;
  for (const f of c.funds ?? []) { const m = q.list[f.symbol]?.monthPct; if (m != null && m <= -15 && m <= world - 10) add(`fund:${f.symbol}`, "world", `${f.name} zakte ${d(-m)}% in een maand`, `Wereldaandelen deden in die maand ${world >= 0 ? "+" : ""}${d(world)}%.`, { why: "Dit is geen gewone beursdaling, maar iets van deze markt alleen.", thesis: "Kijk of de reden tijdelijk is.", act: "Alleen iets doen als dit fonds in je plan zit, en dan rustig.", need: "Welke landen of bedrijven in het fonds daalden, en waarom." }); }
  for (const n of c.rules ?? []) add(`rule:${n.url.slice(-60)}`, "btc", `Nieuwe regels voor crypto: ${n.title}`, n.what, { why: "Regels bepalen waar en hoe je crypto mag houden.", thesis: "Alleen als het over je eigen beurs of land gaat.", act: "Kijk of je beurs een Europese vergunning heeft.", need: "Vanaf wanneer het geldt, en voor wie." });
  const far = wandered.find((x) => x.nowPct > x.targetPct + 10); if (far) add(`drift:${far.kind}`, "portfolio", `Je hebt te veel ${LIMIT[far.kind] ?? far.kind} tegenover je plan`, "Koop de volgende maanden de andere delen bij; verkopen hoeft meestal niet.", { why: "Je loopt dan meer risico dan je zelf koos.", thesis: "Nee, alleen de verhouding klopt niet meer.", act: "Ja: je volgende aankopen in de andere delen.", need: "Of bijkopen genoeg is binnen een jaar." });
  return out;
}
type Pick4 = { why: string; thesis: string; act: string; need: string };
