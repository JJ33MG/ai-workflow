// The investment radar (Jarne, 1 Dec): this week's companies with their reasons and risks, his plan and holdings,
// and how to split a deposit. Nothing here buys anything; it is not advice.
import { $, ago, api, empty, fill, h, table } from "./core.js";
import { priceChart, revenueChart, splitBar } from "./investCharts.js";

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
        ? table(["Munt", "Aantal", "Waarde", "Aandeel", "Winst/verlies"], c.holdings.map((x) => [
            x.asset,
            String(x.amount),
            eur(x.valueEur),
            `${Math.round(x.share * 100)}%`,
            x.costEur != null ? `${x.valueEur - x.costEur >= 0 ? "+" : ""}${eur(x.valueEur - x.costEur)}` : "–",
          ]))
        : empty("Geen munten gevonden."));
  }).catch((e) => fill(box, h("h2", {}, "Je crypto op Coinbase"), empty(`Ophalen lukte niet: ${e.message}`)));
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
            h("h2", {}, "Op de radar deze week"),
            h("p", { class: "muted" }, `Bijgewerkt ${ago(radar.at)}: ${radar.scanned.us} groeiende Amerikaanse bedrijven bekeken (${radar.scanned.usPriced} met koers) en ${radar.scanned.eu} grote Europese. ` +
              "De score telt groei (30), groei die versnelt (15), winst (15), een redelijke prijs voor die groei (15), een trend die begint (15) en bestuurders die zelf kopen (10). Een hoge score is geen zekerheid; lees altijd de risico's."),
            h("h3", {}, "Verenigde Staten"),
            radar.us.length ? h("div", { class: "inv-list" }, radar.us.map(pickRow)) : empty("Geen."),
            h("h3", {}, "Europa"),
            radar.eu.length ? h("div", { class: "inv-list" }, radar.eu.map(pickRow)) : empty("Geen."),
            radar.errors.length ? h("details", {}, h("summary", { class: "muted" }, `${radar.errors.length} probleem(en) bij het ophalen`), h("p", { class: "muted" }, radar.errors.join(" · "))) : null),
        ]
      : [h("div", { class: "panel" }, empty("De eerste scan komt eraan (elke zondag om 18:07, of nu via Agents → Beleggingsradar → radar_scan)."))];
    fill("invest-body", cryptoBlock(), ...picks, depositBlock(), bookBlock(book));
  } catch (e) {
    fill("invest-body", empty(`Kon de radar niet laden: ${e.message}`));
  }
}
