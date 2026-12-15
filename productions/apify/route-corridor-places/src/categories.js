// Place categories and the OpenStreetMap tags behind them. A filter is [key, value] (exact), [key, /regex/] or [key]
// (any value). Extra filters like "amenity=bicycle_repair_station" come in through `customTags`.

export const CATEGORIES = {
  fuel: { label: "Fuel station", filters: [["amenity", "fuel"]] },
  ev_charging: { label: "EV charging station", filters: [["amenity", "charging_station"]] },
  rest_area: { label: "Rest area / motorway services", filters: [["highway", "rest_area"], ["highway", "services"]] },
  truck_parking: { label: "Truck parking", filters: [["amenity", "parking", { hgv: "^(yes|designated)$" }]] },
  parking: { label: "Parking", filters: [["amenity", "parking"]] },
  toilets: { label: "Public toilets", filters: [["amenity", "toilets"]] },
  drinking_water: { label: "Drinking water", filters: [["amenity", "drinking_water"]] },
  campsite: { label: "Campsite / caravan site", filters: [["tourism", "camp_site"], ["tourism", "caravan_site"]] },
  hotel: { label: "Hotel / motel / guest house / hostel", filters: [["tourism", "^(hotel|motel|guest_house|hostel)$"]] },
  restaurant: { label: "Restaurant", filters: [["amenity", "restaurant"]] },
  fast_food: { label: "Fast food", filters: [["amenity", "fast_food"]] },
  cafe: { label: "Café", filters: [["amenity", "cafe"]] },
  supermarket: { label: "Supermarket / convenience store", filters: [["shop", "^(supermarket|convenience)$"]] },
  viewpoint: { label: "Viewpoint", filters: [["tourism", "viewpoint"]] },
  attraction: { label: "Attraction / museum / castle", filters: [["tourism", "^(attraction|museum)$"], ["historic", "^(castle|monument|ruins)$"]] },
  picnic_site: { label: "Picnic site", filters: [["tourism", "picnic_site"]] },
  pharmacy: { label: "Pharmacy", filters: [["amenity", "pharmacy"]] },
  hospital: { label: "Hospital", filters: [["amenity", "hospital"]] },
  atm: { label: "ATM", filters: [["amenity", "atm"]] },
  car_repair: { label: "Car repair", filters: [["shop", "car_repair"]] },
};

const KEY = /^[a-z][a-z0-9_:]{0,40}$/;
const VALUE = /^[^"\\\[\]\n]{1,80}$/;

/** "amenity=bicycle_repair_station" / "shop" -> filter, or throws with a readable message. */
export function parseCustomTag(text) {
  const s = String(text).trim();
  const eq = s.indexOf("=");
  const key = eq === -1 ? s : s.slice(0, eq).trim();
  const value = eq === -1 ? undefined : s.slice(eq + 1).trim();
  if (!KEY.test(key) || (value !== undefined && !VALUE.test(value))) {
    throw new Error(`Custom tag "${s}" is not valid. Use key=value (e.g. amenity=bicycle_repair_station) or a bare key (e.g. shop).`);
  }
  return value === undefined ? [key] : [key, value];
}

const isRegex = (v) => typeof v === "string" && v.startsWith("^");
const q = (s) => `"${s}"`;

/** One Overpass tag selector, e.g. ["amenity"="fuel"] or ["tourism"~"^(hotel|motel)$"][hgv~"^(yes)$"]. */
export function selector([key, value, extra]) {
  let sel = value === undefined ? `[${q(key)}]` : isRegex(value) ? `[${q(key)}~${q(value)}]` : `[${q(key)}=${q(value)}]`;
  for (const [k, v] of Object.entries(extra ?? {})) sel += `[${q(k)}~${q(v)}]`;
  return sel;
}

function matches(tags, [key, value, extra]) {
  if (!(key in tags)) return false;
  if (value !== undefined && (isRegex(value) ? !new RegExp(value).test(tags[key]) : tags[key] !== value)) return false;
  return Object.entries(extra ?? {}).every(([k, v]) => k in tags && new RegExp(v).test(tags[k]));
}

/** The requested categories (first match wins, in the order the user gave) that an element's tags belong to. */
export function categorize(tags, wanted) {
  for (const w of wanted) if (w.filters.some((f) => matches(tags ?? {}, f))) return w.id;
  return null;
}

/** Validated list of { id, label, filters } from the input. */
export function resolveCategories(ids = [], customTags = []) {
  const out = [];
  for (const id of ids) {
    const c = CATEGORIES[id];
    if (!c) throw new Error(`Unknown category "${id}". Known: ${Object.keys(CATEGORIES).join(", ")}.`);
    if (!out.some((o) => o.id === id)) out.push({ id, label: c.label, filters: c.filters });
  }
  for (const t of customTags) {
    const f = parseCustomTag(t);
    out.push({ id: `custom:${f.join("=")}`, label: `Custom (${f.join("=")})`, filters: [f] });
  }
  if (!out.length) throw new Error("Choose at least one category or add a custom tag.");
  return out;
}
