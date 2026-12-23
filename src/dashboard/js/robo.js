// The calm robo-investor (Jarne, 22 Dec: "het moet echt iets top zijn voor mij, gewoon waar ik mijn geld in kan steken,
// en dan toch iets van procentueel winst per jaar"; the same day: "85% zo goed als vast, 15% om mee te spelen" and his
// physical gold/silver). One block on the Beleggen page: status (papier / demo / echt pas na Jarne), the Basis (85%)
// and the Speelpot (15%) apart and together, the Speelpot's signal and why, every decision per pot, his physical metal,
// the historical test (100% Basis vs Basis + Speelpot vs 60/40) and an honest "what can you expect".
// Server text goes in as text nodes (h()), never as HTML.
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
const ACTION = { none: "niets", start: "start", rebalance: "herbalanceren", deposit: "storting belegd", hold: "geen order", halt: "stil", resume: "weer aan", warn: "melding", stop: "stop", transfer: "winst naar Basis", instelling: "instelling gewijzigd" };
const POT = { basis: "Basis", speelpot: "Speelpot", beide: "Beide" };
const num = (x, d = 2) => (x == null || !Number.isFinite(x) ? "–" : x.toFixed(d).replace(".", ","));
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

function weightsTable(target, current, note) {
  const rows = ["equity", "bonds", "gold", "cash", "crypto"].filter((a) => (target?.[a] ?? 0) > 0 || (current?.[a] ?? 0) > 0.0005).map((a) => {
    const diff = current && target ? current[a] - (target[a] ?? 0) : null;
    return h("tr", {}, h("td", {}, LABEL[a] + (a === "gold" && note ? ` ${note}` : "")), h("td", {}, target ? pc(target[a] ?? 0, 0) : "–"), h("td", {}, current ? pc(current[a]) : "–"), h("td", {}, diff == null ? "–" : `${clean(diff, 1) >= 0 ? "+" : "−"}${Math.abs(clean(diff, 1) * 100).toFixed(1).replace(".", ",")} pp`));
  });
  return table(["Blok", "Doel", "Nu", "Verschil"], rows);
}

const metricRow = (name, m) => h("tr", {}, h("td", {}, name), h("td", {}, pc(m.cagr, 2)), h("td", {}, pc(m.maxDrawdown)), h("td", {}, num(m.sharpe)), h("td", {}, num(m.sortino)), h("td", {}, pc(m.worst12m)));
const METRIC_HEAD = ["", "Rendement/jaar", "Diepste daling", "Sharpe", "Sortino", "Slechtste 12 mnd"];

function potsBlock(v) {
  const S = v.structure;
  const b = S.basis, sp = S.speelpot;
  const sig = sp.signal;
  const pot = (title, x, lines) => h("div", { class: "robo-pot" },
    h("h4", {}, title),
    h("div", { class: "big" }, x.eur == null ? "–" : eur(x.eur)),
    h("div", { class: "muted" }, `${x.share == null ? "" : `${pc(x.share)} van het geheel · `}rendement ${x.returnPct == null ? "–" : pcs(x.returnPct)} · onder de top ${x.drawdown == null ? "–" : pc(x.drawdown)}`),
    ...lines.filter(Boolean).map((l) => h("p", {}, l)));
  return h("div", { class: "robo-pots" },
    pot(`Basis (${pc(S.coreShare, 0)}): zo goed als vast`, b, [
      `Profiel ${v.profile.label}: ${v.profile.line}${v.settings.goldShare !== v.profile.mix.gold ? `, goud ${pc(v.settings.goldShare, 0)}` : ""}. Kopen en houden; kijkt één keer per jaar (januari) en herbalanceert alleen buiten een band van ${S.rules.core.bandPp} procentpunt.`,
      b.physicalEur ? `Waarvan je eigen fysieke goud/zilver: ${eur(b.physicalEur)} (telt mee in het goudblok, de robo handelt het nooit).` : null,
    ]),
    pot(`Speelpot (${pc(1 - S.coreShare, 0)}): om mee uit te schieten`, sp, [
      `Regel: ${S.strategy.label} — ${S.strategy.line} (${S.strategy.source}). Kijkt elke maand.`,
      sp.stopped ? `Stop actief sinds ${sp.stopped.at}: ${pc(sp.stopped.drawdown)} onder zijn top; in de geldmarkt tot het signaal draait.` : `Harde stop: ${pc(-sp.stopPct, 0)} onder zijn eigen top → alles naar de geldmarkt tot het signaal draait.`,
      sig ? `Signaal nu: ${sig.line}` : "Nog geen signaal berekend (bij de eerste ronde).",
      `De Basis vult de Speelpot nooit bij; winst boven 15% gaat jaarlijks (of boven 20% meteen) naar de Basis${sp.toBasisEur ? ` (tot nu ${eur(sp.toBasisEur)})` : ""}. Nieuwe stortingen vullen een geslonken Speelpot eerst bij.`,
    ]));
}

function signalTable(sig) {
  if (!sig?.momentum || !Object.keys(sig.momentum).length) return null;
  const rows = ["equity", "bonds", "gold", "cash"].map((a) => h("tr", {}, h("td", {}, LABEL[a]), h("td", {}, pcs(sig.momentum[a])), h("td", {}, sig.aboveSma[a] == null ? "–" : sig.aboveSma[a] ? "ja" : "nee"), h("td", {}, pc(sig.weights[a] ?? 0, 0))));
  return table(["Blok", "12 maanden", "Boven 10-maandsgemiddelde", "Speelpot houdt"], rows);
}

function metalsBlock(v, bt) {
  const m = v.metals;
  const metal = h("select", { "aria-label": "Metaal" }, h("option", { value: "gold" }, "Goud"), h("option", { value: "silver" }, "Zilver"));
  const amount = h("input", { type: "number", min: "0", step: "0.01", placeholder: "gewicht fijn metaal", "aria-label": "Gewicht" });
  const unit = h("select", { "aria-label": "Eenheid" }, h("option", { value: "g" }, "gram"), h("option", { value: "oz" }, "troy ounce"));
  const form = h("input", { type: "text", placeholder: "vorm, bv. munt Maple Leaf 1 oz", "aria-label": "Vorm" });
  const date = h("input", { type: "date", "aria-label": "Aankoopdatum" });
  const paid = h("input", { type: "number", min: "0", step: "0.01", placeholder: "betaald in € (totaal)", "aria-label": "Betaald" });
  const save = async () => {
    try {
      const r = await api("/api/robo/metals", { method: "POST", body: JSON.stringify({ metal: metal.value, amount: Number(amount.value), unit: unit.value, form: form.value, boughtAt: date.value, pricePaidEur: Number(paid.value) }) });
      toast(r.message);
      void renderRobo(true);
    } catch (e) { toast(`Lukte niet: ${e.message}`); }
  };
  const remove = async (id) => {
    if (!confirm("Dit metaal als verkocht of weg markeren? (de geschiedenis blijft)")) return;
    try { await api(`/api/robo/metals/${encodeURIComponent(id)}`, { method: "DELETE" }); toast("Gemarkeerd als weg"); void renderRobo(true); } catch (e) { toast(`Lukte niet: ${e.message}`); }
  };
  const live = m.holdings.filter((x) => !x.removedAt);
  const price = m.prices?.eurPerGram ?? {};
  const c = bt.metals.costs;
  return h("div", {},
    h("p", {}, "Goud en zilver dat je zelf in handen hebt. De robo waardeert het elke werkdag tegen de spotprijs (twee bronnen), telt het mee in het goudblok van de Basis en houdt dan zelf minder goud-ETF. Hij koopt of verkoopt het nooit: hij zegt alleen of je iets zou bijkopen."),
    m.hint ? h("p", { class: "inv-ok" }, m.hint) : null,
    h("p", { class: "muted" }, `Spotprijs: goud ${price.gold ? `€${num(price.gold)} per gram (€${Math.round(price.gold * 31.1035).toLocaleString("nl-NL")} per ounce)` : "nog niet opgehaald"}${price.silver ? `, zilver €${num(price.silver)} per gram` : ""}${m.prices?.at ? ` · ${updatedAt(m.prices.at, new Date(), 4 * 24 * 60).text}` : ""}${m.prices?.problems?.length ? ` · ${m.prices.problems.join("; ")}` : ""}.`),
    live.length
      ? table(["Metaal", "Gewicht", "Vorm", "Gekocht", "Betaald", "Waarde nu", "Verschil", ""], live.map((x) => h("tr", {},
          h("td", {}, x.metal === "gold" ? "Goud" : "Zilver"), h("td", {}, `${num(x.grams, 1)} g (${num(x.oz, 3)} oz)`), h("td", {}, x.form), h("td", {}, String(x.boughtAt).slice(0, 10)),
          h("td", {}, eur(x.pricePaidEur)), h("td", {}, x.valueEur == null ? "–" : eur(x.valueEur)), h("td", {}, x.gainEur == null ? "–" : `${x.gainEur >= 0 ? "+" : "−"}${eur(Math.abs(x.gainEur))}`),
          h("td", {}, h("button", { class: "btn btn-ghost", onclick: () => remove(x.id) }, "Weg")))))
      : empty("Nog niets ingevuld."),
    h("h4", {}, "Fysiek metaal toevoegen"),
    h("div", { class: "robo-metal-form" }, metal, amount, unit, form, date, paid, h("button", { class: "btn", onclick: save }, "Bewaar")),
    h("p", { class: "muted" }, `Kosten van fysiek metaal bij een handelaar in Tsjechië (schatting, bij je handelaar nakijken): goud ~${pc(c.gold.buy, 0)} premie bij aankoop, ~${pc(c.gold.sell, 0)} onder spot bij terugverkoop, ~${pc(c.gold.perYear)} per jaar voor een kluis met verzekering; zilver ~${pc(c.silver.buy, 0)} verlies bij aankoop (21% btw + premie) en ~${pc(c.silver.sell, 0)} bij verkoop.`),
    h("p", { class: "muted" }, v.metalsTaxNote));
}

function backtestBlock(bt) {
  const [csRow, core, b6040, beq, onePot] = bt.compare;
  const win = (key, title) => h("div", {},
    h("h4", {}, `${title} (${month(bt.windows[key].from)} – ${month(bt.windows[key].to)})`),
    table(METRIC_HEAD, bt.compare.map((r) => metricRow(r.name, r[key]))));
  const satRows = bt.satellites.map((x) => h("tr", {}, h("td", {}, x.label), h("td", {}, x.source), h("td", {}, pc(x.whole.oos.cagr, 2)), h("td", {}, pc(x.whole.oos.maxDrawdown)), h("td", {}, num(x.whole.oos.sharpe)), h("td", {}, `${pc(x.alone.full.cagr)} / ${pc(x.alone.full.maxDrawdown)}`), h("td", {}, x.benchmark ? "maatstaf" : x.kept ? "geslaagd" : "niet geslaagd")));
  return h("div", {},
    h("p", {}, `Getest op ${Math.round(bt.data.months / 12)} jaar maandcijfers (${month(bt.data.first)} – ${month(bt.data.last)}), na lopende kosten en handelskosten, met dezelfde regels die nu draaien. Elk signaal een maand later dan bekend (geen vooruitkijken).`),
    lineChart(bt.curve, [{ key: "cs", name: "Basis+Speelpot", cls: "s1" }, { key: "core", name: "100% Basis", cls: "s4" }, { key: "b6040", name: "60/40", cls: "s2" }, { key: "equity", name: "Aandelen", cls: "s3" }], { label: "€10.000 in januari 1999" }),
    h("p", { class: bt.pass.oos.ok ? "inv-ok" : "inv-risk" }, `Sinds 2007 tegen 60/40: ${bt.pass.oos.line}.`),
    h("p", { class: "muted" }, `Eerlijk: over 1999-2026 is de diepste daling (${pc(csRow.full.maxDrawdown)}, in 2000-2003) bijna even diep als bij 60/40 (${pc(b6040.full.maxDrawdown)}) en dieper dan de vorige versie met trendfilter op alles (${pc(onePot.full.maxDrawdown)}): dat is de prijs van een Basis die "zo goed als vast" staat. Daarvoor kreeg je meer rendement (${pc(csRow.full.cagr, 2)} tegen ${pc(onePot.full.cagr, 2)} per jaar) en veel minder handel.`),
    win("oos", "Sinds 2007 (de regels bestonden toen al; niet op deze jaren afgesteld)"),
    h("h4", {}, "De Speelpot: welke regel, en waarom"),
    h("p", {}, bt.satWhy),
    table(["Regel", "Bron", "Geheel: rendement sinds 2007", "Geheel: diepste daling", "Geheel: Sharpe", "Speelpot alleen 1999-2026: rendement / daling", ""], satRows),
    h("p", { class: "muted" }, "Een regel blijft alleen als het geheel (85/15) beide maatstaven verslaat (15% extra aandelen en 15% geldmarkt) op Sharpe én Calmar, sinds 2007 én over de hele test. Vooraf vastgelegd; daarna wint de hoogste Sharpe sinds 2007. Bitcoin/ether zitten er niet in: geen vrije koersreeks van 25+ jaar, en dalingen van 70-80% zouden de stop telkens raken."),
    fold("robo-bt-more", "Meer: de Basis, de stop, het verdelen, de helften en de bronnen", null,
      h("h4", {}, "Trendfilter in de Basis?"),
      h("p", {}, bt.core.why),
      table(METRIC_HEAD, bt.core.rows.map((r) => metricRow(r.name, r.oos))),
      h("p", { class: "muted" }, "(sinds 2007)"),
      h("h4", {}, "De stop van de Speelpot"),
      h("p", {}, bt.stopWhy),
      table(METRIC_HEAD, bt.stops.map((r) => metricRow(r.name, r.oos))),
      h("h4", {}, "Geld tussen Basis en Speelpot"),
      h("p", {}, bt.splitWhy),
      table([...METRIC_HEAD, "Keer winst naar Basis", "Keer bijgevuld"], bt.splits.map((r) => h("tr", {}, h("td", {}, r.name), h("td", {}, pc(r.full.cagr, 2)), h("td", {}, pc(r.full.maxDrawdown)), h("td", {}, num(r.full.sharpe)), h("td", {}, num(r.full.sortino)), h("td", {}, pc(r.full.worst12m)), h("td", {}, String(r.skims)), h("td", {}, String(r.refills))))),
      h("p", { class: "muted" }, `${bt.stats.coreTurnoverNote} De Speelpot handelde ~${num(bt.stats.satTradesPerYear, 1)} keer per jaar.`),
      win("first", "Eerste helft"), win("second", "Tweede helft"), win("full", "Hele test"),
      h("h4", {}, "Bronnen (gratis, vrij te gebruiken) en wat ze vervangen"),
      table(["Reeks", "Bron", "Staat voor", "Let op"], bt.sources.map((s) => h("tr", {}, h("td", {}, s.series), h("td", {}, s.what), h("td", {}, s.proxyFor), h("td", {}, s.caveat))))));
}

function metalsStudyBlock(bt) {
  const m = bt.metals;
  return h("div", {},
    h("p", {}, m.why),
    table(["", "Rendement/jaar", "Na inflatie", "Schommeling", "Diepste daling", "Langst onder een oude top", "Slechtste 10 jaar"], m.alone.map((x) => h("tr", {},
      h("td", {}, `${x.metal === "gold" ? "Goud" : "Zilver"} alleen (${x.from.slice(0, 4)}-${x.to.slice(0, 4)}, prijs in euro)`), h("td", {}, pc(x.cagr)), h("td", {}, pc(x.real)), h("td", {}, pc(x.vol)), h("td", {}, pc(x.maxDrawdown)),
      h("td", {}, `${num(x.longestUnderwaterMonths / 12, 1)} jaar (${x.underwaterFrom.slice(0, 4)} → ${x.underwaterTo ? x.underwaterTo.slice(0, 4) : "nog niet"})`), h("td", {}, x.flatYears[0] ? `${pcs(x.flatYears[0].cagr)} per jaar (${x.flatYears[0].from.slice(0, 4)}-${x.flatYears[0].to.slice(0, 4)})` : "–")))),
    h("p", { class: "muted" }, "Het hele portefeuille (Basis + Speelpot, Gebalanceerd) met meer goud of met zilver, sinds 2007 en over 1999-2026:"),
    table(["Basis", "Sinds 2007: rendement", "daling", "Sharpe", "1999-2026: rendement", "daling", "Sharpe"], m.mixes.map((r) => h("tr", {}, h("td", {}, r.name), h("td", {}, pc(r.oos.cagr, 2)), h("td", {}, pc(r.oos.maxDrawdown)), h("td", {}, num(r.oos.sharpe)), h("td", {}, pc(r.full.cagr, 2)), h("td", {}, pc(r.full.maxDrawdown)), h("td", {}, num(r.full.sharpe))))));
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
    h("p", {}, `Wat het verleden zegt voor Basis 85% + Speelpot 15%, per profiel, na alle kosten. Inflatie in de eurozone was ${pc(bt.outlooks[0].inflationPerYear, 1)} per jaar in deze periode. "Slecht" en "goed" zijn de 10% slechtste en beste uitkomsten van alle startmaanden.`),
    h("p", { class: "inv-risk" }, "Geen garantie en geen financieel advies: het verleden is geen belofte. 27 jaar bevat maar een paar echt verschillende periodes van 10 of 20 jaar (de vensters overlappen), dus de randen zijn onzeker."),
    ...bt.outlooks.map((o) => h("div", { class: o.profile === current ? "robo-profile on" : "robo-profile" },
      h("h4", {}, `${o.label}${o.profile === current ? " (gekozen)" : ""}`),
      table(["", "Uitkomst", ""], rows(o)))),
    fold("robo-outlook-cmp", "Ter vergelijking: 100% Basis zonder Speelpot, en gewoon 60/40", null,
      h("h4", {}, bt.outlookCore.label), table(["", "Uitkomst", ""], rows(bt.outlookCore)),
      h("h4", {}, "60/40"), table(["", "Uitkomst", ""], rows(bt.outlook6040))));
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
    h("h4", {}, "Profiel van de Basis"),
    h("div", { class: "inv-row" }, v.profiles.map((p) => h("button", { class: p.id === v.settings.profile ? "btn" : "btn btn-ghost", title: p.line, onclick: () => post("/api/robo/settings", { profile: p.id }, `Profiel ${p.label}: de Basis volgt bij de volgende jaarlijkse blik (of met nieuw geld)`) }, p.label))),
    h("p", { class: "muted" }, v.profiles.map((p) => `${p.label}: ${p.line}`).join(" · ")),
    h("h4", {}, "Goud in de Basis (ETF + je fysieke metaal)"),
    h("div", { class: "inv-row" }, [0, 0.05, 0.1, 0.15].map((g) => h("button", { class: Math.abs(g - v.settings.goldShare) < 1e-9 ? "btn" : "btn btn-ghost", onclick: () => post("/api/robo/settings", { goldShare: g }, `Goud ${pc(g, 0)} van de Basis`) }, pc(g, 0)))),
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

// ---------- Wat koop je concreet (Jarne, 22 Dec: "waar ik echt zie waar ik moet investeren, in welke ETF's") ----------

function buyPlanBlock(v) {
  const out = h("div", {}, empty("Laden…"));
  const amount = h("input", { type: "number", min: "100", step: "1000", value: "10000", class: "inv-input", "aria-label": "Bedrag in euro" });
  const profile = h("select", { "aria-label": "Profiel" }, v.profiles.map((p) => h("option", { value: p.id, selected: p.id === v.settings.profile ? true : null }, `${p.label} (${p.line})`)));
  const show = async () => {
    try {
      const p = await api(`/api/robo/buy-plan?amount=${encodeURIComponent(Number(amount.value) || 0)}&profile=${encodeURIComponent(profile.value)}`);
      out.replaceChildren(...buyPlanView(p));
    } catch (e) { out.replaceChildren(empty(`Lukte niet: ${e.message}`)); }
  };
  amount.addEventListener("change", show);
  profile.addEventListener("change", show);
  void show();
  return h("div", {},
    h("div", { class: "inv-row" }, h("span", {}, "Bedrag:"), amount, h("span", {}, "Profiel:"), profile, h("button", { class: "btn", onclick: show }, "Toon")),
    out);
}

function buyPlanView(p) {
  const potTable = (pot) => pot.rows.length
    ? table(["Wat", "Fonds", "ISIN", "Xetra", "Trading 212", "Kosten/jaar", "Bedrag", "Van het totaal"], pot.rows.map((r) => h("tr", {},
        h("td", {}, r.label), h("td", {}, r.name), h("td", {}, r.isin), h("td", {}, r.xetra), h("td", {}, r.t212),
        h("td", {}, `${String(r.terPct).replace(".", ",")}% (${eur(r.costPerYearEur)})`), h("td", {}, eur(r.eur)), h("td", {}, pc(r.share)))))
    : empty(pot.note);
  return [
    ...p.pots.flatMap((pot) => [h("h4", {}, `${pot.title}: ${eur(pot.eur)}`), h("p", { class: "muted" }, pot.note), potTable(pot)]),
    p.physicalGold ? h("p", { class: "inv-ok" }, p.physicalGold.line) : null,
    h("p", {}, `Lopende kosten samen: ongeveer ${eur(p.terPerYearEur)} per jaar.`),
    h("p", { class: "muted" }, p.stocksLine),
    h("p", { class: "inv-risk" }, p.disclaimer),
  ].filter(Boolean);
}

// ---------- Slimme punten (Jarne, 22 Dec: "die kleine dingen die mogen ... implementeren om zo groot mogelijke marge te krijgen") ----------

const STATUS_CLASS = { toegepast: "inv-ok", voorstel: "", "laten nakijken": "inv-risk", "niet van toepassing": "muted" };
const FOR = { cz: "CZ-inwoner", be: "BE-inwoner", beide: "beide" };
let leverFilter = "alle";

function leversBlock() {
  const box2 = h("div", {}, empty("Laden…"));
  const load = async () => {
    try { box2.replaceChildren(...leversView(await api("/api/robo/levers"), load)); } catch (e) { box2.replaceChildren(empty(`Ophalen lukte niet: ${e.message}`)); }
  };
  void load();
  return box2;
}

function leversView(L, reload) {
  const res = L.settings.residence;
  const shown = res ?? "cz";
  const save = async (body) => {
    try { await api("/api/robo/levers/settings", { method: "POST", body: JSON.stringify(body) }); toast("Opgeslagen"); void reload(); } catch (e) { toast(`Lukte niet: ${e.message}`); }
  };
  const resBtn = (val, label) => h("button", { class: (res ?? null) === val ? "btn" : "btn btn-ghost", onclick: () => save({ residence: val }) }, label);
  const num = (key, label, step) => {
    const i = h("input", { type: "number", min: "0", step, value: String(L.settings[key] ?? 0), class: "inv-input", "aria-label": label });
    return h("span", { class: "inv-row" }, h("span", {}, label), i, h("button", { class: "btn btn-ghost", onclick: () => save({ [key]: Number(i.value) }) }, "Bewaar"));
  };
  const filters = [["alle", "Alle"], ["toegepast", "Toegepast"], ["voorstel", "Voorstel"], ["laten nakijken", "Nakijken"]];
  const rows = L.rows.filter((r) => leverFilter === "alle" || r.shownStatus === leverFilter);
  const list = h("div", {}, rows.map((r) => {
    const eff = shown === "cz" ? r.effectCz : r.effectBe;
    return h("div", { class: "robo-lever" },
      h("h4", {}, r.title),
      h("p", { class: STATUS_CLASS[r.shownStatus] ?? "" }, `${r.shownStatus}${r.auto ? " · de robo doet dit zelf" : ""} · voor: ${FOR[r.forWhom]} · ≈ ${eur(eff.eur)} per jaar${res ? "" : " (als CZ-inwoner)"}`),
      h("p", {}, r.what),
      h("p", { class: "muted" }, `Voorwaarde: ${r.condition}`),
      r.how ? h("p", { class: "muted" }, `Hoe de robo het toepast: ${r.how}`) : null,
      h("p", { class: "muted" }, `Berekening: ${eff.formula}`),
      r.note ? h("p", { class: "muted" }, r.note) : null,
      r.change ? h("p", { class: "inv-risk" }, `${r.change.claim} (${r.change.at}; bronnen: ${r.change.urls.join(", ")})`) : null,
      r.tax ? h("p", { class: "muted" }, "Belastingpunt: geen advies, laten nakijken door een adviseur.") : null,
      h("p", { class: "muted" }, ...r.sources.flatMap((s, i) => [i ? " · " : "Bronnen: ", h("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.title), ` (nagekeken ${s.checked})`])));
  }));
  const rep = L.report;
  return [
    h("p", {}, "Wettelijke dingen die geld schelen: btw, belasting, kosten, fondsland, rekeningen. Elk punt met bron, voor wie het geldt en wat het per jaar scheelt (berekend, niet geschat). De robo past toe wat hij zelf kan; de rest is een voorstel of laten nakijken door een adviseur. Elke zaterdag kijkt hij na of er iets veranderd is (een wijziging telt pas met twee bronnen)."),
    h("div", { class: "inv-row" }, h("span", {}, "Fiscale woonplaats:"), resBtn(null, "Nog niet bevestigd"), resBtn("cz", "Tsjechië"), resBtn("be", "België")),
    h("div", { class: "kpis" },
      h("div", { class: "kpi" }, h("div", { class: "label" }, `Toegepast (${res ? FOR[res] : "als CZ-inwoner"})`), h("div", { class: "value" }, `${eur(L.totals[shown].applied)}/jaar`), h("div", { class: "sub" }, `als BE-inwoner ${eur(L.totals.be.applied)}/jaar`)),
      h("div", { class: "kpi" }, h("div", { class: "label" }, "Nog open (voorstel + nakijken)"), h("div", { class: "value" }, `${eur(L.totals[shown].open)}/jaar`), h("div", { class: "sub" }, `als BE-inwoner ${eur(L.totals.be.open)}/jaar`)),
      h("div", { class: "kpi" }, h("div", { class: "label" }, "Laatste onderzoek"), h("div", { class: "value" }, L.researchedAt ? String(L.researchedAt).slice(0, 10) : "–"), h("div", { class: "sub" }, `${L.pending} bevinding(en) wachten op een tweede bron`))),
    L.universeIssues.length ? h("p", { class: "inv-risk" }, `Let op: ${L.universeIssues.join("; ")}`) : null,
    h("div", { class: "inv-row" }, filters.map(([k, l]) => h("button", { class: leverFilter === k ? "btn" : "btn btn-ghost", onclick: () => { leverFilter = k; void reload(); } }, l))),
    list,
    fold("robo-lever-inputs", "Jouw cijfers voor de berekening", null,
      num("metalBuyPerYearEur", "Fysiek metaal per jaar (€):", "100"),
      num("savingsBufferEur", "Buffer op de spaarrekening (€):", "500"),
      num("dipContribCzk", "DIP-inleg per jaar (CZK):", "1000"),
      h("p", { class: "muted" }, `Aannames: ${L.assumptions.map((a) => `${a.label} ${pc(a.value)}`).join(" · ")}. Portefeuille ${eur(L.ctx.portfolioEur)}, verkopen ${eur(L.ctx.sellEurPerYear)}/jaar, ${L.ctx.ordersPerYear} orders/jaar, ${L.ctx.czkPerEur} CZK per euro.`)),
    h("h4", {}, "Weekverslag"),
    rep ? h("div", {},
      h("p", {}, rep.line),
      table(["Pot", "Begin", "Eind", "Week", "Waarom"], rep.pots.map((p) => h("tr", {}, h("td", {}, p.label), h("td", {}, p.startEur == null ? "–" : eur(p.startEur)), h("td", {}, p.endEur == null ? "–" : eur(p.endEur)), h("td", {}, p.changePct == null ? "–" : pcs(p.changePct)), h("td", {}, p.why)))),
      rep.applied.length ? h("p", {}, `Toegepast: ${rep.applied.map((a) => `${a.title} (≈ ${eur(a.eur)}/jaar)`).join("; ")}.`) : null,
      rep.found.length ? h("p", {}, `Nieuw gevonden: ${rep.found.map((x) => x.title).join("; ")}.`) : null,
      rep.changes.length ? h("p", { class: "inv-risk" }, `Mogelijk gewijzigd: ${rep.changes.map((x) => `${x.title}: ${x.claim}`).join("; ")}.`) : null,
      rep.review.length ? h("p", {}, `Laten nakijken door een adviseur: ${rep.review.map((x) => `${x.title} (${FOR[x.forWhom]})`).join("; ")}.`) : null,
      h("p", { class: "muted" }, `Week ${rep.week} (${rep.from} t/m ${rep.to}) · ${updatedAt(rep.at, new Date(), 8 * 24 * 60).text}`))
      : empty("Het eerste weekverslag komt zondag om 18:41."),
    L.scoreboard?.length ? h("p", { class: "muted" }, `Scorebord: ${L.scoreboard.map((k) => `${k.label} ${k.latest ?? "–"}`).join(" · ")}`) : null,
  ].filter(Boolean);
}

let loaded = 0;
let box = null;
export function roboSection() {
  box = h("div", { class: "panel", id: "fold-robo" }, h("h2", {}, "Rustige belegger"), empty("Laden…"));
  void renderRobo(true);
  return box;
}

/** The Basis still in cash because the two-source price check failed (23 Dec): never silent. */
export function basisWaitingLine(state) {
  const w = state?.basisWaiting;
  if (!w) return null;
  return h("p", { class: "inv-risk" }, `Basis nog niet belegd: koerscheck mislukt (sinds ${w.since}, ${w.runs} ronde${w.runs === 1 ? "" : "s"}): ${w.why}. Het geld staat in cash; elke werkdag om 16:47 probeert hij opnieuw, nooit met maar één koers.`);
}

export async function renderRobo(force = false) {
  if (!box) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const v = await api("/api/robo");
    const bt = v.backtest;
    const val = v.value;
    const S = v.structure;
    const potSeries = v.series.filter((p) => p.basis != null);
    box.replaceChildren(...[
      h("h2", {}, "Rustige belegger"),
      statusSteps(v.status),
      h("p", { class: "muted" }, `Twee potten: een Basis (${pc(S.coreShare, 0)}) die zo goed als vast staat, en een Speelpot (${pc(1 - S.coreShare, 0)}) die probeert uit te schieten met een harde stop. Brede ETF's in euro (${v.universe.map((u) => u.symbol).join(", ")}). Elke beslissing, ook niets doen, staat hieronder met de reden, per pot. ${v.status === "demo" ? "Orders gaan naar de Trading 212-demo (geen echt geld)." : `Op papier; de Trading 212-demo ${v.demoKey ? "is klaar om aan te zetten" : "kan pas als de demosleutel in Railway staat"}.`} Echt geld alleen na jouw akkoord.`),
      v.state.halt ? h("p", { class: "inv-risk" }, `Staat stil sinds ${v.state.halt.at.slice(0, 10)}: ${v.state.halt.reason}`) : null,
      basisWaitingLine(v.state),
      val
        ? h("div", { class: "kpis" },
            h("div", { class: "kpi" }, h("div", { class: "label" }, `Totaal (${v.status})`), h("div", { class: "value" }, eur(val.eur)), h("div", { class: "sub" }, `${pcs(val.eur / (val.start + (S.basis.physicalEur || 0)) - 1)} sinds de start · ${updatedAt(val.at, new Date(), 4 * 24 * 60).text}`)),
            h("div", { class: "kpi" }, h("div", { class: "label" }, "Totaal onder de top"), h("div", { class: "value" }, pc(val.drawdown)), h("div", { class: "sub" }, `top ${eur(val.peak)}; melding bij −10%`)),
            h("div", { class: "kpi" }, h("div", { class: "label" }, "Speelpot-signaal"), h("div", { class: "value" }, S.speelpot.stopped ? "stop" : S.speelpot.signal ? S.speelpot.signal.key.split("+").map((a) => LABEL[a]).join(" + ") : "–"), h("div", { class: "sub" }, S.strategy.label)))
        : empty(`Start op papier met ${eur(v.settings.startEur)} bij de eerste ronde (werkdagen 16:47): ${pc(S.coreShare, 0)} naar de Basis, ${pc(1 - S.coreShare, 0)} naar de Speelpot.`),
      potsBlock(v),
      h("h3", {}, "Wat koop je concreet"),
      buyPlanBlock(v),
      h("h3", {}, "Slimme punten"),
      leversBlock(),
      potSeries.length > 1 ? lineChart(potSeries, [{ key: "eur", name: "Totaal", cls: "s1" }, { key: "basis", name: "Basis", cls: "s4" }, { key: "speelpot", name: "Speelpot", cls: "s2" }], { label: "Waarde op papier" }) : null,
      h("h3", {}, "Basis: doel en nu"),
      weightsTable(S.basis.target, S.basis.current, S.basis.physicalEur ? "(incl. je fysieke metaal)" : ""),
      h("h3", {}, "Speelpot: signaal en waarom"),
      S.speelpot.signal ? h("p", {}, S.speelpot.signal.line) : null,
      signalTable(S.speelpot.signal),
      weightsTable(S.speelpot.target, S.speelpot.current),
      controls(v),
      h("h3", {}, "Laatste beslissingen"),
      v.decisions.length
        ? table(["Dag", "Pot", "Wat", "Waarom"], v.decisions.slice(0, 16).map((d) => h("tr", {}, h("td", {}, d.day), h("td", {}, POT[d.sleeve] ?? d.sleeve), h("td", {}, ACTION[d.action] ?? d.action), h("td", {}, d.reason))))
        : empty("Nog geen beslissingen: de eerste ronde is werkdagen om 16:47."),
      h("h3", {}, "Fysiek goud en zilver"),
      metalsBlock(v, bt),
      h("h3", {}, "Wat kun je verwachten?"),
      outlookBlock(bt, v.settings.profile),
      h("h3", {}, "De test op het verleden: Basis + Speelpot tegen 100% Basis en 60/40"),
      backtestBlock(bt),
      fold("robo-metals-study", "Goud en zilver in de Basis: wat de geschiedenis zegt", null, metalsStudyBlock(bt)),
      fold("robo-lots", "Aankopen (lots) en belasting", `${v.lots.length} lot(s)`,
        v.lots.length
          ? table(["Pot", "ETF", "Aantal", "Prijs", "Gekocht", "3 jaar bezit op"], v.lots.map((l) => h("tr", {}, h("td", {}, POT[l.sleeve] ?? l.sleeve), h("td", {}, l.symbol), h("td", {}, String(l.qty)), h("td", {}, `€${l.priceEur.toFixed(2)}`), h("td", {}, String(l.boughtAt).slice(0, 10)), h("td", {}, String(l.exemptFrom).slice(0, 10)))))
          : empty("Nog geen aankopen."),
        h("p", { class: "muted" }, v.taxNote),
        h("h4", {}, "De ETF's (nakijken bij de broker vóór echt geld)"),
        table(["Blok", "ETF", "ISIN", "Kosten/jaar"], v.universe.map((u) => h("tr", {}, h("td", {}, LABEL[u.asset]), h("td", {}, `${u.name} (${u.symbol})`), h("td", {}, u.isin), h("td", {}, `${String(u.terPct).replace(".", ",")}%`))))),
    ].filter(Boolean)); // replaceChildren would write "null"
  } catch (e) {
    box.replaceChildren(h("h2", {}, "Rustige belegger"), empty(`Ophalen lukte niet: ${e.message}`));
  }
}
