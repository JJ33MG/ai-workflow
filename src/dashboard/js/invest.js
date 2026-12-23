// The investment radar (Jarne, 1 Dec): this week's companies with their reasons and risks, his plan and holdings,
// and how to split a deposit. Nothing here buys anything; it is not advice.
import { $, ago, api, empty, fill, h, table } from "./core.js";
import { freshLine } from "./freshness.js";
import { priceChart, revenueChart, splitBar } from "./investCharts.js";
import { learnerSection } from "./learner.js";
import { learnerSimSection } from "./learnerSim.js";
import { paperSection } from "./paperPortfolio.js";
import { swingSection } from "./swing.js";
import { roboSection } from "./robo.js";

let loaded = 0;
const eur = (n) => `€${Math.round(n).toLocaleString("nl-NL")}`;

function pickRow(p, i) {
  const bar = h("div", { class: "inv-bar" }, h("span", { style: `width:${Math.max(2, Math.min(100, p.score))}%` }));
  return h("div", { class: "inv-pick" },
    h("div", { class: "inv-head" },
      h("strong", {}, `${i + 1}. ${p.name}`),
      h("span", { class: "muted" }, ` ${p.symbol} · ${p.region}`),
      h("span", { class: "inv-score" }, `score ${p.score}`)),
    bar,
    p.explain ? h("p", {}, p.explain) : null,
    p.history ? h("div", { class: "inv-charts" }, priceChart(p.history.prices, p.history.currency), revenueChart(p.history.years, p.history.currency)) : null,
    p.reasons.length ? h("p", { class: "inv-ok" }, `✓ ${p.reasons.join(" · ")}`) : null,
    ...p.risks.map((r) => h("p", { class: "inv-risk" }, `⚠ ${r}`)),
    p.checks ? h("p", { class: "muted" }, `Gecontroleerd: ${p.checks.checked.join(", ") || "niets"}${p.checks.unchecked.length ? ` · niet te controleren (cijfers ontbreken): ${p.checks.unchecked.join(", ")}` : ""}${p.risks.length ? "" : " · geen kanttekeningen gevonden"}`) : null,
    h("a", { href: `https://finance.yahoo.com/quote/${encodeURIComponent(p.symbol)}`, target: "_blank", rel: "noopener", class: "muted" }, "Koers en nieuws ↗"));
}

function depositBlock() {
  const out = h("div", { id: "inv-deposit-out" });
  const input = h("input", { type: "number", min: "1", step: "50", placeholder: "bv. 5000", class: "inv-input" });
  const go = async () => {
    const amount = Number(input.value);
    if (!(amount > 0)) return;
    try {
      const r = await api("/api/invest/deposit", { method: "POST", body: JSON.stringify({ amount }) });
      fill("inv-deposit-out",
        h("p", {}, `Na deze storting is je portefeuille ongeveer ${eur(r.totalAfter)} waard. Voorstel volgens je plan:`),
        splitBar([{ name: "basis", eur: r.core.eur }, ...r.picks.map((p) => ({ name: p.name, eur: p.eur }))]),
        table(["Waar", "Bedrag", "Waarom"], [
          h("tr", {}, h("td", {}, r.core.name), h("td", {}, eur(r.core.eur)), h("td", {}, "de basis: breed gespreid, voor de lange termijn")),
          ...r.picks.map((p) => h("tr", {}, h("td", {}, `${p.name} (${p.ticker})`), h("td", {}, eur(p.eur)), h("td", {}, p.why))),
        ]),
        h("p", { class: "muted" }, "Een voorstel, geen advies. Bedragen onder €50 per bedrijf gaan naar de basis (kosten)."));
    } catch (e) {
      fill("inv-deposit-out", empty(`Lukte niet: ${e.message}`));
    }
  };
  return h("div", { class: "panel" },
    h("h2", {}, "Ik stort …"),
    h("p", { class: "muted" }, "Vul in hoeveel je deze keer stort (eenmalig of per maand, elk bedrag kan). De radar verdeelt het volgens je plan."),
    h("div", { class: "inv-row" }, input, h("button", { class: "btn", onclick: go }, "Verdeel")),
    out);
}

function bookBlock(book) {
  const t = h("input", { placeholder: "ticker, bv. VWCE.DE of RHM.DE", class: "inv-input" });
  const n = h("input", { placeholder: "naam (mag leeg)", class: "inv-input" });
  const v = h("input", { type: "number", min: "0", placeholder: "waarde in €", class: "inv-input" });
  const c = h("input", { type: "checkbox" });
  const add = async () => {
    await api("/api/invest/holdings", { method: "POST", body: JSON.stringify({ ticker: t.value, name: n.value, valueEur: Number(v.value), core: c.checked }) });
    await renderInvest(true);
  };
  const del = async (ticker) => {
    await api("/api/invest/holdings", { method: "DELETE", body: JSON.stringify({ ticker }) });
    await renderInvest(true);
  };
  const total = book.holdings.reduce((a, x) => a + x.valueEur, 0);
  const sat = book.holdings.filter((x) => !x.core).reduce((a, x) => a + x.valueEur, 0);
  return h("div", { class: "panel" },
    h("h2", {}, "Je plan en wat je hebt"),
    h("p", {}, `Plan: ${Math.round(book.plan.corePct * 100)}% in de basis (${book.plan.coreFund}), hoogstens ${Math.round(book.plan.satelliteMaxPct * 100)}% in losse bedrijven, hoogstens ${Math.round(book.plan.perStockMaxPct * 100)}% per bedrijf.`),
    book.holdings.length
      ? table(["Positie", "Waarde", "Deel", ""], book.holdings.map((x) => h("tr", {}, h("td", {}, `${x.name ?? x.ticker} (${x.ticker})${x.core ? " · basis" : ""}`), h("td", {}, eur(x.valueEur)),
          h("td", {}, total ? `${Math.round((x.valueEur / total) * 100)}%` : "–"), h("td", {}, h("button", { class: "btn btn-sm", onclick: () => del(x.ticker) }, "Weg")))))
      : empty("Nog niets ingevuld. Vul na een aankoop hier in wat je kocht: dan houdt de radar je verdeling bij en waarschuwt hij als er iets verandert."),
    total ? splitBar([{ name: "basis", eur: total - sat }, ...book.holdings.filter((x) => !x.core).map((x) => ({ name: x.name ?? x.ticker, eur: x.valueEur }))]) : null,
    total ? h("p", { class: sat / total > book.plan.satelliteMaxPct ? "inv-risk" : "muted" }, `Losse bedrijven: ${Math.round((sat / total) * 100)}% van ${eur(total)}.`) : null,
    h("div", { class: "inv-row" }, t, n, v, h("label", { class: "muted" }, c, " basis-ETF"), h("button", { class: "btn btn-sm", onclick: add }, "Toevoegen of bijwerken")));
}

// The daily crypto research (10 Dec): why coins move, written each morning from the numbers and the news.
function cryptoNotesBlock() {
  const box = h("div", { class: "panel" }, h("h2", {}, "Crypto: het verhaal van vandaag"), h("p", { class: "muted" }, "Laden…"));
  api("/api/invest/crypto/notes").then((notes) => {
    if (!notes.length) return fill(box, h("h2", {}, "Crypto: het verhaal van vandaag"), empty("Het eerste rapport komt morgenochtend om 08:41."));
    const [today, ...older] = notes;
    fill(box,
      h("h2", {}, `Crypto: het verhaal van ${today.day}`),
      h("p", { class: "muted" }, "Elke ochtend: welke munten het goed doen (2 weken en 24 uur), waarom volgens het nieuws, en wat dat betekent. Geen garantie; crypto kan snel keren."),
      h("pre", { class: "game-submit" }, today.text),
      older.length ? h("details", {}, h("summary", {}, `Vorige rapporten (${older.length})`), ...older.map((n) => h("details", {}, h("summary", {}, n.day), h("pre", { class: "game-submit" }, n.text)))) : null);
  }).catch((e) => fill(box, h("h2", {}, "Crypto: het verhaal van vandaag"), empty(`Laden mislukt: ${e.message}`)));
  return box;
}

// Jarne's crypto on Coinbase (9 Dec): read with a View-only key; the Brain never trades.
function cryptoBlock() {
  const box = h("div", { class: "panel" }, h("h2", {}, "Je crypto op Coinbase"), h("p", { class: "muted" }, "Laden…"));
  const eur = (n) => `€${n.toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  api("/api/invest/coinbase").then((c) => {
    if (!c.linked) return fill(box, h("h2", {}, "Je crypto op Coinbase"), empty("Nog niet gekoppeld: zet COINBASE_API_KEY_NAME en COINBASE_API_PRIVATE_KEY in Railway (sleutel met alleen View)."));
    if (c.error) return fill(box, h("h2", {}, "Je crypto op Coinbase"), empty(`Ophalen lukte niet: ${c.error}`));
    fill(box,
      h("h2", {}, `Je crypto op Coinbase: ${eur(c.totalEur)}`),
      h("p", { class: "muted" }, "Alleen gelezen (sleutel met enkel View). Kopen of verkopen doe je zelf in de Coinbase-app."),
      c.holdings.length
        ? table(["Munt", "Aantal", "Waarde", "Aandeel", "Winst/verlies"], c.holdings.map((x) => h("tr", {}, [
            x.asset,
            String(x.amount),
            eur(x.valueEur),
            `${Math.round(x.share * 100)}%`,
            x.costEur != null ? `${x.valueEur - x.costEur >= 0 ? "+" : ""}${eur(x.valueEur - x.costEur)}` : "–",
          ].map((v) => h("td", {}, v)))))
        : empty("Geen munten gevonden."));
  }).catch((e) => fill(box, h("h2", {}, "Je crypto op Coinbase"), empty(`Ophalen lukte niet: ${e.message}`)));
  return box;
}

// Crypto, every day (Jarne, 9 Dec): the coins by score, the watchlist (days in a row in the top 5 and the move since),
// and the weekly backtest of simple rules against just holding bitcoin. Numbers only; nothing is bought.
const tr = (cells) => h("tr", {}, cells.map((c) => h("td", {}, c)));
const pc = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toLocaleString("nl-BE", { maximumFractionDigits: Math.abs(x) >= 0.1 ? 0 : 1 })}%`);
const px = (n) => `€${n.toLocaleString("nl-BE", n >= 100 ? { maximumFractionDigits: 0 } : n >= 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 3 })}`;

function backtestTable(rows) {
  return table(["Regel", "Per jaar", "Ergste daling", "Trades", "Maanden beter dan BTC", "€1 werd"], rows.map((m) => tr([
    m.name,
    m.cagr == null ? "–" : pc(m.cagr),
    pc(m.maxDrawdown),
    String(m.trades),
    m.monthsBeatBtc == null ? "–" : `${Math.round(m.monthsBeatBtc * 100)}%`,
    `€${m.endValue.toLocaleString("nl-BE", { maximumFractionDigits: 2 })}`,
  ])));
}

function cryptoMarketBlock() {
  const title = "Crypto: elke dag vergeleken";
  const box = h("div", { class: "panel" }, h("h2", {}, title), h("p", { class: "muted" }, "Laden…"));
  const run = async (btn) => {
    btn.disabled = true;
    try { const r = await api("/api/invest/crypto/run", { method: "POST" }); btn.replaceWith(h("p", { class: "muted" }, r.message)); }
    catch (e) { btn.disabled = false; btn.replaceWith(h("p", { class: "inv-risk" }, `Lukte niet: ${e.message}`)); }
  };
  const runBtn = () => { const b = h("button", { class: "btn btn-sm" }, "Nu bijwerken"); b.addEventListener("click", () => run(b)); return b; };
  api("/api/invest/crypto").then((c) => {
    if (!c.latest) return fill(box, h("h2", {}, title), empty("Nog geen cijfers. Om 08:13, 13:18 en 19:18 komen ze vanzelf; de eerste keer haalt de Brain 4 jaar dagkoersen op."), runBtn());
    const s = c.latest;
    const top = s.coins.slice(0, 15);
    fill(box,
      h("h2", {}, title),
      h("p", { class: "muted" }, `Slotkoersen van ${s.candleDay}, ${freshLine(s.at, c.freshness?.crypto, new Date(), 13 * 60).text} (08:13, 13:18 en 19:18, en als je kijkt na een uur) · ${s.coins.length} munten (grootste in euro op Coinbase, plus wat je hebt). ` +
        "Score 0-100 = trend 40 (boven 200- en 50-daags gemiddelde) + momentum 30 (90 dagen, sterker dan BTC over 30 dagen) + rust 30 (dicht bij jaartop, weinig schommeling). Een hoge score zegt hoe sterk en rustig een munt de laatste tijd was, niet dat hij stijgt. Er wordt niets automatisch gekocht."),
      table(["#", "Munt", "Score", "Koers", "1d", "7d", "30d", "90d", "t.o.v. BTC 30d", "Onder jaartop", "Schommeling/jaar", "200d-trend"], top.map((x, i) => tr([
        String(i + 1), x.base, x.score == null ? "–" : String(x.score), px(x.close), pc(x.r1), pc(x.r7), pc(x.r30), pc(x.r90),
        x.product === "BTC-EUR" ? "–" : pc(x.rsBtc30), x.fromHigh1y == null ? "–" : pc(x.fromHigh1y), x.vol30 == null ? "–" : `${Math.round(x.vol30 * 100)}%`,
        x.aboveMa200 == null ? "te kort" : x.aboveMa200 ? "boven" : "onder",
      ]))),
      h("h3", {}, "Volglijst: hoe lang in de top 5, en wat deed hij sindsdien"),
      c.watchlist.length
        ? table(["Munt", "Dagen op rij in top 5", "Sinds", "Koers toen", "Nu", "Verschil"], c.watchlist.map((w) => tr([w.base, String(w.days), w.sinceDay, px(w.closeAtEntry), px(w.close), pc(w.changeSince)])))
        : empty("Nog niets: de volglijst groeit met elke dag."),
      h("p", { class: "muted" }, `${c.history.length} dag(en) bewaard. Na een paar weken zie je hier welke munten sterk blijven en wat dat opleverde.`),
      h("h3", {}, "Welke signalen klopten: de top 5 een week later, tegen gewoon BTC houden"),
      c.signalCheck && c.signalCheck.total
        ? h("div", {},
            h("p", {}, `${c.signalCheck.hits} van de ${c.signalCheck.total} keer deed de top 5 het beter dan bitcoin; gemiddeld ${pc(c.signalCheck.avgEdge)} t.o.v. BTC per week.`),
            table(["Rapport", "Top 5", "Top 5 na een week", "BTC na een week", "Beter dan BTC?"], c.signalCheck.checks.slice(-10).reverse().map((x) => tr([
              x.day, x.top5.map((p) => p.split("-")[0]).join(", "), pc(x.top5Ret), pc(x.btcRet), x.beat ? "ja" : "nee",
            ]))))
        : empty(`Nog geen uitslag: de eerste komt op ${c.signalCheck?.firstResultDay ?? "een week na het eerste rapport"}.`),
      h("h3", {}, "Backtest: eenvoudige regels tegen gewoon BTC houden"),
      c.backtest
        ? h("div", {},
            h("p", { class: "muted" }, `${c.backtest.full[0].startDay} tot ${c.backtest.full[0].endDay}, ${c.backtest.coins.length} munten, getest ${ago(c.backtest.at)}.`),
            backtestTable(c.backtest.full),
            h("h3", {}, "Laatste 12 maanden apart"),
            backtestTable(c.backtest.last12m),
            ...c.backtest.notes.map((n) => h("p", { class: "muted" }, n)))
        : empty("Nog geen backtest (elke zondag om 08:37, of na \"Nu bijwerken\")."),
      runBtn());
  }).catch((e) => fill(box, h("h2", {}, title), empty(`Ophalen lukte niet: ${e.message}`)));
  return box;
}

export async function renderInvest(force = false) {
  if (!$("invest-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const { radar, book } = await api("/api/invest");
    const picks = radar
      ? [
          h("div", { class: "panel" },
            h("h2", {}, "Op de radar (elke werkdag bijgewerkt)"),
            h("p", { class: "muted" }, `Bijgewerkt ${ago(radar.at)}: ${radar.scanned.us} groeiende Amerikaanse bedrijven bekeken (${radar.scanned.usPriced} met koers) en ${radar.scanned.eu} grote Europese. ` +
              "De score telt groei (30), groei die versnelt (15), winst (15), een redelijke prijs voor die groei (15), een trend die begint (15) en bestuurders die zelf kopen (10). Een hoge score is geen zekerheid; lees altijd de risico's."),
            h("h3", {}, "Verenigde Staten"),
            radar.us.length ? h("div", { class: "inv-list" }, radar.us.map(pickRow)) : empty("Geen."),
            h("h3", {}, "Europa"),
            radar.eu.length ? h("div", { class: "inv-list" }, radar.eu.map(pickRow)) : empty("Geen."),
            radar.errors.length ? h("details", {}, h("summary", { class: "muted" }, `${radar.errors.length} probleem(en) bij het ophalen`), h("p", { class: "muted" }, radar.errors.join(" · "))) : null),
        ]
      : [h("div", { class: "panel" }, empty("De eerste scan komt eraan (elke werkdag om 18:07, of nu via Agents → Beleggingsradar → radar_scan)."))];
    // The calm robo-investor first (Jarne, 22 Dec); the parked copytrader's paper blocks stay below as history.
    fill("invest-body", roboSection(), paperSection(), swingSection(), learnerSimSection(), learnerSection({ invest: true }), cryptoNotesBlock(), cryptoBlock(), cryptoMarketBlock(), ...picks, depositBlock(), bookBlock(book));
  } catch (e) {
    fill("invest-body", empty(`Kon de radar niet laden: ${e.message}`));
  }
}
