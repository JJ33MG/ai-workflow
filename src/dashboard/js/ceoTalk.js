// Praat met de CEO (Jarne, 22 Dec: "een agent waar ik echt gesprekken mee kan hebben"; "vloeiende gesprekken, er mag wat
// comedie bij, maar het moet echt oplossingen brengen, dat hij dan uitverdeelt aan alle andere agents"; "jij [Claude]
// leest mee en vult aan"). Threads on the left (a fold on the phone), the conversation on the right: the answer streams
// in word by word (NDJSON from POST /api/ceo/threads/:id/messages), with a "denkt na…" state until the first word; the
// CEO's plan per agent under its answer with "Doe het" per item and "Verdeel alles"; corrections offered as a rule;
// Claude's messages in its own colour; dictation (js/dictate.js) and "Lees voor" with the browser's own Dutch voice.
// Server text only through h() (text nodes).
// Smooth and never stuck (Jarne, 23 Dec: "het blijft haperen; als ik op de knop druk, moet het werken"): words are
// painted once per frame (`frameBatcher`), the view follows the answer only while Jarne is at the bottom
// (`nearBottom`, no smooth-scroll fight), a "plan maken…" line shows while the hidden plan is written, a quiet stream is
// cut after STALL_MS, and a lost connection (phone locked, proxy, deploy) is recovered: the thread is re-read until the
// saved answer is there (`afterCut`), else an "Opnieuw" button asks again without doubling the question.
import { $, act, ago, api, fill, h, state, toast } from "./core.js";
import { attachDictation } from "./dictate.js";

const READ_KEY = "ceo-talk-read-aloud";
const THREAD_KEY = "ceo-talk-thread";
const local = { threads: [], current: null, view: null, busy: false, readAloud: false, built: false, lastFailed: null };
/** No byte for this long (the server pings every 10 s) = the connection is dead; recover instead of waiting forever. */
const STALL_MS = 35_000;
/** How long to keep re-reading the thread for an answer the server is still writing after a cut. */
const RECOVER_MS = 120_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const AUTHOR = { jarne: "Jij", ceo: "CEO", claude: "Claude", system: "Status" };
const KIND = { taak: "Job starten", experiment: "Test op de leerlus", overleg: "Vraag in het Overleg", kalender: "Beslismoment", werklijst: "Werk voor Claude", advies: "Advies" };
const STATUS = { voorstel: "Voorstel", bezig: "Bezig", klaar: "Klaar", mislukt: "Mislukt", geschrapt: "Geschrapt", advies: "Alleen advies" };
const STATUS_TONE = { voorstel: "warn", bezig: "warn", klaar: "ok", mislukt: "error", geschrapt: "off", advies: "off" };

/** Splits streamed NDJSON text into complete events and the unfinished rest (pure; tested). */
export function splitLines(buffer) {
  const parts = buffer.split("\n");
  const rest = parts.pop() ?? "";
  const events = [];
  for (const p of parts) {
    if (!p.trim()) continue;
    try { events.push(JSON.parse(p)); } catch { /* a broken line is skipped */ }
  }
  return { events, rest };
}

/**
 * Paints at most once per frame: push() keeps the latest value, the callback runs on the next scheduled frame
 * (requestAnimationFrame in the page, a stub in tests). flush() paints at once (end of the stream).
 */
export function frameBatcher(paint, schedule = (fn) => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : setTimeout(fn, 16))) {
  let pending = false, value;
  const run = () => { if (!pending) return; pending = false; paint(value); };
  return {
    push(v) { value = v; if (!pending) { pending = true; schedule(run); } },
    flush() { run(); },
  };
}

/** True when the reader is at (or close to) the bottom: only then does the view follow new words. */
export const nearBottom = (el, slack = 120) => el.scrollHeight - el.scrollTop - el.clientHeight <= slack;

/**
 * After the connection broke: did the question arrive, and is the answer there?
 * "answered" (a CEO or status message after Jarne's question), "waiting" (the server is still answering it),
 * "lost" (the question is there without an answer and nothing is running), or "unsent" (the question never arrived).
 */
export function afterCut(view, question) {
  const msgs = view?.messages ?? [];
  const q = String(question ?? "").trim();
  let at = -1;
  for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].author === "jarne" && String(msgs[i].text).trim() === q) { at = i; break; }
  if (at < 0) return view?.answering ? "waiting" : "unsent";
  if (msgs.slice(at + 1).some((m) => m.author === "ceo" || m.author === "system")) return "answered";
  return view?.answering ? "waiting" : "lost";
}

/** A failed request in plain Dutch (a proxy's HTML error page is never shown as text). */
export function failText(status, body) {
  if (body && typeof body.error === "string" && body.error) return body.error;
  if (status === 502 || status === 503 || status === 504) return `De Brain is even niet bereikbaar (${status}), waarschijnlijk een herstart`;
  return `Verzoek mislukt (${status})`;
}

/** The owner as Jarne reads it. */
export const ownerLabel = (o) => (o === "claude" ? "Claude" : o === "jarne" ? "Jij" : o);

function storage(fn) { try { return fn(); } catch { return null; } }

// ---------- speech out: the browser's Dutch voice, free ----------

function speak(text) {
  if (!local.readAloud || !("speechSynthesis" in window) || !text) return;
  speechSynthesis.cancel();
  const say = new SpeechSynthesisUtterance(text.replace(/[*_#`]/g, ""));
  const voices = speechSynthesis.getVoices();
  say.voice = voices.find((v) => /nl-BE/i.test(v.lang)) ?? voices.find((v) => /^nl/i.test(v.lang)) ?? null;
  say.lang = say.voice?.lang ?? "nl-BE";
  say.rate = 1.04;
  speechSynthesis.speak(say);
}

// ---------- pieces ----------

function planItem(t) {
  const btn = t.status === "voorstel"
    ? h("button", { type: "button", class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/ceo/tasks/${t.id}/dispatch`, {}).then(() => openThread(local.current, true)) }, "Doe het")
    : null;
  const drop = t.status === "voorstel"
    ? h("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: (e) => act(e.currentTarget, `/api/ceo/tasks/${t.id}/status`, { status: "geschrapt" }).then(() => openThread(local.current, true)) }, "Schrap")
    : null;
  return h("li", { class: `ceo-plan-item k-${t.kind}` },
    h("div", { class: "ceo-plan-top" },
      h("span", { class: `ceo-owner${t.owner === "claude" ? " is-claude" : ""}` }, ownerLabel(t.owner)),
      h("span", { class: "ceo-kind" }, KIND[t.kind] ?? t.kind),
      h("span", { class: `status s-${STATUS_TONE[t.status] ?? "off"}` }, STATUS[t.status] ?? t.status)),
    h("div", { class: "ceo-plan-title" }, t.title),
    t.what ? h("div", { class: "ceo-plan-what muted" }, t.what) : null,
    (t.due || t.metric) ? h("div", { class: "ceo-plan-meta muted" }, [t.due ? `tegen ${t.due}` : null, t.metric ? `meet: ${t.metric}` : null].filter(Boolean).join(" · ")) : null,
    t.note ? h("div", { class: "ceo-plan-note muted" }, t.note) : null,
    (btn || drop) ? h("div", { class: "ceo-plan-actions" }, btn, drop) : null);
}

function planBlock(tasks, messageId) {
  if (!tasks.length) return null;
  const open = tasks.filter((t) => t.status === "voorstel").length;
  return h("div", { class: "ceo-plan" },
    h("div", { class: "ceo-plan-head" },
      h("span", { class: "ceo-plan-label" }, "Plan"),
      open > 1 ? h("button", { type: "button", class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/ceo/messages/${messageId}/dispatch`, {}).then(() => openThread(local.current, true)) }, `Verdeel alles (${open})`) : null),
    h("ul", { class: "ceo-plan-list" }, tasks.map(planItem)));
}

function ruleBlock(r) {
  const statusText = { voorstel: "Voorstel voor een vaste regel", bevestigd: "Bevestigd: Claude zet het bij je vaste regels", toegevoegd: "Staat bij je vaste regels", geschrapt: "Niet als regel" }[r.status] ?? r.status;
  return h("div", { class: `ceo-rule r-${r.status}` },
    h("div", { class: "ceo-plan-label" }, statusText),
    h("div", { class: "ceo-rule-text" }, r.rule),
    r.quote ? h("div", { class: "muted" }, `Jouw woorden: "${r.quote}"`) : null,
    r.status === "voorstel" ? h("div", { class: "ceo-plan-actions" },
      h("button", { type: "button", class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/ceo/rules/${r.id}`, { status: "bevestigd" }).then(() => openThread(local.current, true)) }, "Bevestig als regel"),
      h("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: (e) => act(e.currentTarget, `/api/ceo/rules/${r.id}`, { status: "geschrapt" }).then(() => openThread(local.current, true)) }, "Nee")) : null);
}

function bubble(m, extra = {}) {
  const sources = Array.isArray(m.sources) && m.sources.length ? h("div", { class: "ceo-sources muted" }, `Bronnen: ${m.sources.map((s) => `${s.label} (${s.from})`).join(" · ")}`) : null;
  return h("div", { class: `ceo-msg a-${m.author}`, ...(extra.id ? { id: extra.id } : {}) },
    h("div", { class: "ceo-msg-head" },
      h("span", { class: "ceo-msg-who" }, AUTHOR[m.author] ?? m.author),
      m.createdAt ? h("span", { class: "muted" }, ago(m.createdAt)) : null,
      m.author === "ceo" && m.text ? h("button", { type: "button", class: "ceo-say", title: "Lees voor", "aria-label": "Lees voor", onclick: () => { const was = local.readAloud; local.readAloud = true; speak(m.text); local.readAloud = was; } }, "🔊") : null),
    h("div", { class: "ceo-msg-text" }, extra.thinking ? h("span", { class: "ceo-thinking" }, "denkt na", h("span", { class: "ceo-dots", "aria-hidden": "true" }, h("i"), h("i"), h("i"))) : m.text),
    sources,
    extra.plan ?? null,
    ...(extra.rules ?? []));
}

function renderMessages() {
  const box = $("ceo-messages");
  if (!box) return;
  const v = local.view;
  if (!v) return fill(box, h("div", { class: "ceo-empty" }, h("p", {}, "Begin een gesprek. Vraag zijn mening, leg een plan voor, of zeg gewoon wat je dwarszit."), starters()));
  if (!v.messages.length) return fill(box, h("div", { class: "ceo-empty" }, h("p", {}, "Waar wil je het over hebben?"), starters()));
  const tasksBy = new Map();
  for (const t of v.tasks ?? []) tasksBy.set(t.messageId, [...(tasksBy.get(t.messageId) ?? []), t]);
  const rulesBy = new Map();
  for (const r of v.rules ?? []) rulesBy.set(r.messageId, [...(rulesBy.get(r.messageId) ?? []), r]);
  const follow = local.followNext || nearBottom(box);
  local.followNext = false;
  fill(box, v.messages.map((m) => bubble(m, { plan: planBlock(tasksBy.get(m.id) ?? [], m.id), rules: (rulesBy.get(m.id) ?? []).map(ruleBlock) })));
  if (v.answering && !local.busy) box.append(bubble({ author: "ceo", text: "" }, { thinking: true }));
  if (follow) box.scrollTop = box.scrollHeight;
}

function starters() {
  const ask = ["Waar verdienen we deze maand het snelst geld mee?", "Wat zou jij stoppen, en waarom?", "Wat is het grootste risico op dit moment?"];
  return h("div", { class: "ceo-starters" }, ask.map((q) => h("button", { type: "button", class: "btn btn-sm", onclick: () => { $("ceo-input").value = q; $("ceo-input").focus(); } }, q)));
}

function renderThreads() {
  const list = $("ceo-threads");
  if (!list) return;
  fill(list, local.threads.length
    ? local.threads.map((t) => h("button", { type: "button", class: "ceo-thread", "aria-pressed": String(t.id === local.current), onclick: () => { openThread(t.id); $("ceo-side")?.removeAttribute("open"); } },
      h("span", { class: "ceo-thread-title" }, t.title),
      h("span", { class: "muted" }, `${ago(t.lastMessageAt)}${t.openTasks ? ` · ${t.openTasks} open` : ""}`)))
    : h("p", { class: "muted" }, "Nog geen gesprekken."));
  const cur = local.threads.find((t) => t.id === local.current);
  fill("ceo-title", cur ? cur.title : "Nieuw gesprek");
  const summary = $("ceo-side-summary");
  if (summary) summary.textContent = cur && window.matchMedia("(max-width: 900px)").matches ? `Gesprekken · ${cur.title}` : "Gesprekken";
}

/** Measures where the conversation starts on the phone (only while the page is visible; 0 height means hidden). */
function fit() {
  const main = $("ceo-main");
  if (!main || !main.getBoundingClientRect().height || !window.matchMedia("(max-width: 900px)").matches) return;
  const top = main.getBoundingClientRect().top + window.scrollY;
  document.documentElement.style.setProperty("--ceo-top", `${Math.round(Math.min(Math.max(top, 60), 320) + 10)}px`);
}

// ---------- loading ----------

async function loadThreads() {
  const d = await api("/api/ceo/threads");
  local.threads = d.threads ?? [];
  renderThreads();
}

async function openThread(id, quiet = false) {
  if (id !== local.current || !local.view) local.followNext = true;
  local.current = id;
  storage(() => sessionStorage.setItem(THREAD_KEY, id ?? ""));
  // Only the newest load may draw (23 Dec: a slow load that landed after the tap wiped the live answer, so nothing
  // seemed to happen until the end), and never while an answer streams in.
  const seq = (local.seq = (local.seq ?? 0) + 1);
  if (!id) { local.view = null; renderThreads(); renderMessages(); return; }
  let view = null;
  try {
    view = await api(`/api/ceo/threads/${id}`);
  } catch (err) {
    if (!quiet) toast(`Gesprek laden mislukt: ${err.message}`);
  }
  if (seq !== local.seq || local.streaming || id !== local.current) return;
  local.view = view;
  renderThreads();
  renderMessages();
  // Opened while the CEO is still answering (a reload, another device): look again until the answer is there.
  clearTimeout(local.poll);
  if (local.view?.answering && !local.busy) local.poll = setTimeout(() => $("section-ceo")?.hidden === false && openThread(local.current, true), 2500);
}

async function newThread() {
  const t = await api("/api/ceo/threads", { method: "POST", body: JSON.stringify({}) });
  await loadThreads();
  await openThread(t.id);
  $("ceo-input")?.focus();
}

/** Renames in place (no browser prompt: some viewers block it). */
function rename() {
  if (!local.current) return;
  const title = $("ceo-title");
  const cur = local.threads.find((t) => t.id === local.current);
  const field = h("input", { type: "text", class: "ceo-title-input", value: cur?.title ?? "", maxlength: "80", "aria-label": "Titel van het gesprek" });
  const save = async () => {
    const v = field.value.trim();
    field.replaceWith(title);
    if (!v || v === cur?.title) return;
    try {
      await api(`/api/ceo/threads/${local.current}/title`, { method: "POST", body: JSON.stringify({ title: v }) });
      await loadThreads();
    } catch (err) { toast(err.message); }
  };
  field.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); field.blur(); } if (e.key === "Escape") { field.value = cur?.title ?? ""; field.blur(); } });
  field.addEventListener("blur", save, { once: true });
  title.replaceWith(field);
  field.focus();
  field.select();
}

// ---------- sending, streamed ----------

/** Reads the NDJSON answer. Throws on a dead or broken connection (with `.status` for an HTTP error). */
async function streamPost(path, body, onEvent) {
  if (window.AGENCY_PREVIEW) {
    const d = await window.AGENCY_PREVIEW.api(path, { method: "POST", body: JSON.stringify(body) });
    for (const e of d.events ?? []) onEvent(e);
    return;
  }
  const ctrl = new AbortController();
  let stalled = false;
  let timer = setTimeout(() => { stalled = true; ctrl.abort(); }, STALL_MS);
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => { stalled = true; ctrl.abort(); }, STALL_MS); };
  try {
    const res = await fetch(path, { method: "POST", headers: { authorization: `Bearer ${state.token}`, "content-type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal, cache: "no-store" });
    if (res.status === 401) { window.dispatchEvent(new CustomEvent("unauthorized")); throw Object.assign(new Error("unauthorized"), { status: 401 }); }
    if (!res.ok || !res.body) {
      const b = await res.json().catch(() => ({}));
      throw Object.assign(new Error(failText(res.status, b)), { status: res.status });
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      alive();
      buf += dec.decode(value, { stream: true });
      const { events, rest } = splitLines(buf);
      buf = rest;
      events.forEach(onEvent);
    }
    splitLines(`${buf}${dec.decode()}\n`).events.forEach(onEvent);
  } catch (err) {
    if (stalled) throw new Error("De verbinding viel stil");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Shows the thread as stored (after an answer, a cut or a reload) and keeps the view at the bottom. */
async function showStored() {
  await loadThreads().catch(() => {});
  await openThread(local.current, true);
}

/** The status line under the conversation when an answer did not come: what happened and one "Opnieuw" button. */
function failBox(text, why) {
  const box = $("ceo-messages");
  $("ceo-fail")?.remove();
  if (!box) return;
  box.append(h("div", { class: "ceo-fail", id: "ceo-fail", role: "alert" },
    h("span", {}, `Het antwoord kwam niet door: ${why}.`),
    h("button", { type: "button", class: "btn btn-sm btn-primary", id: "ceo-retry", onclick: () => { $("ceo-fail")?.remove(); send(null, text); } }, "Opnieuw")));
  box.scrollTop = box.scrollHeight;
}

/** After a broken connection: re-read the thread until the saved answer is there, or say it did not come. */
async function recover(text, why) {
  const until = Date.now() + RECOVER_MS;
  const out = $("ceo-live")?.querySelector(".ceo-msg-text");
  if (out) { out.querySelector(".ceo-phase")?.remove(); out.append(h("div", { class: "ceo-phase muted" }, "verbinding even weg, ik haal het antwoord op…")); }
  for (;;) {
    let view = null;
    try { view = await api(`/api/ceo/threads/${local.current}`); } catch { /* the Brain may be restarting: try again */ }
    const st = view ? afterCut(view, text) : "waiting";
    if (st === "answered") { await showStored(); return true; }
    if (st === "unsent" || st === "lost" || Date.now() > until) {
      if (view) { local.view = view; renderMessages(); }
      $("ceo-live")?.remove();
      failBox(text, st === "unsent" ? `${why}; je vraag is niet aangekomen` : why);
      if (st === "unsent") $("ceo-input").value ||= text;
      return false;
    }
    await sleep(document.visibilityState === "visible" ? 2000 : 5000);
  }
}

async function send(e, again = null) {
  e?.preventDefault?.();
  const input = $("ceo-input");
  const text = (again ?? input.value).trim();
  if (!text || local.busy) return;
  local.busy = true;
  $("ceo-send").disabled = true;
  $("ceo-fail")?.remove();
  let live = null;
  try {
    if (!local.current || !local.view) {
      if (!local.current) {
        const t = await api("/api/ceo/threads", { method: "POST", body: JSON.stringify({}) });
        local.current = t.id;
        local.view = { ...t, messages: [], tasks: [], rules: [] };
      } else local.view = { messages: [], tasks: [], rules: [] };
    }
    if (!again || input.value.trim() === text) input.value = "";
    const box = $("ceo-messages");
    if (!local.view.messages.length) fill(box);
    // A retry of the same question does not show it twice (the server does not store it twice either).
    const last = local.view.messages[local.view.messages.length - 1];
    if (!(again && last?.author === "jarne" && last.text.trim() === text)) box.append(bubble({ author: "jarne", text, createdAt: new Date().toISOString() }));
    live = bubble({ author: "ceo", text: "" }, { thinking: true, id: "ceo-live" });
    box.append(live);
    local.streaming = true;
    local.seq = (local.seq ?? 0) + 1; // a thread load still on its way must not redraw over the live answer
    box.scrollTop = box.scrollHeight;
    if (window.matchMedia("(max-width: 900px)").matches) $("ceo-main")?.scrollIntoView({ block: "end" });
    const out = live.querySelector(".ceo-msg-text");
    let shown = "", phase = null, failed = null;
    const paint = frameBatcher((t) => {
      const follow = nearBottom(box);
      out.replaceChildren(document.createTextNode(t));
      if (phase) out.append(h("div", { class: "ceo-phase muted" }, phase));
      if (follow) box.scrollTop = box.scrollHeight;
    });
    try {
      await streamPost(`/api/ceo/threads/${local.current}/messages`, { text }, (ev) => {
        if (ev.type === "delta") { shown += ev.text; paint.push(shown); }
        else if (ev.type === "phase" && ev.phase === "plan") { phase = "plan maken…"; paint.push(shown); }
        else if (ev.type === "error" && ev.busy) failed = { busy: ev.error };
        else if (ev.type === "error") failed = ev.error || "onbekende fout";
        else if (ev.type === "done" && ev.message) speak(ev.message.author === "ceo" ? ev.message.text : "");
      });
      paint.flush();
      local.streaming = false;
    } catch (err) {
      local.streaming = false;
      if (err.message === "unauthorized") throw err;
      // 4xx: the server refused it (a clear reason); otherwise the connection broke: the answer may still be saved.
      if (err.status && err.status < 500) { failed = err.message; }
      else { await recover(text, err.message || "verbinding verbroken"); return; }
    }
    // Still answering the same question (a double tap, a retry): wait for that answer instead of asking twice.
    if (failed?.busy) { await recover(text, failed.busy); return; }
    if (failed) {
      await showStored();
      failBox(text, failed);
      return;
    }
    await showStored();
  } catch (err) {
    if (err.message !== "unauthorized") { live?.remove(); failBox(text, err.message); }
  } finally {
    local.streaming = false;
    local.busy = false;
    $("ceo-send").disabled = false;
  }
}

function build() {
  local.readAloud = storage(() => localStorage.getItem(READ_KEY)) === "1";
  const read = h("input", { type: "checkbox", id: "ceo-read", ...(local.readAloud ? { checked: true } : {}), onchange: (e) => { local.readAloud = e.target.checked; storage(() => localStorage.setItem(READ_KEY, local.readAloud ? "1" : "0")); if (!local.readAloud && "speechSynthesis" in window) speechSynthesis.cancel(); } });
  const input = h("textarea", { id: "ceo-input", rows: "2", placeholder: "Zeg het gewoon… (Enter verstuurt, Shift+Enter is een nieuwe regel)", "aria-label": "Bericht aan de CEO",
    onkeydown: (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) send(e); } });
  const mic = h("button", { type: "button", class: "btn", id: "ceo-mic", "aria-pressed": "false" }, "🎙️ Inspreken");
  fill("ceo-talk",
    h("details", { class: "ceo-side", id: "ceo-side", open: true, ontoggle: () => fit() },
      h("summary", { id: "ceo-side-summary" }, "Gesprekken"),
      h("button", { type: "button", class: "btn btn-primary ceo-new", onclick: () => newThread().catch((err) => toast(err.message)) }, "+ Nieuw gesprek"),
      h("div", { id: "ceo-threads", class: "ceo-threads" })),
    h("div", { class: "ceo-main panel", id: "ceo-main" },
      h("div", { class: "ceo-head" },
        h("div", { class: "ceo-avatar", "aria-hidden": "true" }, "CEO"),
        h("div", { class: "ceo-head-text" }, h("h1", { class: "flush", id: "ceo-title" }, "Praat met de CEO"), h("p", { class: "muted flush" }, "Je medeoprichter: eerlijk, met cijfers, en elk gesprek eindigt in een plan per agent. Claude leest mee.")),
        h("div", { class: "ceo-head-actions" },
          h("label", { class: "ceo-read" }, read, " Lees voor"),
          h("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: rename }, "Hernoem"))),
      h("div", { id: "ceo-messages", class: "ceo-messages", "aria-live": "polite" }),
      h("form", { class: "ceo-form", onsubmit: send }, input, h("div", { class: "ceo-form-actions" }, mic, h("button", { type: "submit", class: "btn btn-primary", id: "ceo-send" }, "Versturen")))));
  attachDictation(input, mic, { onState: (s) => s.startsWith("error:") && toast("Inspreken lukte niet; typ gerust") });
  if (window.matchMedia("(max-width: 900px)").matches) $("ceo-side").removeAttribute("open");
  // On the phone the conversation fills the screen from where it starts (under the sticky top bar and the
  // "Gesprekken" fold), so nothing has to scroll but the messages themselves (ceo-talk.css, --ceo-top).
  fit();
  window.addEventListener("resize", fit);
  // Back on the phone after locking it or switching apps: show what arrived meanwhile (a stream in progress recovers itself).
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !local.busy && local.current && $("section-ceo")?.hidden === false) openThread(local.current, true);
  });
  local.built = true;
}

/** The page (opened from the menu, or #ceo?thread=…). */
export async function renderCeoTalk() {
  if (!$("ceo-talk")) return;
  if (!local.built) build();
  fit();
  try {
    await loadThreads();
    const fromLink = new URLSearchParams(location.hash.split("?")[1] ?? "").get("thread");
    const saved = storage(() => sessionStorage.getItem(THREAD_KEY));
    const pick = [fromLink, local.current, saved].find((x) => x && local.threads.some((t) => t.id === x)) ?? local.threads[0]?.id ?? null;
    if (!local.busy) await openThread(pick, true);
  } catch (err) {
    if (err.message !== "unauthorized") toast(`CEO-gesprekken laden mislukt: ${err.message}`);
  }
}

/** One line on Vandaag: the latest conversation and what is still open. */
export async function renderCeoToday(boxId) {
  if (!$(boxId)) return;
  try {
    const d = await api("/api/ceo/summary");
    fill(boxId, h("div", { class: "ceo-today-row" },
      h("div", { class: "ceo-avatar sm", "aria-hidden": "true" }, "CEO"),
      h("p", { class: "flush" },
        h("a", { href: "#ceo" }, "Praat met de CEO"),
        d.last ? ` · laatst: "${d.last.title}" ${ago(d.last.lastMessageAt)}` : " · bespreek je plannen, hij zegt eerlijk wat hij denkt",
        d.openTasks ? ` · ${d.openTasks} planpunt(en) open` : "",
        d.ruleProposals ? ` · ${d.ruleProposals} regelvoorstel(len)` : ""),
      h("a", { class: "btn btn-sm btn-primary", href: "#ceo" }, "Praat")));
  } catch {
    fill(boxId);
  }
}
