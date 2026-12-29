// Scout's ideas: new ones first with vote buttons, then what Jarne chose to build, later, or not.
import { act, ago, api, empty, fill, h, state, table, toast } from "./core.js";
import { attachDictation } from "./dictate.js";

const KIND = { new_business: "Nieuw bedrijf", grow: "Meer verdienen", brain: "Brain beter maken", trend: "Trend" };
const GROUPS = [
  ["new", "Nieuw: jouw mening stuurt het lab"],
  ["build", "Bouwen"],
  ["later", "Later"],
  ["done", "Gebouwd"],
  ["no", "Afgewezen"],
];
const VOTES = [
  ["build", "👍 Bouwen", "btn-primary"],
  ["later", "🕐 Later", ""],
  ["no", "👎 Nee", ""],
];

// ---------- Jarne's opinion (22 Dec): typed or dictated, per idea and in general ----------

const VOTE_NL = { build: "bouwen", later: "later", no: "nee" };
const SOURCE_NL = { dashboard: "getypt", voice: "ingesproken", telegram: "Telegram", seed: "eerder gezegd" };
export const STEERS = "Jouw mening stuurt het lab; zonder reactie beslist Claude op het bewijs.";

/**
 * A text box with a microphone (the browser's free speech recognition, nl-BE) and send buttons. `send(body)` posts;
 * with `votes`, Bouwen / Later / Nee send the vote with the text, "Alleen opslaan" only the text.
 */
export function opinionBox({ label, placeholder, path, votes = false, id }) {
  const text = h("textarea", { class: "opinion-text", rows: "3", placeholder, "aria-label": label, id });
  const mic = h("button", { type: "button", class: "btn btn-sm opinion-mic" }, "🎙️ Inspreken");
  const status = h("span", { class: "muted opinion-status", "aria-live": "polite" }, "");
  let voice = false;
  attachDictation(text, mic, {
    lang: "nl-BE",
    onText: () => { voice = true; },
    onState: (st) => { status.textContent = st === "listening" ? "Luistert… spreek nu" : st.startsWith("error:") ? `Inspreken lukte niet (${st.slice(6)}); typ gerust` : ""; },
  });
  const send = async (button, vote) => {
    const value = String(text.value ?? "").trim();
    if (!value && !vote) { toast("Schrijf of spreek eerst kort in wat je ervan vindt"); return; }
    button.disabled = true;
    try {
      const res = await api(path, { method: "POST", body: JSON.stringify({ text: value, ...(vote ? { vote } : {}), source: voice ? "voice" : "dashboard" }) });
      toast(res.message ?? "Genoteerd");
      text.value = "";
      voice = false;
      await state.onReload();
    } catch (err) {
      if (err.message !== "unauthorized") toast(`Mislukt: ${err.message}`);
    } finally {
      button.disabled = false;
    }
  };
  const buttons = votes
    ? [...VOTES.map(([v, l, cls]) => h("button", { type: "button", class: `btn btn-sm ${cls}`, onclick: (e) => send(e.currentTarget, v) }, l)),
      h("button", { type: "button", class: "btn btn-sm", onclick: (e) => send(e.currentTarget, null) }, "Alleen opslaan")]
    : [h("button", { type: "button", class: "btn btn-sm btn-primary", onclick: (e) => send(e.currentTarget, null) }, "Opslaan")];
  return h("div", { class: "opinion" },
    h("label", { class: "opinion-label", for: id }, label),
    text,
    h("div", { class: "idea-actions" }, mic, ...buttons),
    status);
}

function earlierFeedback(list) {
  if (!list?.length) return null;
  return h("ul", { class: "opinion-earlier" }, list.map((f) => h("li", {},
    h("span", { class: "muted" }, `${ago(f.at)} · ${SOURCE_NL[f.source] ?? f.source}${f.vote ? ` · ${VOTE_NL[f.vote] ?? f.vote}` : ""}: `), f.text || "(zonder uitleg)")));
}

// Ideas from search demand (Jarne, 22 Dec): what people search or ask, how often, what answers exist now, and the start cost.
const SRC_NL = { stackexchange: "Stack Exchange", reddit: "Reddit", hn: "Hacker News", "google-suggest": "Google", "bing-suggest": "Bing" };
const euro = (x) => `€${Math.round(Number(x) || 0)}`;
export const startCostLine = (c) => (c ? `${euro(c.oneOffEur)} eenmalig + ${euro(c.monthlyEur)}/maand vóór de eerste verkoop${c.note ? ` (${c.note})` : ""}` : "niet opgegeven");
const safeUrl = (u) => (/^https?:\/\//.test(u ?? "") ? u : null);

// The first-customer channel (Idea bar widened, Jarne 22 Dec: our one mailbox sends about 20 a day). Same words as channelText in src/lib/ideaLab.ts.
const CHANNEL_NL = {
  "own-mailbox": "onze ene mailbox (cold e-mail, 20 per dag, gedeeld met Crash Explainer en Failure Exhibits)",
  search: "zoekverkeer (Google, Bing)",
  marketplace: "een marktplaats",
  community: "communities (Reddit, Discord, forums)",
  "app-store": "app stores",
  partners: "partners en doorverwijzers",
  other: "een ander kanaal",
};
export const channelLine = (ch) => {
  if (!ch?.kind) return "niet opgegeven";
  const how = ch.kind === "own-mailbox" ? "telt mee in onze mailboxcapaciteit" : ch.usesMailbox ? "eigen kanaal, deels via onze mailbox" : "eigen kanaal, niet via onze mailbox";
  return `${CHANNEL_NL[ch.kind] ?? ch.kind}; ${how}${ch.note ? ` (${ch.note})` : ""}`;
};

export function demandBlock(d) {
  if (!d || (!d.gaps?.length && !d.startCost && !d.firstChannel)) return null;
  return h("div", { class: "idea-demand" },
    h("p", { class: "flush" }, h("strong", {}, "🔎 Zoekvraag: "), d.gaps?.length ? "waar mensen naar zoeken of vragen, met weinig goede antwoorden" : "geen vraaggat geciteerd"),
    d.gaps?.length ? h("ul", { class: "idea-sources" }, d.gaps.map((g) => h("li", {},
      safeUrl(g.url) ? h("a", { href: g.url, target: "_blank", rel: "noopener noreferrer" }, `"${g.query}"`) : `"${g.query}"`,
      h("span", { class: "muted" }, ` · ${SRC_NL[(g.source ?? "").replace(/^demand:/, "")] ?? ""}${g.demand ? ` · ${g.demand}` : ""}${g.answers ? ` · nu: ${g.answers}` : ""}`)))) : null,
    h("p", {}, h("strong", {}, "💶 Startkosten: "), startCostLine(d.startCost)),
    d.firstChannel ? h("p", {}, h("strong", {}, "📣 Eerste klanten: "), channelLine(d.firstChannel)) : null);
}

function card(i, feedback = []) {
  return h(
    "div",
    { class: "panel idea-card", id: `idea-${i.id}` },
    h(
      "div",
      { class: "muted" },
      `${KIND[i.kind] ?? i.kind}${i.outsideBox ? " · buiten de lijntjes" : ""} · ${ago(i.createdAt)}${i.origin === "weekly" ? " · Brain-review" : ""}${i.origin === "pitch" ? " · Pitch" : ""}`,
    ),
    h("h3", { class: "flush" }, i.title),
    h("p", {}, i.summary),
    demandBlock(i.demand),
    i.body && h("details", {}, h("summary", {}, "Volledige pitch (zoals op Telegram)"), h("p", { class: "pitch-body", style: "white-space: pre-wrap" }, i.body)),
    h("p", {}, h("strong", {}, "Waarom nu: "), i.whyNow),
    h("p", { class: "muted" }, `Opbrengst: ${i.money} · Kosten: ${i.cost} · Moeite: ${i.effort}`),
    h("p", {}, h("strong", {}, "Eerste stap: "), i.firstStep),
    h("p", { class: "muted" }, h("strong", {}, "Risico's: "), i.risks),
    i.sources?.length &&
      h(
        "ul",
        { class: "idea-sources" },
        i.sources.map((s) => h("li", {}, h("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.title || s.url))),
      ),
    i.feedback && h("p", { class: "muted" }, `Jouw reden: ${i.feedback}`),
    earlierFeedback(feedback),
    h("details", { class: "opinion-wrap", open: i.status === "new" },
      h("summary", {}, `Jouw mening${feedback.length ? ` (${feedback.length})` : ""}`),
      h("p", { class: "muted" }, STEERS),
      opinionBox({ label: "Waarom vind je dit goed of niet goed?", placeholder: "Kort: wat spreekt je aan, wat niet? Typ, of tik op 🎙️ en spreek in.",
        path: `/api/idea-lab/ideas/${i.id}/feedback`, votes: true, id: `opinion-${i.id}` })),
    i.status === "build" &&
      h("div", { class: "idea-actions" }, h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/ideas/${i.id}/done`, {}) }, "✓ Gebouwd")),
  );
}

/** "#ideas?idea=<id>" (the Telegram link): open that idea's box once. */
let jumped = "";
function jumpToIdea() {
  const m = String(globalThis.location?.hash ?? "").match(/^#ideas\?idea=([^&]+)/);
  if (!m || jumped === m[1]) return;
  jumped = m[1];
  const id = decodeURIComponent(m[1]);
  const el = globalThis.document?.getElementById(`idea-${id}`);
  el?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  globalThis.document?.getElementById(`opinion-${id}`)?.focus?.({ preventScroll: true });
}

export async function renderIdeas(d) {
  const v = await renderIdeaLab();
  const byIdea = v?.feedback?.byIdea ?? {};
  const ideas = d?.ideas ?? [];
  if (!ideas.length) {
    fill("ideas-list", empty("Nog geen ideeën. Scout stuurt de eerste morgen om 08:00, of vraag er nu één met /idee in Telegram."));
    return;
  }
  fill(
    "ideas-list",
    ...GROUPS.filter(([status]) => ideas.some((i) => i.status === status)).map(([status, label]) =>
      h("div", { class: "stack" }, h("h2", {}, label), ideas.filter((i) => i.status === status).map((i) => card(i, byIdea[i.id] ?? []))),
    ),
  );
  jumpToIdea();
}

/** The demand-gap research (22 Dec): the strongest gaps of the last two weeks and how each source did. */
function demandPanel(dm) {
  if (!dm) return null;
  const run = dm.lastRun;
  const st = Object.entries(run?.status ?? {});
  return h("div", { class: "panel" },
    h("h3", { class: "flush" }, `Zoekvraag: ${dm.count} vraaggaten (de hoofdbron van het lab)`),
    h("p", { class: "muted" }, "Wat veel mensen zoeken of vragen, met weinig goede antwoorden: Stack Exchange, Reddit, Hacker News, Google- en Bing-suggesties, " +
      `Bing-zoekvolume en Wikipedia. Gratis, elke dag vóór het bedenken. Laatste zoektocht: ${run ? `${ago(run.at)}, ${run.found} vragen, ${run.added} nieuw` : "nog niet"}.`),
    st.length ? h("p", { class: "muted" }, st.map(([k, x]) => `${SRC_NL[k] ?? k}: ${x.ok ? "✓" : "✗"} ${x.found}${x.error ? ` (${x.error})` : ""}`).join(" · ")) : null,
    dm.top?.length ? h("ul", {}, dm.top.map((g) => h("li", {}, link(g.url, `"${g.what}"`),
      h("span", { class: "muted" }, ` · score ${g.demandScore ?? "?"} · ${g.demand ?? ""} · nu: ${g.answers ?? "?"}${g.usedCount ? ` · ${g.usedCount}× gebruikt` : ""}`)))) : empty("Nog geen vraaggaten; de eerste zoektocht loopt vóór het volgende lab."),
  );
}

// ---------- "Stuur het naar het lab" and trend scouting (Jarne, 22 Dec) ----------

const VERDICT_NL = { build: "✅ Bouwen", adapt: "🔁 Aanpassen", no: "❌ Nee" };
const INBOX_STATUS = { pending: "⏳ wordt bekeken", failed: "⚠️ mislukt" };
const TREND_NL = { producthunt: "Product Hunt", "hn-front": "HN voorpagina", "show-hn": "Show HN", "reddit-top": "Reddit", "youtube-trending": "YouTube populair" };
export const MAX_VIDEO_MB = 100;

/** Sends a video file as the raw body (the API takes up to 100 MB). */
async function uploadVideo(file, note) {
  const res = await fetch("/api/idea-lab/inbox/video", { method: "POST", body: file,
    headers: { authorization: `Bearer ${state.token}`, "content-type": file.type?.startsWith("video/") ? file.type : "video/mp4", "x-file-name": encodeURIComponent(file.name ?? "video.mp4"), "x-note": encodeURIComponent(note ?? "") } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Verzoek mislukt (${res.status})`);
  return body;
}

/** The box to paste a link or pick a video (from the phone: saved TikTok/Instagram videos). */
export function inboxBox() {
  const link = h("input", { type: "url", class: "opinion-text", placeholder: "Plak een link (TikTok, YouTube, een website…)", "aria-label": "Link voor het lab", id: "inbox-link" });
  const file = h("input", { type: "file", accept: "video/*", "aria-label": "Video voor het lab", id: "inbox-file" });
  const note = h("input", { type: "text", class: "opinion-text", placeholder: "Wat viel je op? (optioneel)", "aria-label": "Notitie", id: "inbox-note" });
  const status = h("span", { class: "muted", "aria-live": "polite" }, "");
  const send = async (button) => {
    const f = file.files?.[0];
    const url = String(link.value ?? "").trim();
    if (!f && !url) { toast("Plak een link of kies een video"); return; }
    if (f && f.size > MAX_VIDEO_MB * 1024 * 1024) { toast(`De video is groter dan ${MAX_VIDEO_MB} MB`); return; }
    button.disabled = true;
    status.textContent = f ? "Uploaden…" : "Versturen…";
    try {
      const r = f ? await uploadVideo(f, note.value) : await api("/api/idea-lab/inbox/link", { method: "POST", body: JSON.stringify({ url, note: note.value }) });
      toast(r.message ?? "Naar het lab");
      link.value = ""; note.value = ""; file.value = "";
      status.textContent = "";
      await state.onReload();
    } catch (err) {
      status.textContent = "";
      if (err.message !== "unauthorized") toast(`Mislukt: ${err.message}`);
    } finally {
      button.disabled = false;
    }
  };
  return h("div", { class: "opinion" },
    h("label", { class: "opinion-label", for: "inbox-link" }, "Link of video"),
    link, file, note,
    h("div", { class: "idea-actions" }, h("button", { type: "button", class: "btn btn-sm btn-primary", onclick: (e) => send(e.currentTarget) }, "🧪 Naar het lab")),
    status);
}

/** One item Jarne sent, with the lab's verdict. */
export function inboxItem(i) {
  const r = i.result;
  const what = i.kind === "link" ? link(i.link, i.link) : `🎬 ${i.name ?? "video"}`;
  return h("details", { class: "panel", id: `inbox-${i.id}` },
    h("summary", {}, r ? `${VERDICT_NL[r.verdict] ?? r.verdict}: ${r.title}` : `${INBOX_STATUS[i.status] ?? i.status}: `, r ? null : what,
      h("span", { class: "muted" }, ` · ${ago(i.at)} · ${i.origin === "telegram" ? "Telegram" : "dashboard"}`)),
    r ? null : i.error ? h("p", {}, `Fout: ${i.error} `, h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/idea-lab/inbox/${i.id}/retry`, {}) }, "Opnieuw")) : null,
    i.note ? h("p", { class: "muted" }, `Jouw notitie: ${i.note}`) : null,
    r ? [
      h("p", {}, what),
      h("p", {}, h("strong", {}, "Wat het toont: "), r.shows),
      h("p", {}, h("strong", {}, "Verdienmodel: "), r.businessModel),
      r.claims?.length ? h("div", {}, h("strong", {}, "Claims:"), h("ul", {}, r.claims.map((c) => h("li", {}, `${c.verifiable ? "✓ te checken" : "✗ niet te checken"}: ${c.claim}`, h("span", { class: "muted" }, ` (${c.why})`))))) : null,
      h("p", {}, h("strong", {}, "Oordeel: "), `${VERDICT_NL[r.verdict] ?? r.verdict}. ${r.why}`),
      r.adaptation ? h("p", {}, h("strong", {}, "Onze versie: "), r.adaptation) : null,
      h("p", {}, h("strong", {}, "Wat we leren: "), `formaat: ${r.learn?.format ?? "?"} · hook: ${r.learn?.hook ?? "?"}`),
      i.limits?.length ? h("p", { class: "muted" }, `Niet gezien: ${i.limits.join("; ")}`) : null,
      i.transcript ? h("details", {}, h("summary", {}, "Gesproken tekst"), h("p", { class: "muted" }, i.transcript)) : null,
    ] : null);
}

/** The lab's inbox: the box, then everything Jarne sent, newest first. */
export function inboxPanel(items) {
  return h("div", { class: "panel", id: "idea-inbox" },
    h("h2", { class: "flush" }, "Stuur het naar het lab"),
    h("p", { class: "muted" }, "Een TikTok, Instagram-video of link gezien? Plak de link of zet de video hier (tot 100 MB), of stuur hem naar de Telegram-bot. " +
      "Het lab bekijkt de beelden, de gesproken tekst en de claims, en zegt of het de ideeënlat haalt (bouwen / aanpassen / nee) en wat we ervan leren. " +
      "Instagram-links kan het lab niet openen (alleen met inloggen): stuur dan de video zelf."),
    inboxBox(),
    items?.length ? items.map(inboxItem) : empty("Nog niets gestuurd."));
}

/** What the trend scout saw this week, how each source did, and which sources are skipped and why. */
export function trendsPanel(t) {
  if (!t) return null;
  const run = t.lastRun;
  const st = Object.entries(run?.status ?? {});
  return h("div", { class: "panel" },
    h("h3", { class: "flush" }, `Trends: ${t.count} in de bank`),
    h("p", { class: "muted" }, "Elke dag gratis gekeken wat nu doorbreekt: Product Hunt, Hacker News (voorpagina en Show HN), Reddit (r/Entrepreneur, r/SideProject, r/smallbusiness, r/startups, r/SaaS) " +
      `en YouTube populair (VS, VK). Inspiratie voor het lab, geen bewijs dat iemand betaalt. Laatste ronde: ${run ? `${ago(run.at)}, ${run.found} gezien, ${run.added} nieuw` : "nog niet"}.`),
    st.length ? h("p", { class: "muted" }, st.map(([k, x]) => `${TREND_NL[k] ?? k}: ${x.ok ? "✓" : "✗"} ${x.found}${x.error ? ` (${x.error})` : ""}`).join(" · ")) : null,
    t.top?.length ? h("ul", {}, t.top.map((g) => h("li", {}, link(g.url, g.what), h("span", { class: "muted" }, ` · score ${g.demandScore ?? "?"} · ${g.demand ?? ""}`)))) : empty("Nog geen trends; de eerste ronde loopt vóór het volgende lab."),
    h("div", { class: "idea-actions" }, h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/idea-lab/trends/run", {}) }, "Nu kijken")),
    t.skipped?.length ? h("details", {}, h("summary", {}, `Niet gebruikt (${t.skipped.length}): voorwaarden of inloggen`),
      h("ul", {}, t.skipped.map((x) => h("li", {}, h("strong", {}, `${x.name}: `), x.why)))) : null);
}

// ---------- the idea lab (15 Dec): evidence bank, today's candidates with the debate, lessons, scoreboard, cost ----------

const eurc = (c) => `€${((c ?? 0) / 100).toFixed(2).replace(".", ",")}`;
const pct = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const DIM = { novelty: "nieuw", evidence: "bewijs", timeToSale: "snel €", cost: "goedkoop", risk: "veilig", fit: "past", taste: "smaak" };
const VERDICT = { pitched: "gepitcht", shortlist: "debat overleefd", rejected: "afgevallen", unjudged: "nog niet beoordeeld (bewaard voor de volgende run)" };
/** Only plain web links become clickable. */
const link = (url, text) => (/^https?:\/\//.test(url ?? "") ? h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, text) : text);

const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

function candidateRow(c) {
  const s = c.scores ?? {};
  return h("details", { class: "panel" },
    h("summary", {}, `${c.total.toFixed(1)} · ${c.title} · ${VERDICT[c.verdict] ?? c.verdict}${c.gates?.length ? ` (${c.gates.join("; ")})` : ""}`),
    h("p", {}, c.concept?.oneLiner ?? ""),
    h("p", { class: "muted" }, `Verkoopt: ${c.concept?.sells ?? "–"} aan ${c.concept?.buyer ?? "–"} voor ${c.concept?.price ?? "–"} · Eerste 10 kopers: ${c.concept?.firstBuyers ?? "–"}`),
    h("p", { class: "muted" }, `Voordeel: ${c.concept?.advantage ?? "–"} · Waarom niet voor de hand: ${c.concept?.whyNotObvious ?? "–"}`),
    h("p", { class: "muted" }, Object.entries(DIM).filter(([k]) => s[k] != null).map(([k, l]) => `${l} ${s[k]}`).join(" · ")),
    c.critic && h("p", {}, h("strong", {}, "Criticus: "), c.critic),
    c.taste && h("p", {}, h("strong", {}, "Jouw smaak (rechter): "), c.taste),
    c.rebuttal && h("p", {}, h("strong", {}, "Weerwoord: "), c.rebuttal),
    c.debate && h("p", {}, h("strong", {}, "Debat: "), c.debate),
    (c.concept?.evidenceUrls ?? []).length ? h("p", { class: "muted" }, "Bewijs: ", ...(c.concept.evidenceUrls.map((u, i) => [i ? ", " : "", link(u, hostOf(u))]))) : null,
  );
}

function lessonList(title, list) {
  if (!list?.length) return null;
  return h("details", {}, h("summary", {}, `${title} (${list.length})`),
    h("ul", {}, list.map((l) => h("li", {}, `${l.kind === "hard" ? "🔒 " : ""}${l.polarity === "prefer" ? "WEL" : "NIET"}: ${l.rule}`,
      h("span", { class: "muted" }, ` · ${l.origin}, ${l.support} voor / ${l.against} tegen${l.why ? ` · ${l.why}` : ""}`)))));
}

function calibrationPanel(v) {
  const c = v.calibration;
  const set = v.calibrationSet ?? [];
  const intro = h("p", { class: "muted" }, "Elke zondag (en na elke retro) beoordeelt de criticus een vaste ijkset: wat jij goedkeurde (Crash Explainer, de Datawinkel) " +
    "moet slagen, wat jij afwees (sjablonen, quizpakketten, Fiverr-vertalingen, abonnementjes van $9) moet falen. Zit hij ernaast, dan wordt hij bijgestuurd.");
  if (!c) return h("div", { class: "panel" }, h("h3", { class: "flush" }, "IJking van de criticus"), intro,
    empty(`Nog niet gedraaid. IJkset: ${set.filter((i) => i.expect === "pass").length} goede en ${set.filter((i) => i.expect === "fail").length} afgewezen ideeën.`));
  const row = (r) => h("tr", {},
    h("td", {}, `${r.title}${r.anchor ? "" : " (blind)"}`),
    h("td", {}, r.expect === "pass" ? "moet slagen" : "moet falen"),
    h("td", {}, r.scores ? `nieuw ${r.scores.novelty} · bewijs ${r.scores.evidence} · totaal ${r.total}` : "–"),
    h("td", {}, r.gates.length ? r.gates.join(", ") : "door"),
    h("td", {}, r.ok ? "✅" : "❌"));
  const run = (title, x) => x && h("details", { open: !x.ok || x.variant === "current" }, h("summary", {}, `${title}: ${x.line}`),
    table(["Idee", "Verwacht", "Scores", "Poorten", "Klopt"], x.rows.map(row)));
  return h("div", { class: "panel" },
    h("h3", { class: "flush" }, `IJking van de criticus ${c.current.ok ? "✅" : "❌"}`), intro,
    h("p", {}, `Laatst: ${ago(c.at)} (${c.reason}, richtlijnen versie ${c.guidanceVersion})${c.reverted ? ` · richtlijnen ${c.reverted.from} teruggezet naar ${c.reverted.to}` : ""}`),
    run("Nu", c.current), run("Oude criticus (tot 17 dec)", c.legacy),
    c.history?.length > 1 ? h("p", { class: "muted" }, `Vorige: ${c.history.slice(1, 6).map((x) => `${x.at.slice(5, 10)} ${x.ok ? "✅" : "❌"}`).join(" · ")}`) : null);
}

/** "Wat het lab van jou leerde": the distilled "Jarne wil / wil niet" that the generator and the critic get. */
function learnedPanel(fb) {
  const st = fb.steer;
  const list = (xs) => (xs?.length ? h("ul", {}, xs.map((x) => h("li", {}, x))) : h("p", { class: "muted" }, "–"));
  return h("div", { class: "panel" },
    h("h3", { class: "flush" }, "Wat het lab van jou leerde"),
    st ? h("p", { class: "muted" }, `Bijgewerkt ${ago(st.at)} uit ${st.basedOn} reactie(s)${st.by === "rules" ? " (jouw woorden letterlijk)" : ""}${fb.stale ? " · nieuwe reactie wordt verwerkt" : ""}. ` +
      "De bedenker en de criticus krijgen dit bij elke run, direct na de harde regels.") : null,
    st ? [h("h4", {}, "Jarne wil"), list(st.wants), h("h4", {}, "Jarne wil niet"), list(st.wantsNot)]
      : empty(fb.count ? "Je reactie wordt nu verwerkt." : "Nog niets: geef hierboven of bij een idee je mening."),
  );
}

/** Keep going until N ideas pass (Jarne, 23 Dec: "blijf nadenken totdat ze mij op zijn minst 5 ideeën geven die erdoor geraken"). */
export function untilPanel(u, paused = false) {
  const busy = u?.status === "bezig";
  return h("div", { class: "panel", id: "idea-until" },
    h("h3", { class: "flush" }, "Doordenken tot er genoeg door zijn"),
    h("p", { class: busy ? "" : "muted" }, u ? `${u.line}${u.updatedAt ? ` · bijgewerkt ${ago(u.updatedAt)}` : ""}` : "Nog niet gedraaid."),
    u?.titles?.length ? h("ul", {}, u.titles.map((t) => h("li", {}, t))) : null,
    u?.rounds?.length ? h("details", { open: busy ? "" : null }, h("summary", {}, `Waarom ze faalden, per ronde (${u.rounds.length})`),
      h("ul", {}, [...u.rounds].reverse().slice(0, 12).map((r) => h("li", {}, r.line)))) : null,
    h("p", { class: "muted" }, "Elke ronde ~20 nieuwe ideeën uit telkens andere markten (hoogstens 1 juridisch), met zoekvragen van de kopers van die markt, en leert van waarom de vorige ronde faalde. De beste ideeën die alleen nog bewijs missen krijgen elk één gerichte zoektocht naar wie al betaalt (max 5 per ronde); daarna oordeelt dezelfde criticus opnieuw. De lat zakt nooit; stopt na het maximum aantal rondes, bij het extra labbudget of als het dagbudget van de Brain bijna op is."),
    paused ? h("p", { class: "muted" }, "Het lab staat stil: doordenken tot N ideeën (tot €2,40 per keer) start niet. Eén run met een vast budget kan bovenaan deze pagina.") :
    busy ? null : h("div", { class: "idea-actions" },
      [3, 5].map((n) => h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/idea-lab/until", { target: n }) }, `Denk door tot ${n} ideeën door zijn`))),
  );
}

const dayNl = (d) => { const m = String(d ?? "").match(/^\d{4}-(\d{2})-(\d{2})/); return m ? `${Number(m[2])}/${Number(m[1])}` : String(d ?? ""); };

/**
 * On top of the Ideeën page while the lab stands still (Jarne, 25 Dec: "we moeten echt stoppen met geld te versmijten
 * bij het ideeënlab"): the plain line, the pitches that wait for his answer, and one run on demand with a fixed budget.
 */
export function pausePanel(v) {
  const p = v?.pause;
  if (!p?.paused) return null;
  const open = v.openPitches ?? [];
  const busy = v.until?.status === "bezig";
  const run = (cents, label) => h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/idea-lab/run-once", { budgetCents: cents },
    `Eén run starten? Kost hoogstens ${eurc(cents)}; daarna staat het lab weer stil.`) }, label);
  return h("div", { class: "panel", id: "idea-paused" },
    h("h2", { class: "flush" }, p.line),
    open.length ? h("ul", {}, open.map((i) => h("li", {}, h("a", { href: `#ideas?idea=${encodeURIComponent(i.id)}`,
      onclick: () => globalThis.document?.getElementById(`idea-${i.id}`)?.scrollIntoView?.({ behavior: "smooth", block: "start" }) }, i.title),
      h("span", { class: "muted" }, ` · ${ago(i.createdAt)} · tik Bouwen, Later of Nee bij het idee hieronder`)))) : h("p", { class: "muted" }, "Er wacht niets op jou."),
    h("p", { class: "muted" }, "Er draait niets meer vanzelf: geen nachtelijk onderzoek, geen dagelijkse ronde, geen retro. Een run start alleen als jij hieronder tikt, en stopt bij het bedrag op de knop. " +
      `${v.waiting ? `Er liggen nog ${v.waiting} bedachte kandidaten klaar die nooit beoordeeld werden (het budget was op): een run beoordeelt die eerst, dat kost ongeveer €0,15. ` : ""}${p.inboxNote ?? ""}`),
    busy ? h("p", {}, "Er loopt nu een run die jij startte.") : h("div", { class: "idea-actions" },
      run(60, "Start één run (max €0,60)"), run(100, "Start één run (max €1,00)"),
      h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/idea-lab/settings", { paused: false, capCents: 40 },
        "Het lab weer elke dag laten draaien? Dat kost tot €0,40 per dag, ook als er geen idee uitkomt.") }, "Weer elke dag laten draaien")));
}

/** What the lab really cost: per day for two weeks, in total since it started, and per idea that reached Jarne. */
export function spendPanel(sp) {
  if (!sp) return null;
  const p = sp.pitches ?? { total: 0, build: 0, later: 0, no: 0, open: 0 };
  return h("div", { class: "panel", id: "idea-spend" },
    h("h3", { class: "flush" }, `Wat het lab kostte: ${eurc(sp.sinceCents)} sinds ${dayNl(sp.since)}`),
    h("p", {}, `${p.total} voorstel${p.total === 1 ? "" : "len"} bereikte${p.total === 1 ? "" : "n"} jou in die tijd: ${p.build} gekozen om te bouwen, ${p.later} later, ${p.no} nee, ${p.open} wacht${p.open === 1 ? "" : "en"} nog op jouw antwoord. ` +
      `${sp.perPitchCents != null ? `Dat is ${eurc(sp.perPitchCents)} per voorstel${sp.perBuildCents != null ? ` en ${eurc(sp.perBuildCents)} per gekozen idee` : ""}.` : "Nog geen voorstel, dus geen prijs per idee."}`),
    h("details", {}, h("summary", {}, `Per dag, laatste ${sp.days?.length ?? 0} dagen (Claude + Grok)`),
      table(["Dag", "Claude", "Grok", "Totaal"], (sp.days ?? []).map((d) => h("tr", {}, [dayNl(d.day), eurc(d.claudeCents), eurc(d.grokCents), eurc(d.totalCents)].map((x) => h("td", {}, x)))))));
}

function appIdeaRow(i) {
  const why = h("input", { type: "text", placeholder: "Waarom? (mag leeg)", "aria-label": `Waarom vind je ${i.title} goed of slecht?`, value: i.voteWhy ?? "" });
  const btn = (vote, label) => h("button", { class: `btn btn-sm ${i.vote === vote ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/app-scout/vote", { title: i.title, vote, why: why.value }) }, label);
  return h("details", { class: "app-idea" },
    h("summary", {}, `${i.passed ? "✓ " : ""}${i.title} · ${i.steps} van 5 stappen${i.potential != null ? ` · groeikans ${i.potential}/10` : ""}`),
    h("p", {}, i.pitch), h("p", {}, h("strong", {}, "Doet één ding: "), i.feature),
    h("p", {}, h("strong", {}, "Eerste gebruikers: "), i.firstUsers), h("p", {}, h("strong", {}, "Prijs: "), i.price, " · ", link(i.proofUrl, "bewijs dat mensen betalen")),
    h("p", { class: "muted" }, `${i.failed.length ? `Viel af op: ${i.failed.join("; ")}. ` : ""}Zwakste punt: ${i.why}`),
    i.unconfirmed?.length ? h("p", { class: "muted" }, h("strong", {}, "Niet bevestigd: "), i.unconfirmed.join("; ")) : null,
    h("div", { class: "idea-actions" }, why, btn("goed", "Goed idee"), btn("slecht", "Niet goed")));
}

/** App-verkenner (Jarne, 29 Dec): what it reads around the clock and how its ideas did on the five steps. */
export function appScoutPanel(a) {
  if (!a?.playbook) return null;
  return h("div", { class: "panel", id: "app-scout" },
    h("h2", { class: "flush" }, "App-verkenner"),
    h("p", { class: "muted" }, `Leest dag en nacht gratis welke jonge apps stijgen en waarover mensen klagen. Bedenkt elke dag een paar app-ideeën, voor hoogstens ${eurc(a.capCents)}. Wat alle vijf stappen haalt, wordt een voorstel.`),
    h("p", {}, a.lastReadAt ? `${a.reads} lijsten gelezen · volgt ${a.followed} jonge apps · klachten over ${a.complaints} apps · vandaag ${eurc(a.spentCents)} · bijgewerkt ${ago(a.lastReadAt)}` : "Nog niets gelezen; de eerste keer om :16 of :46."),
    a.lastError ? h("p", { class: "muted" }, `Laatste poging deels mislukt: ${a.lastError}`) : null,
    h("details", {}, h("summary", {}, "De vijf stappen"), h("ol", {}, a.playbook.map((p) => h("li", {}, p)))),
    a.progress?.now != null ? h("p", {}, `Wordt hij beter? Gemiddeld ${a.progress.now.toFixed(1).replace(".", ",")} van 5 stappen de laatste 14 dagen${a.progress.before != null ? `, daarvoor ${a.progress.before.toFixed(1).replace(".", ",")}` : " (nog niets om mee te vergelijken)"}.`) : null,
    a.ideas.length ? a.ideas.map(appIdeaRow) : empty("Nog geen ideeën getoetst; de eerste keer morgenvroeg."),
    a.lessons?.length ? h("details", {}, h("summary", {}, `Wat hij zelf leerde (${a.lessons.length})`), h("ul", {}, a.lessons.map((l) => h("li", {}, l)))) : null,
    a.risers.length ? h("details", {}, h("summary", {}, "Jonge apps die nu hoog staan"), h("ul", {}, a.risers.map((r) => h("li", {}, link(r.url, r.name),
      h("span", { class: "muted" }, ` · ${r.genre} · sinds ${r.released} · beste plaats ${r.best}${r.grossing ? " (omzetlijst)" : ""}`))))) : null);
}

export async function renderIdeaLab() {
  const box = globalThis.document?.getElementById("idea-lab");
  if (!box) return;
  let v;
  try { v = await api("/api/idea-lab"); } catch (err) { fill(box, empty(`Ideeënlab niet geladen: ${err.message}`)); return null; }
  const scout = await api("/api/app-scout").catch(() => null);
  const sb = v.scoreboard ?? { weeks: [] };
  const run = v.lastRun;
  const fb = v.feedback ?? { general: [], steer: null };
  const paused = !!v.pause?.paused;
  fill(box,
    pausePanel(v),
    appScoutPanel(scout),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Wat voor ideeën wil je meer of minder?"),
      h("p", { class: "muted" }, `Zeg het in je eigen woorden, getypt of ingesproken. ${STEERS} Bij elk idee hieronder kan het ook apart.`),
      opinionBox({ label: "Wat voor ideeën wil je meer/minder?", placeholder: "Bv. meer ideeën voor makers en hobbyclubs, minder abonnementjes…", path: "/api/idea-lab/feedback", id: "opinion-general" }),
      fb.general?.length ? h("details", {}, h("summary", {}, `Wat je eerder zei (${fb.general.length})`), earlierFeedback(fb.general)) : null,
    ),
    learnedPanel(fb),
    inboxPanel(v.inbox ?? []),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Ideeënlab: zelflerend"),
      h("p", { class: "muted" }, paused ? "Staat stil: er draait niets vanzelf. Zo werkt een run die jij start: eerst wie al betaalt voor iets dat traag, duur of slecht is, dan kandidaten daarop, een criticus en een rechter met jouw smaak vallen ze aan, de besten gaan in debat; wat overblijft wordt een pitch hier op de pagina."
        : "Elke dag eerst zoekvraag verzamelen (wat veel mensen zoeken of vragen, met weinig goede antwoorden), elke nacht bewijs zoeken (web + X), elke ochtend ~20 ruwe ideeën die elk vertrekken van zo'n vraag, een criticus en een rechter met jouw smaak vallen ze aan, " +
        "de besten gaan in debat en hoogstens 2 worden een pitch. Leert van je stemmen en je reden (/waarom). Zondag een retro."),
      h("p", {}, `Kost vandaag: ${eurc(v.spentToday.claudeCents)} Claude${v.spentToday.grokCents ? ` + ${eurc(v.spentToday.grokCents)} Grok` : ""}${paused ? " (staat stil: vanaf nu €0 tot jij een run start)" : ` van max ${eurc(v.settings.capCents)}`} · ` +
        `${v.settings.pitchesPerDay} pitch(es) per dag · laatste run: ${run ? `${ago(run.at)}, ${run.candidates} kandidaten, ${run.passedGates} door de poorten, ${(run.pitched ?? []).length} gepitcht` : "nog niet"}`),
      // Paused: no cap buttons here (one tap would switch the daily runs back on); resuming is the explicit button on top.
      paused ? null : h("div", { class: "idea-actions" },
        [20, 40, 60].map((c) => h("button", { class: `btn btn-sm ${v.settings.capCents === c ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/idea-lab/settings", { capCents: c }) }, `max ${eurc(c)}/dag`)),
        h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/idea-lab/settings", { paused: true }, "Het lab stilzetten? Er draait dan niets meer vanzelf.") }, "Stilzetten"),
        [1, 2].map((n) => h("button", { class: `btn btn-sm ${v.settings.pitchesPerDay === n ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/idea-lab/settings", { pitchesPerDay: n }) }, `${n} pitch/dag`)),
      ),
    ),
    spendPanel(v.spend),
    untilPanel(v.until, paused),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, "Scorebord"),
      h("p", { class: "muted" }, `Gekozen van wat je beoordeelde: ${pct(sb.acceptanceAll)} · gebouwd: ${sb.built ?? 0} · eerste euro: ${sb.firstEuro ? `${sb.firstEuro.title} (${eurc(sb.firstEuro.cents)})` : "nog niet"}`),
      sb.weeks.length ? table(["Week", "Gepitcht", "Ja", "Nee", "Later", "Open", "Gekozen", "\"te basic\""],
        sb.weeks.map((w) => h("tr", {}, [w.week, w.pitched, w.build, w.no, w.later, w.open, pct(w.acceptance), w.basicComplaints].map((x) => h("td", {}, String(x)))))) : empty("Nog geen pitches van het lab."),
    ),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, `Kandidaten van de laatste run (${v.candidates.length})`),
      v.candidates.length ? v.candidates.map(candidateRow) : empty(paused ? "Nog geen run." : "Nog geen run. Het lab draait elke ochtend om 06:37."),
    ),
    calibrationPanel(v),
    demandPanel(v.demand),
    trendsPanel(v.trends),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, `Bewijsbank: ${v.evidence.count} voorbeelden`),
      v.evidence.latest.length ? h("ul", {}, v.evidence.latest.map((e) => h("li", {}, link(e.url, e.what), h("span", { class: "muted" }, ` · ${e.payer} · ${e.amount}${e.dated ? ` · ${e.dated}` : ""} · ${e.source}`)))) : empty("Nog leeg; elke nacht om 04:17 aangevuld."),
    ),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, "Lessen"),
      lessonList("Gehouden", v.lessons.kept), lessonList("Kandidaat (in de test)", v.lessons.candidate), lessonList("Vervallen", v.lessons.dropped),
      v.guidance && h("details", {}, h("summary", {}, `Richtlijnen versie ${v.guidance.version} (${ago(v.guidance.at)}): ${v.guidance.reason}`),
        v.guidance.notes?.generator && h("p", {}, h("strong", {}, "Bedenker: "), v.guidance.notes.generator),
        v.guidance.notes?.critic && h("p", {}, h("strong", {}, "Criticus: "), v.guidance.notes.critic),
        v.guidance.history.length ? h("div", { class: "idea-actions" }, v.guidance.history.slice(0, 5).map((g) =>
          h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/idea-lab/guidance/revert", { version: g.version }, `Terug naar versie ${g.version}?`) }, `↩ versie ${g.version}`))) : null),
    ),
    v.built.length ? h("div", { class: "panel" },
      h("h3", { class: "flush" }, "Gebouwde ideeën: welk bedrijf werd het?"),
      h("p", { class: "muted" }, "Zo telt de omzet van dat bedrijf als uitkomst van het idee, en leert het lab wat echt verkoopt."),
      table(["Idee", "Bedrijf"], v.built.map((i) => h("tr", {}, h("td", {}, i.title),
        h("td", {}, h("select", { onchange: (e) => act(e.currentTarget, `/api/idea-lab/ideas/${i.id}/business`, { businessId: e.currentTarget.value }) },
          h("option", { value: "" }, "–"), v.businesses.map((b) => h("option", { value: b.id, selected: b.id === i.businessId }, b.name)))))))) : null,
  );
  // The Telegram verdict links to "#ideas?inbox=<id>": open that item.
  const m = String(globalThis.location?.hash ?? "").match(/[?&]inbox=([^&]+)/);
  const el = m ? globalThis.document?.getElementById(`inbox-${decodeURIComponent(m[1])}`) : null;
  if (el) { el.open = true; el.scrollIntoView?.({ behavior: "smooth", block: "start" }); }
  return v;
}
