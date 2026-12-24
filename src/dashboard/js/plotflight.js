// PlotFlight (Jarne, 24 Dec): the site, the orders and their state, the payment links. "Dashboard first": everything
// for this business is visible and usable here. Server text only through h() (text nodes).
import { api, fill, h, stamp } from "./core.js";

const STATE = { new: "Nieuw: perceel nakijken", checked: "Betaallink gemaild", paid: "Betaald: maken (24 u)", delivered: "Geleverd", refused: "Niet te maken" };
const PACKAGES = { home: "Woning $49", land: "Perceel $99", bundle10: "10 video's $390", bundle25: "25 video's $790", custom: "Op maat" };

export async function renderPlotflight() {
  const root = document.getElementById("plotflight-body");
  if (!root) return;
  try {
    const [o, s] = await Promise.all([api("/api/plotflight/orders"), api("/api/plotflight/settings")]);
    const orders = o.orders ?? [];
    const links = s.payLinks ?? {};
    const missing = Object.keys(PACKAGES).filter((k) => k !== "custom" && !links[k]);
    fill(root,
      h("div", { class: "panel" },
        h("h2", {}, "De site"),
        h("p", { class: "flush" }, "Voorbeeld op de Brain: ", h("a", { href: "/plotflight/", target: "_blank", rel: "noopener" }, "/plotflight/"),
          " · straks op ", h("a", { href: "https://plotflight.com", target: "_blank", rel: "noopener" }, "plotflight.com"), " (zodra het domein naar de Brain wijst).")),
      h("div", { class: "panel" },
        h("h2", {}, "Betaallinks (Stripe)"),
        h("p", { class: "flush muted" }, missing.length ? `Nog geen link voor: ${missing.map((k) => PACKAGES[k]).join(", ")}. Zonder link kan de "we kunnen het maken"-mail niet weg.` : "Alle pakketten hebben een betaallink."),
        h("ul", {}, ...Object.entries(PACKAGES).filter(([k]) => k !== "custom").map(([k, label]) => h("li", {}, `${label}: `, links[k] ? h("a", { href: links[k], target: "_blank", rel: "noopener" }, links[k]) : "ontbreekt")))),
      h("div", { class: "panel" },
        h("h2", {}, `Bestellingen (${orders.length})`),
        orders.length
          ? h("table", { class: "table" },
            h("thead", {}, h("tr", {}, ...["Wanneer", "Klant", "Pakket", "Plaats", "Staat"].map((t) => h("th", {}, t)))),
            h("tbody", {}, ...orders.map((x) => h("tr", {},
              h("td", {}, stamp(x.at)), h("td", {}, `${x.name} · ${x.email}`), h("td", {}, PACKAGES[x.package] ?? x.package),
              h("td", {}, `${x.address}${x.county ? `, ${x.county}` : ""} (${x.country})`), h("td", {}, STATE[x.status] ?? x.status)))))
          : h("p", { class: "flush muted" }, "Nog geen bestellingen. Elke nieuwe bestelling komt hier en als één kort bericht naar jou; Claude kijkt het perceel na en mailt de klant.")));
  } catch (err) {
    fill(root, h("div", { class: "panel" }, h("p", { class: "flush" }, `PlotFlight laden mislukte: ${err.message}`)));
  }
}
