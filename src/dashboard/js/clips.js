// Submitting clips from the PC (Jarne, 7 Dec): every clipzss clip that is online, with its campaign. Per clip: copy the
// link, open the campaign on Content Rewards, paste it at "Submit clip", and tick it off here. Nothing is submitted by
// the Brain itself: joining and submitting stay Jarne's own clicks.
import { ago, api, empty, fill, h, kpi, table, toast } from "./core.js";

let loaded = 0;
let list = [];
let showDone = false;

async function copy(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "✓ Gekopieerd";
  } catch {
    toast(`Kopiëren lukte niet; selecteer de link: ${text}`);
  }
}

async function tick(v, done, box) {
  box.disabled = true;
  try {
    await api("/api/clips/submit", { method: "POST", body: JSON.stringify({ videoUrl: v.videoUrl, done }) });
    v.submittedAt = done ? new Date().toISOString() : null;
    draw();
  } catch (e) {
    box.checked = !done;
    toast(`Lukte niet: ${e.message}`);
  } finally {
    box.disabled = false;
  }
}

function row(v) {
  const copyBtn = h("button", { class: "btn btn-sm", onclick: (e) => copy(v.postedUrl, e.currentTarget) }, "📋 Kopieer link");
  const box = h("input", { type: "checkbox", "aria-label": "Ingediend" });
  box.checked = Boolean(v.submittedAt);
  box.addEventListener("change", () => tick(v, box.checked, box));
  return h("tr", { class: v.submittedAt ? "muted" : "" },
    h("td", {}, h("label", { class: "clip-done" }, box, v.submittedAt ? ` ${ago(v.submittedAt)}` : "")),
    h("td", {}, h("a", { href: v.postedUrl, target: "_blank", rel: "noopener" }, v.title || v.postedUrl),
      h("div", { class: "muted" }, `${v.campaign} · ${ago(v.at)}`)),
    h("td", {}, h("div", { class: "vid-actions" }, copyBtn,
      h("a", { class: "btn btn-sm btn-primary", href: v.submitUrl, target: "_blank", rel: "noopener" }, `📤 Indienen: ${v.campaign}`))));
}

function draw() {
  const open = list.filter((v) => !v.submittedAt);
  const shown = showDone ? list : open;
  fill("clips-body",
    h("div", { class: "panel" },
      h("div", { class: "kpis" },
        kpi("Nog in te dienen", String(open.length)),
        kpi("Ingediend", String(list.length - open.length)),
        kpi("Clips online", String(list.length))),
      h("p", { class: "muted" }, "Per clip: 1) Kopieer link, 2) Indienen opent de campagne: klik daar op Submit clip en plak de link, 3) vink hem hier af."),
      h("div", { class: "vid-actions" },
        h("button", { class: "btn btn-sm", onclick: () => { showDone = !showDone; draw(); } }, showDone ? "Alleen nog in te dienen" : "Ook ingediende tonen"),
        h("button", { class: "btn btn-sm", onclick: () => renderClips(true) }, "↻ Vernieuwen"))),
    h("div", { class: "panel" },
      shown.length ? table(["Ingediend", "Clip", ""], shown.map(row)) : empty(list.length ? "Alles is ingediend. 🎉" : "Nog geen clips online.")));
}

export async function renderClips(force = false) {
  if (!document.getElementById("clips-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    list = await api("/api/clips/submit");
    draw();
  } catch (e) {
    fill("clips-body", empty(`Kon de clips niet laden: ${e.message}`));
  }
}
