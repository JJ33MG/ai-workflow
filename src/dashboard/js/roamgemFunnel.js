// "Bijna gekocht" (Jarne, 24 Dec: "kan je ook checken of er mensen al dichtbij geweest zijn om iets aan te kopen op
// roadgem"): RoamGem's own funnel from /api/stats `funnel` (roadgem backend/src/utils/funnel.ts): betaalmuur gezien,
// aanbod geopend, naar Stripe, betaald; per product and paid vs organic, for 7 and 30 days. Real visitors only: RoamGem
// keeps our own traffic apart (`ownTraffic`), which is shown small beside. Counts are events (no ids are stored).
// Pure (no DOM): the RoamGem page draws it with h(), the CEO context uses funnelLine. Tested in test/roamgem-funnel.test.ts.

export const STEPS = [
  ["paywall_seen", "Betaalmuur gezien"],
  ["offer_open", "Aanbod geopend"],
  ["checkout_start", "Naar betalen (Stripe)"],
  ["checkout_done", "Betaald"],
];
export const PRODUCTS = [
  ["trip_pass", "Trip pass"],
  ["plus", "Plus"],
  ["kids_book", "Onderweg-boekje"],
  ["gift", "Cadeau"],
];

const n = (x) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
const counts = (c) => STEPS.map(([k]) => n(c?.[k]));
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
/** "24 dec" in Prague time, the same on every ICU build. */
const day = (iso) => {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return null;
  const [y, m, d] = t.toLocaleDateString("en-CA", { timeZone: "Europe/Prague" }).split("-").map(Number);
  return y ? `${d} ${MONTHS[m - 1]}` : null;
};

/** What the block shows; `measured: false` while RoamGem does not send the funnel yet. */
export function funnelModel(stats) {
  const f = stats?.funnel;
  if (!f || !f.last30d) {
    return { measured: false, headline: "Nog niet gemeten: RoamGem stuurt deze cijfers pas na de update van 24 dec. Daarvoor werd alleen een betaling zelf bijgehouden." };
  }
  const w30 = f.last30d;
  const w7 = f.last7d ?? {};
  const [, , start30, done30] = counts(w30.steps);
  const own30 = counts(f.ownTraffic?.last30d).reduce((a, b) => a + b, 0);
  const since = f.since ? day(f.since) : null;
  return {
    measured: true,
    since,
    headline: since
      ? `30 dagen: ${start30}× naar betalen, ${done30}× betaald${start30 > done30 ? ` (${start30 - done30}× afgehaakt bij Stripe)` : ""}. Gemeten sinds ${since}.`
      : "Gemeten vanaf nu: nog geen enkele stap van een echte bezoeker.",
    steps: STEPS.map(([k, label], i) => ({ key: k, label, d7: counts(w7.steps)[i], d30: counts(w30.steps)[i] })),
    products: PRODUCTS.map(([k, label]) => ({ key: k, label, counts: counts(w30.byProduct?.[k]) })).filter((p) => p.counts.some((x) => x > 0)),
    channels: [
      { key: "paid", label: "Via reclame", counts: counts(w30.byChannel?.paid) },
      { key: "organic", label: "Andere bronnen", counts: counts(w30.byChannel?.organic) },
    ],
    ownNote: own30 ? `Onze eigen scripts en tests, apart gehouden: ${own30} stappen in 30 dagen.` : "",
  };
}

/** One line for the CEO context and digests. */
export function funnelLine(stats) {
  const m = funnelModel(stats);
  if (!m.measured) return "Bijna gekocht: nog niet gemeten (de trechter van RoamGem telt pas vanaf de update van 24 dec).";
  const s = Object.fromEntries(m.steps.map((x) => [x.key, x.d30]));
  const paid = m.channels[0].counts;
  return `Bijna gekocht (echte bezoekers, 30 dagen${m.since ? `, sinds ${m.since}` : ""}): ${s.paywall_seen} betaalmuur gezien, ${s.offer_open} aanbod geopend, ${s.checkout_start} naar Stripe, ${s.checkout_done} betaald; via reclame ${paid[0]}/${paid[1]}/${paid[2]}/${paid[3]}.`;
}
