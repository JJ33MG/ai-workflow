// Charts for the investment radar (Jarne, 1 Dec: "meer visueel", several years): five years of the price, revenue
// per year with the net margin under each bar, and how a portfolio splits. Plain SVG, one series per chart, hover tips.
import { h } from "./core.js";
import { hideTip, showTip } from "./charts.js";

const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}
const money = (n, cur = "") => {
  const a = Math.abs(n);
  const v = a >= 1e9 ? `${(n / 1e9).toFixed(1)} mld` : a >= 1e6 ? `${Math.round(n / 1e6)} mln` : Math.round(n).toLocaleString("nl-NL");
  return `${cur ? `${cur} ` : ""}${v}`.replace(".", ",");
};
const date = (t) => new Date(t).toLocaleDateString("nl-BE", { month: "short", year: "numeric" });

/** Five years of the price as one line with a soft area, the first and last value labelled, and a crosshair tip. */
export function priceChart(prices, currency) {
  if (!prices?.length || prices.length < 5) return null;
  const W = 320, H = 130, L = 6, R = 6, T = 18, B = 18;
  const xs = prices.map((p) => p[0]), ys = prices.map((p) => p[1]);
  const [x0, x1] = [xs[0], xs.at(-1)];
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const pad = (hi - lo) * 0.08 || 1;
  const X = (t) => L + ((t - x0) / (x1 - x0 || 1)) * (W - L - R);
  const Y = (v) => T + (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)) * (H - T - B);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "inv-chart", role: "img", "aria-label": `Koers over ${Math.round((x1 - x0) / 3.15e10)} jaar` });
  const line = prices.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
  svg.append(s("path", { d: `${line}L${X(x1)},${H - B}L${X(x0)},${H - B}Z`, class: "inv-area" }));
  svg.append(s("path", { d: line, class: "inv-line" }));
  // years along the bottom
  const y0 = new Date(x0).getFullYear(), y1 = new Date(x1).getFullYear();
  for (let y = y0 + 1; y <= y1; y++) {
    const t = Date.UTC(y, 0, 1);
    if (t <= x0 || t >= x1) continue;
    svg.append(s("line", { x1: X(t), x2: X(t), y1: T, y2: H - B, class: "inv-grid" }));
    const lab = s("text", { x: X(t), y: H - 4, "text-anchor": "middle", class: "inv-axis" });
    lab.textContent = String(y);
    svg.append(lab);
  }
  const change = ys.at(-1) / ys[0] - 1;
  const head = s("text", { x: L, y: 12, class: "inv-label" });
  head.textContent = `Koers ${y0}–${y1}: ${change >= 0 ? "+" : "−"}${Math.abs(Math.round(change * 100))}%`;
  svg.append(head);
  const dot = s("circle", { r: 4, class: "inv-dot", visibility: "hidden" });
  const cross = s("line", { y1: T, y2: H - B, class: "inv-cross", visibility: "hidden" });
  svg.append(cross, dot);
  const hit = s("rect", { x: 0, y: 0, width: W, height: H, fill: "transparent" });
  hit.addEventListener("mousemove", (e) => {
    const box = svg.getBoundingClientRect();
    const t = x0 + ((e.clientX - box.left) / box.width * W - L) / (W - L - R) * (x1 - x0);
    let i = 0;
    while (i < xs.length - 1 && xs[i + 1] <= t) i++;
    dot.setAttribute("cx", X(xs[i])); dot.setAttribute("cy", Y(ys[i])); dot.setAttribute("visibility", "visible");
    cross.setAttribute("x1", X(xs[i])); cross.setAttribute("x2", X(xs[i])); cross.setAttribute("visibility", "visible");
    showTip(e, `${date(xs[i])}: ${currency ?? ""} ${ys[i].toLocaleString("nl-NL")}`);
  });
  hit.addEventListener("mouseleave", () => { hideTip(); dot.setAttribute("visibility", "hidden"); cross.setAttribute("visibility", "hidden"); });
  svg.append(hit);
  return svg;
}

/** Revenue per year as bars (one series), the net margin of that year written under each bar. */
export function revenueChart(years, currency) {
  const rows = (years ?? []).filter((r) => r.revenue != null && r.revenue > 0);
  if (rows.length < 2) return null;
  const W = 320, H = 130, L = 6, R = 6, T = 18, B = 32;
  const max = Math.max(...rows.map((r) => r.revenue));
  const slot = (W - L - R) / rows.length;
  const bw = Math.min(38, slot * 0.6);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "inv-chart", role: "img", "aria-label": "Omzet per jaar met nettomarge" });
  const growth = rows.at(-1).revenue / rows[0].revenue;
  const head = s("text", { x: L, y: 12, class: "inv-label" });
  head.textContent = `Omzet ${rows[0].year}–${rows.at(-1).year}: ×${growth.toFixed(1).replace(".", ",")}`;
  svg.append(head);
  rows.forEach((r, i) => {
    const x = L + slot * i + (slot - bw) / 2;
    const hgt = (r.revenue / max) * (H - T - B);
    const y = H - B - hgt;
    const bar = s("path", { d: `M${x},${H - B}V${y + 4}Q${x},${y} ${x + 4},${y}H${x + bw - 4}Q${x + bw},${y} ${x + bw},${y + 4}V${H - B}Z`, class: "inv-bar-mark" });
    const margin = r.netIncome != null ? r.netIncome / r.revenue : null;
    bar.addEventListener("mousemove", (e) => showTip(e, `${r.year}: omzet ${money(r.revenue, currency)}${margin != null ? `, nettowinst ${money(r.netIncome, currency)} (${Math.round(margin * 100)}% marge)` : ""}`));
    bar.addEventListener("mouseleave", hideTip);
    svg.append(bar);
    const yl = s("text", { x: x + bw / 2, y: H - B + 13, "text-anchor": "middle", class: "inv-axis" });
    yl.textContent = String(r.year);
    const ml = s("text", { x: x + bw / 2, y: H - B + 26, "text-anchor": "middle", class: margin != null && margin < 0 ? "inv-axis inv-neg" : "inv-axis" });
    ml.textContent = margin != null ? `${Math.round(margin * 100)}%` : "–";
    svg.append(yl, ml);
  });
  return svg;
}

/** How a portfolio splits: one stacked bar (core and each pick) with a legend; identity is never colour alone. */
export function splitBar(parts) {
  const total = parts.reduce((a, p) => a + p.eur, 0);
  if (!total) return null;
  let x = 0;
  const bar = h("div", { class: "inv-split" }, ...parts.map((p, i) => {
    const w = (p.eur / total) * 100;
    const seg = h("span", { class: `inv-seg ${i === 0 ? "core" : "pick"}`, style: `left:${x}%;width:${w}%`, title: `${p.name}: €${Math.round(p.eur).toLocaleString("nl-NL")} (${Math.round(w)}%)` });
    x += w;
    return seg;
  }));
  const legend = h("div", { class: "inv-legend" },
    h("span", {}, h("i", { class: "inv-key core" }), `basis ${Math.round((parts[0].eur / total) * 100)}%`),
    h("span", {}, h("i", { class: "inv-key pick" }), `losse bedrijven ${Math.round(((total - parts[0].eur) / total) * 100)}%`));
  return h("div", {}, bar, legend);
}
