// Overleg (Jarne, 16 Dec: "dat ik de gesprekken kan lezen tussen de 2 agents, of tussen de 5 agents, tussen het hele
// bedrijf"): every thread between the agents, filtered by agent, business and status; one thread opened shows the whole
// conversation (author, time, text, cited evidence) and, when decided, the decision and what changed. Built from
// /api/overleg, so a new agent or business shows up by itself. All server text goes in through h().
import { act, ago, api, empty, fill, h, stamp, table, toast } from "./core.js";

const STATUS_NL = { open: "loopt", decided: "beslist", escalated: "wacht op jou" };
const KIND_NL = { share: "gedeeld", question: "vraag", pitch: "pitch", debate: "overleg", decision: "besluit" };
const ROLE_NL = { share: "deelt", question: "vraagt", reply: "antwoordt", pitch: "pitcht", review: "mening", revision: "herzien plan", conclusion: "conclusie", view: "mening", critic: "criticus", ceo: "CEO-agent", jarne: "Jarne", system: "systeem" };
const CAT_NL = { guidance: "Besluit binnen de regels", jarne: "Naar Jarne", none: "Niet doen" };
const NEED_NL = { money: "geld", platform: "nieuw platform", visible: "zichtbare verandering", risk: "risico", disagreement: "onenigheid" };

// Which thread to open: "#overleg?thread=…" (a Telegram approval, a reload) or a tap on a bubble in the village, which
// stores the id under THREAD_KEY and fires "overleg-thread". The open thread is kept in the address, so a reload or a
// shared link lands on the same conversation.
export const THREAD_KEY = "agency-brain-overleg-thread";
export function threadFromHash(hash) {
  try {
    const [page, query] = String(hash ?? "").replace(/^#/, "").split("?");
    return page === "overleg" ? new URLSearchParams(query ?? "").get("thread") || null : null;
  } catch {
    return null;
  }
}
const store = () => { try { return globalThis.sessionStorage ?? null; } catch { return null; } };
/** The village's request (read once, then removed), else (on load) the address. */
function takeRequested(withHash = true) {
  let id = null;
  try { id = store()?.getItem(THREAD_KEY) || null; if (id) store()?.removeItem(THREAD_KEY); } catch { id = null; }
  return id || (withHash ? threadFromHash(globalThis.location?.hash) : null);
}
/** Keeps "#overleg?thread=…" in the address while a thread is open (no history entry, no hashchange). */
function showInAddress(id) {
  try {
    if (!globalThis.history?.replaceState || threadFromHash(globalThis.location?.hash) === id) return;
    if (!String(globalThis.location?.hash ?? "").startsWith("#overleg")) return;
    globalThis.history.replaceState(null, "", id ? `#overleg?thread=${encodeURIComponent(id)}` : "#overleg");
  } catch { /* address unavailable */ }
}
const filters = { agent: "", business: "", status: "" };
let selected = takeRequested();
let jumpTo = selected; // a thread asked for from outside (a link, a bubble) is scrolled into view once
let lastTarget = "overleg-body";
if (typeof globalThis.addEventListener === "function") {
  // A bubble tap while the page is already open, or a link pasted into the address bar.
  globalThis.addEventListener("overleg-thread", (e) => {
    const id = takeRequested(false) || e?.detail;
    if (id && String(id) !== selected) { selected = jumpTo = String(id); renderOverleg(lastTarget); }
  });
  globalThis.addEventListener("hashchange", () => { const id = threadFromHash(globalThis.location?.hash); if (id && id !== selected) { selected = jumpTo = id; renderOverleg(lastTarget); } });
}
let question = { topic: "", business: "" };

const eurc = (c) => `€${(Number(c ?? 0) / 100).toFixed(2).replace(".", ",")}`;
const names = (list) => (list ?? []).map((p) => p.name).join(", ");

function link(u, text) {
  try {
    const x = new URL(u);
    if (x.protocol !== "https:" && x.protocol !== "http:") return h("span", {}, text ?? u);
    return h("a", { href: x.toString(), target: "_blank", rel: "noopener noreferrer" }, text ?? `${x.hostname}${x.pathname}`);
  } catch {
    return h("span", {}, text ?? String(u ?? ""));
  }
}

function citeList(cites) {
  const list = Array.isArray(cites) ? cites : [];
  if (!list.length) return null;
  return h("p", { class: "muted flush" }, "Bronnen: ", list.map((c, i) => [i ? " · " : "", c.url ? link(c.url, c.label ?? undefined) : `${c.type === "lesson" ? "les " : ""}${c.label ?? c.ref ?? ""}`]));
}

function decisionBox(d) {
  if (!d) return null;
  const verdict = d.jarne === "approved" ? "Jarne keurde goed" : d.jarne === "rejected" ? "Jarne wees af" : null;
  return h("div", { class: "panel" },
    h("h3", {}, CAT_NL[d.category] ?? d.category, verdict ? ` · ${verdict}` : ""),
    d.summary ? h("p", {}, d.summary) : null,
    d.guidance ? h("p", {}, h("strong", {}, "Richtlijn: "), d.guidance) : null,
    d.outcome?.type === "experiment" ? h("p", {}, h("strong", {}, "Test: "), `${d.outcome.metricLabel ?? d.outcome.metric}, tot ${d.outcome.until}`, d.outcome.verdict ? `. Uitslag: ${d.outcome.verdict} (${d.outcome.result ?? "geen cijfer"} tegen ${d.outcome.baseline ?? "geen basislijn"})` : ". Loopt nog.") : null,
    d.reason ? h("p", { class: "muted" }, h("strong", {}, "Waarom: "), d.reason) : null,
    d.needs?.length ? h("p", { class: "muted" }, h("strong", {}, "Waarom naar jou: "), d.needs.map((n) => NEED_NL[n] ?? n).join(", ")) : null,
    d.changed ? h("p", {}, h("strong", {}, "Wat er verandert: "), d.changed) : null,
  );
}

function threadPanel(t, target) {
  return h("div", { class: "panel", id: `thread-${t.id}` },
    h("div", { class: "panel-head" },
      h("div", {},
        h("h2", { class: "flush" }, t.topic),
        h("p", { class: "muted flush" }, `${KIND_NL[t.kind] ?? t.kind} · ${STATUS_NL[t.status] ?? t.status} · belang ${t.importance}/5 · gestart ${stamp(t.createdAt)}`),
        h("p", { class: "muted flush" }, `Aan het woord: ${names(t.participants) || "–"}${t.audience?.length ? ` · leest mee: ${names(t.audience)}` : ""}`),
        t.pendingFor?.length ? h("p", { class: "muted flush" }, `Moet nog antwoorden: ${names(t.pendingFor)}`) : null),
      h("button", { class: "btn btn-sm", onclick: () => { selected = null; showInAddress(null); renderOverleg(target); } }, "Sluiten")),
    decisionBox(t.decision),
    t.approvalId && t.status === "escalated" ? h("p", {}, "Je beslist bij Beslissingen (of met de knop op Telegram).") : null,
    h("ol", { class: "stack" }, (t.messages ?? []).map((m) => h("li", { class: `msg role-${m.role}` },
      h("p", { class: "flush" }, h("strong", {}, m.authorName ?? m.author), ` · ${ROLE_NL[m.role] ?? m.role}${m.round ? ` · ronde ${m.round}` : ""} · ${stamp(m.at)}`),
      h("p", { class: "flush" }, m.text),
      citeList(m.cites)))),
  );
}

function select(label, value, options, onchange) {
  return h("select", { "aria-label": label, onchange: (e) => onchange(e.currentTarget.value) },
    options.map(([v, text]) => h("option", { value: v, selected: v === value }, text)));
}

function askForm(v, target) {
  const businesses = [...new Set((v.members ?? []).map((m) => m.businessId).filter(Boolean))].sort();
  return h("div", { class: "panel" },
    h("h3", {}, "Vraag het aan de agents"),
    h("p", { class: "muted flush" }, "De agents van dat bedrijf antwoorden in de volgende 20-minutenrondes (07:00-23:00) uit hun eigen cijfers; de CEO-agent vat samen."),
    h("textarea", { rows: "2", "aria-label": "Vraag", placeholder: "Bijvoorbeeld: welke titelstijl werkt het best over onze kanalen heen?", oninput: (e) => (question.topic = e.currentTarget.value) }, question.topic),
    h("div", { class: "actions" },
      select("Bedrijf", question.business, [["", "Kies een bedrijf"], ...businesses.map((b) => [b, b])], (x) => (question.business = x)),
      h("button", { class: "btn btn-sm btn-primary", onclick: async (ev) => {
        const b = ev.currentTarget;
        b.disabled = true;
        try {
          const r = await api("/api/overleg/questions", { method: "POST", body: JSON.stringify({ topic: question.topic, businessId: question.business }) });
          toast(r.message ?? "Gedaan");
          question = { topic: "", business: "" };
          selected = r.id ?? selected;
          await renderOverleg(target);
        } catch (err) {
          if (err.message !== "unauthorized") toast(`Mislukt: ${err.message}`);
        } finally {
          b.disabled = false;
        }
      } }, "Vraag stellen")));
}

function membersBlock(v) {
  return h("details", { class: "panel" },
    h("summary", {}, `Wie hoort wie (${(v.members ?? []).length} agents)`),
    table(["Agent", "Bedrijf", "Vak", "Krijgt zijn lessen en bewijs mee"], (v.members ?? []).map((m) => h("tr", {},
      h("td", {}, m.name), h("td", {}, m.businessId ?? "hele bedrijf"), h("td", {}, (m.roles ?? []).join(", ") || "–"), h("td", {}, names(m.hears) || "niemand")))),
    h("p", { class: "muted" }, "Vragen en pitches kunnen naar elke agent; delen gaat vanzelf naar wie hetzelfde bedrijf of vak heeft."));
}

export async function renderOverleg(target = "overleg-body") {
  const box = typeof target === "string" ? document.getElementById(target) : target;
  if (!box) return;
  lastTarget = target;
  // The address is read on load and on hashchange; here only the village's request, so a thread picked in the list wins.
  const requested = takeRequested(false);
  if (requested) selected = jumpTo = requested;
  const qs = new URLSearchParams(Object.entries(filters).filter(([, x]) => x)).toString();
  let v;
  try {
    v = await api(`/api/overleg${qs ? `?${qs}` : ""}`);
  } catch (err) {
    if (err.message !== "unauthorized") fill(box, empty(`Overleg laden mislukt: ${err.message}`));
    return;
  }
  let open = null;
  if (selected) {
    try { open = await api(`/api/overleg/threads/${encodeURIComponent(selected)}`); } catch { selected = null; }
  }
  showInAddress(open ? open.id ?? selected : null);
  const members = v.members ?? [];
  const businesses = [...new Set(members.map((m) => m.businessId).filter(Boolean))].sort();
  const s = v.settings ?? {};
  const head = h("div", { class: "panel" },
    h("p", { class: "flush" },
      h("strong", {}, `${v.waitingOnJarne ?? 0} wacht op jou`), ` · ${v.open ?? 0} lopen · ${v.decided ?? 0} beslist · ${v.sharesThisWeek ?? 0} keer gedeeld deze week · ` +
      `vandaag ${eurc(v.spentTodayCents)} van ${eurc(s.capCents)} · 's nachts hoogstens ${s.maxThreads ?? "?"} onderwerp(en), overdag ${s.tickSteps ?? "?"} stap(pen) per 20 minuten`),
    h("div", { class: "actions" },
      [30, 50, 100].map((c) => h("button", { class: `btn btn-sm ${s.capCents === c ? "btn-primary" : ""}`, onclick: (ev) => act(ev.currentTarget, "/api/overleg/settings", { capCents: c }) }, `Max ${eurc(c)}/dag`))),
    h("div", { class: "filters" },
      select("Agent", filters.agent, [["", "Alle agents"], ...members.map((m) => [m.id, m.name])], (x) => { filters.agent = x; renderOverleg(target); }),
      select("Bedrijf", filters.business, [["", "Alle bedrijven"], ...businesses.map((b) => [b, b])], (x) => { filters.business = x; renderOverleg(target); }),
      select("Status", filters.status, [["", "Alle statussen"], ["escalated", "Wacht op jou"], ["open", "Loopt"], ["decided", "Beslist"]], (x) => { filters.status = x; renderOverleg(target); })),
  );
  const threads = v.threads ?? [];
  const list = threads.length
    ? table(["Onderwerp", "Soort", "Status", "Belang", "Wie", "Berichten", "Bijgewerkt"], threads.map((t) => h("tr", { class: t.status === "escalated" ? "needs-you" : "" },
      h("td", {}, h("button", { class: "link-btn", onclick: () => { selected = t.id; renderOverleg(target); } }, t.topic)),
      h("td", {}, KIND_NL[t.kind] ?? t.kind),
      h("td", {}, STATUS_NL[t.status] ?? t.status, t.decision?.jarne ? ` (${t.decision.jarne === "approved" ? "goedgekeurd" : "afgewezen"})` : ""),
      h("td", {}, `${t.importance}/5`),
      h("td", {}, names(t.participants)),
      h("td", {}, String(t.messages)),
      h("td", {}, ago(t.updatedAt)))))
    : empty("Nog geen gesprekken met deze filters. Zodra een agent een les behoudt, bewijs vindt, iets voorstelt of een collega iets vraagt, staat het hier.");
  const panel = open ? threadPanel(open, target) : null;
  fill(box, head, panel, h("div", { class: "panel" }, h("h3", {}, "Gesprekken"), list), askForm(v, target), membersBlock(v));
  if (panel && jumpTo) {
    jumpTo = null;
    // after openSection's jump to the top
    setTimeout(() => panel.scrollIntoView?.({ block: "start", behavior: "auto" }), 0);
  }
}
