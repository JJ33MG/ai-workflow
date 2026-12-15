// The Crash Explainer page (Jarne, 15 Dec): demos, the offer page, leads, the e-mails to review, orders and Jarne's to-do.
// Phase 1 sends nothing; the page says why sending is off.
import { act, api, empty, fill, h, kpi, stamp } from "./core.js";

const ORDER = { new: "🆕 Nieuw", accepted: "✅ Aanvaard", delivered: "📦 Geleverd", cancelled: "✖ Geannuleerd" };
const DRAFT = { draft: "Concept", in_review: "⏳ Wacht op jou", approved: "✅ Goedgekeurd (niet verstuurd)", rejected: "❌ Afgewezen" };

function settingsForm(s) {
  const input = (name, label, value, hint) =>
    h("label", { class: "field" }, h("span", {}, label), h("input", { type: "text", name, value: value ?? "" }), hint ? h("small", { class: "muted" }, hint) : null);
  const form = h("form", { class: "stack" },
    input("postalAddress", "Postadres in elke mail (CAN-SPAM)", (s.postalAddress), "Straat, postbus of een geregistreerde private mailbox (bv. iPostal1 / Anytime Mailbox)."),
    input("fromEmail", "Verzendadres (apart domein)", s.fromEmail, "Pas invullen als het domein klaar en opgewarmd is."),
    input("paymentLink", "Stripe-betaallink ($390)", s.paymentLink, "https://buy.stripe.com/..."),
    h("div", { class: "actions" }, h("button", { class: "btn btn-primary", type: "submit" }, "Bewaren")));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form).entries());
    act(form.querySelector("button"), "/api/crash-explainer/settings", body);
  });
  return form;
}

function draftCard(d) {
  return h("div", { class: "panel" },
    h("p", { class: "flush" }, h("strong", {}, d.firm), ` · ${d.to} · ${DRAFT[d.status] ?? d.status}`),
    h("p", { class: "muted flush" }, "Gevonden op: ", h("a", { href: d.source, target: "_blank", rel: "noopener" }, d.source)),
    h("p", {}, h("strong", {}, "Onderwerp: "), d.subject),
    h("pre", { class: "game-submit" }, d.body),
    d.issues.length ? h("p", { class: "muted" }, `Let op: ${d.issues.join("; ")}`) : null);
}

function orderRow(o) {
  return h("div", { class: "panel" },
    h("p", { class: "flush" }, h("strong", {}, o.firmName), ` · ${o.email} · ${ORDER[o.status] ?? o.status} · ${stamp(o.createdAt)}`),
    h("pre", { class: "game-submit" }, o.caseSummary),
    h("p", {}, "Bestanden: ", h("a", { href: o.filesLink, target: "_blank", rel: "noopener noreferrer" }, o.filesLink)),
    h("div", { class: "actions" }, ...["accepted", "delivered", "cancelled"].filter((s) => s !== o.status).map((s) =>
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/crash-explainer/orders/${encodeURIComponent(o.id)}`, { status: s }) }, ORDER[s]))));
}

export async function renderCrash() {
  const root = document.getElementById("crash-body");
  if (!root) return;
  let v;
  try {
    v = await api("/api/crash-explainer");
  } catch (err) {
    fill(root, empty(`Crash Explainer laden mislukt: ${err.message}`));
    return;
  }
  const s = v.settings;
  const review = v.drafts.filter((d) => d.status === "in_review").length;
  fill(root,
    h("div", { class: "kpis" },
      kpi("Leads", String(v.leads.total), Object.entries(v.leads.byStatus).map(([k, n]) => `${k}: ${n}`).join(" · ") || "nog geen"),
      kpi("Te controleren", String(review), "conceptmails"),
      kpi("Bestellingen", String(v.orders.length), v.orders.filter((o) => o.status === "new").length ? "nieuwe wachten" : ""),
      kpi("Verzenden", s.canSend.ok ? "aan" : "uit", s.canSend.ok ? "" : s.canSend.reasons.join(" · "))),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Jouw to-do"),
      v.todo.length ? h("ul", {}, ...v.todo.map((t) => h("li", {}, t))) : empty("Niets meer voor jou.", true),
      h("p", { class: "muted flush" }, "Volledige lijst met prijzen en links: docs/crash-explainer/STEPS-JARNE.md (Werklijst-pagina).")),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Aanbodpagina en demo's"),
      h("div", { class: "actions" },
        h("a", { class: "btn btn-primary", href: v.pageUrl, target: "_blank", rel: "noopener" }, "🌐 Aanbodpagina openen"),
        ...s.demos.map((d) => h("a", { class: "btn", href: d.url, target: "_blank", rel: "noopener" }, `▶ ${d.title}`))),
      s.demos.length ? null : h("p", { class: "muted" }, "De demo's staan nog niet op de videoserver; zodra ze er zijn, verschijnen ze hier en op de aanbodpagina.")),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Leads en e-mails"),
      h("p", { class: "muted" }, "Leads komen uit OpenStreetMap plus de eigen site van het kantoor (alleen info@/intake@, robots.txt gerespecteerd). Concepten gaan als één goedkeuring naar Telegram. Er wordt niets verstuurd."),
      h("div", { class: "actions" },
        h("button", { class: "btn", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/leads", { max: 25 }) }, "🔎 25 leads zoeken"),
        h("button", { class: "btn", onclick: (e) => act(e.currentTarget, "/api/crash-explainer/drafts", null, "10 concepten laten schrijven (goedkoop model, een paar cent)?") }, "✍️ 10 concepten schrijven"))),
    ...(v.drafts.length ? v.drafts.map(draftCard) : [empty("Nog geen conceptmails.")]),
    h("div", { class: "panel" }, h("h2", { class: "flush" }, "Bestellingen")),
    ...(v.orders.length ? v.orders.map(orderRow) : [empty("Nog geen bestellingen.")]),
    h("div", { class: "panel" }, h("h2", { class: "flush" }, "Instellingen"), settingsForm(s)));
}
