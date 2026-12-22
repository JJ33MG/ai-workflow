// The calm robo-investor (Jarne, 22 Dec: "het moet echt iets top zijn voor mij, gewoon waar ik mijn geld in kan steken,
// en dan toch iets van procentueel winst per jaar"). One block on the Beleggen page: status (papier / demo / echt pas
// na Jarne), profile, target vs now, paper value, every decision with its reason, the historical test against 60/40,
// and an honest "what can you expect" per profile. Server text goes in as text nodes (h()), never as HTML.
import { api, empty, fold, h, table, toast } from "./core.js";
import { hideTip, showTip } from "./charts.js";
import { updatedAt } from "./freshness.js";

const NS = "http://www.w3.org/2000/svg";
const sv = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
const clean = (x, d) => (Math.abs(x) < 0.5 * 10 ** -(d + 2) ? 0 : x); // no "-0,0%"
const pc = (x, d = 1) => (x == null || !Number.isFinite(x) ? "–" : `${(clean(x, d) * 100).toFixed(d).replace(".", ",").replace("-", "−")}%`);
const pcs = (x, d = 1) => (x == null || !Number.isFinite(x) ? "–" : `${x >= 0 ? "+" : "−"}${(Math.abs(x) * 100).toFixed(d).replace(".", ",")}%`);
const eur = (n) => `€${Math.round(n).toLocaleString("nl-NL")}`;
const LABEL = { equity: "Aandelen (wereld)", bonds: "Obligaties (euro)", gold: "Goud", cash: "Geldmarkt", crypto: "Crypto" };
const ACTION = { none: "niets", start: "start", rebalance: "herbalanceren", deposit: "storting belegd", hold: "geen order", halt: "stil", resume: "weer aan", warn: "melding" };
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const month = (m) => `${MONTHS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

/** Lines over time (several series, each labelled at its end), with a crosshair tip. */
function lineChart(points, series, { label, fmt = eur, around = null } = {}) {
  if (!points?.length || points.length < 2) return null;
  const W = 640, H = 220, L = 8, R = 128, T = 22, B = 20;
  const all = series.flatMap((s) => points.map((p) => p[s.key]));
  // `around`: keep at least ±3% of this amount in view, so a few euro up or down does not look like a crash.
  const [lo, hi] = [Math.min(...all, around ? around * 0.97 : Infinity), Math.max(...all, around ? around * 1.03 : -Infinity)];
  const X = (i) => L + (i / (points.length - 1)) * (W - L - R);
  const Y = (v) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "inv-chart", role: "img", "aria-label": label });
  const head = sv("text", { x: L, y: 13, class: "inv-label" });
  head.textContent = label;
  svg.append(head);
  let lastYear = "";
  points.forEach((p, i) => {
    const y = (p.month ?? p.day).slice(0, 4);
    if (y !== lastYear && i > 0 && Number(y) % 5 === 0) {
      svg.append(sv("line", { x1: X(i), x2: X(i), y1: T, y2: H - B, class: "inv-grid" }));
      const t = sv("text", { x: X(i), y: H - 5, "text-anchor": "middle", class: "inv-axis" });
      t.textContent = y;
      svg.append(t);
    }
    lastYear = y;
  });
  const ends = [];
  for (const s of series) {
    svg.append(sv("path", { d: points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p[s.key]).toFixed(1)}`).join(""), class: `robo-line ${s.cls}` }));
    ends.push({ y: Y(points.at(-1)[s.key]), s });
  }
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
  for (const e of ends) {
    const t = sv("text", { x: W - R + 6, y: e.y + 4, class: `robo-end ${e.s.cls}` });
    t.textContent = `${e.s.name} ${fmt(points.at(-1)[e.s.key])}`;
    svg.append(t);
  }
  const cross = sv("line", { y1: T, y2: H - B, class: "inv-cross", visibility: "hidden" });
  svg.append(cross);
  const hit = sv("rect", { x: 0, y: 0, width: W - R, height: H, fill: "transparent" });
  hit.addEventListener("mousemove", (e) => {
    const box = svg.getBoundingClientRect();
    const i = Math.max(0, Math.min(points.length - 1, Math.round((((e.clientX - box.left) / box.width) * W - L) / (W - L - R) * (points.length - 1))));
    cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("visibility", "visible");
    const p = points[i];
    showTip(e, `${p.month ? month(p.month) : p.day}: ${series.map((s) => `${s.name} ${fmt(p[s.key])}`).join(" · ")}`);
  });
  hit.addEventListener("mouseleave", () => { hideTip(); cross.setAttribute("visibility", "hidden"); });
  svg.append(hit);
  return svg;
}

function statusSteps(status) {
  const steps = [["papier", "Papier"], ["demo", "Trading 212-demo"], ["echt", "Echt geld (pas na jouw akkoord)"]];
  return h("div", { class: "robo-steps" }, steps.map(([k, l]) => h("span", { class: `robo-step${k === status ? " on" : ""}` }, l)));
}

function weightsTable(target, current) {
  const rows = ["equity", "bonds", "gold", "cash", "crypto"].filter((a) => (target[a] ?? 0) > 0 || (current?.[a] ?? 0) > 0).map((a) => {
    const diff = current ? current[a] - target[a] : null;
    return h("tr", {}, h("td", {}, LABEL[a]), h("td", {}, pc(target[a], 0)), h("td", {}, current ? pc(current[a]) : "–"), h("td", {}, diff == null ? "–" : `${clean(diff, 1) >= 0 ? "+" : "−"}${Math.abs(clean(diff, 1) * 100).toFixed(1).replace(".", ",")} pp`));
  });
  return table(["Blok", "Doel (profiel)", "Nu", "Verschil"], rows);
}

const metricRow = (name, m) => h("tr", {}, h("td", {}, name), h("td", {}, pc(m.cagr, 2)), h("td", {}, pc(m.maxDrawdown)), h("td", {}, m.sharpe.toFixed(2).replace(".", ",")), h("td", {}, pc(m.worst12m)), h("td", {}, pc(m.vol)));

function backtestBlock(bt) {
  const [b6040, beq] = bt.benchmarks;
  const win = (key, title) => h("div", {},
    h("h4", {}, `${title} (${month(bt.windows[key].from)} – ${month(bt.windows[key].to)})`),
    table(["", "Rendement/jaar", "Diepste daling", "Sharpe", "Slechtste 12 mnd", "Schommeling/jaar"], [metricRow("Robo (Gebalanceerd)", bt.robo[key]), metricRow("Gewoon 60/40", b6040[key]), metricRow("100% aandelen", beq[key])]));
  return h("div", {},
    h("p", {}, `Getest op ${Math.round(bt.data.months / 12)} jaar maandcijfers (${month(bt.data.first)} – ${month(bt.data.last)}), na lopende kosten en handelskosten, met dezelfde code die nu draait.`),
    lineChart(bt.curve, [{ key: "robo", name: "Robo", cls: "s1" }, { key: "b6040", name: "60/40", cls: "s2" }, { key: "equity", name: "Aandelen", cls: "s3" }], { label: "€10.000 in februari 1999" }),
    h("p", { class: bt.pass.oos.ok ? "inv-ok" : "inv-risk" }, `Buiten de steekproef (sinds 2007): ${bt.pass.oos.line}.`),
    h("p", { class: bt.pass.full.ok ? "inv-ok" : "inv-risk" }, `Hele test: ${bt.pass.full.line}.`),
    h("p", { class: bt.pass.second.ok ? "inv-ok" : "inv-risk" }, `Alleen 2013-2026: ${bt.pass.second.line}. Eerlijk: in een lange stijgende markt zonder diepe crash kost de trendfilter wat rendement; hij verdient zich terug in een crash als 2008.`),
    win("oos", "Sinds 2007 (de regel bestond toen al; niet op deze jaren afgesteld)"),
    fold("robo-bt-more", "Meer: de twee helften, elke regel en de bronnen", null,
      win("first", "Eerste helft"), win("second", "Tweede helft"), win("full", "Hele test"),
      h("h4", {}, "Welke regels bleven, en waarom"),
      table(["Regel", "", "Waarom"], bt.rules.map((r) => h("tr", {}, h("td", {}, r.label), h("td", {}, r.keep ? "aan" : "uit"), h("td", {}, r.why)))),
      h("h4", {}, "Bronnen (gratis, vrij te gebruiken) en wat ze vervangen"),
      table(["Reeks", "Bron", "Staat voor", "Let op"], bt.sources.map((s) => h("tr", {}, h("td", {}, s.series), h("td", {}, s.what), h("td", {}, s.proxyFor), h("td", {}, s.caveat))))));
}

function outlookBlock(bt, current) {
  const rows = (o) => {
    const r = Object.fromEntries(o.rolling.map((x) => [x.years, x]));
    const range = (s) => `${pcs(s.p10)} tot ${pcs(s.p90)}`;
    return [
      ["Gewoon jaar (mediaan, 1 jaar)", pcs(r[1].nominal.p50), `na inflatie ${pcs(r[1].real.p50)}`],
      ["8 op 10 jaren lagen tussen", range(r[1].nominal), `na inflatie ${range(r[1].real)}`],
      ["Per jaar over 5 jaar (slecht / mediaan / goed)", `${pcs(r[5].nominal.p10)} / ${pcs(r[5].nominal.p50)} / ${pcs(r[5].nominal.p90)}`, `na inflatie ${pcs(r[5].real.p50)} mediaan`],
      ["Per jaar over 10 jaar (slecht / mediaan / goed)", `${pcs(r[10].nominal.p10)} / ${pcs(r[10].nominal.p50)} / ${pcs(r[10].nominal.p90)}`, `na inflatie ${pcs(r[10].real.p50)} mediaan`],
      ["Slechtste kalenderjaar", `${pcs(o.worstYear.ret)} (${o.worstYear.year})`, `beste: ${pcs(o.bestYear.ret)} (${o.bestYear.year})`],
      ["Kans op een verliesjaar", pc(o.losingYearShare, 0), `kans op verlies na 5 jaar: ${pc(o.lossChance5y, 0)}`],
      ["Diepste daling", pc(o.deepest.drawdown), `${month(o.deepest.peak)} → ${month(o.deepest.trough)}; terug op de top ${o.deepest.recovered ? `in ${month(o.deepest.recovered)} (${o.deepest.monthsToRecover} maanden later)` : "nog niet"}`],
      ...o.deposits.map((d) => [`€200 per maand, ${d.years} jaar (${eur(d.deposited)} ingelegd)`, `${eur(d.p10)} / ${eur(d.p50)} / ${eur(d.p90)}`, "slecht / mediaan / goed"]),
    ].map(([a, b, c]) => h("tr", {}, h("td", {}, a), h("td", {}, b), h("td", { class: "muted" }, c)));
  };
  return h("div", {},
    h("p", {}, `Wat het verleden zegt, per profiel, na alle kosten. Inflatie in de eurozone was ${pc(bt.outlooks[0].inflationPerYear, 1)} per jaar in deze periode. "Slecht" en "goed" zijn de 10% slechtste en beste uitkomsten van alle startmaanden.`),
    h("p", { class: "inv-risk" }, "Geen garantie en geen financieel advies: het verleden is geen belofte. 27 jaar bevat maar een paar echt verschillende periodes van 10 of 20 jaar (de vensters overlappen), dus de randen zijn onzeker."),
    ...bt.outlooks.map((o) => h("div", { class: o.profile === current ? "robo-profile on" : "robo-profile" },
      h("h4", {}, `${o.label}${o.profile === current ? " (gekozen)" : ""}`),
      table(["", "Uitkomst", ""], rows(o)))),
    fold("robo-6040", "Ter vergelijking: gewoon 60/40 zonder regels", null, table(["", "Uitkomst", ""], rows(bt.outlook6040))));
}

function controls(v) {
  const start = h("input", { type: "number", min: "100", step: "500", value: String(v.settings.startEur), class: "inv-input", "aria-label": "Startbedrag (papier)" });
  const dep = h("input", { type: "number", min: "25", step: "50", placeholder: "bv. 200", class: "inv-input", "aria-label": "Storting (papier)" });
  const post = async (path, body, ok) => {
    try {
      const r = await api(path, { method: "POST", body: JSON.stringify(body ?? {}) });
      toast(ok ?? r.message ?? "Opgeslagen");
      void renderRobo(true);
    } catch (e) { toast(`Lukte niet: ${e.message}`); }
  };
  return h("div", {},
    h("h4", {}, "Profiel"),
    h("div", { class: "inv-row" }, v.profiles.map((p) => h("button", { class: p.id === v.settings.profile ? "btn" : "btn btn-ghost", title: p.line, onclick: () => post("/api/robo/settings", { profile: p.id }, `Profiel ${p.label}: de volgende ronde zet de mix recht`) }, p.label))),
    h("p", { class: "muted" }, v.profiles.map((p) => `${p.label}: ${p.line}`).join(" · ")),
    v.status === "papier" && !v.state.startedAt
      ? h("div", { class: "inv-row" }, h("span", {}, "Startbedrag op papier:"), start, h("button", { class: "btn", onclick: () => post("/api/robo/settings", { startEur: Number(start.value) }) }, "Bewaar"))
      : null,
    v.status === "papier" ? h("div", { class: "inv-row" }, h("span", {}, "Storten op papier:"), dep, h("button", { class: "btn", onclick: () => post("/api/robo/deposit", { amount: Number(dep.value) }) }, "Stort")) : null,
    h("div", { class: "inv-row" },
      h("button", { class: "btn btn-ghost", onclick: () => post("/api/robo/run") }, "Nu nakijken"),
      v.demoKey && v.status === "papier" ? h("button", { class: "btn btn-ghost", onclick: () => post("/api/robo/settings", { mode: "demo" }, "Demo aan: de volgende ronde gaat naar de Trading 212-demo") }, "Naar de Trading 212-demo") : null,
      v.status === "demo" ? h("button", { class: "btn btn-ghost", onclick: () => post("/api/robo/settings", { mode: "papier" }, "Terug op papier") }, "Terug naar papier") : null,
      v.state.halt ? h("button", { class: "btn", onclick: () => { const note = prompt("Wat is nagekeken?"); if (note) void post("/api/robo/resume", { note }, "Weer aan"); } }, "Weer aanzetten na controle") : null));
}

let loaded = 0;
let box = null;
export function roboSection() {
  box = h("div", { class: "panel", id: "fold-robo" }, h("h2", {}, "Rustige belegger"), empty("Laden…"));
  void renderRobo(true);
  return box;
}

export async function renderRobo(force = false) {
  if (!box) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const v = await api("/api/robo");
    const bt = v.backtest;
    const val = v.value;
    box.replaceChildren(...[
      h("h2", {}, "Rustige belegger"),
      statusSteps(v.status),
      h("p", { class: "muted" }, `Brede ETF's in euro (${v.universe.map((u) => u.symbol).join(", ")}), een vaste mix per profiel, herbalanceren pas buiten een band van 5 procentpunt, en bij een negatieve trend de helft van de aandelen naar de geldmarkt. Elke beslissing, ook niets doen, staat hieronder met de reden. ${v.status === "demo" ? "Orders gaan naar de Trading 212-demo (geen echt geld)." : `Op papier; de Trading 212-demo ${v.demoKey ? "is klaar om aan te zetten" : "kan pas als de demosleutel in Railway staat"}.`} Echt geld alleen na jouw akkoord.`),
      v.state.halt ? h("p", { class: "inv-risk" }, `Staat stil sinds ${v.state.halt.at.slice(0, 10)}: ${v.state.halt.reason}`) : null,
      val
        ? h("div", { class: "kpis" },
            h("div", { class: "kpi" }, h("div", { class: "label" }, `Waarde (${v.status})`), h("div", { class: "value" }, eur(val.eur)), h("div", { class: "sub" }, `${pcs(val.eur / val.start - 1)} sinds de start (${eur(val.start)}) · ${updatedAt(val.at, new Date(), 4 * 24 * 60).text}`)),
            h("div", { class: "kpi" }, h("div", { class: "label" }, "Onder de top"), h("div", { class: "value" }, pc(val.drawdown)), h("div", { class: "sub" }, `top ${eur(val.peak)}; melding bij −10%`)),
            h("div", { class: "kpi" }, h("div", { class: "label" }, "Trend wereldaandelen"), h("div", { class: "value" }, v.state.trend ? (v.state.trend.on ? "positief" : "negatief") : "–"), h("div", { class: "sub" }, v.state.trend ? v.state.trend.line : "nog niet berekend")))
        : empty(`Start op papier met ${eur(v.settings.startEur)} bij de eerste ronde (werkdagen 16:47).`),
      h("h3", {}, `Profiel ${v.profile.label}: doel en nu`),
      weightsTable(v.target, v.current),
      v.series.length > 1 ? lineChart(v.series, [{ key: "eur", name: "Waarde", cls: "s1" }], { label: "Waarde op papier", around: v.settings.startEur }) : null,
      controls(v),
      h("h3", {}, "Laatste beslissingen"),
      v.decisions.length
        ? table(["Dag", "Wat", "Waarom"], v.decisions.slice(0, 12).map((d) => h("tr", {}, h("td", {}, d.day), h("td", {}, ACTION[d.action] ?? d.action), h("td", {}, d.reason))))
        : empty("Nog geen beslissingen: de eerste ronde is werkdagen om 16:47."),
      h("h3", {}, "Wat kun je verwachten?"),
      outlookBlock(bt, v.settings.profile),
      h("h3", {}, "De test op het verleden: robo tegen gewoon 60/40"),
      backtestBlock(bt),
      fold("robo-lots", "Aankopen (lots) en belasting", `${v.lots.length} lot(s)`,
        v.lots.length
          ? table(["ETF", "Aantal", "Prijs", "Gekocht", "3 jaar bezit op"], v.lots.map((l) => h("tr", {}, h("td", {}, l.symbol), h("td", {}, String(l.qty)), h("td", {}, `€${l.priceEur.toFixed(2)}`), h("td", {}, String(l.boughtAt).slice(0, 10)), h("td", {}, String(l.exemptFrom).slice(0, 10)))))
          : empty("Nog geen aankopen."),
        h("p", { class: "muted" }, v.taxNote),
        h("h4", {}, "De ETF's (nakijken bij de broker vóór echt geld)"),
        table(["Blok", "ETF", "ISIN", "Kosten/jaar"], v.universe.map((u) => h("tr", {}, h("td", {}, LABEL[u.asset]), h("td", {}, `${u.name} (${u.symbol})`), h("td", {}, u.isin), h("td", {}, `${String(u.terPct).replace(".", ",")}%`))))),
    ].filter(Boolean)); // replaceChildren would write "null"
  } catch (e) {
    box.replaceChildren(h("h2", {}, "Rustige belegger"), empty(`Ophalen lukte niet: ${e.message}`));
  }
}
