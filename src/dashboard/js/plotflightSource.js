// Which ad or link a PlotFlight order came from (the utm labels it carried), as one plain line. Pure.
export function sourceText(s) {
  if (!s) return "onbekend";
  const from = [s.utm_source, s.utm_medium].filter(Boolean).join(" / ");
  return [from, s.utm_campaign, s.utm_content, s.utm_term && `zoekwoord: ${s.utm_term}`].filter(Boolean).join(" · ") || "onbekend";
}
