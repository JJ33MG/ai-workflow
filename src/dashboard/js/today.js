// Vandaag (Jarne, 16 Dec): the start page. Three blocks, all derived from the data: Geld (what came in, what it cost, and
// the leading signal per active business), Wacht op jou (at most 5 things only Jarne can do) and Wat misging (failed
// tasks of the last 24 hours). Every line links to its page. Server text goes in through h() only.
import { $, ago, api, eur, fill, h, money, openSection, state } from "./core.js";
import { openBusiness } from "./businesses.js";
import { adsTodayLine, moneySignals, waitingFor, wentWrong } from "./todayModel.js";
import { freshLine } from "./freshness.js";
import { customersBlock, loadCustomers } from "./customers.js";
import { euroBlock, loadEuro } from "./euroChain.js";
import { PRIORITY_LABEL } from "./todoPriority.js";

let figures = null;
let figuresAt = 0;
let loading = null;
const FRESH_MS = 2 * 60_000;

/** Fetches /api/today (at most every 2 minutes) and redraws. */
export function loadToday(force = false) {
  if (!state.token && !window.AGENCY_PREVIEW) return null;
  loadCustomers(() => state.data && renderToday(state.data), force);
  loadEuro(() => state.data && renderToday(state.data), force);
  if (loading || (!force && Date.now() - figuresAt < FRESH_MS)) return loading;
  loading = api("/api/today")
    .then((f) => { figures = f; figuresAt = Date.now(); })
    .catch((err) => { figures = figures ?? { error: err.message }; figuresAt = Date.now(); })
    .finally(() => { loading = null; if (state.data) renderToday(state.data); });
  return loading;
}

const dayTitle = () => new Date().toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long" });

function moneyBlock(d) {
  const m = d.money ?? {};
  const signals = moneySignals(d, figures?.error ? null : figures);
  const ads = adsTodayLine(d);
  return h(
    "section",
    { class: "today-block today-money", "aria-labelledby": "today-money-h" },
    h("h2", { id: "today-money-h" }, "Geld"),
    h(
      "div",
      { class: "today-cash" },
      h("div", { class: "today-cash-main" }, h("span", { class: "today-cash-value" }, eur(m.revenueToday ?? 0)), h("span", { class: "today-cash-label" }, "binnen vandaag")),
      h(
        "dl",
        { class: "today-cash-rows" },
        h("div", {}, h("dt", {}, "Deze maand"), h("dd", {}, eur(m.revenueMonth ?? 0))),
        h("div", {}, h("dt", {}, "Kosten deze maand"), h("dd", {}, eur(m.costsMonth ?? 0))),
        h("div", { class: (m.netMonth ?? 0) < 0 ? "neg" : "pos" }, h("dt", {}, "Netto deze maand"), h("dd", {}, eur(m.netMonth ?? 0))),
        h("div", {}, h("dt", {}, "Kosten vandaag"), h("dd", {}, eur(m.costsToday ?? 0))),
      ),
    ),
    h(
      "ul",
      { class: "today-signals" },
      signals.filter((s) => !s.key.startsWith("yt:")).map((s) =>
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", class: "today-signal", onclick: () => (s.business ? openBusiness(s.business) : openSection(s.section)) },
            h("span", { class: "today-signal-name" }, s.label),
            h("span", { class: "today-signal-line" }, s.line),
          ),
        ),
      ),
      // 22 Dec: the paid RoamGem test, one line while it runs; opens the block on the RoamGem page.
      ads
        ? h(
            "li",
            {},
            h(
              "button",
              { type: "button", class: "today-signal", onclick: () => openSection(ads.section, ads.target) },
              h("span", { class: "today-signal-name" }, ads.label),
              h("span", { class: "today-signal-line" }, ads.line),
            ),
          )
        : null,
    ),
    youtubeRow(signals.filter((s) => s.key.startsWith("yt:"))),
    figures?.error ? h("p", { class: "muted today-note" }, `Sommige cijfers konden niet laden: ${figures.error}`) : null,
    figures?.errors?.length ? h("p", { class: "muted today-note" }, figures.errors.join(" · ")) : null,
    h("div", { class: "today-foot" }, h("button", { type: "button", class: "link-btn", onclick: () => openSection("economics") }, "Kosten en opbrengst per bedrijf")),
  );
}

/** YouTube: one compact row, a channel per line with its views of the last 7 days. */
function youtubeRow(list) {
  if (!list.length) return null;
  return h(
    "button",
    { type: "button", class: "today-signal today-yt", onclick: () => openSection("youtube") },
    h("span", { class: "today-signal-name" }, "YouTube", h("span", { class: "today-yt-sub" }, `weergaven in 7 dagen · ${freshLine(figures?.youtube?.at, figures?.freshness?.youtube?.failedAt ? figures.freshness.youtube : figures?.youtube, new Date(), 90).text}`)),
    h("span", { class: "today-yt-list" }, list.map((s) => h("span", { class: "today-yt-row" }, h("span", {}, s.label), h("span", { class: "today-yt-n" }, s.line.replace(/ weergaven in 7 dagen$/, ""))))),
  );
}

function waitRow(w) {
  const tag = w.kind === "decision" ? "Beslissing" : `${PRIORITY_LABEL[w.priority] ?? PRIORITY_LABEL.later} · ${w.business}`;
  const sub = w.kind === "decision" ? [w.amountCents != null ? money(w.amountCents, w.currency ?? "EUR") : null, `gevraagd ${ago(w.createdAt)}`].filter(Boolean).join(" · ") : null;
  return h(
    "li",
    { class: `today-item kind-${w.kind}` },
    h("div", { class: "today-item-text" }, h("span", { class: "today-tag" }, tag), h("span", { class: "today-item-title" }, w.title), sub ? h("span", { class: "muted" }, sub) : null),
    h(
      "div",
      { class: "today-item-actions" },
      h("button", { type: "button", class: `btn btn-sm ${w.kind === "decision" ? "btn-primary" : ""}`, onclick: () => openSection(w.section, w.target) }, w.kind === "decision" ? "Ja of nee" : "Openen"),
      w.link ? h("a", { class: "btn btn-sm btn-ghost", href: w.link, target: "_blank", rel: "noopener noreferrer" }, "Naar de site") : null,
    ),
  );
}

function waitBlock(d) {
  const list = waitingFor(d);
  return h(
    "section",
    { class: "today-block today-wait", "aria-labelledby": "today-wait-h" },
    h("h2", { id: "today-wait-h" }, "Wacht op jou"),
    list.length ? h("ol", { class: "today-list" }, list.map(waitRow)) : h("p", { class: "today-empty good" }, "Niets wacht op jou. Alles loopt."),
    h(
      "div",
      { class: "today-foot" },
      h("button", { type: "button", class: "link-btn", onclick: () => openSection("decisions") }, "Alle beslissingen"),
      h("button", { type: "button", class: "link-btn", onclick: () => openSection("todo") }, "Hele to-do"),
      // Overleg (16 Dec): the agents' meetings that wait on Jarne.
      d.overleg?.waitingOnJarne ? h("button", { type: "button", class: "link-btn", onclick: () => openSection("overleg") }, `Overleg: ${d.overleg.waitingOnJarne} wacht op jou`) : null,
    ),
  );
}

function wrongBlock(d) {
  const { items, total } = wentWrong(d);
  return h(
    "section",
    { class: "today-block today-wrong", "aria-labelledby": "today-wrong-h" },
    h("h2", { id: "today-wrong-h" }, "Wat misging", h("span", { class: "today-h-sub" }, "laatste 24 uur")),
    items.length
      ? h(
          "ul",
          { class: "today-list" },
          items.map((p) =>
            h(
              "li",
              { class: `today-item ${p.needsYou ? "needs-you" : "retrying"}` },
              h(
                "div",
                { class: "today-item-text" },
                h("span", { class: "today-tag" }, p.needsYou ? "Gestopt" : "Probeert opnieuw", ` · ${ago(p.updatedAt)}`),
                h("span", { class: "today-item-title" }, p.title),
                p.detail ? h("code", { class: "today-err" }, p.detail.length > 140 ? `${p.detail.slice(0, 140)}…` : p.detail) : null,
              ),
            ),
          ),
        )
      : h("p", { class: "today-empty good" }, "Niets mislukt in de laatste 24 uur."),
    h("div", { class: "today-foot" }, h("button", { type: "button", class: "link-btn", onclick: () => openSection("problems") }, total > items.length ? `Alle ${total} in Problemen` : "Naar Problemen")),
  );
}

export function renderToday(d) {
  const root = $("today");
  if (!root || !d) return;
  const decisions = waitingFor(d, 99).filter((w) => w.kind === "decision").length;
  const badge = $("today-count");
  if (badge) {
    badge.textContent = String(decisions);
    badge.hidden = decisions === 0;
  }
  if (!figures && !loading) loadToday();
  fill(
    root,
    h(
      "header",
      { class: "today-head" },
      h("h2", { class: "flush today-title" }, "Vandaag"),
      h("p", { class: "today-date" }, dayTitle()),
      h("p", { class: `today-status s-${d.overall?.status ?? "off"}` }, d.overall?.headline ?? ""),
    ),
    customersBlock(),
    euroBlock(),
    h("div", { class: "today-grid" }, moneyBlock(d), h("div", { class: "today-side" }, waitBlock(d), wrongBlock(d))),
  );
}
