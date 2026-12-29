// Which ad or link a PlotFlight order came from (the utm labels it carried), as one plain line. Pure.
export function sourceText(s) {
  if (!s) return "onbekend";
  const from = [s.utm_source, s.utm_medium].filter(Boolean).join(" / ");
  return [from, s.utm_campaign, s.utm_content, s.utm_term && `zoekwoord: ${s.utm_term}`].filter(Boolean).join(" · ") || "onbekend";
}

// What visitors of plotflight.com do (counted since 29 Dec, no cookies): one plain line and the rows per search word.
export function visitLine(s, group) {
  const name = group === "ads" ? "Via advertenties" : "Zonder advertentie";
  if (!s?.since) return `${name}: nog niets geteld.`;
  const n = s[group], pct = (x) => (n.visit ? ` (${Math.round((100 * x) / n.visit)}%)` : "");
  return [`${name}: ${n.visit} keer geopend`,
    `${n.stay_10s} ${n.stay_10s === 1 ? "bleef" : "bleven"} 10 seconden${pct(n.stay_10s)}`,
    `${n.play} ${n.play === 1 ? "startte" : "startten"} een film${pct(n.play)}`,
    `${n.order_open} ${n.order_open === 1 ? "opende" : "openden"} het bestelformulier${pct(n.order_open)}`,
    `${n.form_start} ${n.form_start === 1 ? "begon" : "begonnen"} met invullen`].join(" · ");
}
export const visitRows = (s) => (s?.byKeyword ?? []).map((k) => [k.keyword, k.steps.visit, k.steps.stay_10s, k.steps.play, k.steps.order_open, k.steps.form_start]);
