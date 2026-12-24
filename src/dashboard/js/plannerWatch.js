// "Planner en Anthropic-tegoed" on the RoamGem page (24 Dec, Jarne: "dit mag echt niet nog eens gebeuren"): is the
// RoamGem planner working, is there an incident (Anthropic credit out), did the Brain pause the ads, and the estimated
// credit left with the box to set the balance after a top-up. The texts come from the server (lib/plannerWatch.ts).
import { act, h } from "./core.js";
import { freshLine } from "./freshness.js";
import { renderCheck } from "./overview.js";

const BILLING = "https://console.anthropic.com/settings/billing";

export function plannerBlock(v, freshness, now = new Date()) {
  if (!v) return null;
  const fresh = freshLine(v.statsAt ?? null, freshness, now, 15);
  const down = v.incident?.status === "down";
  const input = h("input", { type: "number", min: "0", step: "0.01", inputmode: "decimal", placeholder: "saldo in €", "aria-label": "Anthropic-saldo in euro" });
  return h(
    "section",
    { class: "panel", "aria-labelledby": "routify-planner-head" },
    h("h2", { id: "routify-planner-head", class: "flush" }, "Planner en Anthropic-tegoed"),
    h("p", { class: "muted flush" }, `Elke 5 minuten nagekeken · ${fresh.text}`),
    ...(v.checks ?? []).map(renderCheck),
    down ? h("p", {}, h("a", { href: BILLING, target: "_blank", rel: "noopener noreferrer" }, "Tegoed kopen en automatisch bijvullen aanzetten →")) : null,
    h("p", { class: "muted" }, "Na een bijvulling: zet hier het nieuwe saldo, dan schat de Brain hoeveel er nog over is en waarschuwt hij onder 3 dagen. Automatisch bijvullen bij Anthropic is de echte oplossing."),
    h("div", { class: "actions" },
      input,
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/anthropic/credit", { balanceEur: input.value }) }, "Saldo zetten"),
    ),
  );
}
