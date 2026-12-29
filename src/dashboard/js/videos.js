// The video library (1 Dec): every video the Brain made, per business, playable and downloadable. Nothing here posts
// anything itself. 12 Dec: per video the second agent's check (✓ / ✗ with reasons / waiting) and whether it goes online
// on its own; the "Zelf plaatsen" block switches that per business and platform (POST /api/autonomy).
import { $, ago, api, empty, fill, h } from "./core.js";
import { renderOutliers } from "./outliers.js";
import { resetSummary } from "./roamgemReset.js";

const BUSINESS = { "the-sticks": "The Sticks", "black-box-files": "The Black Box Files", routify: "RoamGem", roadgem: "RoamGem", clipping: "clipzss", whatif: "What If", plotflight: "PlotFlight", "etsy-pod": "All You Can Wish" };
let loaded = 0;
// Which channel belongs to which business (same rule as the server's channelFor), and the channels linked so far.
const CHANNEL = { "the-sticks": /sticks/i, "black-box-files": /black\s*box/i, whatif: /what\s*if/i, routify: /roam\s*gem/i, roadgem: /roam\s*gem/i, plotflight: /plot\s*flight/i };
// The check per video and whether it goes on its own (GET /api/videos/checks), filled by renderVideos.
let statuses = {};
let linked = [];
const isLinked = (biz) => linked.some((c) => CHANNEL[biz]?.test(c.title));

function card(v) {
  return h("div", { class: "vid-card" },
    h("video", { src: v.videoUrl, controls: true, preload: "metadata", playsinline: true }),
    h("div", { class: "vid-meta" },
      h("strong", {}, v.title),
      v.note ? h("p", { class: "muted" }, v.note) : null,
      h("p", { class: "muted" }, `Bewaard ${ago(v.savedAt)}`),
      v.postedUrl ? h("p", {}, h("a", { href: v.postedUrl, target: "_blank", rel: "noopener" }, "Online ↗")) : h("p", { class: "muted" }, "Nog niet geplaatst"),
      v.postedUrl ? null : checkLine(v),
      ...uploadKit(v),
      h("div", { class: "vid-actions" },
        !v.postedUrl && v.ytTitle && CHANNEL[v.business]
          ? (isLinked(v.business)
            ? h("button", { class: "btn btn-sm btn-primary", onclick: (e) => sendToYoutube(e.currentTarget, v) }, "Naar YouTube sturen")
            : h("button", { class: "btn btn-sm btn-primary", onclick: (e) => linkChannel(e.currentTarget, v.business) }, `Eerst ${BUSINESS[v.business]} koppelen`))
          : null,
        v.postedUrl && v.captionsUrl && /youtube\.com|youtu\.be/.test(v.postedUrl) && isLinked(v.business)
          ? h("button", { class: "btn btn-sm", onclick: (e) => sendCaptions(e.currentTarget, v) }, "Ondertitels naar YouTube")
          : null,
        v.captionsUrl ? h("a", { class: "btn btn-sm", href: v.captionsUrl, download: "", target: "_blank", rel: "noopener" }, "Ondertitels (.srt)") : null,
        h("a", { class: "btn btn-sm", href: v.videoUrl, download: "", target: "_blank", rel: "noopener" }, "Downloaden"),
        // 21 Dec: RoamGem version B (no voice) goes to Instagram + Facebook; version A (this card's video) to YouTube.
        v.social ? h("a", { class: "btn btn-sm", href: v.social.videoUrl, download: "", target: "_blank", rel: "noopener" }, "Instagram/Facebook-versie") : null,
        h("button", { class: "btn btn-sm", onclick: (e) => remove(e.currentTarget, v) }, "Uit de lijst"))));
}

const PLATFORM_NAME = { youtube: "YouTube", instagram: "Instagram", facebook: "Facebook" };

/** 12 Dec: the second agent's verdict and whether this video goes online without Jarne's Approve. */
function checkLine(v) {
  const s = statuses[v.videoUrl];
  if (!s) return null;
  const go = s.auto
    ? h("p", { class: "muted" }, `Gaat vanzelf (na controle) naar ${s.platforms.map((p) => PLATFORM_NAME[p] ?? p).join(", ")}`)
    : h("p", { class: "muted" }, "Wacht op jouw akkoord op Telegram");
  const c = s.check;
  const verdict = !c
    ? h("p", { class: "muted" }, "Controle: wacht (nog niet gecontroleerd)")
    : c.ok
      ? h("p", { class: "ok-text", title: c.passed.join("; ") }, `✓ Gecontroleerd ${ago(c.at)}: ${c.passed.join("; ")}`)
      : h("div", {}, h("p", { class: "error-text" }, `✗ Controle ${ago(c.at)}: niet vanzelf`), h("ul", { class: "muted" }, c.reasons.map((r) => h("li", {}, r))));
  const again = h("button", { class: "btn btn-sm", onclick: async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try { b.textContent = (await api("/api/videos/check", { method: "POST", body: JSON.stringify({ videoUrl: v.videoUrl }) })).message; }
    catch (err) { b.disabled = false; b.textContent = err.message.slice(0, 120); }
  } }, c ? "Opnieuw controleren" : "Nu controleren");
  return h("div", { class: "vid-check" }, verdict, go, h("div", { class: "vid-actions" }, again));
}

// "Zelf plaatsen" (Jarne, 12 Dec): which business may post a checked video on which platform without his Approve.
async function autonomyPanel(log) {
  try {
    const a = await api("/api/autonomy");
    const rows = a.rows.map((r) => h("div", { class: "vid-actions" },
      h("strong", {}, `${r.label}: `),
      ...r.platforms.map((p) => {
        const paused = a.pauses[`${r.business}:${p}`];
        const id = `auto-${r.business}-${p}`;
        const box = h("input", { type: "checkbox", id, checked: a.settings[r.business]?.[p] === true, onchange: async (e) => {
          const el = e.currentTarget;
          el.disabled = true;
          try { await api("/api/autonomy", { method: "POST", body: JSON.stringify({ business: r.business, platform: p, on: el.checked }) }); }
          catch (err) { el.checked = !el.checked; note(el, err.message); }
          el.disabled = false;
        } });
        return h("label", { for: id, class: "auto-toggle" }, box, ` ${PLATFORM_NAME[p] ?? p}`, paused ? h("span", { class: "muted" }, ` (gepauzeerd: ${paused})`) : null, " ");
      })));
    const recent = (log ?? []).slice(0, 6).map((e) => h("li", {},
      `${e.outcome === "auto" ? "✓ zelf" : e.outcome === "replanned" ? "↻ opnieuw ingepland" : "✗ naar jou"} · ${BUSINESS[e.business] ?? e.business} · ${e.title}`,
      h("span", { class: "muted" }, ` (${ago(e.at)})${e.outcome === "jarne" ? `: ${e.reasons.join("; ")}` : ""}`)));
    return h("div", { class: "panel" },
      h("h2", {}, "Zelf plaatsen"),
      h("p", { class: "muted" }, "Aangevinkt: een video gaat zonder jouw akkoord online zodra de tweede agent hem gecontroleerd heeft (geluid, loudness, geen piep, formaat, tekst klopt met de notitie, 3 hashtags). Niet goed: hij komt naar jou op Telegram, met de redenen. Elk uur om :50 (niet 's nachts); wat zelf online ging staat in het avondoverzicht (21:05). Gepauzeerde platformen worden nooit gebruikt."),
      ...rows,
      recent.length ? h("details", {}, h("summary", {}, "Laatste beslissingen"), h("ul", {}, recent)) : null);
  } catch {
    return null;
  }
}

// 21 Dec (Jarne: "upload eerst wat we hebben"): per YouTube channel how many videos wait, the next upload and when
// the last planned one goes; per video why it waits. Black Box goes one a day at 18:00, the long video before its Short.
const STATE = { planned: "ingepland", check: "wacht op de controle", jarne: "wacht op jou", replan: "wordt opnieuw ingepland", blocked: "geblokkeerd" };
const when = (iso) => new Date(iso).toLocaleString("nl-BE", { timeZone: "Europe/Prague", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
async function queuePanel() {
  try {
    const q = (await api("/api/videos/upload-queue")).filter((c) => c.waiting > 0 || c.business === "black-box-files");
    if (!q.length) return null;
    return h("div", { class: "panel" },
      h("h2", {}, "Wachtrij YouTube"),
      h("p", { class: "muted" }, "Wat nog niet online staat, per kanaal. Goedgekeurd gaat vanzelf op het vaste moment; elk uur om :50 plant de Brain wat geen moment meer heeft opnieuw in."),
      ...q.map((c) => h("details", { open: c.business === "black-box-files" },
        h("summary", {},
          h("strong", {}, `${c.label}: `),
          c.waiting ? `${c.waiting} wachtend, ${c.planned} ingepland` : "niets meer in voorraad",
          h("span", { class: "muted" }, ` · moment${c.slots.length > 1 ? "en" : ""} ${c.slots.join(" en ")}${c.next ? ` · volgende ${when(c.next.at)}` : ` · eerstvolgend vrij ${when(c.freeSlot)}`}${c.lastAt ? ` · laatste ${when(c.lastAt)}` : ""}${c.linked ? "" : " · kanaal niet gekoppeld"}`)),
        c.items.length ? h("ol", {}, c.items.map((i) => h("li", {},
          `${i.title}${i.short ? " (Short)" : ""} — `,
          h("span", { class: i.state === "blocked" || i.state === "jarne" ? "error-text" : "muted" }, i.at ? `${STATE[i.state]} ${when(i.at)}` : `${STATE[i.state]}${i.note ? `: ${i.note}` : ""}`)))) : null)));
  } catch {
    return null;
  }
}

// 22 Dec (Jarne: "alles van de YouTube-pagina afhalen", the new mix format only): how many old RoamGem videos are private,
// how many new ones wait, a warning when fewer than 10 wait, and the undo (POST /api/youtube/unprivatize).
async function roamgemResetPanel() {
  try {
    const [status, queue] = await Promise.all([api("/api/youtube/privatize?channel=roamgem"), api("/api/videos/upload-queue")]);
    const s = resetSummary(status, queue.find((c) => c.business === "routify") ?? null);
    const undo = s.canUndo ? h("button", { class: "btn btn-sm", onclick: (e) => undoReset(e.currentTarget) }, "Ongedaan maken: oude video's weer publiek") : null;
    return h("div", { class: "panel" },
      h("h2", {}, "RoamGem YouTube"),
      h("p", {}, h("strong", {}, s.headline)),
      h("p", { class: "muted" }, `Voorraad nieuw formaat: ${s.stock}${s.restored ? ` · ${s.restored} eerder teruggezet` : ""}`),
      s.warning ? h("p", { class: "error-text" }, s.warning) : null,
      status.entries?.length ? h("details", {}, h("summary", {}, `Privé gezet (${status.entries.length})`), h("ul", {}, status.entries.map((e) => h("li", {}, e.title)))) : null,
      undo ? h("div", { class: "vid-actions" }, undo) : null);
  } catch {
    return null;
  }
}

async function undoReset(btn) {
  if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = "Zeker? Klik nog eens"; return; }
  btn.disabled = true;
  try {
    const r = await api("/api/youtube/unprivatize", { method: "POST", body: JSON.stringify({ channel: "roamgem" }) });
    btn.textContent = `${r.restored.length} weer publiek${r.failed.length ? `, ${r.failed.length} mislukt` : ""} ✓`;
  } catch (e) {
    btn.disabled = false;
    btn.textContent = e.message;
  }
}

/** Jarne, 1 Dec: everything for the YouTube upload in one place: the thumbnail, and the title, description and tags to copy. */
function uploadKit(v) {
  if (!v.thumbUrl && !v.ytTitle) return [];
  const copyBtn = (label, text) => h("button", { class: "btn btn-sm", onclick: (e) => copy(e.currentTarget, text, label) }, label);
  return [
    v.thumbUrl ? h("img", { class: "vid-thumb", src: v.thumbUrl, alt: `Thumbnail: ${v.title}`, loading: "lazy" }) : null,
    h("details", { class: "vid-kit" },
      h("summary", {}, "Voor YouTube: titel, beschrijving, tags"),
      v.ytTitle ? h("p", {}, h("strong", {}, "Titel: "), v.ytTitle) : null,
      v.ytDescription ? h("pre", { class: "vid-desc" }, v.ytDescription) : null,
      v.ytTags ? h("p", { class: "muted" }, h("strong", {}, "Tags: "), v.ytTags) : null),
    h("div", { class: "vid-actions" },
      v.thumbUrl ? h("a", { class: "btn btn-sm", href: v.thumbUrl, download: "", target: "_blank", rel: "noopener" }, "Thumbnail downloaden") : null,
      v.ytTitle ? copyBtn("Titel kopiëren", v.ytTitle) : null,
      v.ytDescription ? copyBtn("Beschrijving kopiëren", v.ytDescription) : null,
      v.ytTags ? copyBtn("Tags kopiëren", v.ytTags) : null),
  ];
}

async function copy(btn, text, label) {
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = "Gekopieerd ✓";
  } catch {
    btn.textContent = "Kopiëren lukte niet: selecteer de tekst";
  }
  setTimeout(() => { btn.textContent = label; }, 2000);
}

async function remove(btn, v) {
  // A second click confirms (the page has no dialogs).
  if (btn.dataset.sure !== "1") { btn.dataset.sure = "1"; btn.textContent = "Zeker? Klik nog eens"; return; }
  btn.disabled = true;
  await api("/api/videos/library", { method: "DELETE", body: JSON.stringify({ videoUrl: v.videoUrl }) });
  await renderVideos(true);
}

// Sends the video to Jarne on Telegram first; only his Approve there puts it on YouTube.
async function sendToYoutube(btn, v) {
  btn.disabled = true;
  try {
    const r = await api("/api/videos/youtube", { method: "POST", body: JSON.stringify({ videoUrl: v.videoUrl }) });
    btn.textContent = r.quiet ? "Wordt gecontroleerd ✓" : "Gevraagd op Telegram ✓";
    if (r.message) note(btn, r.message);
  } catch (e) {
    btn.disabled = false;
    note(btn, e.message);
  }
}

// Captions for a video already on YouTube: the marketing agent adds them in the background.
async function sendCaptions(btn, v) {
  btn.disabled = true;
  try {
    await api("/api/videos/youtube/captions", { method: "POST", body: JSON.stringify({ videoUrl: v.videoUrl }) });
    btn.textContent = "Bezig ✓ (zie Activiteit)";
  } catch (e) {
    btn.disabled = false;
    note(btn, e.message);
  }
}

// A message under the buttons, so a long text wraps instead of stretching a button off the screen.
function note(btn, text) {
  const row = btn.closest(".vid-actions");
  row.parentElement.querySelector(".vid-note")?.remove();
  row.after(h("p", { class: "muted vid-note" }, text));
}

// Not linked yet: get Google's consent link and show it as the next step for this channel.
async function linkChannel(btn, biz) {
  btn.disabled = true;
  try {
    const { url } = await api("/api/youtube/connect");
    const link = h("a", { class: "btn btn-sm btn-primary", href: url, target: "_blank", rel: "noopener" }, "Open Google ↗");
    btn.replaceWith(link);
    note(link, `Log in met je Google-account en kies daar het kanaal ${BUSINESS[biz]}. Bij "App niet geverifieerd": Geavanceerd → Ga naar de app → alles toestaan. Daarna deze pagina vernieuwen.`);
  } catch (e) {
    btn.disabled = false;
    note(btn, e.message);
  }
}

// The linked YouTube channels, and a button to link (another) one through Google's consent screen.
async function youtubePanel() {
  try {
    const yt = await api("/api/youtube/links");
    linked = yt.channels;
    // Jarne, 7 Dec: one Google project per channel (each its own upload quota). One button per project.
    const projects = Math.max(1, yt.projects ?? 1);
    const linkBtns = Array.from({ length: projects }, (_, i) => h("button", { class: "btn btn-sm", onclick: async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const { url } = await api(`/api/youtube/connect?project=${i + 1}`);
        fill("yt-link", h("a", { class: "btn btn-sm btn-primary", href: url, target: "_blank", rel: "noopener" }, `Open Google en kies het kanaal (project ${i + 1}) ↗`));
      } catch (err) {
        b.disabled = false;
        b.textContent = err.message.slice(0, 120);
      }
    } }, projects > 1 ? `Koppelen via project ${i + 1}` : "YouTube-kanaal koppelen"));
    const linkBtn = h("span", {}, ...linkBtns);
    return h("div", { class: "panel" },
      h("h2", {}, "YouTube"),
      yt.configured
        ? h("p", { class: "muted" }, yt.channels.length
          ? `Gekoppeld: ${yt.channels.map((c) => projects > 1 ? `${c.title} (project ${c.project})` : c.title).join(", ")}. Koppel elk kanaal één keer (telkens dat kanaal kiezen bij Google).`
          : "Nog geen kanaal gekoppeld. Klik hieronder, log in en kies het kanaal; daarna nog eens voor het andere kanaal.")
        : h("p", { class: "muted" }, "YOUTUBE_CLIENT_ID en YOUTUBE_CLIENT_SECRET staan nog niet in Railway."),
      yt.channels.length ? h("p", { class: "muted" }, "Wat je zelf op YouTube zet, vindt de Brain om de 6 uur vanzelf terug (op YouTube-titel): het wordt als geplaatst gemarkeerd en de ondertitels komen erbij.") : null,
      yt.configured ? h("div", { class: "vid-actions", id: "yt-link" }, linkBtn,
        yt.channels.length ? h("button", { class: "btn btn-sm", onclick: async (e) => {
          const b = e.currentTarget;
          b.disabled = true;
          try { b.textContent = (await api("/api/videos/youtube/sync", { method: "POST" })).message; } catch (err) { b.textContent = err.message.slice(0, 120); }
        } }, "Nu op de kanalen nakijken") : null) : null);
  } catch {
    return null;
  }
}

// Approved videos and where they went online (10 Dec): a platform that failed shows its error and a button to try it
// again. Only videos Jarne already approved are listed, so the button posts nothing he did not approve.
const PLATFORM = { instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", tiktok: "TikTok" };
const PERMISSION = /missing permissions|does not have permission|\(#(10|200|190)\)|code (10|190|200)\b|code 100\/33\b|access token|OAuthException/i;

function platformRow(v, p) {
  const posted = v.posted?.[p];
  const failed = v.failed?.[p];
  if (posted) return h("li", {}, `${PLATFORM[p] ?? p}: `, posted === "queued" ? "in de wachtrij" : h("a", { href: posted, target: "_blank", rel: "noopener" }, "online ↗"));
  if (p === "tiktok") return h("li", { class: "muted" }, "TikTok: post je zelf");
  if (!failed) return h("li", { class: "muted" }, `${PLATFORM[p] ?? p}: nog niet`);
  const retry = h("button", { class: "btn btn-sm btn-primary", onclick: async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try { note(b, (await api("/api/videos/retry", { method: "POST", body: JSON.stringify({ videoUrl: v.videoUrl, platform: p }) })).message); }
    catch (err) { b.disabled = false; note(b, err.message); }
  } }, `Opnieuw naar ${PLATFORM[p] ?? p}`);
  const page = BUSINESS[v.business] ?? v.business;
  const relink = PERMISSION.test(failed.error) ? h("button", { class: "btn btn-sm", onclick: async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      const { url } = await api(`/api/meta/connect?business=${encodeURIComponent(v.business)}`);
      const link = h("a", { class: "btn btn-sm btn-primary", href: url, target: "_blank", rel: "noopener" }, "Open Facebook ↗");
      b.replaceWith(link);
      note(link, `Log in, kies de pagina ${page} en vink de Instagram-account aan. Daarna gaat de video vanzelf alsnog online.`);
    } catch (err) { b.disabled = false; note(b, err.message); }
  } }, `${page} opnieuw koppelen`) : null;
  return h("li", {},
    h("span", { class: "error-text" }, `${PLATFORM[p] ?? p}: mislukt`),
    h("span", { class: "muted" }, ` (${failed.tries}× geprobeerd, laatst ${ago(failed.at)}${failed.gaveUp ? ", gestopt" : ", probeert later opnieuw"}): ${failed.error}`),
    h("div", { class: "vid-actions" }, retry, relink));
}

// 12 Dec (Jarne: "I can't find the relink button"): always on top, one button per Facebook Page / Instagram account,
// whether or not a video failed. The link opens Facebook's own login; nothing is posted from here.
// 14 Dec: clipzss's Facebook Page (its Instagram reels keep their own clips login, Clips indienen).
const META_PAGES = [["routify", "RoamGem"], ["etsy-pod", "All You Can Wish"], ["clipping", "clipzss"]];
async function metaPanel() {
  const rows = await Promise.all(META_PAGES.map(async ([biz, label]) => {
    let status = "";
    try { status = (await api(`/api/meta/connect?business=${biz}`)).connected ? "gekoppeld" : "niet gekoppeld"; } catch (err) { status = err.message; }
    const btn = h("button", { class: "btn btn-sm btn-primary", onclick: async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const { url } = await api(`/api/meta/connect?business=${biz}`);
        const link = h("a", { class: "btn btn-sm btn-primary", href: url, target: "_blank", rel: "noopener" }, "Open Facebook ↗");
        b.replaceWith(link);
        note(link, `Log in, kies de pagina ${label} en vink ook de Instagram-account aan. Daarna gaan wachtende video's vanzelf alsnog online.`);
      } catch (err) { b.disabled = false; note(b, err.message); }
    } }, `${label} opnieuw koppelen`);
    return h("div", { class: "vid-actions" }, h("span", {}, `${label} (Facebook + Instagram): ${status} `), btn);
  }));
  return h("div", { class: "panel" }, h("h2", {}, "Instagram en Facebook koppelen"),
    h("p", { class: "muted" }, "Werkt posten op Instagram of Facebook niet (bijvoorbeeld \"missing permissions\"), koppel de pagina dan hier opnieuw."), ...rows);
}

async function approvedPanel() {
  try {
    const list = (await api("/api/videos/approved")).slice().reverse().slice(0, 12);
    if (!list.length) return null;
    const failing = list.filter((v) => v.failed && Object.keys(v.failed).length).length;
    return h("div", { class: "panel" },
      h("h2", {}, "Goedgekeurde video's"),
      h("p", { class: "muted" }, failing ? `${failing} video('s) staan nog niet overal online.` : "Alles wat goedgekeurd is, staat online of is ingepland."),
      ...list.map((v) => h("div", { class: "vid-meta" },
        h("strong", {}, v.title),
        h("p", { class: "muted" }, v.plannedAt ? `Ingepland ${new Date(v.plannedAt).toLocaleString("nl-BE")}` : `Goedgekeurd ${ago(v.approvedAt)}`),
        h("ul", {}, v.platforms.map((p) => platformRow(v, p))))));
  } catch {
    return null;
  }
}

export async function renderVideos(force = false) {
  if (!$("videos-body")) return;
  // 16 Dec: outliers at other channels, in their own block (shown even when the library is empty).
  renderOutliers(force);
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const list = await api("/api/videos/library");
    if (!list.length) return fill("videos-body", empty("Nog geen video's bewaard."));
    const checks = await api("/api/videos/checks").catch(() => ({ videos: {}, log: [] }));
    statuses = checks.videos ?? {};
    const groups = new Map();
    for (const v of list) groups.set(v.business, [...(groups.get(v.business) ?? []), v]);
    fill("videos-body", await autonomyPanel(checks.log), await roamgemResetPanel(), await queuePanel(), await metaPanel(), await approvedPanel(), await youtubePanel(), ...[...groups.entries()].map(([biz, vids]) =>
      h("div", { class: "panel" }, h("h2", {}, `${BUSINESS[biz] ?? biz} (${vids.length})`), h("div", { class: "vid-grid" }, vids.map(card)))));
  } catch (e) {
    fill("videos-body", empty(`Kon de video's niet laden: ${e.message}`));
  }
}
