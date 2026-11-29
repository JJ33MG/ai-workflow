// Copy-trade paper test: each strategy, the what-if over the whole feed, the latest paper trades, and every
// evening report to download. No real money is involved.
import { $, ago, api, empty, eur, fill, h, table } from "./core.js";

const signedEur = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${eur(Math.abs(x) * 100)}`);
const pctTxt = (x) => (x == null ? "–" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`);

/** The numbers block, shared by this tab and the business page. */
export function copyTradeBody(r) {
  const w = r.whatIfAll;
  return [
    h("h2", {}, `Copy-trade op papier · dag ${r.day} van ${r.days}`),
    h("p", { class: "muted" }, `Gestart op ${r.startedOn}. ${r.feed.total} trades uit de FOMO-feed ontvangen (${r.feed.last24h} in 24 uur). Elke papieren trade is €10, met 3% kosten bij kopen en bij verkopen. Er gaat geen echt geld in.`),
    h("h3", {}, "Strategieën"),
    table(
      ["Strategie", "Trades", "Open", "Resultaat", "Rendement", "Winnend", "Beste", "Slechtste", "Klaar voor live?"],
      r.strategies.map((s) =>
        h("tr", {}, h("td", {}, s.label), h("td", {}, String(s.trades)), h("td", {}, String(s.open)), h("td", {}, signedEur(s.totalEur)), h("td", {}, pctTxt(s.pct)),
          h("td", {}, s.winRate == null ? "–" : `${Math.round(s.winRate * 100)}%`), h("td", {}, s.best ? `${s.best.token} ${signedEur(s.best.eur)}` : "–"),
          h("td", {}, s.worst ? `${s.worst.token} ${signedEur(s.worst.eur)}` : "–"),
          h("td", { title: s.decision.reasons.join("; ") }, s.decision.pass ? "ja ✓" : `nee: ${s.decision.reasons[0] ?? ""}`)),
      ),
    ),
    h("p", { class: "muted" }, `Ter vergelijking: SOL vasthouden sinds de start ${pctTxt(r.solPct)}. Live gaan mag pas bij minstens 100 gesloten trades, winst ook met 5% kosten, en beter dan SOL (afgesproken op 29 nov).`),
    h("h3", {}, "Wat als we álle trades hadden gekopieerd?"),
    h("p", {}, `${w.trades} trades van €10 (samen €${w.stakedEur}): ${w.closed} verkocht, ${w.open} nog open. Resultaat: ${signedEur(w.totalEur)} ` +
      `(${signedEur(w.realizedEur)} gerealiseerd, ${signedEur(w.unrealizedEur)} op papier voor de open trades).` +
      (w.winRate == null ? "" : ` ${Math.round(w.winRate * 100)}% van de verkochte trades was winst.`) + (w.unpriced ? ` ${w.unpriced} open trades konden niet geprijsd worden.` : "")),
    w.best.length ? h("p", { class: "muted" }, `Beste: ${w.best.map((x) => `${x.token} van ${x.handle} ${signedEur(x.eur)}`).join(" · ")}. Slechtste: ${w.worst.map((x) => `${x.token} van ${x.handle} ${signedEur(x.eur)}`).join(" · ")}.`) : null,
    h("h3", {}, "Live met echt geld"),
    h("p", {}, r.live.address
      ? `${r.live.on ? "🟢 Live staat AAN" : "⚪ Live staat uit"}. Wallet: ${r.live.address}${r.live.walletEur != null ? ` (ongeveer ${eur(Math.round(r.live.walletEur * 100))})` : ""}. Volgt alleen de slimme formule op Solana, €2 per trade, noodknop /stoptrading.`
      : "Nog geen wallet gekoppeld."),
    r.live.trades.length
      ? table(["Wanneer", "Coin", "Trader", "Status", "Resultaat", "Transactie"], r.live.trades.map((t) =>
          h("tr", {}, h("td", {}, ago(t.openedAt)), h("td", {}, t.token), h("td", {}, t.handle), h("td", {}, t.status === "failed" ? `mislukt: ${t.note ?? ""}` : t.status),
            h("td", {}, signedEur(t.eur)), h("td", {}, t.txIn ? h("a", { href: `https://solscan.io/tx/${t.txOut || t.txIn}`, target: "_blank", rel: "noopener noreferrer" }, "bekijk") : "–"))))
      : null,
    h("h3", {}, "Laatste papieren trades"),
    r.recent.length
      ? table(
          ["Wanneer", "Trader", "Coin", "Strategie", "Status", "Resultaat"],
          r.recent.map((p) =>
            h("tr", {}, h("td", {}, ago(p.openedAt)), h("td", {}, p.handle), h("td", {}, `${p.token} (${p.chain})`), h("td", {}, p.strategy),
              h("td", {}, p.closedAt ? `verkocht (${p.exitReason})` : "open"), h("td", {}, signedEur(p.eur))),
          ),
        )
      : empty("Nog geen papieren trades: de gevolgde traders hebben nog niets gekocht."),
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
