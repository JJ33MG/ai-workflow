// Klanten (Jarne, 29 Dec): who bought or asked something, with a check per step, on top of Vandaag. Data: GET /api/customers.
import { api, h, money, stamp } from "./core.js";
import { freshLine } from "./freshness.js";
import { openBusiness } from "./businesses.js";

let data = null, at = 0, loading = null;
export function loadCustomers(done, force = false) {
  if (loading || (!force && Date.now() - at < 60_000)) return loading;
  loading = api("/api/customers").then((r) => { data = r; }).catch((err) => { data = { ...(data ?? { customers: [] }), error: err.message }; })
    .finally(() => { at = Date.now(); loading = null; done(); });
  return loading;
}
const MARK = { goed: "✓", fout: "✗", wacht: "…" }, WORD = { goed: "alles in orde", fout: "er gaat iets mis", wacht: "loopt nog" };

function row(c) {
  return h("li", { class: `customer is-${c.state}` },
    h("details", { open: c.state === "fout" ? "" : null },
      h("summary", {}, h("strong", {}, `${c.business}: ${c.what}`), c.amountCents != null ? ` · ${money(c.amountCents, c.currency)}` : "", ` · ${stamp(c.at)} · `, h("span", { class: `customer-state is-${c.state}` }, WORD[c.state])),
      h("ul", { class: "customer-steps" }, c.steps.map((s) => h("li", { class: `is-${s.state}` }, `${MARK[s.state]} ${s.label}${s.note ? ` (${s.note})` : ""}`))),
      c.businessId ? h("button", { type: "button", class: "link-btn", onclick: () => openBusiness(c.businessId) }, `Naar ${c.business}`) : null));
}

export function customersBlock(d = data) {
  if (!d) return null;
  const paid = d.customers.filter((c) => c.paid).length;
  return h("section", { class: "today-block today-customers", "aria-labelledby": "today-customers-h" },
    h("h2", { id: "today-customers-h" }, "Klanten"),
    d.customers.length
      ? [h("p", { class: "flush" }, `${paid} betaald, ${d.customers.length - paid} aanvragen of nog niet betaald.`), h("ul", { class: "customer-list" }, d.customers.map(row))]
      : h("p", { class: "today-empty" }, "Nog geen klanten. Zodra iemand koopt of bestelt bij RoamGem, Crash Explainer of PlotFlight, staat die hier met elke stap, en krijg je meteen een Telegram-bericht."),
    h("p", { class: "muted today-note" }, d.error ? `Betalingen konden nu niet gelezen worden (${d.error})${d.readAt ? `; laatste keer gelukt: ${stamp(d.readAt)}` : ""}.` : `Betalingen uit Stripe: ${freshLine(d.readAt, null, new Date(), 30).text}`));
}
