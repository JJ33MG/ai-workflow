// Submitting clips from the PC (Jarne, 7 Dec). Content Rewards takes a clip only within 30 minutes of it going live, so
// clips wait private on clipzss. Per clip: Publish (now public, the 30 minutes start), copy the link, open the campaign,
// paste it at "Submit clip", tick it off. Nothing is submitted by the Brain itself: that stays Jarne's own click.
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

async function publish(v, btn) {
  btn.disabled = true;
  btn.textContent = "Bezig…";
  try {
    const r = await api("/api/clips/publish", { method: "POST", body: JSON.stringify({ videoUrl: v.videoUrl }) });
    toast(r.message);
    await renderClips(true);
  } catch (e) {
    btn.disabled = false;
    btn.textContent = v.platform === "instagram" ? "📸 Publiceren op Instagram" : "🚀 Publiceren";
    toast(`Lukte niet: ${e.message}`);
  }
}

async function publishAll(btn) {
  btn.disabled = true;
  btn.textContent = "Bezig…";
  try {
    toast((await api("/api/clips/publish-all", { method: "POST" })).message);
  } catch (e) {
    toast(`Lukte niet: ${e.message}`);
  }
  await renderClips(true);
}

function row(v) {
  const box = h("input", { type: "checkbox", "aria-label": "Ingediend" });
  box.checked = Boolean(v.submittedAt);
  box.addEventListener("change", () => tick(v, box.checked, box));
  let actions;
  const ig = v.platform === "instagram";
  if (v.state === "ready" && ig) {
    // Instagram (9 Dec): the Reel waits on our server; Publish posts it, or Jarne downloads it and posts it by hand.
    actions = h("div", { class: "vid-actions" },
      v.publishing ? h("span", { class: "muted" }, "⏳ wordt gepost…")
        : h("button", { class: "btn btn-sm btn-primary", onclick: (e) => publish(v, e.currentTarget) }, "📸 Publiceren op Instagram"),
      h("a", { class: "btn btn-sm", href: v.videoUrl, download: "", target: "_blank", rel: "noopener" }, "⬇ Download"),
      v.caption ? h("button", { class: "btn btn-sm", title: "Alleen als je de Reel zelf post: de tekst onder de video", onclick: (e) => copy(v.caption, e.currentTarget) }, "📝 Bijschrift (alleen bij zelf posten)") : null,
      h("a", { class: "btn btn-sm", href: v.submitUrl, target: "_blank", rel: "noopener" }, `📤 Campagne: ${v.campaign}`));
  } else if (v.state === "ready") {
    actions = h("div", { class: "vid-actions" },
      h("button", { class: "btn btn-sm btn-primary", onclick: (e) => publish(v, e.currentTarget) }, "🚀 Publiceren"),
      h("span", { class: "muted" }, "nog privé"),
      h("a", { class: "btn btn-sm", href: v.videoUrl, download: "", target: "_blank", rel: "noopener" }, "⬇ Download"),
      h("a", { class: "btn btn-sm", href: v.submitUrl, target: "_blank", rel: "noopener" }, `📤 Campagne: ${v.campaign}`));
  } else if (v.state === "live") {
    actions = h("div", { class: "vid-actions" },
      h("strong", {}, `⏱ nog ${v.minutesLeft} min`),
      h("a", { class: "btn btn-sm", href: v.videoUrl, download: "", target: "_blank", rel: "noopener" }, "⬇ Download video"),
      h("button", { class: "btn btn-sm btn-primary", onclick: (e) => copy(String(v.postedUrl).trim(), e.currentTarget) }, `📋 Kopieer ${v.platform === "instagram" ? "Instagram" : "YouTube"}-link`),
      h("code", { class: "muted" }, v.postedUrl),
      h("a", { class: "btn btn-sm btn-primary", href: v.submitUrl, target: "_blank", rel: "noopener" }, `📤 Indienen: ${v.campaign}`));
  } else {
    actions = h("div", { class: "vid-actions" },
      h("span", { class: "muted" }, v.submittedAt ? "ingediend" : "te laat: de 30 minuten zijn voorbij"),
      h("a", { class: "btn btn-sm", href: v.submitUrl, target: "_blank", rel: "noopener" }, `📤 Campagne: ${v.campaign}`));
  }
  return h("tr", { class: v.submittedAt || v.state === "late" ? "muted" : "" },
    h("td", {}, v.state === "ready" ? "" : h("label", { class: "clip-done" }, box, v.submittedAt ? ` ${ago(v.submittedAt)}` : "")),
    h("td", {}, h("a", { href: v.postedUrl || v.videoUrl, target: "_blank", rel: "noopener" }, v.title || v.postedUrl || "clip"),
      h("div", { class: "muted" }, `${ig ? "📸 Instagram" : "▶️ YouTube"} · ${v.campaign} · gemaakt ${ago(v.at)}`)),
    h("td", {}, actions));
}

// Jarne, 9 Dec: the campaign pages always one click away, not only once a clip is live.
function campaignLinks() {
  const seen = new Map();
  for (const v of list) if (!seen.has(v.submitUrl)) seen.set(v.submitUrl, v.campaign);
  if (!seen.size) return null;
  return h("div", { class: "panel" },
    h("h3", {}, "📤 Indienen op Content Rewards"),
    h("p", { class: "muted" }, "Open de campagne, klik op Submit clip en plak de link van de clip."),
    h("div", { class: "vid-actions" }, ...[...seen].map(([url, name]) => h("a", { class: "btn btn-sm", href: url, target: "_blank", rel: "noopener" }, name))));
}

function draw() {
  const todo = list.filter((v) => !v.submittedAt && v.state !== "late");
  const ready = list.filter((v) => v.state === "ready" && v.platform !== "instagram");
  const liveOpen = list.filter((v) => v.state === "live" && !v.submittedAt);
  const shown = showDone ? list : todo;
  fill("clips-body",
    h("div", { class: "panel" },
      h("div", { class: "kpis" },
        kpi("Klaar om te publiceren", String(list.filter((v) => v.state === "ready").length), "nog privé"),
        kpi("Nu live", String(list.filter((v) => v.state === "live" && !v.submittedAt).length), "indienen binnen 30 min"),
        kpi("Ingediend", String(list.filter((v) => v.submittedAt).length))),
      h("p", { class: "muted" }, "Content Rewards neemt een clip alleen binnen 30 minuten nadat hij openbaar werd. Klik 🚀 Alles publiceren, en dan per clip: 📋 Kopieer link, 📤 Indienen (Submit clip, link plakken), vink hem af. Of publiceer ze één voor één."),
      h("div", { class: "vid-actions" },
        ready.length ? h("button", { class: "btn btn-primary", onclick: (e) => publishAll(e.currentTarget) }, `🚀 Alles publiceren (${ready.length})`) : null,
        liveOpen.length ? h("button", { class: "btn", onclick: (e) => copy(liveOpen.map((v) => v.postedUrl).join("\n"), e.currentTarget) }, `📋 Kopieer alle ${liveOpen.length} links`) : null,
        h("button", { class: "btn btn-sm", onclick: () => { showDone = !showDone; draw(); } }, showDone ? "Alleen wat nog moet" : "Ook ingediende en te late tonen"),
        h("button", { class: "btn btn-sm", onclick: () => renderClips(true) }, "↻ Vernieuwen"))),
    campaignLinks(),
    h("div", { class: "panel" },
      shown.length ? table(["Ingediend", "Clip", ""], shown.map(row)) : empty(list.length ? "Niets meer te doen. 🎉" : "Nog geen clips.")));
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
