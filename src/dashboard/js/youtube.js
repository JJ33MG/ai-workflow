// Statistics per video (Jarne, 6 Dec): YouTube, Instagram and Facebook. Per linked channel its subscribers and totals, and per video its views, likes and
// comments, with the views gained in the last 24 hours and 7 days (21 Dec: measured against the snapshot of exactly then;
// a video published inside the window counts all its views). Read-only; YouTube every hour, Instagram/Facebook every 2.
import { api, empty, fill, h, kpi, table, toast } from "./core.js";
import { failNote, freshLine, updatedAt } from "./freshness.js";
import { analyticsLine, bestCombination, sweetSpotRows, testingNow } from "./whatifModel.js";

const BUSINESS = { "the-sticks": "The Sticks", "black-box-files": "The Black Box Files", routify: "RoamGem", clipping: "Clipping (clipzss)", whatif: "What If", plotflight: "PlotFlight" };
const PRIVACY = { public: "Openbaar", private: "Privé", unlisted: "Niet vermeld" };
const SORTS = { new: "Nieuwste eerst", views: "Meeste weergaven", day: "Meeste groei (24 u)" };
let loaded = 0;
let data = null;
let optimiser = null;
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

// 14 Dec: where each video's views come from (YouTube Analytics' traffic sources), top three with their share.
const SOURCE = { SHORTS: "Shorts-feed", YT_SEARCH: "Zoeken", RELATED_VIDEO: "Voorgesteld", BROWSE: "Start/abonnementen-feed", SUBSCRIBER: "Abonnees", EXTERNAL: "Extern",
  YT_CHANNEL: "Kanaalpagina", PLAYLIST: "Playlist", YT_PLAYLIST_PAGE: "Playlistpagina", NO_LINK_OTHER: "Direct/onbekend", NOTIFICATION: "Meldingen", YT_OTHER_PAGE: "Andere YouTube-pagina",
  END_SCREEN: "Eindscherm", HASHTAGS: "Hashtags", SOUND_PAGE: "Geluidspagina", SHORTS_CONTENT_LINKS: "Link in een Short", VIDEO_REMIXES: "Remixes", ADVERTISING: "Advertenties",
  ANNOTATION: "Kaartjes", CAMPAIGN_CARD: "Campagnekaart", LIVE_REDIRECT: "Live-doorverwijzing", PRODUCT_PAGE: "Productpagina", IMMERSIVE_LIVE: "Live-feed" };
const sources = (t) => (t?.length ? t.slice(0, 3).map((s) => `${SOURCE[s.source] ?? s.source} ${s.share}%`).join(" · ") : "–");

function row(v, withWatch, withTraffic) {
  return h("tr", {},
    h("td", {}, v.thumb ? h("img", { class: "yt-thumb", src: v.thumb, alt: "", loading: "lazy" }) : null),
    h("td", {}, h("a", { href: v.url, target: "_blank", rel: "noopener" }, v.title || v.id),
      h("div", { class: "muted" }, `${v.seconds <= 180 ? "Short" : "Lange video"} · ${length(v.seconds)} · ${date(v.publishedAt)} · ${PRIVACY[v.privacy] ?? v.privacy}`)),
    h("td", { class: "num" }, n(v.views)),
    h("td", { class: "num" }, plus(v.day)),
    h("td", { class: "num" }, plus(v.week)),
    h("td", { class: "num" }, n(v.likes)),
    h("td", { class: "num" }, n(v.comments)),
    withWatch ? h("td", { class: "num" }, v.avgSeconds == null ? "–" : length(v.avgSeconds)) : null,
    withWatch ? h("td", { class: "num" }, v.avgPercent == null ? "–" : `${v.avgPercent}%`) : null,
    withTraffic ? h("td", { class: "muted", title: (v.traffic ?? []).map((s) => `${SOURCE[s.source] ?? s.source}: ${n(s.views)} (${s.share}%)`).join("\n") }, sources(v.traffic)) : null);
}

function channelPanel(c) {
  const name = BUSINESS[c.business] ?? c.title;
  if (c.error) return h("div", { class: "panel" }, h("h2", { class: "flush" }, name), h("p", { class: "muted" }, `Kon de cijfers niet ophalen: ${c.error}`));
  const list = c.list ?? [];
  const day = list.reduce((s, v) => s + (v.day ?? 0), 0);
  const week = list.reduce((s, v) => s + (v.week ?? 0), 0);
  // 21 Dec: YouTube's channel total lags hours behind its videos' counts; show the higher (fresher) of the two.
  const total = Math.max(c.views ?? 0, list.reduce((s, v) => s + (v.views ?? 0), 0));
  const priv = list.filter((v) => v.privacy === "private").length;
  // 23 Dec (Jarne: "ook geen fouten maken"): a channel whose last fetch failed keeps its last good numbers, said plainly.
  const kept = c.fetchErrorAt ? h("p", { class: "live-note" }, `${updatedAt(c.at, new Date()).text} · ${failNote(c)}`) : null;
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, name),
    kept,
    // 30 Dec: PlotFlight took over the clips channel; the old clips are never counted as its own.
    c.old?.videos ? h("p", { class: "muted" }, `Zonder de ${n(c.old.videos)} oude clips van clipzss (${n(c.old.views)} weergaven)${c.old.public ? `; ${n(c.old.public)} daarvan staan nog openbaar en gaan privé voor de start` : ", allemaal privé"}.`) : null,
    h("div", { class: "kpis" },
      kpi("Abonnees", n(c.subscribers)),
      kpi("Weergaven", n(total), "alles samen"),
      kpi("Laatste 24 u", plus(day), "weergaven erbij"),
      kpi("Laatste 7 dagen", plus(week), "weergaven erbij"),
      kpi("Video's", n(list.length), priv ? `${priv} nog privé` : "allemaal zichtbaar")),
    c.analytics ? null : h("p", { class: "muted" }, "Kijkduur per video nog onbekend: koppel dit kanaal één keer opnieuw (Video's → Koppelen via zijn project) voor de toestemming 'YouTube Analytics'."),
    c.trafficError ? h("p", { class: "muted" }, `Bronnen per video deze keer niet opgehaald (de vorige blijven staan): ${c.trafficError}`) : null,
    list.length
      ? table(["", "Video", "Weergaven", "24 u", "7 dagen", "Likes", "Reacties", ...(c.analytics ? ["Gem. kijkduur", "% bekeken"] : []), ...(c.traffic ? ["Bronnen (top 3)"] : [])], sorted(list).map((v) => row(v, c.analytics, c.traffic)))
      : empty("Nog geen video's op dit kanaal."));
}

// ---------- Instagram and Facebook (6 Dec) ----------
const PAGE_BIZ = { routify: "RoamGem", "etsy-pod": "Etsy-winkel", clipping: "clipzss" };
function socialRow(p, withShares) {
  return h("tr", {},
    h("td", {}, p.thumb ? h("img", { class: "yt-thumb", src: p.thumb, alt: "", loading: "lazy" }) : null),
    h("td", {}, p.url ? h("a", { href: p.url, target: "_blank", rel: "noopener" }, p.title || "(zonder tekst)") : (p.title || "(zonder tekst)"),
      h("div", { class: "muted" }, `${p.kind} · ${date(p.at)}`)),
    h("td", { class: "num" }, n(p.views ?? p.reach)),
    h("td", { class: "num" }, plus(p.day)),
    h("td", { class: "num" }, plus(p.week)),
    h("td", { class: "num" }, n(p.likes)),
    h("td", { class: "num" }, n(p.comments)),
    withShares ? h("td", { class: "num" }, n(p.shares)) : null);
}
function socialBlock(label, a, withShares, noInsights) {
  if (!a) return null;
  if (a.error) return h("div", {}, h("h3", {}, label), h("p", { class: "muted" }, `Kon de cijfers niet ophalen: ${a.error}`));
  const kept = a.fetchErrorAt ? h("p", { class: "live-note" }, `${updatedAt(a.at, new Date()).text} · ${failNote(a)}`) : null;
  const posts = a.posts ?? [];
  const sortedPosts = [...posts];
  if (sort === "views") sortedPosts.sort((x, y) => (y.views ?? y.reach ?? 0) - (x.views ?? x.reach ?? 0));
  else if (sort === "day") sortedPosts.sort((x, y) => (y.day ?? -1) - (x.day ?? -1));
  const headers = ["", "Post", withShares ? "Bereik" : "Weergaven", "24 u", "7 dagen", withShares ? "Reacties (emoji)" : "Likes", "Commentaren"];
  if (withShares) headers.push("Gedeeld");
  return h("div", {},
    h("h3", {}, `${label} · ${n(a.followers)} volgers`),
    kept,
    a.insights ? null : h("p", { class: "muted" }, noInsights ?? "Weergaven en bereik nog onbekend: daarvoor moet de pagina één keer opnieuw gekoppeld worden (extra toestemming 'insights')."),
    posts.length ? table(headers, sortedPosts.map((p) => socialRow(p, withShares))) : empty("Nog geen posts."));
}
function pagePanel(p) {
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, `${PAGE_BIZ[p.business] ?? p.page}: Instagram en Facebook`),
    socialBlock(p.instagram ? `Instagram @${p.instagram.username}` : "Instagram", p.instagram, false,
      p.business === "clipping" ? "Weergaven en bereik nog onbekend: de Instagram-login van de clips (Meta-app van clipzss) moet de toestemming 'instagram_manage_insights' krijgen en daarna één keer opnieuw gekoppeld worden." : undefined),
    socialBlock(`Facebook-pagina ${p.page}`, p.facebook, true),
    p.facebook ? null : h("p", { class: "muted" }, `${p.facebookMissing ?? "Nog geen Facebook-pagina gekoppeld"}. Koppelen: Video's → "Instagram en Facebook koppelen" → "${p.page} opnieuw koppelen".`));
}

// What If-optimalisatie (Jarne, 22 Dec: "de perfecte sweet spot van uploadtijd met speeltijd"): per factor the median
// views 48 h after upload, what is being tested now and the best combination so far (GET /api/whatif/optimiser).
function optimiserPanel(v) {
  if (!v) return null;
  const best = bestCombination(v);
  const rows = sweetSpotRows(v.analysis);
  const warn = analyticsLine(v);
  const region = v.audience?.region;
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, "What If-optimalisatie"),
    h("p", { class: "muted" }, `${updatedAt(v.at, new Date(), 150).text} (na elke uurmeting). Een winnaar pas met minstens ${v.rules?.minN ?? 6} Shorts per groep, +${v.rules?.minLiftPct ?? 15}% views na 48 u en p < ${String(v.rules?.maxP ?? 0.1).replace(".", ",")}; Shorts vóór 18 dec tellen niet mee.`),
    h("div", { class: "kpis" },
      kpi("Uploaduren", best.slots),
      kpi("Lengte", best.length),
      kpi("Openingszin", best.hook),
      kpi("Onderwerp", best.topic),
      kpi("Slotvraag", best.end),
      region ? kpi("Publiek (28 d)", `VS/CA ${region.us}%`, `Europa ${region.eu}% · rest ${region.other}%`) : null),
    warn ? h("p", { class: "muted" }, warn) : null,
    h("h3", {}, "Wat nu getest wordt"),
    ...testingNow(v).map((l) => h("p", { class: "flush" }, l)),
    h("h3", {}, "Sweet spot per factor"),
    rows.length
      ? table(["Factor", "Groep", "n", "Views na 48 u (mediaan)", "% bekeken", "Engaged", "Abonnees/1.000", "Oordeel"],
        rows.map((r) => h("tr", r.winner ? { class: "row-good" } : {}, h("td", {}, r.factor), h("td", {}, r.group), h("td", { class: "num" }, r.n), h("td", { class: "num" }, r.views48),
          h("td", { class: "num" }, r.pct), h("td", { class: "num" }, r.engaged), h("td", { class: "num" }, r.subs), h("td", {}, r.verdict))))
      : empty("Nog geen Shorts van 48 uur oud gemeten."),
    ...(v.analysis ?? []).filter((f) => f.note).map((f) => h("p", { class: "muted flush" }, `${f.label}: ${f.note}`)));
}

function draw() {
  const head = h("div", { class: "panel" },
    h("p", { class: "flush" },
      // 23 Dec: hourly plus a refresh when you look (older than 30 min, within the YouTube quota), Meta older than 60 min.
      `YouTube ${freshLine(data?.at, data?.freshness?.youtube, new Date(), 90).text} (elk uur, en als je kijkt na 30 min)`,
      data?.social?.pages?.length ? ` · Instagram en Facebook ${freshLine(data.social.at, data?.freshness?.social, new Date(), 150).text} (om de 2 uur, en als je kijkt na een uur)` : "",
      ". \"24 u\" en \"7 dagen\" zijn de weergaven erbij sinds precies 24 uur en 7 dagen geleden; een video die nieuwer is telt al zijn weergaven."),
    h("div", { class: "vid-actions" },
      ...Object.entries(SORTS).map(([k, label]) => h("button", { class: `btn btn-sm ${k === sort ? "btn-primary" : ""}`, onclick: () => { sort = k; draw(); } }, label)),
      h("button", { class: "btn btn-sm", onclick: (e) => refresh(e.currentTarget) }, "↻ Nu ophalen")));
  const channels = data?.channels ?? [];
  const pages = data?.social?.pages ?? [];
  fill("youtube-body", head,
    optimiserPanel(optimiser),
    ...(channels.length ? channels.map(channelPanel) : [empty("Nog geen gekoppeld YouTube-kanaal of nog geen cijfers. Klik op 'Nu ophalen'.")]),
    ...pages.map(pagePanel));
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
    optimiser = await api("/api/whatif/optimiser").catch(() => null);
    draw();
  } catch (e) {
    fill("youtube-body", empty(`Kon de YouTube-cijfers niet laden: ${e.message}`));
  }
}
