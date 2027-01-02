// The sentence under a figure, made in code from its name, value and period: a changed figure is never left without words, and the
// old words never stay beside a new number.
import type { WFact } from "./wealthFacts.js";

const TAX: Record<string, string> = {
  cz_securities_value_test: "Tsjechië: verkoop je in een jaar voor hoogstens dit bedrag aan effecten, dan betaal je geen belasting", cz_40m_cap_crypto: "Tsjechië: opbrengst van crypto die je langer dan 3 jaar had en die per jaar belastingvrij is, hoogstens", cz_crypto_value_test: "Tsjechië: verkoop je in een jaar voor hoogstens dit bedrag aan crypto, dan betaal je geen belasting",
  cz_23pct_threshold_2026: "Tsjechië: boven dit inkomen in 2026 geldt het tarief van 23%", cz_23pct_threshold_2027: "Tsjechië: boven dit inkomen in 2027 geldt het tarief van 23%", cz_foreign_dividends_16a: "Tsjechië: belasting op dividend uit het buitenland", cz_dividends_domestic_wht: "Tsjechië: belasting op dividend van Tsjechische bedrijven", cz_exempt_income_notice: "Tsjechië: belastingvrij inkomen boven dit bedrag moet je melden", cz_dip_deduction: "Tsjechië: aftrek per jaar voor pensioensparen", cz_dip_employer: "Tsjechië: bijdrage van je werkgever aan pensioensparen die vrij is van belasting", cz_insurance_on_investments: "Tsjechië: sociale bijdragen en zorgbijdragen op je beleggingen",
  be_cgt_rate: "België: belasting op de winst bij verkoop", be_cgt_exemption: "België: winst per persoon per jaar die vrij is van belasting", be_dividend_wht: "België: belasting op dividend", be_dividend_exemption: "België: dividend per persoon per jaar dat vrij is van belasting", be_reynders_tax: "België: belasting op het deel obligaties in de winst van een fonds", be_reynders_threshold: "België: die belasting geldt als een fonds meer dan dit deel in obligaties heeft", be_securities_accounts_tax: "België: jaarlijkse taks op grote effectenrekeningen",
  treaty_cz_be_dividends: "Verdrag tussen Tsjechië en België: hoogste belasting op dividend in het land van het bedrijf", us_dividend_default_wht: "Amerikaanse belasting op dividend zonder formulier", us_dividend_treaty_cz_be: "Amerikaanse belasting op dividend met het juiste formulier", ie_etf_us_dividends: "Amerikaanse belasting op dividend binnen een Iers fonds", lu_etf_us_dividends: "Amerikaanse belasting op dividend binnen een Luxemburgs fonds", us_estate_tax_filing_threshold: "Amerikaanse erfbelasting: aangifte vanaf dit bezit in Amerika",
};
const BROKER: Record<string, string> = {
  etf_trade_500eur_eur: "Een ETF kopen voor €500 kost", etf_trade_500eur_eur_tiered: "Een ETF kopen voor €500 met het andere tarief kost", etf_trade_500eur_eur_tradegate: "Een ETF kopen voor €500 via de goedkope beurs kost", us_share_500usd_usd: "Een Amerikaans aandeel kopen voor 500 dollar kost", fx_fee_pct: "Geld wisselen kost", fx_czk_eur_pct: "Kroon naar euro wisselen kost", custody: "Bewaren kost", inactivity: "Niets doen kost", withdrawal: "Geld terughalen kost", protection: "Beschermd als de broker omvalt, tot", protection_cash: "Beschermd geld op de rekening, tot", trade_fee: "Een aankoop kost", handling_fee: "Extra kosten per aankoop", connectivity: "Aansluiting op een buitenlandse beurs kost per jaar",
};
const MARKET: Record<string, string> = {
  "fed.policy_rate": "De rente van de Amerikaanse centrale bank (Fed) is", "ecb.deposit_facility_rate": "De rente die banken bij de ECB krijgen is", "ecb.main_refinancing_rate": "De rente waartegen banken bij de ECB lenen is", "boe.bank_rate": "De rente van de Britse centrale bank is", "boj.policy_rate": "De rente van de Japanse centrale bank is", "cnb.repo_2w": "De rente van de Tsjechische centrale bank is",
  "inflation.euro_area": "De inflatie in de eurozone is", "inflation.czech.hicp": "De inflatie in Tsjechië is", "inflation.belgium.hicp": "De inflatie in België is", "inflation.germany.hicp": "De inflatie in Duitsland is", "inflation.us.cpi": "De inflatie in Amerika is",
  "yield10y.us": "Amerika leent voor tien jaar tegen", "yield3m.us": "Amerika leent voor drie maanden tegen", "yield10y_real.us": "Amerika leent voor tien jaar, boven op de inflatie, tegen", "yield10y.euro_area_aaa": "De veiligste eurolanden lenen voor tien jaar tegen", "yield7y.euro_area": "Alle eurolanden samen lenen voor zeven jaar tegen", "money.estr": "Banken lenen elkaar euro's voor één nacht tegen",
  "fx.eurusd": "Eén euro is", "fx.eurczk": "Eén euro is", "unemployment.us": "De werkloosheid in Amerika is",
  "msci_acwi.trailing_pe": "Prijs van wereldaandelen tegenover hun winst",
};
const MONTH: Record<string, string> = { jan: "januari", feb: "februari", mar: "maart", apr: "april", may: "mei", jun: "juni", jul: "juli", aug: "augustus", sep: "september", oct: "oktober", nov: "november", dec: "december" };
/** "As of 30/11/2026", "November 2026 (final; ...)" or "2026-11" in Dutch; nothing when it is not plainly a moment. */
export function periodNl(p: string): string {
  const s = p.replace(/\(.*$/, "").trim(), iso = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s), slash = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s), words = /(?:(\d{1,2}) )?([A-Za-z]{3})[a-z]* (\d{4})/.exec(s), at = (d: string | undefined, m: number, y: string) => `${d ? `${Number(d)} ` : ""}${Object.values(MONTH)[m - 1]} ${y}`;
  if (iso && +iso[2] <= 12) return at(iso[3], +iso[2], iso[1]);
  if (slash && +slash[2] <= 12) return at(slash[1], +slash[2], slash[3]);
  if (words && MONTH[words[2].toLowerCase()]) return at(words[1], Object.keys(MONTH).indexOf(words[2].toLowerCase()) + 1, words[3]);
  return /^\d{4}$/.test(s) ? s : "";
}
const unitNl = (u: string) => (/^%/.test(u) ? "%" : /USD per EUR/.test(u) ? " dollar" : /CZK per EUR/.test(u) ? " kroon" : /^EUR|euro/i.test(u) ? " euro" : /^CZK/.test(u) ? " kroon" : /^USD/.test(u) ? " dollar" : /^x\b/.test(u) ? " keer" : "");
export const labelOf = (asset: string, field: string) => (asset.startsWith("tax:") ? TAX : asset.startsWith("broker:") ? BROKER : asset === "market:now" ? MARKET : {})[field as never] as string | undefined;
/** `seed`: what the first research said, in words, about the same thing. Only for numbers, and for rates written as a range. */
export function sentence(asset: string, field: string, f: WFact, seed?: WFact | null): string | null {
  if (seed?.text && JSON.stringify(seed.value) === JSON.stringify(f.value)) return seed.text;
  if (typeof f.value !== "number" && !/^\d[\d.]*-\d[\d.]*$/.test(String(f.value))) return null;
  const label = labelOf(asset, field); if (!label && !seed?.text) return null;
  const value = typeof f.value === "number" ? f.value.toLocaleString("nl-BE", { maximumFractionDigits: /^fx\./.test(field) ? 4 : 2 }) : String(f.value).replace(/\./g, ",").replace("-", " tot "), when = periodNl(f.period), v = `${value}${unitNl(f.unit)}${/per year|% per/.test(f.unit) ? " per jaar" : ""}`;
  return label ? `${label}${/( is|tegen|kost|jaar)$/.test(label) ? "" : ":"} ${v}${when ? ` (${when})` : ""}.` : `Nieuw cijfer: ${v}${when ? ` (${when})` : ""}. Eerder stond hier: “${seed!.text}”`;
}
/** The numbers in a rule. Code cannot compare words, but a rule whose own numbers are gone from what two sites say has changed. */
export const numbersIn = (v: unknown) => [...String(v).replace(/(\d)[,.\s](?=\d{3}(\D|$))/g, "$1").matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(",", ".")));
export function ruleHolds(held: unknown, a: unknown, b: unknown): "same" | "changed" | "unclear" {
  const h = numbersIn(held), x = numbersIn(a), y = numbersIn(b); if (!h.length || !x.length || !y.length) return "unclear";
  if (h.every((n) => x.includes(n) && y.includes(n))) return "same";
  return h.some((n) => !x.includes(n) && !y.includes(n)) && x.some((n) => !h.includes(n) && y.includes(n)) ? "changed" : "unclear";
}
