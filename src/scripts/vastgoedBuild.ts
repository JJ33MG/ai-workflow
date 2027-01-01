// Phase 1 of European Real Estate Intelligence (1-2 Jan 2027): puts the researchers' files, the second check and our own
// judgement into one file (src/data/vastgoed/phase1.json) that the agent reads once into its memory. Nothing is filled in:
// a number without a source, a period or a sane value stays out and is named.
// Usage: npx tsx src/scripts/vastgoedBuild.ts <raw dir> [<check dir>] [<dir with out*.json, the Dutch texts>]
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Fact, type Flag, type TextFact, UNREAD, factProblem } from "../lib/vastgoed.js";
import { COUNTRIES } from "../lib/vastgoedOfficial.js";

interface Raw { iso: string; researched: string; facts: Record<string, (Omit<Fact, "accessed" | "kind"> & { value: number | null; seen?: string }) | null>; texts: Record<string, TextFact & { text: string | null; seen?: string }>; gaps: string[] }
const [rawDir, checkDir, nlDir] = process.argv.slice(2);
const read = (dir: string) => Object.fromEntries(readdirSync(dir).filter((f) => /^[A-Z]{2}\.json$/.test(f)).map((f) => [f.slice(0, 2), JSON.parse(readFileSync(join(dir, f), "utf8"))]));
const raw: Record<string, Raw> = read(rawDir), check: Record<string, Raw> = checkDir && existsSync(checkDir) ? read(checkDir) : {};
/** The Dutch of every text and note, by "<ISO>.t.<field>" or "<ISO>.f.<field>" (".check" behind it for the second check). */
const nl: Record<string, string> = nlDir ? Object.assign({}, ...readdirSync(nlDir).filter((f) => /^out.*\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(nlDir, f), "utf8")))) : {};
const judgement: { rent_regulation: Record<string, [number, string]>; flags: Record<string, Flag[]>; gross_tax: string[] } = JSON.parse(readFileSync(new URL("../data/vastgoed/judgement.json", import.meta.url), "utf8"));
const site = (u?: string | null) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };
/** Worked out from a range or added up: an estimate, whatever the source. */
const OWN = /midpoint|middle of|average of|my |own |sum of|calculat|converted|derived|approx|range|assum/i;

// Periods are short enough for a word list.
const NL: [RegExp, string][] = [[/\bto\b/gi, "tot"], [/\bor\b/gi, "of"], [/\bend\b/gi, "eind"], [/\bundated\b/gi, "zonder datum"], [/\bcensus\b/gi, "volkstelling"], [/\bpage seen\b/gi, "pagina gezien"], [/\bfrom\b/gi, "vanaf"], [/\bbefore\b/gi, "voor"], [/\bolder\b/gi, "ouder"], [/\byear\b/gi, "jaar"], [/\btable\b/gi, "tabel"], [/\barticle\b/gi, "artikel"], [/\bstill\b/gi, "nog"], [/\bsince\b/gi, "sinds"], [/\bstudy\b/gi, "studie"], [/\bprobably\b/gi, "waarschijnlijk"], [/\bincome\b/gi, "inkomen"], [/\bquarter\b/gi, "kwartaal"]];
const period = (s: unknown) => { const t = NL.reduce((a, [r, w]) => a.replace(r, w), String(s ?? "")); return /[a-z]{4,}/i.test(t) && /\b(the|not|fully|certain|confirmed|cited|shown|rule|months|published|signed|agrees|amendment|report|archived|cached|register|early|date|competition|authority|protocol|legal|matters|seen|page|expats)\b/i.test(t) ? (/\d{4}(-(Q\d|\d\d))?/.exec(t)?.[0] ?? "zonder datum") : t; };
const LOW = new Set(["gross_yield_pct", "gross_yield_capital_pct", "nonresident_ltv_pct", "sales_per_1000"]);
const out: Record<string, { facts: Record<string, Fact>; texts: Record<string, TextFact>; flags: Flag[]; gaps: string[] }> = {}, dropped: string[] = [];
for (const iso of Object.keys(COUNTRIES)) {
  const r = raw[iso], k = check[iso];
  if (!r) { dropped.push(`${iso}: niet onderzocht`); continue; }
  const facts: Record<string, Fact> = {};
  for (const field of new Set([...Object.keys(r.facts), ...Object.keys(k?.facts ?? {})])) {
    const conv = (f: Raw["facts"][string] | undefined, by: Raw): Fact | null => {
      if (!f || f.value == null) return null;
      const { seen, ...rest } = f;
      const g = field === "rental_tax_pct" && (by === r ? judgement.gross_tax.includes(iso) : /^ON GROSS/i.test(f.note ?? ""));
      // Tax on the gross rent, told as tax on what is left (about 62% of the rent with our running costs), so countries compare.
      return { ...rest, value: g ? Math.round((f.value / 0.62) * 10) / 10 : f.value, value2: g && f.value2 != null ? Math.round((f.value2 / 0.62) * 10) / 10 : f.value2, period: period(f.period), accessed: by.researched, kind: OWN.test(f.note ?? "") || g ? "estimated" : "verified", note: [g ? `${String(f.value).replace(".", ",")}% op de bruto huur, omgerekend naar de nettohuur.` : "", nl[`${iso}.f.${field}${by === r ? "" : ".check"}`] ?? f.note ?? "", seen === "snippet" ? UNREAD : ""].filter(Boolean).join(" ") };
    };
    const a = conv(r.facts[field], r), b = k ? conv(k.facts[field], k) : null;
    const good = [a, b].filter((x): x is Fact => !!x && !factProblem(field, x));
    if (!good.length) { if (a || b) dropped.push(`${iso}.${field}: ${factProblem(field, (a ?? b)!)}`); continue; }
    const f = { ...good[0] };
    // The second check knew nothing of the first: another site is the second source, whether it agrees or not.
    if (a && b && good.length === 2) {
      const other = [b.url, b.url2].find((u) => site(u) && site(u) !== site(a.url));
      // Three numbers can be on the table: the one worst for him stays visible as the second.
      if (other) { const worst = LOW.has(field) ? Math.min : Math.max; f.url2 = other; f.value2 = a.value2 != null && worst(a.value2, b.value) !== b.value ? a.value2 : b.value; if (f.value2 === a.value2) f.url2 = a.url2; }
    }
    facts[field] = f;
  }
  const j = judgement.rent_regulation[iso], rules = r.texts.rent_rules;
  if (j && rules?.url) facts.rent_regulation = { value: j[0], unit: "0-3", period: period(rules.asOf ?? "2026"), publisher: rules.publisher ?? site(rules.url), url: rules.url, accessed: r.researched, kind: "judgement", note: j[1] };
  const texts: Record<string, TextFact> = {};
  for (const [t, v] of Object.entries({ ...r.texts, ...(k?.texts ?? {}) })) if (v?.text) texts[t] = { text: nl[`${iso}.t.${t}`] ?? v.text, url: v.url || null, url2: v.url2 ?? null, publisher: v.publisher ?? null, asOf: v.asOf ? period(v.asOf) : null };
  out[iso] = { facts, texts, flags: judgement.flags[iso] ?? [], gaps: [...r.gaps, ...(k?.gaps ?? [])] };
}
writeFileSync(new URL("../data/vastgoed/phase1.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(`${Object.keys(out).length} landen; weggelaten: ${dropped.length}\n${dropped.join("\n")}`);
