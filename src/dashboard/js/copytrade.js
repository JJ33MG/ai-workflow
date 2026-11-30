// Copy-trade paper test in four plain steps: the copy-everything test, the strategies, every trade, and live.
// Every result says "winst" or "verlies" next to its sign. Plus every evening report to download.
import { $, ago, api, empty, fill, h, table } from "./core.js";
import { euro, pct, result, whatIfSummary } from "./copytradeText.js";

const STRATEGY_WHY = {
  top10: "Koopt mee met de 10 traders die deze maand het meest verdienden.",
  top50: "Koopt mee met de 50 beste traders van de maand.",
  steady: "Alleen traders die zowel deze week als deze maand winst maken, met minstens 20 trades.",
  steady_safe: "Zoals stabiele winnaars, maar alleen grote coins en hoogstens 4 uur vasthouden.",
  smart: "Koopt pas als 2 goede traders dezelfde coin kopen binnen 6 uur, de coin oud en groot genoeg is en RugCheck niets gevaarlijks ziet. Verkoopt bij +40% of −20%.",
  smart_solo: "Eén zeer goede wallet is genoeg, als de coin veilig is (ouder dan een dag, genoeg liquiditeit, RugCheck in orde). Verkoopt bij +40% of −20%.",
  wallets: "Koopt mee met de wallets (Kolscan en de FOMO-traders) die in hun eigen geschiedenis winst maakten na onze kosten, en niet te vaak handelen.",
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

    h("h3", { class: "ct-step" }, "2. De strategieën: welke traders volgen we, en werkt het?"),
    h("p", { class: "muted" }, "Elke strategie kiest een deel van die trades. Pas als een strategie 100 trades heeft verkocht, ook met 5% kosten winst maakt en beter doet dan SOL, mag ze live met echt geld."),
    table(
      ["Strategie", "Hoe kiest ze?", "Gekocht", "Nog open", "Resultaat", "Winst-trades", "Klaar voor live?"],
      r.strategies.map((st) =>
        h("tr", {}, h("td", {}, h("strong", {}, st.label)), h("td", { class: "muted ct-why" }, STRATEGY_WHY[st.id] ?? ""), h("td", {}, String(st.trades)), h("td", {}, String(st.open)),
          h("td", {}, st.trades ? h("span", {}, res(st.totalEur), h("span", { class: "muted" }, ` (${pct(st.pct)})`)) : "nog geen trade"),
          h("td", {}, st.winRate == null ? "–" : `${Math.round(st.winRate * 100)}%`),
          h("td", { title: st.decision.reasons.join("; ") }, st.decision.pass ? "ja ✓" : `nog niet: ${st.decision.reasons[0] ?? ""}`)),
      ),
    ),

    h("h3", { class: "ct-step" }, "3. Elke trade"),
    h("p", { class: "muted" }, "Alle trades van de toptraders die we volgen, nieuwste eerst. Resultaat is wat €10 had opgeleverd, na kosten. Open trades zijn gewaardeerd aan de koers van nu."),
    h("div", { class: "ct-filter", role: "group", "aria-label": "Toon" }, filterBtn("all", "Alles"), filterBtn("win", "Winst"), filterBtn("loss", "Verlies"), filterBtn("open", "Nog open")),
    h("div", { id: "ct-trades" }, tradeRows(list)),
    r.recent.length
      ? h("details", { class: "ct-details" }, h("summary", {}, `Trades die een strategie kocht (${r.recent.length})`),
          table(["Coin", "Trader", "Strategie", "Gekocht", "Waarom verkocht", "Resultaat op €10"],
            r.recent.map((p) => h("tr", {}, h("td", {}, h("strong", {}, p.token)), h("td", {}, p.handle), h("td", {}, r.strategies.find((x) => x.id === p.strategy)?.label ?? p.strategy),
              h("td", {}, when(p.openedAt)), h("td", {}, p.closedAt ? p.exitReason ?? "verkocht" : "nog open"), h("td", {}, res(p.eur))))))
      : null,

    ...sourcesBlock(r),

    h("h3", { class: "ct-step" }, "8. Live met echt geld"),
    h("p", {}, r.live.address
      ? `${r.live.on ? "🟢 Live staat AAN" : "⚪ Live staat uit"}. Wallet: ${r.live.address}${r.live.walletEur != null ? ` (ongeveer ${euro(r.live.walletEur)})` : ""}. Volgt alleen de slimme formule op Solana. Noodknop: /stoptrading. Walletsleutel: ${r.live.keyStatus ?? "onbekend"}.`
      : "Nog geen wallet gekoppeld."),
    r.live.trades.length
      ? table(["Wanneer", "Coin", "Trader", "Status", "Resultaat", "Transactie"], r.live.trades.map((t) =>
          h("tr", {}, h("td", {}, ago(t.openedAt)), h("td", {}, t.token), h("td", {}, t.handle), h("td", {}, t.status === "failed" ? `mislukt: ${t.note ?? ""}` : t.status),
            h("td", {}, res(t.eur)), h("td", {}, t.txIn ? h("a", { href: `https://solscan.io/tx/${t.txOut || t.txIn}`, target: "_blank", rel: "noopener noreferrer" }, "bekijk") : "–"))))
      : null,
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
  try {
    const [r, reports] = await Promise.all([api("/api/copytrade"), api("/api/copytrade/reports")]);
    fill("copytrade-body", h("div", { class: "panel" }, ...copyTradeBody(r)));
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
