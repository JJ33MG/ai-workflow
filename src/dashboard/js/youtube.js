// YouTube statistics (Jarne, 6 Dec): per linked channel its subscribers and totals, and per video its views, likes and
// comments, with the views gained in the last day and week. Read-only; the Brain fetches them every 6 hours.
import { ago, api, empty, fill, h, kpi, table, toast } from "./core.js";

const BUSINESS = { "the-sticks": "The Sticks", "black-box-files": "The Black Box Files", routify: "RoamGem" };
const PRIVACY = { public: "Openbaar", private: "Privé", unlisted: "Niet vermeld" };
const SORTS = { new: "Nieuwste eerst", views: "Meeste weergaven", day: "Meeste groei (24 u)" };
let loaded = 0;
let data = null;
let sort = "new";

const n = (x) => (x == null ? "–" : Number(x).toLocaleString("nl-BE"));
const plus = (x) => (x == null ? "–" : x > 0 ? `+${n(x)}` : "0");
const length = (s) => (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`);
const date = (iso) => (iso ? new Date(iso).toLocaleDateString("nl-BE", { day: "numeric", month: "short" }) : "");

function sorted(list) {
  const l = [...list];
  if (sort === "views") l.sort((a, b) => b.views - a.views);
  else if (sort === "day") l.sort((a, b) => (b.day ?? -1) - (a.day ?? -1));
  return l;
}

function row(v) {
  return h("tr", {},
    h("td", {}, v.thumb ? h("img", { class: "yt-thumb", src: v.thumb, alt: "", loading: "lazy" }) : null),
    h("td", {}, h("a", { href: v.url, target: "_blank", rel: "noopener" }, v.title || v.id),
      h("div", { class: "muted" }, `${v.seconds <= 180 ? "Short" : "Lange video"} · ${length(v.seconds)} · ${date(v.publishedAt)} · ${PRIVACY[v.privacy] ?? v.privacy}`)),
    h("td", { class: "num" }, n(v.views)),
    h("td", { class: "num" }, plus(v.day)),
    h("td", { class: "num" }, plus(v.week)),
    h("td", { class: "num" }, n(v.likes)),
    h("td", { class: "num" }, n(v.comments)));
}

function channelPanel(c) {
  const name = BUSINESS[c.business] ?? c.title;
  if (c.error) return h("div", { class: "panel" }, h("h2", { class: "flush" }, name), h("p", { class: "muted" }, `Kon de cijfers niet ophalen: ${c.error}`));
  const list = c.list ?? [];
  const day = list.reduce((s, v) => s + (v.day ?? 0), 0);
  const week = list.reduce((s, v) => s + (v.week ?? 0), 0);
  const priv = list.filter((v) => v.privacy === "private").length;
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, name),
    h("div", { class: "kpis" },
      kpi("Abonnees", n(c.subscribers)),
      kpi("Weergaven", n(c.views), "alles samen"),
      kpi("Laatste 24 u", plus(day), "weergaven erbij"),
      kpi("Laatste 7 dagen", plus(week), "weergaven erbij"),
      kpi("Video's", n(list.length), priv ? `${priv} nog privé` : "allemaal zichtbaar")),
    list.length
      ? table(["", "Video", "Weergaven", "24 u", "7 dagen", "Likes", "Reacties"], sorted(list).map(row))
      : empty("Nog geen video's op dit kanaal."));
}

function draw() {
  const head = h("div", { class: "panel" },
    h("p", { class: "flush" },
      data?.at ? `Bijgewerkt ${ago(data.at)}. ` : "Nog geen cijfers opgehaald. ",
      "De groei per dag en week verschijnt zodra er een meting van een dag (en een week) eerder is."),
    h("div", { class: "vid-actions" },
      ...Object.entries(SORTS).map(([k, label]) => h("button", { class: `btn btn-sm ${k === sort ? "btn-primary" : ""}`, onclick: () => { sort = k; draw(); } }, label)),
      h("button", { class: "btn btn-sm", onclick: (e) => refresh(e.currentTarget) }, "↻ Nu ophalen")));
  const channels = data?.channels ?? [];
  fill("youtube-body", head, ...(channels.length ? channels.map(channelPanel) : [empty("Nog geen gekoppeld kanaal of nog geen cijfers. Klik op 'Nu ophalen'.")]));
}

async function refresh(btn) {
  btn.disabled = true;
  try {
    const r = await api("/api/youtube/stats/refresh", { method: "POST" });
    toast(r.message);
    setTimeout(() => renderYoutube(true), 45_000);
  } catch (e) {
    toast(`Lukte niet: ${e.message}`);
  } finally {
    btn.disabled = false;
  }
}

export async function renderYoutube(force = false) {
  if (!document.getElementById("youtube-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    data = await api("/api/youtube/stats");
    draw();
  } catch (e) {
    fill("youtube-body", empty(`Kon de YouTube-cijfers niet laden: ${e.message}`));
  }
}
