// Copy-trade paper test in four plain steps: the copy-everything test, the strategies, every trade, and live.
// Every result says "winst" or "verlies" next to its sign. Plus every evening report to download.
import { $, ago, api, empty, fill, fold, h, table } from "./core.js";
import { euro, pct, result, whatIfSummary } from "./copytradeText.js";
import { learnerSection } from "./learner.js";
import { learnerSimSection } from "./learnerSim.js";
import { paperSection } from "./paperPortfolio.js";
import { swingSection } from "./swing.js";

const STRATEGY_WHY = {
  top10: "Koopt mee met de 10 traders die deze maand het meest verdienden.",
  top50: "Koopt mee met de 50 beste traders van de maand.",
  steady: "Alleen traders die zowel deze week als deze maand winst maken, met minstens 20 trades.",
  steady_safe: "Zoals stabiele winnaars, maar alleen grote coins en hoogstens 4 uur vasthouden.",
  smart: "Koopt pas als 2 goede traders dezelfde coin kopen binnen 6 uur, de coin oud en groot genoeg is en RugCheck niets gevaarlijks ziet. Verkoopt bij +40% of −20%.",
  smart_solo: "Eén zeer goede wallet is genoeg, als de coin veilig is (ouder dan een dag, genoeg liquiditeit, RugCheck in orde). Verkoopt bij +40% of −20%.",
  wallets: "Koopt mee met de wallets (Kolscan en de FOMO-traders) die in hun eigen geschiedenis winst maakten na onze kosten, en niet te vaak handelen.",
  patterns: "Koopt alleen een trade die in een bevestigd winstpatroon valt (en in geen verliespatroon), welke trader het ook is. Echt geld volgt alleen deze strategie.",
  brain: "De lerende trader: elk signaal krijgt een score van 0 tot 100 uit zijn model en de lessen die standhouden; hij koopt op papier alleen bij 60+ (instappen) en verkoopt met de trader.",
  hl: "Volgt de consistente winnaars van Hyperliquid (winst deze week, deze maand en ooit), zonder hefboom: €10 per trade, ook shorts.",
};

const SOURCE = { kolscan: "Kolscan", fomo: "FOMO", hyperliquid: "Hyperliquid", wallet: "wallets" };
const pctOrDash = (x) => (x == null ? "–" : pct(x));

const res = (x) => { const r = result(x); return h("span", { class: `ct-res ${r.tone}` }, r.text, r.word && h("small", {}, ` ${r.word}`)); };
const card = (label, value, sub, tone = "") => h("div", { class: `kpi ct-card ${tone}` }, h("div", { class: "label" }, label), h("div", { class: "value" }, value), sub && h("div", { class: "sub" }, sub));
const when = (iso) => (iso ? ago(iso) : "–");

let filter = "all";

function tradeRows(list) {
  const pick = list.filter((t) => filter === "all" || (filter === "open" ? t.status === "open" : filter === "win" ? (t.eur ?? 0) > 0.005 : (t.eur ?? 0) < -0.005));
  return pick.length
    ? table(
        ["Coin", "Trader", "Gekocht", "Status", "Resultaat op €10", "In %"],
        pick.map((t) =>
          h("tr", {}, h("td", {}, h("strong", {}, t.token), h("span", { class: "muted" }, ` ${t.chain}`)), h("td", {}, t.handle), h("td", {}, when(t.openedAt)),
            h("td", {}, t.status === "open" ? "nog open (op papier)" : `verkocht ${when(t.closedAt)}: de trader verkocht`), h("td", {}, res(t.eur)), h("td", {}, pct(t.pct)))),
      )
    : empty("Geen trades in deze selectie.");
}

/** The numbers block, shared by this tab and the business page. */
export function copyTradeBody(r) {
  const w = r.whatIfAll;
  const s = whatIfSummary(w);
  const list = w.list ?? [];
  const filterBtn = (id, label) =>
    h("button", { class: `btn btn-sm ${filter === id ? "btn-primary" : ""}`, "aria-pressed": String(filter === id), onclick: () => { filter = id; fill("ct-trades", tradeRows(list)); document.querySelectorAll(".ct-filter button").forEach((b) => b.classList.toggle("btn-primary", b.textContent === label)); } }, label);
  return [
    h("h2", {}, `Dag ${r.day} van ${r.days} · alles op papier, er gaat geen echt geld in`),
    h("p", { class: "muted" }, `Gestart op ${r.startedOn}. De Brain heeft ${r.feed.total} aankopen en verkopen van de toptraders ontvangen (${r.feed.last24h} in de laatste 24 uur). Elke papieren trade is €10, met 3% kosten bij kopen en 3% bij verkopen.`),

    h("h3", { class: "ct-step" }, "1. Als je élke trade van de toptraders had gekopieerd"),
    h("div", { class: "kpis ct-cards" },
      card("Ingezet", s.staked, `${w.trades} trades × €10`),
      card("Nu waard", s.worth, "verkocht + open trades aan de koers van nu"),
      card("Resultaat", h("span", {}, s.total.text, h("small", {}, ` ${s.total.word}`)), s.totalPct, s.total.tone),
      card("Verkocht (definitief)", h("span", {}, s.realized.text, h("small", {}, ` ${s.realized.word}`)), `${w.closed} trades · ${s.winners}`, s.realized.tone),
      card("Nog open (op papier)", h("span", {}, s.unrealized.text, h("small", {}, ` ${s.unrealized.word}`)), `${w.open} trades · kan nog veranderen`, s.unrealized.tone),
    ),
    h("p", { class: "ct-sentence" }, s.sentence),
    h("p", { class: "muted" }, `Ter vergelijking: wie gewoon SOL had gekocht op de startdag, staat nu op ${pct(r.solPct)}.`),

    liveLine(r),
    timeMachineBlock(r.timeMachine),

    // Jarne, 16 Dec: the summary above; the long details folded (the page was ~45,000 px on a phone).
    fold("ct-strategies", "2. De strategieën", `${r.strategies.length} strategieën · ${r.strategies.filter((st) => st.decision.pass).length} klaar voor live`,
    h("p", { class: "muted" }, "Elke strategie kiest een deel van die trades. Pas als een strategie 100 trades heeft verkocht, ook met 5% kosten winst maakt en beter doet dan SOL, mag ze live met echt geld."),
    table(
      ["Strategie", "Hoe kiest ze?", "Gekocht", "Nog open", "Resultaat", "Winst-trades", "Klaar voor live?"],
      r.strategies.map((st) =>
        h("tr", {}, h("td", {}, h("strong", {}, st.label), st.stopped ? h("div", { class: "inv-risk" }, "gestopt: opent niets nieuws") : null),
          h("td", { class: "muted ct-why" }, STRATEGY_WHY[st.id] ?? "", st.stopped ? h("div", {}, st.stopped) : null), h("td", {}, String(st.trades)), h("td", {}, String(st.open)),
          h("td", {}, st.trades ? h("span", {}, res(st.totalEur), h("span", { class: "muted" }, ` (${pct(st.pct)})`)) : "nog geen trade"),
          h("td", {}, st.winRate == null ? "–" : `${Math.round(st.winRate * 100)}%`),
          h("td", { title: st.decision.reasons.join("; ") }, st.decision.pass ? "ja ✓" : `nog niet: ${st.decision.reasons[0] ?? ""}`)),
      ),
    )),

    fold("ct-trades", "3. Elke trade", `${list.length} trades van de toptraders`,
    h("p", { class: "muted" }, "Alle trades van de toptraders die we volgen, nieuwste eerst. Resultaat is wat €10 had opgeleverd, na kosten. Open trades zijn gewaardeerd aan de koers van nu."),
    h("div", { class: "ct-filter", role: "group", "aria-label": "Toon" }, filterBtn("all", "Alles"), filterBtn("win", "Winst"), filterBtn("loss", "Verlies"), filterBtn("open", "Nog open")),
    h("div", { id: "ct-trades" }, tradeRows(list)),
    r.recent.length
      ? h("details", { class: "ct-details" }, h("summary", {}, `Trades die een strategie kocht (${r.recent.length})`),
          table(["Coin", "Trader", "Strategie", "Gekocht", "Waarom verkocht", "Resultaat op €10"],
            r.recent.map((p) => h("tr", {}, h("td", {}, h("strong", {}, p.token)), h("td", {}, p.handle), h("td", {}, r.strategies.find((x) => x.id === p.strategy)?.label ?? p.strategy),
              h("td", {}, when(p.openedAt)), h("td", {}, p.closedAt ? p.exitReason ?? "verkocht" : "nog open"), h("td", {}, res(p.eur))))))
      : null),

    fold("ct-patterns", "4. Patronen", r.patterns ? `${r.patterns.total} gesloten trades bekeken · ${r.patterns.take.length} winstpatronen` : "nog niet doorzocht", ...patternsBlock(r.patterns).slice(1)),

    r.sources ? fold("ct-sources", "5–7. Bronnen, backtest en traders", `${r.traders.length} traders bekeken`, ...sourcesBlock(r)) : null,

    fold("ct-live", "8. Live met echt geld", r.live.address ? (r.live.on ? "live staat aan" : "live staat uit") : "nog geen wallet",
    h("p", {}, r.live.address
      ? `${r.live.on ? "🟢 Live staat AAN" : "⚪ Live staat uit"}. Wallet: ${r.live.address}${r.live.walletEur != null ? ` (ongeveer ${euro(r.live.walletEur)})` : ""}. Volgt alleen de trades in een bevestigd winstpatroon (Solana). Noodknop: /stoptrading. Walletsleutel: ${r.live.keyStatus ?? "onbekend"}.`
      : "Nog geen wallet gekoppeld."),
    r.live.hl
      ? h("p", {}, r.live.hl.connected
          ? "Hyperliquid: gekoppeld. Volgt alleen de Hyperliquid-trades in een bevestigd winstpatroon, 1x zonder hefboom, met dezelfde grenzen (max 4 open, stop na 18% verlies op een dag)."
          : "Hyperliquid: nog niet gekoppeld (de API-wallet en het accountadres staan nog niet in Railway).")
      : null,
    r.live.hl?.trades?.length
      ? table(["Wanneer", "Coin", "Richting", "Trader", "Status", "Resultaat"], r.live.hl.trades.map((t) =>
          h("tr", {}, h("td", {}, ago(t.openedAt)), h("td", {}, t.coin), h("td", {}, t.side), h("td", {}, t.handle),
            h("td", {}, t.status === "failed" ? `mislukt: ${t.note ?? ""}` : t.status === "open" ? `open${t.note ? ` (${t.note})` : ""}` : "gesloten"), h("td", {}, res(t.eur)))))
      : null,
    r.live.trades.length
      ? table(["Wanneer", "Coin", "Trader", "Status", "Resultaat", "Transactie"], r.live.trades.map((t) =>
          h("tr", {}, h("td", {}, ago(t.openedAt)), h("td", {}, t.token), h("td", {}, t.handle), h("td", {}, t.status === "failed" ? `mislukt: ${t.note ?? ""}` : t.status),
            h("td", {}, res(t.eur)), h("td", {}, t.txIn ? h("a", { href: `https://solscan.io/tx/${t.txOut || t.txIn}`, target: "_blank", rel: "noopener noreferrer" }, "bekijk") : "–"))))
      : null),
  ];
}

const pc0 = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);

/**
 * The time machine (16 Dec, observe only): one short line per strategy in the summary, and folded the odds of each
 * trade (replayed from the coin's own past before the entry) with the stake that would lose the paper budget at the stop.
 */
export function timeMachineBlock(tm) {
  if (!tm || !tm.strategies?.length) return null;
  return h("div", { class: "ct-timemachine" },
    ...tm.strategies.map((st) => h("p", { class: "ct-sentence" }, h("strong", {}, `${st.label}: `), st.line)),
    tm.study ? h("p", { class: "muted" }, tm.study.line) : null,
    h("details", { class: "ct-details" }, h("summary", {}, `Tijdmachine per trade (${tm.trades.length}) · alleen kijken, verandert geen trade`),
      h("p", { class: "muted" }, `Per trade: de eigen koersgeschiedenis van vóór de instap ${tm.settings?.n ?? 2000} keer opnieuw afgespeeld. "Inzet bij vast risico" is wat de trade zou zijn als de stop precies €${String(tm.settings?.budgetEur ?? 5).replace(".", ",")} van de papieren pot kost, binnen de bestaande grenzen; de echte papieren inzet blijft zoals ze was.`),
      table(["Coin", "Strategie", "Gekocht", "Doel en stop", "Kans winstdoel", "Kans stop", "Geen van beide", "Inzet bij vast risico", "Uitkomst"],
        tm.trades.map((t) => h("tr", {},
          h("td", {}, h("strong", {}, t.coin)), h("td", {}, t.label), h("td", {}, when(t.openedAt)), h("td", { title: t.basis }, t.bracket),
          h("td", {}, t.odds ? pc0(t.odds.tp) : t.skipped ?? "–"), h("td", {}, t.odds ? pc0(t.odds.stop) : "–"), h("td", {}, t.odds ? pc0(t.odds.neither) : "–"),
          h("td", {}, `${euro(t.riskStakeEur)} (nu ${euro(t.stakeEur)})${t.capped ? " · grens" : ""}`),
          h("td", {}, t.status === "open" ? "nog open" : pctOrDash(t.ret)))))));
}

/** One line in the summary: is real money in play? */
function liveLine(r) {
  return h("p", { class: "ct-live-line" }, r.live.address ? (r.live.on ? "🟢 Live met echt geld staat AAN (alleen bevestigde winstpatronen). Noodknop: /stoptrading." : "⚪ Live met echt geld staat uit: alles op papier.") : "⚪ Geen wallet gekoppeld: alles op papier.");
}

// ---------- 4. Patterns (30 Nov) ----------

const eur10 = (x) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2).replace(".", ",")}`;
const winPct = (x) => `${Math.round(x * 100)}%`;
/** A bar from the middle: right and green for profit, left and red for loss, scaled to `max` euro. */
function divBar(eur, max) {
  const w = Math.min(50, (Math.abs(eur) / (max || 1)) * 50);
  return h("span", { class: "ct-div", role: "img", "aria-label": `${eur10(eur)} per €10` },
    h("span", { class: `ct-div-fill ${eur >= 0 ? "pos" : "neg"}`, style: eur >= 0 ? `left:50%;width:${w}%` : `right:50%;width:${w}%` }));
}

function patternCard(p, baseline) {
  const max = Math.max(0.5, Math.abs(p.discover.mean * 10), Math.abs(p.check.mean * 10), Math.abs(p.eurPer10));
  const row = (label, n, eur) => h("div", { class: "ct-pat-row" }, h("span", { class: "muted" }, `${label} (${n})`), divBar(eur, max), h("span", { class: `ct-res ${eur >= 0 ? "pos" : "neg"}` }, eur10(eur)));
  const badge = p.rule ? (p.verdict === "win" ? "regel: wordt gevolgd ✓" : "regel: nooit kopen ✓") : p.confirmed ? "bevestigd, geen regel" : "nog niet bevestigd";
  return h("div", { class: `ct-pat ${p.verdict === "win" ? "win" : "lose"} ${p.rule ? "" : "unconfirmed"}` },
    h("div", { class: "ct-pat-head" }, h("strong", {}, p.label), h("span", { class: "ct-badge" }, badge)),
    h("div", { class: "ct-pat-big" }, h("span", { class: `ct-res ${p.eurPer10 >= 0 ? "pos" : "neg"}` }, `${eur10(p.eurPer10)} per €10`),
      h("span", { class: "muted" }, ` · ${winPct(p.winRate)} winst-trades · ${p.n} trades`)),
    row("oudere trades", p.discover.n, p.discover.mean * 10),
    row("nieuwste trades", p.check.n, p.check.mean * 10),
    h("p", { class: "muted ct-pat-text" }, p.explain));
}

function dimTable(d) {
  const max = Math.max(0.5, ...d.rows.filter((x) => x.n >= 20).map((x) => Math.abs(x.mean * 10)));
  return h("div", { class: "ct-dim" },
    h("h4", {}, d.label[0].toUpperCase() + d.label.slice(1), d.explainOnly ? h("small", { class: "muted" }, " (pas achteraf bekend: verklaart, maar is geen koopregel)") : null),
    table(["", "Per €10", "", "Winst-trades", "Trades"], d.rows.map((x) => {
      const few = x.n < 20;
      return h("tr", { class: few ? "ct-few" : "" }, h("td", {}, x.label), h("td", { class: "ct-div-cell" }, few ? "" : divBar(x.mean * 10, max)),
        h("td", {}, few ? "te weinig" : h("span", { class: `ct-res ${x.mean >= 0 ? "pos" : "neg"}` }, eur10(x.mean * 10))), h("td", {}, few ? "–" : winPct(x.winRate)), h("td", {}, String(x.n)));
    })));
}

function patternsBlock(p) {
  const head = h("h3", { class: "ct-step" }, "4. Patronen: waarom wint of verliest een trade?");
  if (!p) return [head, empty("De agent heeft de trades nog niet doorzocht. Dat gebeurt elke dag om 07:55 en 19:45.")];
  const ruleCount = p.win.filter((x) => x.rule).length + p.lose.filter((x) => x.rule).length;
  return [
    head,
    h("p", { class: "muted" }, `De agent bekeek ${p.total} gesloten trades (${p.sources.backtest} uit de backtest van de goede wallets en Hyperliquid-traders, ${p.sources.feed} uit de FOMO-feed), winst én verlies, ${ago(p.at)}. ` +
      "Bij elke controle (07:55 en 19:45) zoekt hij opnieuw, per kenmerk (markt, richting, liquiditeit, leeftijd van de coin, hoeveel traders tegelijk kopen, tijdstip, de trader zelf …) en per combinatie van twee en van drie, wat beter of slechter doet dan gemiddeld, en controleert hij ook elke regel die hij ooit vond opnieuw. Een winstregel moet in minstens 60% van de trades winnen. Tegen toeval: hoe meer groepen hij test, hoe zekerder elke regel moet zijn (een winstregel wint vaker dan zijn markt, ook aan de onderkant van zijn bandbreedte), en een regel moet standhouden in elk van drie periodes. In zuivere ruis vindt hij zo geen regels meer. Bij elke trade kijkt hij ook naar de markt (BTC-trend, onrust, Fear & Greed, funding) en naar de trader zelf (inzet tegenover zijn normale inzet, en zijn vorm). " +
      "Een patroon wordt gevonden op de oudste twee derde van de trades en gecontroleerd op het nieuwste derde. Een regel wordt het pas als het in beide periodes beter (of slechter) doet dan het gemiddelde van zijn markt, met minstens 30 trades, ook zonder de 5% grootste uitschieters, en als het geen bijna-alle-trades is."),
    p.summary ? h("p", { class: "ct-sentence" }, p.summary) : null,
    h("div", { class: "kpis ct-cards" },
      card("Gesloten trades bekeken", String(p.total), p.enough ? "genoeg om regels te maken" : "nog geen 100: nog geen regels", p.enough ? "" : "neg"),
      card("Gemiddelde trade", h("span", {}, eur10(p.baseline.mean * 10)), `${winPct(p.baseline.winRate)} winst-trades`, p.baseline.mean >= 0 ? "pos" : "neg"),
      card("Bevestigde winstpatronen", String(p.take.length), p.take.length ? "de patronen-strategie volgt deze" : "dus koopt de patronen-strategie nog niets", p.take.length ? "pos" : ""),
      card("Bevestigde verliespatronen", String(p.avoid.length), "daar koopt de agent nooit", p.avoid.length ? "neg" : "")),
    h("h4", {}, "Wat wint"),
    p.win.length ? h("div", { class: "ct-pats" }, p.win.map((x) => patternCard(x, p.baseline))) : empty("Nog geen groep die duidelijk beter doet dan gemiddeld."),
    h("h4", {}, "Wat verliest"),
    p.lose.length ? h("div", { class: "ct-pats" }, p.lose.map((x) => patternCard(x, p.baseline))) : empty("Nog geen groep die duidelijk slechter doet dan gemiddeld."),
    !ruleCount && (p.win.length || p.lose.length)
      ? h("p", { class: "muted" }, "Wat hierboven staat is nog geen regel: een aanwijzing. Er gaat dus niets live.")
      : null,
    ...historyBlock(p),
    ...exitsBlock(p),
    h("details", { class: "ct-details" }, h("summary", {}, "Alle kenmerken, groep per groep"),
      h("p", { class: "muted" }, "Per kenmerk: wat €10 per trade gemiddeld gaf, na kosten. Groepen met minder dan 20 trades tellen nog niet mee."),
      h("div", { class: "ct-dims" }, p.perDim.filter((d) => d.rows.length > 1).map(dimTable))),
  ];
}

/** Jarne, 1 Dec: which way of selling works best on the same past trades; the patterns strategy uses the chosen one. */
function exitsBlock(p) {
  const e = p.exits;
  const head = h("h4", {}, "Wanneer verkopen? (getest op dezelfde trades)");
  if (!e) return [head, empty("Nog niet getest: dat gebeurt elke ochtend om 07:45.")];
  const st = (e.basis === "patronen" && e.rules ? e.rules : e.overall).stats;
  const rows = Object.entries(st).sort(([, a], [, b]) => b.mean - a.mean);
  return [
    head,
    h("p", { class: "muted" }, `Elke ochtend speelt de agent de backtest-trades opnieuw af op uurkoersen, met elke manier van verkopen. Een andere manier dan "mee met de trader" wordt pas gekozen als hij beter doet in de oudere én in de nieuwste trades. Getest op ${e.basis === "patronen" ? "de trades in de winstpatronen" : "alle backtest-trades"}, ${ago(e.at)}.`),
    h("p", { class: "ct-sentence" }, `Nu gebruikt: ${p.exitLabels[e.plan] ?? e.plan}.`),
    table(["Manier", "Per €10", "Winst-trades", "Oudere trades", "Nieuwste trades", "Trades"],
      rows.map(([k, x]) => h("tr", {}, h("td", {}, `${p.exitLabels[k] ?? k}${k === e.plan ? " ✓" : ""}`), h("td", {}, eur10(x.mean * 10)), h("td", {}, `${Math.round(x.winRate * 100)}%`),
        h("td", {}, eur10(x.older * 10)), h("td", {}, eur10(x.newest * 10)), h("td", {}, String(x.n))))),
  ];
}

/** Jarne, 1 Dec: every rule ever found, re-checked each run; new, still holding, or dropped, with its own paper trades. */
function historyBlock(p) {
  const rows = Object.entries(p.history ?? {}).sort(([, a], [, b]) => Number(b.active) - Number(a.active) || b.winRate - a.winRate);
  const c = p.changes ?? { new: [], dropped: [], back: [] };
  const tag = (k, x) => (c.new.includes(k) ? "nieuw ✦" : c.back.includes(k) ? "terug ✓" : c.dropped.includes(k) ? "net vervallen ✗" : x.active ? "houdt stand ✓" : "vervallen");
  return [
    h("h4", {}, "Geheugen: elke regel ooit gevonden, opnieuw gecontroleerd"),
    rows.length
      ? table(["Regel", "Nu", "Winst-trades", "Per €10", "Trades", "Hield stand", "Eigen papieren trades", "Sinds"],
          rows.map(([k, x]) => h("tr", {}, h("td", {}, x.label), h("td", {}, tag(k, x)), h("td", {}, `${Math.round(x.winRate * 100)}%`), h("td", {}, eur10(x.eurPer10)),
            h("td", {}, String(x.n)), h("td", {}, `${x.heldRuns} van ${x.runs} keer`),
            h("td", {}, x.paper?.n ? `${x.paper.wins} van ${x.paper.n} winst, ${x.paper.eur >= 0 ? "+" : "−"}€${Math.abs(x.paper.eur).toFixed(2)}` : "nog geen"),
            h("td", {}, ago(x.firstSeen)))))
      : empty("Nog geen regels in het geheugen: de volgende controle vult het."),
  ];
}

/** 30 Nov: where the trades come from, who we follow and why, the backtest, and "trades like this one". */
function sourcesBlock(r) {
  if (!r.sources) return [];
  const s = r.sources;
  const b = r.backtest;
  const btRow = (name, x) =>
    h("tr", {}, h("td", {}, h("strong", {}, name)), h("td", {}, x?.trades ? String(x.trades) : "–"), h("td", {}, x?.trades ? `${x.days} dagen, ${x.traders} traders` : "nog geen gegevens"),
      h("td", {}, x?.trades ? res(x.totalEur) : "–"), h("td", {}, x?.winRate == null ? "–" : `${Math.round(x.winRate * 100)}%`), h("td", {}, pctOrDash(x?.median)));
  const c = r.certainty;
  return [
    h("h3", { class: "ct-step" }, "5. Bronnen en backtest"),
    h("p", { class: "muted" }, `Laatste 24 uur: ${Object.entries(s.last24h).map(([k, v]) => `${SOURCE[k] ?? k} ${v}`).join(", ") || "nog niets"}. Gevolgd: ${s.goodWallets} van ${s.wallets} wallets en ${s.goodHl} van ${s.hl} Hyperliquid-traders. Helius: ${s.heliusCredits.toLocaleString("nl-NL")} van ${s.heliusBudget.toLocaleString("nl-NL")} gratis credits deze maand.`),
    h("p", {}, "De backtest: wat €10 per trade van de goede traders in het verleden had opgeleverd, na onze kosten. Het verleden is geen belofte, maar het zegt veel sneller iets dan wachten."),
    table(["Bron", "Trades", "Periode", "Resultaat op €10 per trade", "Winst-trades", "Mediaan"], [btRow("Wallets (Solana)", b?.wallets), btRow("Hyperliquid", b?.hl)]),

    h("h3", { class: "ct-step" }, "6. De traders die we volgen"),
    h("p", { class: "muted" }, "Een trader telt als goed bij minstens 10 trades, winst gemiddeld na onze kosten, minstens 40% winst-trades en hoogstens 15 trades per dag (sneller zijn bots die je niet kunt kopiëren)."),
    r.traders.length
      ? table(["Trader", "Bron", "Trades", "Per dag", "Winst-trades", "Mediaan", "Slechtste", "Volgen?"],
          r.traders.map((t) => h("tr", {}, h("td", {}, t.handle), h("td", {}, SOURCE[t.source] ?? t.source), h("td", {}, String(t.trades)), h("td", {}, t.perDay.toFixed(1).replace(".", ",")),
            h("td", {}, `${Math.round(t.winRate * 100)}%`), h("td", {}, pct(t.median)), h("td", {}, pct(t.worst)), h("td", {}, t.veryGood ? "ja, zeer goed ✓" : t.good ? "ja ✓" : "nee"))))
      : empty("Nog niet gecontroleerd: dat gebeurt elke ochtend om 07:25."),

    h("h3", { class: "ct-step" }, "7. Trades zoals deze (zekerheidsfilter)"),
    h("p", { class: "muted" }, `Per soort trade: hoe vaak was het winst, en wat gaf de middelste trade. ${c.enough ? `Gebaseerd op ${c.total} verkochte trades (papier en backtest).` : `Nog te weinig gegevens: ${c.total} van de ${100} verkochte trades die nodig zijn. Tot dan geen kanscijfers.`}`),
    c.enough && c.groups.length
      ? table(["Soort trade", "Aantal", "Winst-trades", "Mediaan"], c.groups.map((g) => h("tr", {}, h("td", {}, g.label), h("td", {}, String(g.n)), h("td", {}, g.n < 20 ? "te weinig" : `${Math.round(g.winRate * 100)}%`), h("td", {}, g.n < 20 ? "–" : pct(g.median)))))
      : null,
  ];
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = h("a", { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadReport(btn, id, day) {
  btn.disabled = true;
  try {
    const r = await api(`/api/copytrade/reports/${id}`);
    download(`copytrade-rapport-${day}.txt`, r.text);
  } finally {
    btn.disabled = false;
  }
}

async function downloadAll(btn, list) {
  btn.disabled = true;
  try {
    const texts = [];
    for (const x of [...list].reverse()) texts.push((await api(`/api/copytrade/reports/${x.id}`)).text);
    download("copytrade-alle-rapporten.txt", texts.join("\n\n──────────\n\n"));
  } finally {
    btn.disabled = false;
  }
}

export async function renderCopyTrade() {
  if (!$("copytrade-body")) return;
  const reportCount = $("copytrade-reports-count");
  try {
    const [r, reports] = await Promise.all([api("/api/copytrade"), api("/api/copytrade/reports")]);
    fill(
      "copytrade-body",
      h("div", { class: "panel" }, ...copyTradeBody(r)),
      h("div", { class: "fold-list" },
        fold("paper", "Papieren portefeuille €100", "koersverloop en open posities", paperSection()),
        fold("swing", "Swing-test (papier)", "naast de lerende trader", swingSection()),
        fold("learner-sim", "Wat als je had ingezet?", "per inzet en periode", learnerSimSection()),
        fold("learner", "Lerende trader", "eigen oordeel, lessen en scorebord", learnerSection())),
    );
    if (reportCount) reportCount.textContent = reports.length ? `${reports.length} rapporten, nieuwste ${reports[0].day}` : "nog geen";
    fill(
      "copytrade-reports",
      reports.length === 0
        ? empty("Nog geen rapporten. Elke avond om 20:00 komt er een bij.")
        : h(
            "div",
            {},
            h("button", { class: "btn btn-sm", onclick: (e) => downloadAll(e.currentTarget, reports) }, `Alle ${reports.length} rapporten downloaden`),
            table(
              ["Dag", "Verstuurd", ""],
              reports.map((x) =>
                h("tr", {}, h("td", {}, x.day), h("td", {}, ago(x.createdAt)),
                  h("td", {}, h("button", { class: "btn btn-sm", onclick: (e) => downloadReport(e.currentTarget, x.id, x.day) }, "Downloaden"))),
              ),
            ),
          ),
    );
  } catch (e) {
    fill("copytrade-body", h("div", { class: "panel" }, empty(`Kon de copy-trade niet laden: ${e.message}`)));
  }
}
