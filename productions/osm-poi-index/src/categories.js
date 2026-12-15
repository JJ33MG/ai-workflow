// Category config (categories.json): matching tags against categories, and the osmium tags-filter expressions.
import { readFileSync } from "node:fs";

export const CONFIG_PATH = new URL("../categories.json", import.meta.url);

export function loadConfig(path = CONFIG_PATH) {
  const cfg = JSON.parse(readFileSync(path, "utf8"));
  for (const [id, c] of Object.entries(cfg.categories)) {
    if (!cfg.groups[c.group]) throw new Error(`Category ${id}: unknown group "${c.group}"`);
    if (!/^[a-z0-9_]+$/.test(c.group)) throw new Error(`Group name "${c.group}" must be [a-z0-9_]`);
    for (const f of c.filters) valuesOf(f); // throws on a filter osmium cannot pre-filter
  }
  return cfg;
}

const isRegex = (v) => typeof v === "string" && v.startsWith("^");

/** The plain values a filter value stands for: "fuel" -> ["fuel"], "^(a|b)$" -> ["a", "b"], undefined -> null (any). */
export function valuesOf([key, value]) {
  if (value === undefined) return null;
  if (!isRegex(value)) return [value];
  const m = /^\^\(([A-Za-z0-9_:|.-]+)\)\$$/.exec(value);
  if (!m) throw new Error(`Filter ${key}~${value}: only ^(a|b|c)$ alternatives are supported in the index`);
  return m[1].split("|");
}

function matches(tags, [key, value, extra]) {
  if (!(key in tags)) return false;
  if (value !== undefined && (isRegex(value) ? !new RegExp(value).test(tags[key]) : tags[key] !== value)) return false;
  return Object.entries(extra ?? {}).every(([k, v]) => k in tags && new RegExp(v).test(tags[k]));
}

/** Every category id whose filters the tags match. */
export function categoriesOf(tags, cfg) {
  const out = [];
  for (const [id, c] of Object.entries(cfg.categories)) if (c.filters.some((f) => matches(tags ?? {}, f))) out.push(id);
  return out;
}

/** The groups an object with these tags is written to (sorted, unique). */
export function groupsOf(tags, cfg) {
  return [...new Set(categoriesOf(tags, cfg).map((id) => cfg.categories[id].group))].sort();
}

/**
 * osmium tags-filter expressions that keep a superset of all categories, e.g.
 * ["nwr/amenity=atm,cafe,fuel", "nwr/highway=rest_area,services"]. Extra conditions (hgv=...) are checked later.
 */
export function osmiumExpressions(cfg) {
  const byKey = new Map();
  for (const c of Object.values(cfg.categories)) {
    for (const f of c.filters) {
      const vals = valuesOf(f);
      if (!byKey.has(f[0])) byKey.set(f[0], new Set());
      const set = byKey.get(f[0]);
      if (vals === null) set.add("*");
      else vals.forEach((v) => set.add(v));
    }
  }
  return [...byKey.keys()].sort().map((k) => {
    const set = byKey.get(k);
    return set.has("*") ? `nwr/${k}` : `nwr/${k}=${[...set].sort().join(",")}`;
  });
}
