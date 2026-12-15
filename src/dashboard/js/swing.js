// The swing test on paper (Jarne, 15 Dec) on the Beleggen and Copy-trade pages, right under the learner's €100: the
// learning trader, the swing test and simply holding BTC side by side from the same start date (after costs), one chart
// with the three, the swing positions with their exit plan and status, the replay on the history, the levers, the
// retro, the lessons and the weekly scoreboard. Paper only. All server text goes in through h() as text nodes.
import { ago, api, empty, fill, h, kpi, table } from "./core.js";
import { hideTip, showTip } from "./charts.js";

const NS = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}
const svgText = (attrs, text) => { const t = s("text", attrs); t.textContent = text; return t; };
const money = (x, sign = false) => (x == null ? "–" : `${sign ? (x > 0 ? "+" : x < 0 ? "−" : "") : x < 0 ? "−" : ""}€${Math.abs(x).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const pc = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}%`);
const pct0 = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const dd = (x) => (x == null ? "–" : `−${(x * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}%`);
const days = (x) => (x == null ? "–" : x < 2 ? `${(x * 24).toLocaleString("nl-BE", { maximumFractionDigits: 0 })} uur` : `${x.toLocaleString("nl-BE", { maximumFractionDigits: 0 })} dagen`);
const tone = (x) => (x == null ? "" : x > 0 ? "inv-ok" : x < 0 ? "inv-risk" : "");
const runText = (m) => (m ? `${money(m.netEur, true)} over ${m.n} trades${m.winRate != null ? `, ${pct0(m.winRate)} winst` : ""}, daling ${money(m.maxDdEur)}` : "–");
const SETUP = { uitbraak: "uitbraak", terugval: "terugval naar het gemiddelde" };
const KEY = ["lt-brain", "lt-all", "lt-btc"];

/** The three lines since the swing start, in %, per day. */
export function compareChart(series) {
  const pts = series.filter((p) => p.swing != null || p.btc != null || p.learner != null);
  if (pts.length < 2) return empty("De lijnen verschijnen na de tweede dagelijkse slotkoers (één punt per dag, 03:21).");
  const W = 640, H = 240, L = 52, R = 14, T = 12, B = 24;
  const fillGaps = (k) => { let last = 0; return pts.map((p) => (p[k] == null ? last : (last = p[k]))); };
  const lines = [fillGaps("learner"), fillGaps("swing"), fillGaps("btc")];
  const vals = [...lines.flat(), 0];
  const lo = Math.min(...vals), hi = Math.max(...vals, lo + 0.01);
  const pad = (hi - lo) * 0.08;
  const y = (v) => T + (H - T - B) * (1 - (v - (lo - pad)) / (hi + pad - (lo - pad)));
  const x = (i) => L + ((W - L - R) * i) / (pts.length - 1);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Lerende trader, swing-test en BTC sinds dezelfde start, in procent" });
  for (const v of [lo, 0, hi]) {
    svg.append(s("line", { class: v === 0 ? "lt-zero" : "gridline", x1: L, x2: W - R, y1: y(v), y2: y(v) }));
    svg.append(svgText({ x: L - 6, y: y(v) + 4, "text-anchor": "end", class: "axis-label" }, pc(v)));
  }
  const path = (vs) => vs.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  lines.forEach((vs, k) => svg.append(s("path", { d: path(vs), class: `line ${KEY[k]}` })));
  svg.append(svgText({ x: L, y: H - 6, class: "axis-label" }, pts[0].day));
  svg.append(svgText({ x: W - R, y: H - 6, "text-anchor": "end", class: "axis-label" }, pts.at(-1).day));
  const hit = s("rect", { class: "hit", x: L, y: T, width: W - L - R, height: H - T - B });
  hit.addEventListener("mousemove", (e) => {
    const box = svg.getBoundingClientRect();
    const i = Math.max(0, Math.min(pts.length - 1, Math.round((((e.clientX - box.left) / box.width) * W - L) / (W - L - R) * (pts.length - 1))));
    showTip(e, `${pts[i].day}: lerende trader ${pc(lines[0][i])} · swing ${pc(lines[1][i])} · BTC ${pc(lines[2][i])}`);
  });
  hit.addEventListener("mouseleave", hideTip);
  svg.append(hit);
  return h("div", { class: "chart" },
    h("div", { class: "legend" },
      h("span", {}, h("i", { class: "lt-key lt-brain" }), `Lerende trader: ${pc(lines[0].at(-1))}`),
      h("span", {}, h("i", { class: "lt-key lt-all" }), `Swing: ${pc(lines[1].at(-1))}`),
      h("span", {}, h("i", { class: "lt-key lt-btc" }), `BTC: ${pc(lines[2].at(-1))}`)),
    svg);
}

function compareBlock(c) {
  if (!c) return h("div", {}, h("h3", {}, "Naast elkaar"), empty("De swing-test start bij de eerste dagrun (03:21); vanaf dan staan de drie naast elkaar."));
  const rows = [
    ["Waarde nu", (l) => money(l.equityEur)],
    ["Rendement", (l) => pc(l.retPct)],
    ["Diepste daling", (l) => dd(l.maxDdPct)],
    ["Trades", (l) => String(l.trades)],
    ["Winst-trades", (l) => pct0(l.winRate)],
    ["Gemiddeld vastgehouden", (l) => days(l.avgHoldDays)],
    ["Kosten betaald", (l) => money(l.feesEur)],
  ];
  return h("div", {},
    h("h3", {}, `Naast elkaar sinds ${c.start} (na kosten, op papier)`),
    h("div", { class: "kpis" }, c.lines.map((l) => kpi(l.label, pc(l.retPct), `${l.trades} trades · daling ${dd(l.maxDdPct)} · ${l.note}`))),
    compareChart(c.series),
    table(["", ...c.lines.map((l) => l.label)], rows.map(([label, f]) => h("tr", {}, h("td", {}, label), ...c.lines.map((l) => h("td", { class: label === "Rendement" ? tone(l.retPct) : "" }, f(l)))))),
    c.weeks.length
      ? h("details", {}, h("summary", {}, "Scorebord per week"),
          table(["Week", "Lerende trader", "Swing", "BTC"], c.weeks.map((w) => h("tr", {}, h("td", {}, w.week), h("td", { class: tone(w.learner) }, pc(w.learner)), h("td", { class: tone(w.swing) }, pc(w.swing)), h("td", { class: tone(w.btc) }, pc(w.btc))))))
      : null);
}

function openBlock(r) {
  return h("div", {},
    h("h3", {}, "Swing-posities en hun verkoopplan"),
    r.open.length
      ? table(["Coin", "Gekocht", "Inzet", "Nu", "Verkoopplan (vast bij de instap)", "Status", "Waarom gekocht"], r.open.map((t) => h("tr", {},
          h("td", {}, t.coin, h("div", { class: "muted lt-small" }, SETUP[t.setup] ?? t.setup)),
          h("td", {}, t.openDay, h("div", { class: "muted lt-small" }, `op ${t.entryPx.toPrecision(5)}, ${days(t.holdDays)}`)),
          h("td", {}, money(t.stakeEur)),
          h("td", { class: tone(t.pnlEur) }, `${money(t.pnlEur, true)} (${pc(t.pct)})`),
          h("td", { class: "lt-small" }, h("ul", {}, t.plan.map((p) => h("li", {}, p)))),
          h("td", { class: "lt-small" }, t.status),
          h("td", { class: "lt-small" }, t.reason))))
      : empty("Geen open swing-posities."),
    r.pending.length ? h("p", { class: "muted" }, `Koopt bij de volgende opening: ${r.pending.map((o) => `${o.coin} (${SETUP[o.setup] ?? o.setup}, signaal ${o.signalDay})`).join(" · ")}`) : null,
    r.closed.length
      ? h("details", {}, h("summary", {}, `Gesloten swing-trades (${r.closed.length})`),
          table(["Coin", "Gekocht", "Verkocht", "Dagen", "Resultaat", "Waarom verkocht"], r.closed.map((t) => h("tr", {},
            h("td", {}, t.coin), h("td", {}, t.openDay), h("td", {}, t.closeDay), h("td", {}, String(t.holdDays)),
            h("td", { class: tone(t.pnlEur) }, `${money(t.pnlEur, true)} (${pc(t.pct)})`), h("td", { class: "lt-small" }, t.status)))))
      : null);
}

function replayBlock(x) {
  if (!x) return h("div", {}, h("h3", {}, "Terugblik op de geschiedenis"), empty("Nog niet afgespeeld: dat gebeurt bij elke dagrun (03:21)."));
  const m = x.metrics;
  return h("div", {},
    h("h3", {}, `Terugblik ${x.from} – ${x.to} (${x.coins} coins, dagkaarsen van Hyperliquid)`),
    h("p", { class: "muted" }, "Dezelfde regels dag na dag opnieuw afgespeeld met €100, na kosten (0,1% per kant) en funding; elke dag ziet alleen zijn eigen verleden. Een terugblik is geen belofte: de regels zijn op dezelfde soort markt bedacht."),
    h("div", { class: "kpis" },
      kpi("Swing (terugblik)", pc(m.retPct), `${m.n} trades · ${pct0(m.winRate)} winst · daling ${dd(m.maxDdPct)}`),
      kpi("BTC houden", pc(x.btc?.retPct), `daling ${dd(x.btc?.maxDdPct)}`),
      kpi("Gemiddeld vastgehouden", days(m.avgHoldDays), `kosten en funding ${money(m.feesEur)}`),
      kpi("In BTC gestoken", money(m.rotatedEur), `waard ${money(m.btcEur)} op het einde`)),
    x.since ? h("p", {}, `Sinds de start van de lerende trader (${x.since.from}): swing (afgespeeld) ${pc(x.since.swing.retPct)} over ${x.since.swing.n} trades, lerende trader ${pc(x.since.learner?.retPct)}, BTC ${pc(x.since.btc?.retPct)}.`) : null,
    table(["Waarom verkocht", "Trades", "Samen"], Object.entries(x.reasons).map(([k, v]) => h("tr", {}, h("td", {}, k), h("td", {}, String(v.n)), h("td", { class: tone(v.pnlEur) }, money(v.pnlEur, true))))),
    x.trades.length
      ? h("details", {}, h("summary", {}, "De laatste trades van de terugblik"),
          table(["Coin", "Opzet", "Gekocht", "Verkocht", "Dagen", "Resultaat", "Waarom"], x.trades.map((t) => h("tr", {},
            h("td", {}, t.coin), h("td", {}, SETUP[t.setup] ?? t.setup), h("td", {}, t.openDay), h("td", {}, t.closeDay), h("td", {}, String(t.holdDays)),
            h("td", { class: tone(t.pnlEur) }, `${money(t.pnlEur, true)} (${pc(t.ret)})`), h("td", { class: "lt-small" }, t.exitReason)))))
      : null);
}

function leversBlock(v) {
  if (!v) return null;
  const l = v.last;
  return h("div", {},
    h("h3", {}, "Zelfverbetering: hefbomen van de swing-test (papier)"),
    h("p", { class: "muted" }, v.rules),
    table(["Hefboom", "Nu", "Waar het vandaan komt", "Kandidaten", "Laatst gewijzigd"], v.levers.map((x) => h("tr", {},
      h("td", {}, x.label), h("td", {}, x.current), h("td", {}, x.origin), h("td", {}, x.candidates.join(" · ")), h("td", {}, x.lastChange ? ago(x.lastChange) : "–")))),
    l
      ? h("div", {},
          h("h4", {}, `Laatste test ${ago(l.at)}: ${l.from} – ${l.to}, keuze tot ${l.split}`),
          h("p", { class: "muted" }, `Huidige instellingen: oudere twee derde ${runText(l.base.sel)}; nieuwste derde ${runText(l.base.conf)}. ` +
            (l.promote ? `Gewijzigd: ${l.promote.label} van ${l.promote.from} naar ${l.promote.to} (${l.promote.verdict}).` : "Toen niets gewijzigd.")),
          table(["Hefboom", "Nu (nieuwste derde)", "Beste kandidaat", "Kandidaat (nieuwste derde)", "Oordeel"], l.levers.map((x) => h("tr", {},
            h("td", {}, x.label), h("td", { class: tone(x.cur?.netEur) }, runText(x.cur)), h("td", {}, x.best ? x.best.value : "–"),
            h("td", { class: x.best?.passes ? "inv-ok" : tone(x.best?.conf?.netEur) }, x.best ? runText(x.best.conf) : "–"), h("td", {}, x.verdict)))))
      : h("p", { class: "muted" }, "Nog geen test: de eerste is zondag om 04:21."),
    v.changes.length
      ? table(["Wanneer", "Wijziging", "Waarom"], v.changes.map((c) => h("tr", {}, h("td", {}, ago(c.at)), h("td", {}, `${c.kind === "revert" ? "Teruggedraaid: " : ""}${c.text}`), h("td", {}, c.verdict))))
      : null);
}

function retroBlock(pm, lessons) {
  return h("div", {},
    h("h3", {}, "Post-mortem en lessen (elke zondag)"),
    pm
      ? h("div", {},
          h("p", { class: "muted" }, `${ago(pm.at)}: ${pm.live.length} papieren swing-trades deze week gesloten.`),
          h("ul", {}, pm.notes.map((n) => h("li", {}, n))),
          pm.byExit.length ? table(["Verkocht door", "Trades (jaar terugblik)", "Gemiddeld", "Samen"], pm.byExit.map((x) => h("tr", {}, h("td", {}, x.reason), h("td", {}, String(x.n)), h("td", { class: tone(x.avgR) }, `${x.avgR.toLocaleString("nl-BE")}R`), h("td", { class: tone(x.pnlEur) }, money(x.pnlEur, true))))) : null,
          pm.live.length ? table(["Coin", "Dagen", "Resultaat", "Beste", "Teruggegeven", "Verkocht door", "Plan gevolgd"], pm.live.map((t) => h("tr", {},
            h("td", {}, t.coin), h("td", {}, String(t.holdDays)), h("td", { class: tone(t.resultR) }, `${t.resultR.toFixed(1)}R`), h("td", {}, `${t.bestR.toFixed(1)}R`), h("td", {}, `${t.gaveBackR.toFixed(1)}R`), h("td", {}, t.exitReason), h("td", {}, t.honoured ? "ja" : "nee")))) : null)
      : empty("Nog geen post-mortem: de eerste is zondag om 04:41."),
    lessons.length
      ? table(["Les", "Staat", "Trades", "Gemiddeld (tegen alle)", "Oordeel"], lessons.map((l) => h("tr", {},
          h("td", {}, `${l.direction === "lose" ? "Vermijden: " : "Werkt: "}${l.label}`), h("td", {}, l.status === "kept" ? "houdt stand" : "geschrapt"), h("td", {}, String(l.n ?? 0)),
          h("td", {}, `${pc(l.mean)} (${pc(l.baseMean)})`), h("td", { class: "lt-small" }, l.verdict ?? "–"))))
      : h("p", { class: "muted" }, "Nog geen lessen die standhouden (er zijn minstens 100 trades nodig om te zoeken; een les moet daarna standhouden op nieuwere trades)."));
}

/** The block's body from /api/swing. */
export function swingBody(r) {
  const a = r.activity;
  return [
    h("p", { class: "lt-note" }, r.start
      ? `Gestart op ${r.start.day} met €${r.start.startEur} op papier. Dagkaarsen, vasthouden 2 weken tot 12 maanden, elke positie met een verkoopplan, gerealiseerde winst deels naar BTC. Nooit echt geld.`
      : "Start bij de eerste dagrun (03:21) met €100 op papier. Nooit echt geld."),
    h("p", { class: "muted lt-small" }, `${a.busy ? "Nu bezig: " : "Nu: "}${a.now}${Object.entries(a.last).length ? ` · laatst: ${Object.entries(a.last).map(([k, v]) => `${k} ${ago(v.at)}`).join(", ")}` : ""}`),
    r.now ? h("div", { class: "kpis" },
      kpi("Waarde nu", money(r.now.equityEur), `cash ${money(r.now.cashEur)}, open ${money(r.now.openEur)}, BTC ${money(r.now.btcEur)}`),
      kpi("Open posities", String(r.open.length), `slot van ${r.now.day}`),
      kpi("Naar BTC gedraaid", money(r.rotatedEur), "gerealiseerde winst, nooit verkocht")) : null,
    compareBlock(r.comparison),
    openBlock(r),
    replayBlock(r.replay),
    leversBlock(r.levers),
    retroBlock(r.postmortem, r.lessons),
    r.universe.length ? h("p", { class: "muted lt-small" }, `Coins: ${r.universe.join(", ")} (Hyperliquid, dezelfde als de lerende trader daar volgt).`) : null,
  ];
}

/** The section, loading on its own. */
export function swingSection() {
  const body = h("div", {}, h("p", { class: "muted" }, "Laden…"));
  api("/api/swing").then((r) => fill(body, swingBody(r))).catch((e) => fill(body, empty(`Laden mislukt: ${e.message}`)));
  return h("div", { class: "panel lt-sim lt-paper" }, h("h2", {}, "Swing-test (papier) naast de lerende trader"), body);
}
