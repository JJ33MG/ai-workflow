// "Wat koop je concreet" (Jarne, 22 Dec: "ik moet een portfolio beginnen zien waar ik echt zie waar ik moet investeren,
// in welke ETF's en welke aandelen"). For an amount and a profile: per pot (Basis 85%, Speelpot 15%) one row per
// position with the full fund name, ISIN, Xetra ticker, TER, euro amount and share of the total, the physical-gold
// alternative for the gold part, and the Speelpot's holdings from its live signal. Single stocks are deliberately left
// out. Pure; the same functions as the robo (coreMixFor, DEFAULT_CS), so what is shown is what the robo would buy.
// Geen garantie, geen financieel advies.
import { coreMixFor, DEFAULT_CS, PROFILES, UNIVERSE, type ProfileId, type Weights } from "./robo.js";
import { EQUIVALENTS } from "./roboLevers.js";
import { PHYSICAL_COSTS } from "./roboBacktest.js";

export type Block = "equity" | "bonds" | "gold" | "cash";
const BLOCKS: Block[] = ["equity", "bonds", "gold", "cash"];
export const BLOCK_LABEL: Record<Block, string> = { equity: "Aandelen wereld", bonds: "Euro-staatsobligaties", gold: "Goud", cash: "Geldmarkt (euro)" };

export interface PlanRow { block: Block; label: string; name: string; isin: string; xetra: string; t212: string; terPct: number; eur: number; share: number; costPerYearEur: number }
export interface PlanPot { key: "basis" | "speelpot"; title: string; eur: number; rows: PlanRow[]; note: string }
export interface BuyPlan {
  amountEur: number; profile: ProfileId; profileLine: string; goldShare: number;
  pots: PlanPot[];
  /** Physical gold instead of the Basis' gold ETF: grams at spot, premium and VAT. */
  physicalGold: { eur: number; grams: number | null; premiumEur: number; vatEur: number; line: string } | null;
  terPerYearEur: number;
  stocksLine: string;
  disclaimer: string;
}

const round2 = (x: number) => Math.round(x * 100) / 100;
const xetraOf = (symbol: string) => symbol.replace(/\.DE$/, "");
const terOf = (b: Block) => EQUIVALENTS.find((e) => e.symbol === UNIVERSE[b].symbol)?.terPct ?? UNIVERSE[b].terPct;

function rows(weights: Partial<Record<Block, number>>, eur: number, total: number): PlanRow[] {
  const out: PlanRow[] = [];
  for (const b of BLOCKS) {
    const w = weights[b] ?? 0;
    if (w <= 1e-9) continue;
    const u = UNIVERSE[b];
    const amount = round2(eur * w);
    const ter = terOf(b);
    out.push({ block: b, label: BLOCK_LABEL[b], name: u.name, isin: u.isin, xetra: xetraOf(u.symbol), t212: `zoek op ISIN ${u.isin} (euro-notering)`, terPct: ter, eur: amount, share: total > 0 ? amount / total : 0, costPerYearEur: round2((amount * ter) / 100) });
  }
  return out;
}

/**
 * The plan for `amountEur`: Basis = coreShare × amount over the profile's mix (with `goldShare`), Speelpot = the rest over
 * the live signal's weights (null before the first run: shown as "nog geen signaal", the money waits in the money
 * market until then). `goldEurPerGram` (spot) gives the physical-gold alternative.
 */
export function buyPlan(o: { amountEur: number; profile: ProfileId; goldShare?: number; satWeights?: Weights | null; satLine?: string | null; goldEurPerGram?: number | null; coreShare?: number }): BuyPlan {
  const amount = Math.max(0, Math.round(o.amountEur * 100) / 100);
  const profile = o.profile in PROFILES ? o.profile : "gebalanceerd";
  const goldShare = o.goldShare ?? PROFILES[profile].mix.gold;
  const coreShare = o.coreShare ?? DEFAULT_CS.coreShare;
  const mix = coreMixFor(profile, goldShare);
  const coreEur = round2(amount * coreShare);
  const satEur = round2(amount - coreEur);
  const basisRows = rows(mix, coreEur, amount);
  const sat = o.satWeights ?? null;
  const satRows = sat ? rows(sat, satEur, amount) : [];
  const goldRow = basisRows.find((r) => r.block === "gold");
  let physicalGold: BuyPlan["physicalGold"] = null;
  if (goldRow) {
    const premium = PHYSICAL_COSTS.buy.gold;
    const metal = goldRow.eur / (1 + premium);
    const grams = o.goldEurPerGram ? metal / o.goldEurPerGram : null;
    physicalGold = {
      eur: goldRow.eur, grams: grams == null ? null : Math.round(grams * 10) / 10, premiumEur: round2(goldRow.eur - metal), vatEur: 0,
      line: `In plaats van ${goldRow.xetra} kun je de ${eurTxt(goldRow.eur)} goud ook fysiek kopen (beleggingsgoud: 0% btw in de EU; ~${Math.round(premium * 100)}% premie bij de handelaar${grams == null ? "" : `, ≈ ${(Math.round(grams * 10) / 10).toString().replace(".", ",")} gram tegen de spotprijs`}). Vul het daarna in bij "Fysiek goud en zilver": de robo koopt dan zelf minder goud-ETF. Geen zilver: daar betaal je 21% btw.`,
    };
  }
  const all = [...basisRows, ...satRows];
  return {
    amountEur: amount, profile, profileLine: PROFILES[profile].line, goldShare,
    pots: [
      { key: "basis", title: `Basis (${Math.round(coreShare * 100)}%): kopen en houden`, eur: coreEur, rows: basisRows, note: `Profiel ${PROFILES[profile].label}: ${PROFILES[profile].line}. Eén keer kopen, daarna kijkt de robo één keer per jaar (januari).` },
      {
        key: "speelpot", title: `Speelpot (${Math.round((1 - coreShare) * 100)}%): volgt de twee sterkste blokken`, eur: satEur, rows: satRows,
        note: sat ? `Volgens het signaal van nu: ${o.satLine ?? "de twee blokken met het beste 12-maandsrendement"}. Dit verandert maandelijks.` : "Nog geen signaal: dat berekent de robo bij zijn eerste ronde (werkdagen 16:47). Tot dan wacht dit deel in de geldmarkt.",
      },
    ],
    physicalGold,
    terPerYearEur: round2(all.reduce((s, r) => s + r.costPerYearEur, 0)),
    stocksLine: "Bewust geen losse aandelen: één wereld-ETF spreidt over duizenden bedrijven wereldwijd (de FTSE All-World telt er ±4.000), en volgens de SPIVA-cijfers van S&P doet de grote meerderheid van de professionele aandelenkiezers het over 10 jaar slechter dan de index, met meer risico. Komt er ooit bewijs (de slimme punten of het onderzoek) dat iets anders beter is, dan staat het hier als voorstel.",
    disclaimer: "Geen garantie en geen financieel advies: dit is wat de robo met dit bedrag zou kopen. Koersen schommelen; nakijken bij de broker (ISIN, euro-notering, kosten) vóór je iets koopt. Belastingpunten laten nakijken door een adviseur.",
  };
}
const eurTxt = (n: number) => `€${Math.round(n).toLocaleString("nl-NL")}`;
