// AI visibility (2 Dec): per business, how often ChatGPT, Perplexity and Claude name it for the questions people ask,
// against the week before, which sites they lean on, and the questions where it was missing.
import { $, ago, api, empty, fill, h } from "./core.js";

const AI = { perplexity: "Perplexity", chatgpt: "ChatGPT", claude: "Claude" };
let loaded = 0;

function scoreLine(provider, s) {
  const trend = s.before ? (s.mentioned > s.before.mentioned ? " ▲" : s.mentioned < s.before.mentioned ? " ▼" : " =") : "";
  const was = s.before ? ` (vorige keer ${s.before.mentioned} van ${s.before.asked})` : "";
  return h("p", {}, h("strong", {}, `${AI[provider]}: `), `genoemd bij ${s.mentioned} van ${s.asked} vragen${trend}${was}`, h("span", { class: "muted" }, ` · ${ago(s.at)}`));
}

function bizPanel(b) {
  const ps = Object.entries(b.providers);
  return h("div", { class: "panel" },
    h("h2", {}, b.label),
    ps.length ? ps.map(([p, s]) => scoreLine(p, s)) : h("p", { class: "muted" }, "Nog niet gemeten."),
    b.domains.length
      ? h("p", { class: "muted" }, `Waar de AI's zich op baseren: ${b.domains.map((d) => `${d.domain} (${d.count})`).join(", ")}. Op die sites moet ${b.label} vermeld worden.`)
      : null,
    b.missed.length
      ? h("details", {}, h("summary", {}, `Vragen waar ${b.label} ontbrak (${b.missed.length})`),
        h("ul", {}, b.missed.map((m) => h("li", {}, `${m.question} `, h("span", { class: "muted" }, `· ${AI[m.provider]}${m.domains.length ? ` · bronnen: ${m.domains.join(", ")}` : ""}`)))))
      : null);
}

export async function renderAivis(force = false) {
  if (!$("aivis-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const d = await api("/api/aivis");
    const spent = d.spentEurCents == null ? "" : `Deze maand €${(d.spentEurCents / 100).toFixed(2).replace(".", ",")} van hoogstens €${d.capEur}. `;
    const head = h("div", { class: "panel" }, h("p", { class: "flush" },
      spent,
      d.lastAt ? `Laatste meting ${ago(d.lastAt)}. ` : "Nog geen meting: de eerste is maandag om 06:37. ",
      "Perplexity elke week, ChatGPT en Claude om de beurt (om de kosten laag te houden). Zonder sleutel in Railway wordt een AI overgeslagen."));
    if (!d.runs) return fill("aivis-body", head);
    fill("aivis-body", head, ...Object.values(d.summary).map(bizPanel));
  } catch (e) {
    fill("aivis-body", empty(`Kon de AI-zichtbaarheid niet laden: ${e.message}`));
  }
}
