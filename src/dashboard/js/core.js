// Shared helpers. Every piece of server text goes in through h() as a text node,
// never as HTML: errors, logs and chat can contain text from Etsy, Printful or Claude.

export const STATUS = {
  ok: { icon: "✓", label: "OK" },
  warn: { icon: "!", label: "Let op" },
  error: { icon: "✕", label: "Probleem" },
  off: { icon: "–", label: "Niet ingesteld" },
};

export const AGENT_LABEL = {
  ok: "Werkt",
  running: "Bezig",
  waiting: "Wacht",
  paused: "Gepauzeerd",
  retrying: "Probeert opnieuw",
  stale: "Te laat",
  blocked: "Geblokkeerd",
  failing: "Faalt",
};

/** Log levels as shown to Jarne. */
export const LEVEL = { error: "fout", warn: "waarschuwing", info: "info" };

export const STAGE = {
  earning: { label: "Verdient", status: "ok" },
  "setting-up": { label: "In opbouw", status: "warn" },
  live: { label: "Live", status: "ok" },
  running: { label: "Draait", status: "ok" },
  review: { label: "In review", status: "warn" },
  quiet: { label: "Stil", status: "warn" },
  building: { label: "In opbouw", status: "warn" },
  problem: { label: "Probleem", status: "error" },
  paused: { label: "Gepauzeerd", status: "off" },
  planned: { label: "Gepland", status: "off" },
  parked: { label: "Geparkeerd", status: "off" },
  stopped: { label: "Gestopt", status: "off" },
};

// Brain always current (Jarne, 15 Dec): a business's status is derived on the server (lib/liveStatus.ts) and arrives as
// `b.live` ({ state, label, tone, detail, facts, closed, note }). Pages show that, never their own status words.
const TONE_STATUS = { live: "ok", test: "warn", warn: "warn", error: "error", off: "off", planned: "off", parked: "off" };

/** The derived status of a business as a pill: [status class, label]. Falls back to the stage for old data. */
export function liveStatus(b) {
  if (b.live) return { status: TONE_STATUS[b.live.tone] ?? "off", label: b.live.label, detail: b.live.detail, closed: b.live.closed };
  const st = STAGE[b.stage] ?? { label: b.stage, status: "off" };
  return { status: st.status, label: st.label, detail: b.statusLine ?? "", closed: null };
}

/** The hand-written plan as context: with its date, and never when the facts are newer (then null). */
export function planNote(b) {
  const n = b.live?.note;
  if (!n) return b.live ? null : b.plan ? { text: b.plan, date: null } : null;
  if (n.stale) return null;
  return n;
}

/** Day of a YYYY-MM-DD as "9 dec". */
export function shortDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? "");
  return m ? `${Number(m[3])} ${["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"][Number(m[2]) - 1]}` : "";
}

/** Jarne stopped or parked it (15 Dec): shown apart, with the reason; its history stays. */
export const inactive = (b) => b.stage === "stopped" || b.stage === "parked";

/** Nothing to show but the plan: planned for a later phase, or stopped/parked before it ever had an agent. */
export const notStarted = (b) => b.stage === "planned" || (inactive(b) && !(b.agents?.length > 0));

/** Active businesses first (in their own order), the stopped and parked ones apart. */
export function splitBusinesses(list) {
  return { active: list.filter((b) => !inactive(b)), inactive: list.filter(inactive) };
}

export const state = { data: null, token: "", onReload: async () => {} };

/** False for a link or source that would run as a script: many of these addresses come from outside (review, 29 Dec). */
export const safeAttr = (k, v) => !/^(href|src|action|formaction)$/i.test(k) || !/^(javascript|vbscript|data:text\/html)/i.test(String(v).replace(/[\u0000-\u0020]+/g, ""));

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (safeAttr(k, v)) el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const $ = (id) => document.getElementById(id);
export const fill = (target, ...nodes) =>
  (typeof target === "string" ? $(target) : target).replaceChildren(...nodes.flat().filter(Boolean));

export function statusPill(status, label) {
  const s = STATUS[status] ?? STATUS.off;
  return h(
    "span",
    { class: `status s-${status}` },
    h("span", { class: "dot", "aria-hidden": "true" }, s.icon),
    label ?? s.label,
  );
}

export const eur = (cents, digits = 2) =>
  `${cents < 0 ? "-" : ""}€${(Math.abs(cents) / 100).toLocaleString("nl-NL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

export const money = (cents, currency) => (currency === "EUR" ? eur(cents) : `${(cents / 100).toFixed(2)} ${currency}`);

function span(s) {
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `${Math.round(s / 3600)} u`;
  return `${Math.round(s / 86400)} d`;
}
export function ago(iso) {
  if (!iso) return "nooit";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < -60) return `in ${span(-s)}`;
  if (s < 45) return "zojuist";
  return `${span(s)} geleden`;
}
export const until = (iso) =>
  iso ? `in ${span(Math.max(60, Math.round((new Date(iso).getTime() - Date.now()) / 1000)))}` : "—";
export const stamp = (iso) =>
  iso ? new Date(iso).toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short" }) : "—";

export async function api(path, options = {}) {
  // The published preview swaps in example data here.
  if (window.AGENCY_PREVIEW) return window.AGENCY_PREVIEW.api(path, options);
  const res = await fetch(path, {
    ...options,
    headers: { authorization: `Bearer ${state.token}`, "content-type": "application/json", ...(options.headers ?? {}) },
  });
  if (res.status === 401) {
    window.dispatchEvent(new CustomEvent("unauthorized"));
    throw new Error("unauthorized");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Verzoek mislukt (${res.status})`);
  return body;
}

export function toast(message) {
  const t = $("toast");
  t.textContent = message;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 4500);
}

/** Runs a POST action from a button, with an optional in-page confirmation. */
export async function act(button, path, body, confirmText) {
  if (confirmText && !(await confirmInline(button, confirmText))) return;
  button.disabled = true;
  try {
    const res = await api(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
    toast(res.message ?? "Gedaan");
    await state.onReload();
  } catch (err) {
    if (err.message !== "unauthorized") toast(`Mislukt: ${err.message}`);
  } finally {
    button.disabled = false;
  }
}

// A small confirm bar next to the button (browser confirm() dialogs are blocked in some viewers).
function confirmInline(button, text) {
  return new Promise((resolve) => {
    document.querySelectorAll(".confirm").forEach((c) => c.remove());
    const done = (ok) => {
      bar.remove();
      resolve(ok);
    };
    const bar = h(
      "div",
      { class: "confirm", role: "alertdialog" },
      h("span", {}, text),
      h("button", { class: "btn btn-primary btn-sm", onclick: () => done(true) }, "Ja"),
      h("button", { class: "btn btn-sm", onclick: () => done(false) }, "Annuleren"),
    );
    button.closest(".actions, .agent-head-actions, td, div")?.after(bar);
    bar.querySelector("button")?.focus();
  });
}

export function openSection(name, scrollTo) {
  document.querySelectorAll("[data-section]").forEach((b) => {
    b.setAttribute("aria-current", String(b.dataset.section === name));
    if (b.dataset.section === name) b.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  document.querySelectorAll(".section").forEach((t) => (t.hidden = t.id !== `section-${name}`));
  try {
    // The address shows the page (#crash), so a link or a reload lands on the same page.
    // A link into the page ("#overleg?thread=…") keeps its part after "?": the page reads it.
    if (location.hash.slice(1).split("?")[0] !== name) history.replaceState(null, "", `#${name}`);
    sessionStorage.setItem("agency-brain-section", name);
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent("section", { detail: name }));
  if (scrollTo) document.getElementById(scrollTo)?.scrollIntoView({ behavior: "smooth", block: "start" });
  else window.scrollTo({ top: 0 });
}

export function kpi(label, value, sub, meter) {
  return h(
    "div",
    { class: "kpi" },
    h("div", { class: "label" }, label),
    h("div", { class: "value" }, value),
    sub && h("div", { class: "sub" }, sub),
    meter &&
      h(
        "div",
        {
          class: `meter ${meter.cls ?? ""}`,
          role: "meter",
          "aria-valuenow": Math.round(meter.pct),
          "aria-valuemin": 0,
          "aria-valuemax": 100,
          "aria-label": label,
        },
        h("span", { style: `width:${Math.min(100, Math.max(0, meter.pct))}%` }),
      ),
  );
}

export function renderGuideBox(g) {
  return h(
    "div",
    { class: "guide" },
    h("div", { class: "area" }, g.area),
    h("h3", {}, g.title),
    h("p", {}, g.why),
    h("ol", {}, g.fix.map((f) => h("li", {}, f))),
  );
}

export function table(headers, rows) {
  return h(
    "div",
    { class: "table-wrap" },
    h("table", {}, h("thead", {}, h("tr", {}, headers.map((x) => h("th", {}, x)))), h("tbody", {}, rows)),
  );
}

export const empty = (text, good = false) => h("div", { class: `empty ${good ? "good" : ""}` }, text);

// Long pages (Jarne, 16 Dec): the summary first, the long details (tables, history) folded. A fold remembers whether
// Jarne opened it, so the 30-second refresh does not close it again. `id` lets the menu open one directly (#fold-swing).
const openFolds = new Set();
export function fold(key, title, sub, ...children) {
  return h(
    "details",
    {
      class: "fold",
      id: `fold-${key}`,
      open: openFolds.has(key),
      ontoggle: (e) => (e.currentTarget.open ? openFolds.add(key) : openFolds.delete(key)),
    },
    h("summary", {}, h("span", { class: "fold-title" }, title), sub ? h("span", { class: "fold-sub" }, sub) : null),
    h("div", { class: "fold-body" }, ...children),
  );
}

/** Opens a folded block (and remembers it), then scrolls to it. */
export function openFold(key) {
  openFolds.add(key);
  const el = document.getElementById(`fold-${key}`);
  if (!el) return false;
  el.open = true;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}
