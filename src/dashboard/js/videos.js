// The video library (1 Dec): every video the Brain made, per business, playable and downloadable. Nothing here posts
// anything; posting still goes through Jarne's Approve on Telegram.
import { $, ago, api, empty, fill, h } from "./core.js";

const BUSINESS = { "the-sticks": "The Sticks", "black-box-files": "The Black Box Files", routify: "RoamGem" };
let loaded = 0;

function card(v) {
  return h("div", { class: "vid-card" },
    h("video", { src: v.videoUrl, controls: true, preload: "metadata", playsinline: true }),
    h("div", { class: "vid-meta" },
      h("strong", {}, v.title),
      v.note ? h("p", { class: "muted" }, v.note) : null,
      h("p", { class: "muted" }, `Bewaard ${ago(v.savedAt)}`),
      v.postedUrl ? h("p", {}, h("a", { href: v.postedUrl, target: "_blank", rel: "noopener" }, "Online ↗")) : h("p", { class: "muted" }, "Nog niet geplaatst"),
      h("div", { class: "vid-actions" },
        h("a", { class: "btn btn-sm", href: v.videoUrl, download: "", target: "_blank", rel: "noopener" }, "Downloaden"),
        h("button", { class: "btn btn-sm", onclick: (e) => remove(e.currentTarget, v) }, "Uit de lijst"))));
}

async function remove(btn, v) {
  // A second click confirms (the page has no dialogs).
  if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = "Zeker? Klik nog eens"; return; }
  btn.disabled = true;
  await api("/api/videos/library", { method: "DELETE", body: JSON.stringify({ videoUrl: v.videoUrl }) });
  await renderVideos(true);
}

export async function renderVideos(force = false) {
  if (!$("videos-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const list = await api("/api/videos/library");
    if (!list.length) return fill("videos-body", empty("Nog geen video's bewaard."));
    const groups = new Map();
    for (const v of list) groups.set(v.business, [...(groups.get(v.business) ?? []), v]);
    fill("videos-body", ...[...groups.entries()].map(([biz, vids]) =>
      h("div", { class: "panel" }, h("h2", {}, `${BUSINESS[biz] ?? biz} (${vids.length})`), h("div", { class: "vid-grid" }, vids.map(card)))));
  } catch (e) {
    fill("videos-body", empty(`Kon de video's niet laden: ${e.message}`));
  }
}
