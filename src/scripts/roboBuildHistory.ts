// Builds src/data/roboHistory.json for the robo-investor backtest from public-domain CSVs (ODC-PDDL, datahub "core"
// datasets mirrored on GitHub). Run once by hand; the JSON is committed, so the Brain never fetches these at runtime.
//
//   git clone --depth 1 https://github.com/datasets/s-and-p-500     <dir>/s-and-p-500
//   git clone --depth 1 https://github.com/datasets/gold-prices     <dir>/gold-prices
//   git clone --depth 1 https://github.com/datasets/exchange-rates  <dir>/exchange-rates
//   git clone --depth 1 https://github.com/datasets/euribor         <dir>/euribor
//   git clone --depth 1 https://github.com/datasets/inflation       <dir>/inflation
//   git clone --depth 1 https://github.com/datasets/silver-prices   <dir>/silver-prices
//   npx tsx src/scripts/roboBuildHistory.ts <dir>
//
// Sources and proxies: SOURCES in src/lib/roboData.ts and docs/robo-belegger-backtest-dec-2026.md.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { cashFactor, monthOf, parseCsv, shillerTotalReturn, SOURCES, syntheticBondFactor, type HistoryRow } from "../lib/roboData.js";

const dir = process.argv[2];
if (!dir) throw new Error("usage: roboBuildHistory.ts <dir with the cloned datasets>");
const read = (rel: string) => parseCsv(readFileSync(path.join(dir, rel), "utf8"));
const num = (s: string | undefined) => (s == null || s === "" ? null : Number(s));

const FIRST = "1990-01";
const DEM_PER_EUR = 1.95583;

const shiller = read("s-and-p-500/data/data.csv")
  .map((r) => ({ month: monthOf(r.Date), price: Number(r.SP500), dividend: num(r.Dividend), gs10: Number(r["Long Interest Rate"]) }))
  .filter((r) => r.month >= "1988-01");
const tr = shillerTotalReturn(shiller);
const gs10 = new Map(shiller.map((r) => [r.month, r.gs10]));

const gold = new Map(read("gold-prices/data/monthly.csv").map((r) => [r.Date.slice(0, 7), Number(r.Price)]));
// Silver (Jarne, 22 Dec: physical gold and maybe silver in the Basis): World Bank Pink Sheet, dollar per troy ounce.
const silver = new Map(read("silver-prices/data/monthly.csv").map((r) => [r.date.slice(0, 7), Number(r.price_usd_per_troy_ounce)]));

const fx = new Map<string, number>(); // euro per dollar
for (const r of read("exchange-rates/data/monthly.csv")) {
  const m = monthOf(r.Date);
  const v = Number(r["Exchange rate"]);
  if (r.Country === "Euro") fx.set(m, v);
  else if (r.Country === "Germany" && m < "1999-01") fx.set(m, v / DEM_PER_EUR);
}

// Euro-area inflation per year (percent); a missing latest year repeats the last known one.
const infl = new Map(read("inflation/data/inflation-consumer.csv").filter((r) => r["Country Code"] === "EMU").map((r) => [r.Year, Number(r.Inflation)]));
const inflationOf = (year: string) => {
  for (let y = Number(year); y > 1959; y--) if (infl.has(String(y))) return infl.get(String(y))!;
  throw new Error(`no inflation for ${year}`);
};

const euribor = new Map(read("euribor/data/euribor-1m-monthly.csv").map((r) => [monthOf(r.date), Number(r.rate)]));

// The last month every series has.
const lastOf = (keys: Iterable<string>) => [...keys].sort().at(-1)!;
const LAST = [lastOf(tr.keys()), lastOf(gold.keys()), lastOf(silver.keys()), lastOf(fx.keys()), lastOf(euribor.keys())].sort()[0];

const rows: HistoryRow[] = [];
let eqUsd = 100, bondLocal = 100, cash: number | null = null, cpi = 100;
let prev: string | null = null;
for (const s of shiller) {
  const m = s.month;
  if (m < FIRST || m > LAST) continue;
  const f = fx.get(m), g = gold.get(m), sv = silver.get(m);
  if (f == null || g == null || sv == null) throw new Error(`missing fx, gold or silver for ${m}`);
  if (prev) {
    cpi *= Math.pow(1 + inflationOf(m.slice(0, 4)) / 100, 1 / 12);
    eqUsd *= tr.get(m)!;
    bondLocal *= syntheticBondFactor(gs10.get(prev)!, s.gs10);
  }
  const rate = euribor.get(m) ?? null;
  if (rate != null) cash = cash == null ? 100 : cash * cashFactor(rate);
  rows.push({
    month: m,
    equity: eqUsd * f,
    bonds: bondLocal,
    bondsUnhedged: bondLocal * f,
    gold: g * f,
    silver: sv * f,
    cash,
    euribor1m: rate,
    yield10y: s.gs10,
    eurPerUsd: f,
    cpi,
  });
  prev = m;
}

const out = { builtAt: new Date().toISOString().slice(0, 10), first: rows[0].month, last: rows.at(-1)!.month, sources: SOURCES, rows };
writeFileSync(path.join(process.cwd(), "src/data/roboHistory.json"), JSON.stringify(out, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v)) + "\n");
console.log(`roboHistory.json: ${rows.length} months, ${out.first} .. ${out.last}`);
