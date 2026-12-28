// "Bijna gekocht" (Jarne, 24 Dec: "kan je ook checken of er mensen al dichtbij geweest zijn om iets aan te kopen op
// roadgem"): RoamGem's own funnel from /api/stats `funnel` (roadgem backend/src/utils/funnel.ts): betaalmuur gezien,
// aanbod geopend, naar Stripe, betaald; per product and paid vs organic, for 7 and 30 days. Real visitors only: RoamGem
// keeps our own traffic apart (`ownTraffic`), which is shown small beside. Counts are events (no ids are stored).
// Since 25 Dec also how visitors behave on the trip page (`engagementModel`: opened, stayed 10 s / 30 s, scrolled half).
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

// Gedrag op de trippagina (25 Dec: ~150 ad visits a day land on a trip page, 0 bought; did they leave within seconds or
// read and decide against it?). RoamGem's funnel carries four more steps in every count since its update of 25 Dec.
export const ENGAGEMENT = [
  ["trip_view", "Trippagina geopend"],
  ["stay_10s", "bleef 10 s"],
  ["stay_30s", "bleef 30 s"],
  ["scroll_half", "scrolde tot de helft"],
];
const NOT_MEASURED = "nog niet gemeten (sinds 25 dec)";
const pct = (x, of) => Math.round((100 * x) / of);
const engaged = (c) => ENGAGEMENT.map(([k]) => n(c?.[k]));

/** The first row of the block: of N opened trip pages, how many stayed 10 s, 30 s and scrolled half (30 days, real
 *  visitors; all, via the ads, other sources). `measured: false` while RoamGem sends no such step or no page was opened. */
export function engagementModel(stats) {
  const w = stats?.funnel?.last30d;
  if (typeof w?.steps?.trip_view !== "number" || w.steps.trip_view <= 0) {
    return { measured: false, text: `Gedrag op de trippagina: ${NOT_MEASURED}.`, rows: [] };
  }
  const row = (key, label, c) => {
    const [views, ...rest] = engaged(c);
    const parts = views > 0 ? rest.map((x, i) => `${ENGAGEMENT[i + 1][1]} ${x} (${pct(x, views)}%)`) : [];
    return { key, label, views, text: [`${ENGAGEMENT[0][1]} ${views}`, ...parts].join(" · ") };
  };
  const taps = planTaps(stats);
  const tapRow = taps === null ? [] : [{ key: "ad_plan", label: "Knop op de advertentiepagina", views: taps, text: `Tikte op 'Plan mijn reis' ${taps} keer (gemeten sinds 28 dec)` }];
  return {
    measured: true,
    text: "Gedrag op de trippagina (30 dagen, gemeten sinds 25 dec): percentages van de geopende trippagina's.",
    rows: [row("all", "Alle echte bezoekers", w.steps), row("paid", "Via reclame", w.byChannel?.paid), row("organic", "Andere bronnen", w.byChannel?.organic), ...tapRow],
  };
}

/** Taps on "Plan my trip to <place>" on an ad's first screen (RoamGem since 28 Dec); null while the step is not sent. */
const planTaps = (stats) => {
  const x = stats?.funnel?.last30d?.byChannel?.paid?.ad_plan_tap;
  return typeof x === "number" ? x : null;
};

/** The same numbers as one sentence for the CEO line. */
function engagementLine(stats) {
  const m = engagementModel(stats);
  if (!m.measured) return `Trippagina: ${NOT_MEASURED}.`;
  const [views, s10, s30, half] = engaged(stats.funnel.last30d.steps);
  const paid = engaged(stats.funnel.last30d.byChannel?.paid);
  const taps = planTaps(stats);
  return `Trippagina (30 dagen, gemeten sinds 25 dec): ${views} geopend, ${s10} bleef 10 s (${pct(s10, views)}%), ${s30} bleef 30 s (${pct(s30, views)}%), ${half} scrolde tot de helft (${pct(half, views)}%); via reclame ${paid.join("/")}.${taps === null ? "" : ` Er tikte via reclame ${taps} keer op 'Plan mijn reis' (sinds 28 dec).`}`;
}

/** One line for the CEO context and digests. */
export function funnelLine(stats) {
  const m = funnelModel(stats);
  if (!m.measured) return "Bijna gekocht: nog niet gemeten (de trechter van RoamGem telt pas vanaf de update van 24 dec).";
  const s = Object.fromEntries(m.steps.map((x) => [x.key, x.d30]));
  const paid = m.channels[0].counts;
  return `Bijna gekocht (echte bezoekers, 30 dagen${m.since ? `, sinds ${m.since}` : ""}): ${s.paywall_seen} betaalmuur gezien, ${s.offer_open} aanbod geopend, ${s.checkout_start} naar Stripe, ${s.checkout_done} betaald; via reclame ${paid[0]}/${paid[1]}/${paid[2]}/${paid[3]}. ${engagementLine(stats)}`;
}
