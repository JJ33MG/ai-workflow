// The Datawinkel page (Jarne, 15 Dec): every Apify Actor with its status, price, Store text (README), the zip to put
// on Apify and Jarne's steps. Status comes from the Apify API once the Brain has a token, else from actors.json.
import { api, empty, fill, h } from "./core.js";

const STATUS = {
  building: ["🛠️ In de maak", "Nog niet klaar."],
  waiting: ["⏳ Klaar: wacht op jou om te publiceren", "Gebouwd en getest; volg de stappen hieronder."],
  live: ["🟢 Live in de Apify Store", ""],
  paused: ["⏸️ Gepauzeerd", ""],
};

// Light formatting, like the Werklijst page: headings, lists and text, all as text nodes.
function text(md) {
  return md.split("\n").map((line) => {
    if (/^#{1,4} /.test(line)) return h("h3", { class: "flush" }, line.replace(/^#+ /, ""));
    if (!line.trim()) return h("div", { class: "doc-gap" });
    return h("p", { class: "flush doc-line" }, line);
  });
}

function card(a) {
  const [st, note] = STATUS[a.status] ?? [a.status, ""];
  const price = a.priceUsdPer1000 != null ? `$${a.priceUsdPer1000.toFixed(2)} per 1.000 ${a.unit === "sight" ? "bezienswaardigheden" : a.unit === "place" ? "plekken" : "resultaten"}` : "prijs nog te kiezen";
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, a.title),
    h("p", { class: "muted flush" }, `${a.slug} · ${price}${a.added ? ` · gebouwd ${a.added}` : ""} · ${a.tests} testen`),
    h("p", {}, h("strong", {}, st), note ? ` ${note}` : "", a.statusSource === "apify" ? " (live gegevens van Apify)" : ""),
    a.live ? h("p", { class: "flush" }, `Gebruikers (30 dagen): ${a.live.users30d ?? "?"} · runs totaal: ${a.live.totalRuns ?? "?"}`) : null,
    h("p", { class: "flush" }, a.description),
    a.note ? h("p", { class: "muted flush" }, a.note) : null,
    h("div", { class: "actions" },
      a.live?.storeUrl ? h("a", { class: "btn btn-primary", href: a.live.storeUrl, target: "_blank", rel: "noopener" }, "▶ Open in de Store") : null,
      a.zip ? h("a", { class: "btn", href: a.zip, download: "" }, "⬇ Zip (code)") : null,
      a.logo ? h("a", { class: "btn", href: a.logo, download: "" }, "⬇ Logo voor de Store") : null,
      a.status !== "live" ? h("a", { class: "btn", href: "https://console.apify.com/actors", target: "_blank", rel: "noopener" }, "📤 Apify Console") : null),
    a.readme ? h("details", {}, h("summary", {}, "Store-tekst (README)"), h("div", { class: "doc-text" }, text(a.readme))) : null);
}

export async function renderApify() {
  const root = document.getElementById("apify-body");
  if (!root) return;
  try {
    const v = await api("/api/apify-store");
    const apiLine = !v.api.configured
      ? "De Brain heeft nog geen Apify-sleutel (Railway-variabele APIFY_TOKEN, stap 6 hieronder): de status komt uit actors.json."
      : v.api.error
        ? `Apify-sleutel staat ingesteld, maar Apify gaf een fout: ${v.api.error}`
        : `Verbonden met Apify als ${v.api.username}.`;
    fill(root,
      h("div", { class: "panel" }, h("p", { class: "flush" }, apiLine)),
      ...(v.actors.length ? v.actors.map(card) : [empty("Nog geen Actors.")]),
      v.steps ? h("div", { class: "panel" }, h("details", { open: v.actors.some((a) => a.status === "waiting") }, h("summary", {}, "Jouw stappen (account, uitbetaling, sleutel, publiceren)"), h("div", { class: "doc-text" }, text(v.steps)))) : null,
      v.research ? h("div", { class: "panel" }, h("details", {}, h("summary", {}, "Onderzoek: waarom deze niches"), h("div", { class: "doc-text" }, text(v.research)))) : null);
  } catch (err) {
    fill(root, empty(`Datawinkel laden mislukt: ${err.message}`));
  }
}
