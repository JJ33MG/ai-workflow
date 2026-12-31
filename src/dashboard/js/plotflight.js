// PlotFlight (Jarne, 24 Dec): the site, the orders and their state, the payment links. "Dashboard first": everything
// for this business is visible and usable here. Server text only through h() (text nodes).
import { act, api, fill, h, stamp, toast } from "./core.js";
import { openDoc } from "./docs.js";
import { houseBlock } from "./plotflightHouse.js";
import { mailsBlock } from "./plotflightMails.js";
import { sourceText, visitLine, visitRows } from "./plotflightSource.js";

const STATE = { new: "Nieuw: perceel nakijken", checked: "Betaallink gemaild", paid: "Betaald: maken (24 u)", delivered: "Geleverd", refused: "Niet te maken", test: "Eigen test (telt niet mee)" };
const PACKAGES = { home: "Woning $49", home_inside: "Woningfilm buiten en binnen", land: "Perceel $99", bundle10: "10 video's $390", bundle25: "25 video's $790", plan5: "Makelaarsplan $149/maand", preview: "Gratis voorproefje", custom: "Op maat" };
// The Stripe links Jarne makes once: one per package, and one per single package with the listing kit (+$29).
const LINKS = { home: "Woning $49", home_kit: "Woning + listing kit $78", land: "Perceel $99", land_kit: "Perceel + listing kit $128", bundle10: "10 video's $390", bundle25: "25 video's $790", plan5: "Makelaarsplan $149 per maand (abonnement)", home_inside: "Woningfilm" };

/** Paste field for one payment link; the server only takes addresses of buy.stripe.com. */
function linkField(key) {
  const input = h("input", { type: "url", placeholder: "https://buy.stripe.com/…", "aria-label": `Betaallink voor ${LINKS[key]}` });
  return h("div", { class: "actions" }, input, h("button", { class: "btn btn-sm", onclick: (e) => {
    const url = input.value.trim();
    if (!/^https:\/\/buy\.stripe\.com\//.test(url)) { toast("Dat is geen betaallink: hij begint met https://buy.stripe.com/"); return; }
    void act(e.currentTarget, "/api/plotflight/settings", { payLinks: { [key]: url } });
  } }, "Bewaren"));
}

export async function renderPlotflight() {
  const root = document.getElementById("plotflight-body");
  if (!root) return;
  try {
    // The mails may fail on their own: the orders are always shown.
    const [o, s, mails, visits] = await Promise.all([api("/api/plotflight/orders"), api("/api/plotflight/settings"),
      api("/api/plotflight/outreach").then(mailsBlock, (err) => h("div", { class: "panel" }, h("h2", {}, "Mails"), h("p", { class: "flush" }, `Laden mislukte: ${err.message}`))),
      api("/api/plotflight/visits").catch(() => null)]);
    const orders = o.orders ?? [];
    const links = s.payLinks ?? {};
    // The house film's price and whether it is on the site come from the server (src/data/plotflightHouse.json).
    if (s.house) LINKS.home_inside = `Woningfilm buiten en binnen $${s.house.price}${s.house.live ? "" : " (nog niet te koop op de site)"}`;
    const missing = Object.keys(LINKS).filter((k) => !links[k]);
    fill(root,
      h("div", { class: "panel" },
        h("h2", {}, "De site"),
        h("p", { class: "flush" }, "Voorbeeld op de Brain: ", h("a", { href: "/plotflight/", target: "_blank", rel: "noopener" }, "/plotflight/"),
          " · straks op ", h("a", { href: "https://plotflight.com", target: "_blank", rel: "noopener" }, "plotflight.com"), " (zodra het domein naar de Brain wijst).")),
      h("div", { class: "panel" },
        h("h2", {}, "Advertenties en Fiverr"),
        h("p", { class: "flush" }, "Google-advertenties: €8 per dag, hooguit €168. Gestart op 28 dec, uiterlijk tot en met 17 januari. Aanvragen via een advertentie zie je hieronder in de kolom Bron."),
        ...(visits ? [
          h("p", { class: "flush" }, visitLine(visits, "ads")), h("p", { class: "flush muted" }, visitLine(visits, "other")),
          ...(visits.byLink ?? []).map((l) => h("p", { class: "flush muted" }, `Via ${l.link}: ${l.steps.visit} keer geopend, ${l.steps.order_open} naar het bestelformulier`)),
          h("p", { class: "flush muted" }, `${visits.since ? `Geteld sinds ${stamp(visits.since)}, zonder cookies. ` : ""}Zelf de site openen telt ook mee.`),
          ...(visits.byKeyword.length ? [h("table", { class: "table" },
            h("thead", {}, h("tr", {}, ...["Zoekwoord", "Geopend", "10 seconden", "Film", "Formulier", "Begon"].map((t) => h("th", {}, t)))),
            h("tbody", {}, ...visitRows(visits).map((r) => h("tr", {}, ...r.map((c) => h("td", {}, String(c)))))))] : []),
        ] : [h("p", { class: "flush muted" }, "Bezoekcijfers laden mislukte.")]),
        h("p", { class: "flush" }, "Fiverr: ", h("a", { href: "https://www.fiverr.com/plotflight/create-a-3d-flyover-video-of-your-land-parcel-from-map-data", target: "_blank", rel: "noopener" }, "bekijk de gig"), " ($120, $155 of $485 voor tien percelen). Bestellingen daar ziet de Brain niet: Fiverr mailt en meldt ze aan jou."),
        h("div", { class: "actions" },
          h("button", { class: "btn btn-sm", onclick: () => openDoc("plotflight-ads") }, "Lees de advertentieteksten"),
          h("button", { class: "btn btn-sm", onclick: () => openDoc("plotflight-fiverr") }, "Lees de tekst voor Fiverr"))),
      h("div", { class: "panel" },
        h("h2", {}, "Betaallinks (Stripe)"),
        h("p", { class: "flush muted" }, missing.length ? `Nog geen link voor: ${missing.map((k) => LINKS[k]).join(", ")}. Zonder link kan de "we kunnen het maken"-mail niet weg.` : "Alle pakketten hebben een betaallink."),
        h("ul", {}, ...Object.entries(LINKS).map(([k, label]) => h("li", {}, `${label}: `, links[k] ? h("a", { href: links[k], target: "_blank", rel: "noopener" }, links[k]) : "ontbreekt", links[k] ? null : linkField(k))))),
      h("div", { class: "panel" },
        h("h2", {}, `Bestellingen (${orders.length})`),
        orders.length
          ? h("table", { class: "table" },
            h("thead", {}, h("tr", {}, ...["Wanneer", "Klant", "Pakket", "Plaats", "Bron", "Staat"].map((t) => h("th", {}, t)))),
            h("tbody", {}, ...orders.map((x) => h("tr", {},
              h("td", {}, stamp(x.at)), h("td", {}, [x.name, x.email].filter(Boolean).join(" · ")), h("td", {}, `${PACKAGES[x.package] ?? x.package}${x.kit ? " + kit" : ""}${x.lang === "nl" ? " · Nederlandse site" : ""}`),
              h("td", {}, `${x.address}${x.county ? `, ${x.county}` : ""} (${x.country})`), h("td", {}, sourceText(x.source)), h("td", {}, STATE[x.status] ?? x.status)))))
          : h("p", { class: "flush muted" }, "Nog geen bestellingen. Elke nieuwe bestelling komt hier en als één kort bericht naar jou; Claude kijkt het perceel na en mailt de klant.")),
      ...[houseBlock(orders)].filter(Boolean),
      mails);
  } catch (err) {
    fill(root, h("div", { class: "panel" }, h("p", { class: "flush" }, `PlotFlight laden mislukte: ${err.message}`)));
  }
}
