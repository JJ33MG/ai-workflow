// Praat met de CEO (Jarne, 22 Dec: "een agent waar ik echt gesprekken mee kan hebben"; "vloeiende gesprekken, er mag wat
// comedie bij, maar het moet echt oplossingen brengen, dat hij dan uitverdeelt aan alle andere agents"; "jij [Claude]
// leest mee en vult aan"). Threads on the left (a fold on the phone), the conversation on the right: the answer streams
// in word by word (NDJSON from POST /api/ceo/threads/:id/messages), with a "denkt na…" state until the first word; the
// CEO's plan per agent under its answer with "Doe het" per item and "Verdeel alles"; corrections offered as a rule;
// Claude's messages in its own colour; dictation (js/dictate.js) and "Lees voor" with the browser's own Dutch voice.
// Server text only through h() (text nodes).
import { $, act, ago, api, fill, h, state, toast } from "./core.js";
import { attachDictation } from "./dictate.js";

const READ_KEY = "ceo-talk-read-aloud";
const THREAD_KEY = "ceo-talk-thread";
const local = { threads: [], current: null, view: null, busy: false, readAloud: false, built: false };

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
  const statusText = { voorstel: "Voorstel voor een vaste regel", bevestigd: "Bevestigd: Claude zet het in CLAUDE.md", toegevoegd: "Staat in CLAUDE.md", geschrapt: "Niet als regel" }[r.status] ?? r.status;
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
  fill(box, v.messages.map((m) => bubble(m, { plan: planBlock(tasksBy.get(m.id) ?? [], m.id), rules: (rulesBy.get(m.id) ?? []).map(ruleBlock) })));
  box.scrollTop = box.scrollHeight;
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

// ---------- loading ----------

async function loadThreads() {
  const d = await api("/api/ceo/threads");
  local.threads = d.threads ?? [];
  renderThreads();
}

async function openThread(id, quiet = false) {
  local.current = id;
  storage(() => sessionStorage.setItem(THREAD_KEY, id ?? ""));
  if (!id) { local.view = null; renderThreads(); renderMessages(); return; }
  try {
    local.view = await api(`/api/ceo/threads/${id}`);
  } catch (err) {
    if (!quiet) toast(`Gesprek laden mislukt: ${err.message}`);
    local.view = null;
  }
  renderThreads();
  renderMessages();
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

async function streamPost(path, body, onEvent) {
  if (window.AGENCY_PREVIEW) {
    const d = await window.AGENCY_PREVIEW.api(path, { method: "POST", body: JSON.stringify(body) });
    for (const e of d.events ?? []) onEvent(e);
    return;
  }
  const res = await fetch(path, { method: "POST", headers: { authorization: `Bearer ${state.token}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (res.status === 401) { window.dispatchEvent(new CustomEvent("unauthorized")); throw new Error("unauthorized"); }
  if (!res.ok || !res.body) { const b = await res.json().catch(() => ({})); throw new Error(b.error ?? `Verzoek mislukt (${res.status})`); }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const { events, rest } = splitLines(buf);
    buf = rest;
    events.forEach(onEvent);
  }
  splitLines(`${buf}\n`).events.forEach(onEvent);
}

async function send(e) {
  e?.preventDefault();
  const input = $("ceo-input");
  const text = input.value.trim();
  if (!text || local.busy) return;
  local.busy = true;
  $("ceo-send").disabled = true;
  try {
    if (!local.current) {
      const t = await api("/api/ceo/threads", { method: "POST", body: JSON.stringify({}) });
      local.current = t.id;
      local.view = { ...t, messages: [], tasks: [], rules: [] };
    }
    input.value = "";
    const box = $("ceo-messages");
    if (!local.view.messages.length) fill(box);
    box.append(bubble({ author: "jarne", text, createdAt: new Date().toISOString() }));
    const live = bubble({ author: "ceo", text: "" }, { thinking: true, id: "ceo-live" });
    box.append(live);
    box.scrollTop = box.scrollHeight;
    let shown = "";
    await streamPost(`/api/ceo/threads/${local.current}/messages`, { text }, (ev) => {
      if (ev.type === "delta") {
        shown += ev.text;
        live.querySelector(".ceo-msg-text").replaceChildren(document.createTextNode(shown));
        box.scrollTop = box.scrollHeight;
      } else if (ev.type === "error") { toast(ev.error); if (!shown) input.value = text; }
      else if (ev.type === "done" && ev.message) speak(ev.message.author === "ceo" ? ev.message.text : "");
    });
    await loadThreads();
    await openThread(local.current, true);
  } catch (err) {
    toast(`Versturen mislukt: ${err.message}`);
    input.value = text;
  } finally {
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
    h("details", { class: "ceo-side", id: "ceo-side", open: true },
      h("summary", { id: "ceo-side-summary" }, "Gesprekken"),
      h("button", { type: "button", class: "btn btn-primary ceo-new", onclick: () => newThread().catch((err) => toast(err.message)) }, "+ Nieuw gesprek"),
      h("div", { id: "ceo-threads", class: "ceo-threads" })),
    h("div", { class: "ceo-main panel" },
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
  local.built = true;
}

/** The page (opened from the menu, or #ceo?thread=…). */
export async function renderCeoTalk() {
  if (!$("ceo-talk")) return;
  if (!local.built) build();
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
