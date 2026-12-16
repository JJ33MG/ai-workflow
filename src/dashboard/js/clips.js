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

// Jarne, 9 Dec: every clip shows the same four things, always: the video's own link (to submit), copy it, the campaign
// page to submit on, and the file to download (some campaigns take the file). Plus one clear status.
function row(v) {
  const ig = v.platform === "instagram";
  const box = h("input", { type: "checkbox", "aria-label": "Ingediend" });
  box.checked = Boolean(v.submittedAt);
  box.addEventListener("change", () => tick(v, box.checked, box));
  const status = v.submittedAt ? h("strong", { class: "ok" }, "✅ ingediend")
    : v.state === "live" ? h("strong", {}, `⏱ nog ${v.minutesLeft} min: nu indienen`)
    : v.state === "late" ? h("span", { class: "muted" }, "❌ te laat (30 min voorbij)")
    : v.publishing ? h("span", { class: "muted" }, "⏳ wordt gepost…")
    : h("span", { class: "muted" }, ig ? "⏳ nog niet op Instagram" : "⏳ nog privé op YouTube");
  const link = v.state === "ready" ? null : v.postedUrl;
  const publishBtn = v.state === "ready" && !v.publishing
    ? h("button", { class: "btn btn-sm btn-primary", onclick: (e) => publish(v, e.currentTarget) }, ig ? "📸 Publiceren op Instagram" : "🚀 Publiceren op YouTube")
    : null;
  return h("tr", { class: v.submittedAt || v.state === "late" ? "muted" : "" },
    h("td", {}, v.state === "ready" ? "" : h("label", { class: "clip-done" }, box, " ingediend")),
    h("td", {},
      h("div", {}, h("strong", {}, `${ig ? "📸 Instagram" : "▶️ YouTube"} · ${v.campaign}`)),
      h("div", { class: "muted" }, `${v.title || "clip"} · gemaakt ${ago(v.at)}`),
      h("div", {}, status),
      link ? h("div", {}, h("a", { href: link, target: "_blank", rel: "noopener" }, link)) : null),
    h("td", {}, h("div", { class: "vid-actions" },
      publishBtn,
      link ? h("button", { class: "btn btn-sm", onclick: (e) => copy(String(link).trim(), e.currentTarget) }, `📋 Kopieer ${ig ? "Instagram" : "YouTube"}-link`) : null,
      // Jarne, 10 Dec: opening the campaign to submit counts as submitted (the box unticks it if it did not go through).
      h("a", { class: "btn btn-sm", href: v.submitUrl, target: "_blank", rel: "noopener", onclick: () => { if (!v.submittedAt && v.state !== "ready") tick(v, true, box); } }, `📤 Indienen: ${v.campaign}`),
      h("a", { class: "btn btn-sm", href: v.videoUrl, download: "", target: "_blank", rel: "noopener" }, "⬇ Download video"),
      ig && v.state === "ready" && v.caption ? h("button", { class: "btn btn-sm", onclick: (e) => copy(v.caption, e.currentTarget) }, "📝 Bijschrift (alleen bij zelf posten)") : null)));
}

// 16 Dec: since the OAuth state check the only working login link comes from /api/instagram/clips/connect (admin), so
// this button fetches it with the token and opens Meta's login in a new tab. Needed only when the Instagram link broke.
export async function relinkInstagram(btn) {
  btn.disabled = true;
  // The tab opens on the click itself (a tab opened after the fetch would be blocked as a pop-up) and gets the link after.
  const tab = window.open("", "_blank");
  if (tab) tab.opener = null;
  try {
    const r = await api("/api/instagram/clips/connect");
    if (!r?.url) throw new Error("geen loginlink ontvangen");
    if (tab) tab.location.href = r.url;
    else toast("Je browser hield het nieuwe tabblad tegen; sta pop-ups toe voor het dashboard en probeer opnieuw.");
  } catch (e) {
    tab?.close();
    toast(`Lukte niet: ${e.message}`);
  } finally {
    btn.disabled = false;
  }
}

function instagramLink() {
  return h("div", { class: "panel" },
    h("h3", {}, "📸 Instagram-koppeling"),
    h("p", { class: "muted" }, "Alleen nodig als het posten van reels op Instagram niet meer lukt omdat de koppeling brak: log in met het clips-account en geef toegang."),
    h("div", { class: "vid-actions" }, h("button", { class: "btn btn-sm", onclick: (e) => relinkInstagram(e.currentTarget) }, "🔗 Instagram opnieuw koppelen")));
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
    instagramLink(),
    h("div", { class: "panel" },
      shown.length ? table(["", "Clip", "Doen"], shown.map(row)) : empty(list.length ? "Niets meer te doen. 🎉" : "Nog geen clips.")));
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
