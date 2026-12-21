// "Papieren portefeuille €100" (Jarne, 12 Dec) at the top of Beleggen and Copy-trade: the learning trader's own
// decisions with €100 on paper under real limits and costs. Value now, % since the start against BTC, the curve per
// hour, open positions, every trade with its reason, the limits, the ways of selling tested, and the coins refused for a
// red flag. Since 21 Dec also the restart with what was left and the post-mortem of the BROK mistakes. Paper only. All
// server text goes in through h() as text nodes.
import { api, empty, fill, h, kpi, table } from "./core.js";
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

const money = (x, sign = false) => (x == null ? "–" : `${sign ? (x > 0 ? "+" : x < 0 ? "−" : "") : x < 0 ? "−" : ""}€${Math.abs(x).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const pc = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}%`);
const pct0 = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const when = (iso) => (iso ? new Date(iso).toLocaleString("nl-BE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" }) : "–");
const tone = (x) => (x == null ? "" : x > 0 ? "inv-ok" : x < 0 ? "inv-risk" : "");
const CHAIN = { solana: "Solana", hyperliquid: "Hyperliquid", eth: "Ethereum", ethereum: "Ethereum", base: "Base", bsc: "BSC" };
const SOURCE = { fomo: "FOMO", wallet: "goede wallet", hyperliquid: "Hyperliquid" };
const COST = { jupiter: "Jupiter-offerte", vast: "vaste kosten", hyperliquid: "Hyperliquid" };
const SAFE = { schoon: "schoon", let_op: "let op", gevaar: "rode vlag" };

/** The portfolio and BTC since the start, in %, per hour. */
export function paperChart(series) {
  const pts = series.filter((p) => p.pct != null);
  if (pts.length < 2) return empty("De lijn verschijnt na de eerste uren (elk uur één punt).");
  const W = 640, H = 240, L = 52, R = 14, T = 12, B = 24;
  let btcLast = 0;
  const btc = pts.map((p) => (p.btc == null ? btcLast : (btcLast = p.btc)));
  const vals = [...pts.map((p) => p.pct), ...btc, 0];
  const lo = Math.min(...vals), hi = Math.max(...vals, lo + 0.01);
  const pad = (hi - lo) * 0.08;
  const y = (v) => T + (H - T - B) * (1 - (v - (lo - pad)) / (hi + pad - (lo - pad)));
  const x = (i) => L + ((W - L - R) * i) / (pts.length - 1);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Waarde van de papieren portefeuille en BTC sinds de start, in procent" });
  for (const v of [lo, 0, hi]) {
    svg.append(s("line", { class: v === 0 ? "lt-zero" : "gridline", x1: L, x2: W - R, y1: y(v), y2: y(v) }));
    svg.append(svgText({ x: L - 6, y: y(v) + 4, "text-anchor": "end", class: "axis-label" }, pc(v)));
  }
  const path = (vs) => vs.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  svg.append(s("path", { d: path(btc), class: "line lt-btc" }));
  svg.append(s("path", { d: path(pts.map((p) => p.pct)), class: "line lt-brain" }));
  svg.append(svgText({ x: L, y: H - 6, class: "axis-label" }, when(pts[0].at)));
  svg.append(svgText({ x: W - R, y: H - 6, "text-anchor": "end", class: "axis-label" }, when(pts.at(-1).at)));
  const hit = s("rect", { class: "hit", x: L, y: T, width: W - L - R, height: H - T - B });
  hit.addEventListener("mousemove", (e) => {
    const box = svg.getBoundingClientRect();
    const i = Math.max(0, Math.min(pts.length - 1, Math.round((((e.clientX - box.left) / box.width) * W - L) / (W - L - R) * (pts.length - 1))));
    showTip(e, `${when(pts[i].at)}: portefeuille ${money(pts[i].equityEur)} (${pc(pts[i].pct)}) · BTC ${pc(btc[i])}`);
  });
  hit.addEventListener("mouseleave", hideTip);
  svg.append(hit);
  return h("div", { class: "chart" },
    h("div", { class: "legend" },
      h("span", {}, h("i", { class: "lt-key lt-brain" }), `Portefeuille: ${pc(pts.at(-1).pct)}`),
      h("span", {}, h("i", { class: "lt-key lt-btc" }), `BTC: ${pc(btc.at(-1))}`)),
    svg);
}

const reasonText = (t) => `score ${Math.round(t.score)}: ${t.reason}`;
const costText = (t) => `${COST[t.costBasis] ?? t.costBasis} ${(t.cost * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}% per kant`;

function openTable(list) {
  if (!list.length) return empty("Geen open posities.");
  return table(["Coin", "Gekocht", "Inzet", "Nu", "Verkoopt", "Waarom gekocht"],
    list.map((t) => h("tr", {},
      h("td", {}, t.label, h("div", { class: "muted lt-small" }, `${CHAIN[t.chain] ?? t.chain}${t.side === "short" ? ", short" : ""} · ${SOURCE[t.source] ?? t.source}${t.safety ? ` · check: ${SAFE[t.safety] ?? t.safety}` : ""}`),
        ...(t.xWarnings ?? []).map((w) => h("div", { class: "inv-risk lt-small" }, `Waarschuwing op X (${when(w.knownAt)}): ${w.reason}`)),
        t.pct != null && t.pct <= -0.8 ? h("div", { class: "muted lt-small" }, "dood (−80% of slechter): telt niet mee voor de open plaatsen") : null),
      h("td", {}, when(t.openedAt)),
      h("td", {}, money(t.stakeEur), t.soldShare > 0 ? h("div", { class: "muted lt-small" }, `${pct0(t.soldShare)} al verkocht`) : null),
      h("td", { class: tone(t.pnlEur) }, `${money(t.pnlEur, true)} (${pc(t.pct)})`),
      h("td", { class: "lt-small" }, t.exitRule),
      h("td", { class: "lt-small" }, reasonText(t), h("div", { class: "muted" }, costText(t))))));
}

function tradeTable(list) {
  if (!list.length) return empty("Nog geen trades: de portefeuille koopt alleen wanneer de lerende trader zelf \"instappen\" zegt.");
  return table(["Coin", "Gekocht", "Verkocht", "Inzet", "Resultaat", "Waarom gekocht", "Waarom verkocht"],
    list.map((t) => h("tr", {},
      h("td", {}, t.label, h("div", { class: "muted lt-small" }, `${CHAIN[t.chain] ?? t.chain} · ${SOURCE[t.source] ?? t.source}`)),
      h("td", {}, when(t.openedAt)),
      h("td", {}, t.closedAt ? when(t.closedAt) : "nog open"),
      h("td", {}, money(t.stakeEur)),
      h("td", { class: tone(t.pnlEur) }, `${money(t.pnlEur, true)} (${pc(t.pct)})`),
      h("td", { class: "lt-small" }, reasonText(t), h("div", { class: "muted" }, costText(t))),
      h("td", { class: "lt-small" }, t.closedAt ? t.exitReason ?? "–" : `regel: ${t.exitRule}`))));
}

function exitsBlock(x) {
  if (!x) return h("div", {}, h("h3", {}, "Verkoopmanieren getest"), empty("Nog niet getest: dat gebeurt elke ochtend om 06:47 op de gesloten trades van het dagboek."));
  return h("div", {},
    h("h3", {}, "Verkoopmanieren getest"),
    h("p", { class: "muted" }, `Op ${x.trades}${x.available != null ? ` van ${x.available}` : ""} gesloten trades van de laatste 45 dagen (${x.coins} coins met koersdata per uur${x.fetched != null ? `, ${x.fetched} vanochtend gevraagd` : ""}), na kosten. Gekozen op de oudere twee derde, alleen gebruikt als het ook beter deed dan met de trader verkopen op het nieuwste derde.`),
    h("ul", {}, Object.entries(x.plan).map(([k, p]) => h("li", {}, `${SOURCE[k] ?? k}: ${p.label}`, h("span", { class: "muted" }, ` (op basis van ${p.basis})`)))),
    x.groups.map((g) => h("div", {},
      h("h4", {}, `${g.label} (${g.n} trades)`),
      h("p", { class: "lt-small" }, g.note),
      table(["Manier", "Trades", "Gemiddeld", "Winst", "Oudere 2/3", "Nieuwste 1/3", "Met de trader (nieuwste)", "Diepste daling"],
        g.rules.map((r) => h("tr", { class: r.id === g.plan ? "lt-chosen" : "" },
          h("td", {}, r.label, r.id === g.plan ? h("strong", {}, " ✓ gekozen") : null),
          h("td", {}, String(r.n)),
          h("td", { class: tone(r.mean) }, pc(r.mean)),
          h("td", {}, pct0(r.winRate)),
          h("td", { class: tone(r.older) }, pc(r.older)),
          h("td", { class: tone(r.newest) }, pc(r.newest)),
          h("td", {}, pc(r.newestFollow)),
          h("td", {}, `${(r.drawdown).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}× inzet`)))))),
    x.errors?.length ? h("p", { class: "muted lt-small" }, `Problemen bij het ophalen: ${x.errors.slice(0, 3).join(" · ")}`) : null);
}

/** The restart of 21 Dec (Jarne: "begin terug met wat we nog hebben") and the post-mortem of what went wrong. */
export function restartBlock(x) {
  if (!x || !x.closed) return null;
  return h("div", { class: "lt-restart" },
    h("h3", {}, `Herstart op ${when(x.at)} met ${money(x.equityEur)}`),
    h("p", { class: "lt-note" }, `${x.closed} dode posities gesloten na de review (${money(x.freedEur)} terug naar cash); de geschiedenis en de lijn lopen door, niets teruggezet naar €100. De plaatsen zijn weer vrij: de trader koopt opnieuw.`),
    h("h4", {}, "Post-mortem: wat fout ging, waarom, en wat het nu voorkomt"),
    x.mistakes.map((m) => h("div", { class: "lt-finding" },
      h("p", {}, h("strong", {}, m.title)),
      h("ul", { class: "lt-small" }, m.facts.map((f) => h("li", {}, f))),
      h("p", { class: "lt-small" }, h("strong", {}, "Waarom fout: "), m.why),
      h("p", { class: "lt-small" }, h("strong", {}, "Opgelost: "), m.fix),
      h("p", { class: "lt-small muted" }, `Les in de test: ${m.lesson}`))));
}

/** The block's body from /api/learner/paper. */
export function paperBody(r) {
  return [
    h("p", { class: "lt-note" }, `Gestart op ${when(r.start.at)} met €${r.startEur} op papier. Volgt alleen de eigen "instappen" van de lerende trader. Nooit echt geld.`),
    h("div", { class: "kpis" },
      kpi("Waarde nu", money(r.equityEur), `cash ${money(r.cashEur)}, open ${money(r.openEur)}`),
      kpi("Sinds de start", pc(r.sinceStart), `BTC in dezelfde tijd: ${pc(r.btcSinceStart)}`),
      kpi("Vandaag", money(r.today.resultEur, true), `BTC vandaag: ${pc(r.today.btc)}${r.today.stopped ? " · daglimiet bereikt" : ""}`),
      kpi("Open posities", `${r.open.length} van 5`, r.open.some((t) => t.pct != null && t.pct <= -0.8) ? "dode posities tellen niet mee" : null)),
    restartBlock(r.restart),
    paperChart(r.series),
    h("h3", {}, "Open posities"),
    openTable(r.open),
    h("h3", {}, "Alle trades"),
    tradeTable(r.trades),
    h("h3", {}, "De grenzen"),
    h("ul", {}, r.limits.map((l) => h("li", {}, l))),
    exitsBlock(r.exits),
    h("h3", {}, "Nooit gekocht: rode vlag bij de veiligheidscheck"),
    r.blocked.length
      ? h("ul", {}, r.blocked.map((b) => h("li", {}, `${when(b.at)} · ${b.label} (${b.market ?? "?"}): ${b.reason}`)))
      : empty("Nog geen coin geweigerd voor een rode vlag (honeypot, verkooptaks boven 10%, mint-autoriteit aan op Solana, top-10 houders boven 80%).", true),
  ];
}

/** The section, loading on its own. */
export function paperSection() {
  const body = h("div", {}, h("p", { class: "muted" }, "Laden…"));
  api("/api/learner/paper").then((r) => fill(body, paperBody(r))).catch((e) => fill(body, empty(`Laden mislukt: ${e.message}`)));
  return h("div", { class: "panel lt-sim lt-paper" }, h("h2", {}, "Papieren portefeuille €100"), body);
}
