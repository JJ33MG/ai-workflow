// "Wat als je had ingezet?" (Jarne, 12 Dec) at the top of Beleggen and Copy-trade: a stake per trade over 7/30/90 days
// for the learning trader's own picks, for copying everything and for plain BTC, as a line chart, KPI cards, the best
// and worst picks and a histogram of returns. Paper only. All server text goes in through h() as text nodes.
import { api, empty, eur, fill, h, table } from "./core.js";
import { hideTip, showTip } from "./charts.js";

const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}
const svgText = (attrs, text) => {
  const t = s("text", attrs);
  t.textContent = text;
  return t;
};

const LINES = [
  { key: "brain", label: "Keuzes van de trader", cls: "lt-brain" },
  { key: "all", label: "Alles blind kopiëren", cls: "lt-all" },
  { key: "btc", label: "Gewoon BTC", cls: "lt-btc" },
];
const NOTE = "Op papier, na kosten. De keuzes zijn getoetst op trades die de trader op dat moment nog niet kende. Geen garantie voor later.";

const euro = (x, sign = false) => (x == null ? "–" : `${sign && x > 0 ? "+" : ""}${eur(Math.round(x * 100)).replace("-", "−")}`);
const pc = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}%`);
const euroWhole = (x) => (Number.isInteger(x) ? eur(Math.round(x * 100), 0) : eur(Math.round(x * 100)));
const pct0 = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const tone = (x) => (x == null ? "" : x > 0 ? "inv-ok" : x < 0 ? "inv-risk" : "");
const dateNl = (day) => new Date(`${day}T12:00:00Z`).toLocaleDateString("nl-BE", { day: "numeric", month: "short" });

/** On a phone the charts get a narrower drawing, so their text stays readable instead of shrinking. */
const narrow = () => typeof window !== "undefined" && typeof window.innerWidth === "number" && window.innerWidth < 600;
const SHORT = ["< −50", "−50…−10", "−10…0", "0…+10", "+10…+50", "> +50"];

/** A round step for about `n` ticks over `range`. */
function step(range, n = 4) {
  const raw = (range || 1) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= raw * 0.98);
}

/** A compact axis label for a return: "−30%", "0%", "+2,5%", with as many decimals as the step needs. */
export function axisPct(v, st) {
  const p = v * 100;
  if (Math.abs(p) < Math.abs(st * 100) / 1000) return "0%";
  const sp = Math.abs(st * 100);
  const digits = [0, 1, 2].find((d) => Math.abs(sp * 10 ** d - Math.round(sp * 10 ** d)) < 1e-6) ?? 2;
  return `${p > 0 ? "+" : "−"}${Math.abs(p).toLocaleString("nl-BE", { maximumFractionDigits: digits })}%`;
}
/** Width in drawing units of an axis label at 12px: generous, so a "−" and the last digit are never cut off. */
const labelWidth = (t) => [...t].reduce((w, c) => w + (c === "," || c === "." ? 3.5 : c === "%" ? 10 : c === "−" || c === "+" ? 8 : 7.2), 0);

/**
 * The return so far per day for each line, in % of the money that line had put in so far (BTC: its change since the
 * start), so a line with €315 in and one with €2.171 in can be compared. Zero marked, crosshair tip with the € amounts.
 */
export function simLineChart(series, shown) {
  const W = narrow() ? 360 : 640, H = narrow() ? 230 : 260, R = 14, T = 12, B = 26;
  const vals = series.flatMap((p) => shown.map((l) => p[l.key]).filter((v) => v != null));
  const st = step(Math.max(...vals, 0) - Math.min(...vals, 0));
  const lo = Math.floor(Math.min(0, ...vals) / st) * st;
  const hi = Math.max(lo + st, Math.ceil(Math.max(0, ...vals) / st) * st);
  const ticks = [];
  for (let v = lo; v <= hi + st / 2; v += st) ticks.push({ v, t: axisPct(v, st) });
  // The left margin follows the widest label (Jarne, 12 Dec: "−2.500,00" lost its minus sign on the left).
  const L = Math.ceil(10 + Math.max(...ticks.map((k) => labelWidth(k.t))));
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const x = (i) => L + ((W - L - R) * i) / Math.max(1, series.length - 1);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Rendement tot dan per dag, in procent van wat elke keuze inzette" });
  for (const { v, t } of ticks) {
    svg.append(s("line", { class: Math.abs(v) < st / 1000 ? "lt-zero" : "gridline", x1: L, x2: W - R, y1: y(v), y2: y(v) }));
    svg.append(svgText({ x: L - 6, y: y(v) + 4, "text-anchor": "end", class: "axis-label" }, t));
  }
  const every = Math.max(1, Math.ceil(series.length / (narrow() ? 4 : 6)));
  series.forEach((p, i) => {
    if ((series.length - 1 - i) % every === 0) svg.append(svgText({ x: x(i), y: H - 6, "text-anchor": i === series.length - 1 ? "end" : "middle", class: "axis-label" }, dateNl(p.day)));
  });
  for (const l of shown) {
    const d = series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[l.key]).toFixed(1)}`).join(" ");
    svg.append(s("path", { d, class: `line ${l.cls}` }));
    const last = series.length - 1;
    svg.append(s("circle", { cx: x(last), cy: y(series[last][l.key]), r: 4, class: `end ${l.cls}` }));
  }
  const cross = s("line", { class: "crosshair", y1: T, y2: H - B, x1: 0, x2: 0, visibility: "hidden" });
  svg.append(cross);
  const hit = s("rect", { class: "hit", x: L, y: T, width: W - L - R, height: H - T - B });
  hit.addEventListener("mousemove", (e) => {
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.max(0, Math.min(series.length - 1, Math.round(((px - L) / (W - L - R)) * (series.length - 1))));
    cross.setAttribute("x1", x(i));
    cross.setAttribute("x2", x(i));
    cross.setAttribute("visibility", "visible");
    showTip(e, `${dateNl(series[i].day)}: ${shown.map((l) => `${l.label} ${pc(series[i][l.key])} (${euro(series[i][`${l.key}Eur`], true)})`).join(" · ")}`);
  });
  hit.addEventListener("mouseleave", () => { cross.setAttribute("visibility", "hidden"); hideTip(); });
  svg.append(hit);
  return h("div", { class: "chart lt-sim-chart" },
    h("div", { class: "legend" }, shown.map((l) => h("span", {}, h("i", { class: `lt-key ${l.cls}` }), `${l.label}: ${pc(series.at(-1)[l.key])}`))),
    svg,
    h("p", { class: "muted lt-small" }, "Rendement in % van wat elke keuze tot die dag had ingezet (gesloten trades × inzet); BTC: de koers tegenover dag 1. De bedragen in € staan in de kaarten hieronder."));
}

/** How the returns spread: per bucket the share of trades, the trader's picks next to copying everything. */
export function simHistogram(hist) {
  const sets = [
    { label: "Keuzes van de trader", cls: "lt-brain", v: hist.brain },
    { label: "Alles blind kopiëren", cls: "lt-all", v: hist.all },
  ].filter((x) => x.v);
  const W = narrow() ? 360 : 640, H = 210, L = 8, R = 8, T = 22, B = 40;
  const shares = sets.map((x) => { const n = x.v.reduce((a, b) => a + b, 0) || 1; return x.v.map((c) => c / n); });
  const top = Math.max(0.01, ...shares.flat());
  const slot = (W - L - R) / hist.buckets.length;
  const bw = Math.min(34, (slot * 0.8) / sets.length);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Hoeveel trades in elke rendementsklasse vielen" });
  svg.append(s("line", { class: "gridline", x1: L, x2: W - R, y1: H - B, y2: H - B }));
  hist.buckets.forEach((b, i) => {
    const x0 = L + slot * i + (slot - bw * sets.length) / 2;
    sets.forEach((set, k) => {
      const share = shares[k][i];
      const hgt = Math.max(share ? 2 : 0, (share / top) * (H - T - B));
      const x = x0 + k * bw;
      const bar = s("rect", { x: x + 1, y: H - B - hgt, width: bw - 2, height: hgt, rx: 3, class: `lt-bar ${set.cls}` });
      bar.addEventListener("mousemove", (e) => showTip(e, `${set.label}, ${b}: ${set.v[i]} trades (${pct0(share)})`));
      bar.addEventListener("mouseleave", hideTip);
      svg.append(bar);
      svg.append(svgText({ x: x + bw / 2, y: H - B - hgt - 4, "text-anchor": "middle", class: "axis-label lt-small" }, String(set.v[i])));
    });
    svg.append(svgText({ x: L + slot * i + slot / 2, y: H - B + 16, "text-anchor": "middle", class: `axis-label ${i < 3 ? "lt-neg" : "lt-pos"}` }, narrow() ? SHORT[i] : b));
  });
  svg.append(svgText({ x: W / 2, y: H - 6, "text-anchor": "middle", class: "axis-label" }, narrow() ? "rendement per trade in %, na kosten" : "rendement per trade, na kosten (hoogte = deel van de trades, getal = aantal)"));
  return h("div", { class: "chart" },
    h("div", { class: "legend" }, sets.map((x) => h("span", {}, h("i", { class: `lt-key ${x.cls}` }), `${x.label} (${x.v.reduce((a, b) => a + b, 0)} trades)`))),
    svg);
}

function btcSub(line, basis) {
  return basis === "brain"
    ? `${euroWhole(line.invested)} in BTC op dag 1, evenveel als de trader inzette`
    : `${euroWhole(line.invested)} in BTC op dag 1, evenveel als alles blind kopiëren inzette (de trader heeft te weinig trades voor een eigen bedrag)`;
}

function kpiCard(l, line, basis) {
  if (!line) return null;
  const stat = (label, value, cls = "") => h("div", { class: "lt-stat" }, h("div", { class: "label" }, label), h("div", { class: `value ${cls}` }, value));
  return h("div", { class: "kpi lt-card" },
    h("div", { class: "lt-card-head" }, h("i", { class: `lt-key ${l.cls}` }), l.label),
    h("div", { class: "lt-stats" },
      stat("Winst / verlies", `${euro(line.profit, true)} (${pc(line.pct)})`, tone(line.profit)),
      stat("Slechtste moment", line.maxDrawdown ? `−${euro(line.maxDrawdown)}` : "€0,00", line.maxDrawdown ? "inv-risk" : ""),
      stat("Aantal trades", l.key === "btc" ? "1 aankoop" : String(line.n)),
      stat("Winstpercentage", l.key === "btc" ? "–" : pct0(line.winRate))),
    h("div", { class: "sub" }, l.key === "btc"
      ? btcSub(line, basis)
      : `${euro(line.invested)} ingezet${line.best ? ` · beste ${line.best.label} ${pc(line.best.ret)}` : ""}${line.worst ? ` · slechtste ${line.worst.label} ${pc(line.worst.ret)}` : ""}`));
}

function picksTable(rows, title) {
  return h("div", { class: "lt-half" }, h("h3", {}, title),
    rows.length
      ? table(["Coin", "Bron", "Datum", "Rendement", "Op je inzet", "Waarom gekozen"], rows.map((r) => h("tr", {},
          h("td", { class: "lt-nowrap" }, `${r.label}${r.side === "short" ? " (short)" : ""}`), h("td", {}, r.source ?? r.market ?? "–"), h("td", { class: "lt-nowrap" }, dateNl(r.at.slice(0, 10))),
          h("td", { class: `lt-nowrap ${tone(r.ret)}` }, pc(r.ret)), h("td", { class: `lt-nowrap ${tone(r.eur)}` }, euro(r.eur, true)),
          h("td", { class: "lt-reason" }, r.reason || "–", r.by === "walk-forward" ? h("span", { class: "muted" }, " · toets") : null))))
      : empty("Geen in deze periode."));
}

function render(r) {
  const shown = LINES.filter((l) => r[l.key]);
  return [
    r.picks.note ? h("p", { class: r.picks.enough ? "muted" : "lt-warn" }, r.picks.note) : null,
    ...r.notes.map((n) => h("p", { class: "muted" }, n)),
    r.all.n ? simLineChart(r.series, shown) : empty("Geen gesloten trades in deze periode: niets te tonen."),
    h("div", { class: "kpis lt-kpis" }, shown.map((l) => kpiCard(l, r[l.key], r.btcBasis))),
    r.picks.enough ? h("div", { class: "lt-pair" }, picksTable(r.winners, "Beste keuzes (top 10)"), picksTable(r.losers, "Slechtste keuzes (top 10)"),
      r.picks.walkForward ? h("p", { class: "muted lt-small" }, "\"toets\": deze trade kwam van vóór de live scores; het oordeel komt van een model dat alleen trades kende die al gesloten waren vóór deze trade opende.") : null) : null,
    r.all.n ? h("div", { class: "lt-hist" }, h("h3", {}, "Hoe de rendementen verdeeld zijn"), simHistogram(r.histogram)) : null,
    h("p", { class: "muted lt-small" }, `Periode ${dateNl(r.series[0].day)} – ${dateNl(r.series.at(-1).day)}. Keuzes: ${r.picks.judged} van ${r.picks.total} trades vooraf beoordeeld ` +
      `(${r.picks.live} live, ${r.picks.walkForward} achteraf getoetst met een model dat alleen eerder gesloten trades kende).`),
  ];
}

/** The block, with its own stake input and period buttons; it loads on its own. */
export function learnerSimSection() {
  const title = "Wat als je had ingezet?";
  let days = 30;
  const input = h("input", { type: "number", min: "1", max: "1000", step: "1", value: "10", inputmode: "decimal", class: "lt-stake", "aria-label": "Inzet per trade in euro" });
  const body = h("div", {}, h("p", { class: "muted" }, "Laden…"));
  const btns = [7, 30, 90].map((d) => h("button", { type: "button", class: "btn btn-sm", "aria-pressed": String(d === days), onclick: () => { days = d; load(); } }, `${d} dagen`));
  const load = () => {
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String([7, 30, 90][i] === days)));
    const stake = Math.min(1000, Math.max(1, Number(String(input.value).replace(",", ".")) || 10));
    api(`/api/learner/sim?stake=${encodeURIComponent(stake)}&days=${days}`)
      .then((r) => fill(body, render(r)))
      .catch((e) => fill(body, empty(`Laden mislukt: ${e.message}`)));
  };
  input.addEventListener("change", load);
  const box = h("div", { class: "panel lt-sim" },
    h("h2", {}, title),
    h("p", {}, "Stel dat je elke trade van de lerende trader met hetzelfde bedrag had gevolgd: hoeveel had je dan gewonnen of verloren, tegenover alles blind kopiëren of gewoon BTC kopen?"),
    h("div", { class: "lt-controls" }, h("label", {}, "Inzet per trade (€) ", input), h("div", { class: "lt-periods" }, btns)),
    h("p", { class: "lt-note" }, NOTE),
    body);
  load();
  return box;
}
