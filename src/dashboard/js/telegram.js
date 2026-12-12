// The Telegram page (Jarne, 12 Dec): what went to his phone today, what waits for the next overview, and the settings
// (quiet hours, the daily cap, the two digest times). GET/POST /api/telegram; server text only through h().
import { api, empty, fill, h, toast } from "./core.js";

const CATEGORY = { approval: "Goedkeuring", idea: "Idee", urgent: "Dringend", digest: "Overzicht", reply: "Antwoord" };
const STATUS = { sent: "verstuurd", folded: "in het overzicht (limiet)", digest: "voor het overzicht", held: "wacht (stille uren)" };
const time = (iso) => new Date(iso).toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit" });

function settingsForm(p) {
  const field = (key, label, type = "time") => {
    const input = h("input", { type, id: `tg-${key}`, value: String(p[key]), ...(type === "number" ? { min: "0", max: "50", step: "1" } : {}) });
    return h("label", { for: `tg-${key}`, class: "tg-field" }, h("span", {}, label), input);
  };
  const save = h("button", { class: "btn btn-primary", type: "submit" }, "Opslaan");
  const form = h("form", { class: "tg-form" },
    field("quietStart", "Stille uren vanaf"), field("quietEnd", "tot"),
    field("dailyCap", "Losse berichten per dag", "number"),
    field("morningDigest", "Ochtendoverzicht"), field("eveningDigest", "Avondoverzicht"),
    h("div", { class: "actions" }, save));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    save.disabled = true;
    const body = Object.fromEntries(["quietStart", "quietEnd", "dailyCap", "morningDigest", "eveningDigest"].map((k) => [k, form.querySelector(`#tg-${k}`).value]));
    try {
      await api("/api/telegram", { method: "POST", body: JSON.stringify(body) });
      toast("Telegram-instellingen bewaard");
      await renderTelegram();
    } catch (err) {
      if (err.message !== "unauthorized") toast(`Mislukt: ${err.message}`);
    } finally {
      save.disabled = false;
    }
  });
  return form;
}

export async function renderTelegram() {
  const root = document.getElementById("telegram-body");
  if (!root) return;
  try {
    const d = await api("/api/telegram");
    const p = d.policy;
    const folded = d.log.filter((e) => e.status === "folded");
    fill(root,
      h("div", { class: "panel" },
        h("h2", { class: "flush" }, "Vandaag"),
        h("p", {}, h("strong", {}, `${d.sentToday} van ${p.dailyCap}`), " losse berichten · ", h("strong", {}, String(d.digestsToday)), " overzicht(en) · ",
          h("strong", {}, String(folded.length)), " in het overzicht gevouwen", d.quietNow ? " · nu stille uren" : ""),
        h("p", { class: "muted flush" }, `Stil van ${p.quietStart} tot ${p.quietEnd} (alleen dringend). Overzichten om ${p.morningDigest} en ${p.eveningDigest}. Goedkeuringen en ideeën gaan elke 5 minuten gebundeld uit.`)),
      h("div", { class: "panel" },
        h("h2", { class: "flush" }, "Verstuurd en gevouwen vandaag"),
        d.log.filter((e) => e.status !== "digest").length
          ? h("ul", { class: "tg-log" }, ...d.log.filter((e) => e.status !== "digest").map((e) => h("li", {},
            h("span", { class: "muted" }, `${time(e.at)} · ${CATEGORY[e.category] ?? e.category} · ${STATUS[e.status] ?? e.status}: `),
            e.category === "digest" ? h("pre", { class: "tg-digest" }, e.text) : e.text)))
          : empty("Vandaag nog niets verstuurd.")),
      h("div", { class: "panel" },
        h("h2", { class: "flush" }, `Voor het volgende overzicht (${d.nextDigest.length})`),
        d.nextDigest.length
          ? h("ul", {}, ...d.nextDigest.map((i) => h("li", {}, h("span", { class: "muted" }, `${time(i.at)} · ${i.group}: `), i.line)))
          : empty("Nog niets."),
        d.waiting.length ? h("p", { class: "muted" }, `${d.waiting.length} goedkeuring(en) of idee(ën) gaan met de volgende ronde mee${d.quietNow ? " (na de stille uren)" : ""}.`) : null),
      h("div", { class: "panel" }, h("h2", { class: "flush" }, "Instellingen"), settingsForm(p)));
  } catch (err) {
    fill(root, empty(`Telegram laden mislukt: ${err.message}`));
  }
}
