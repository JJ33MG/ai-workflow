// Every agent learns (Jarne, 15 Dec): the reusable block for any agent on the shared learning loop (lib/learningLoop.ts):
// cost vs cap, scoreboard, tests (approve/reject/start), lessons, evidence with links, coach notes and, when the agent
// has one, its living strategy, each with versions to undo. All server text goes in through h() as text nodes.
import { openSection, act, ago, api, empty, fill, h, table } from "./core.js";

const eur = (c) => `€${(c / 100).toFixed(2).replace(".", ",")}`;
const num = (v, unit = "") => (v == null ? "–" : `${Math.round(v * 10) / 10}${unit}`);
const STATUS_NL = { proposed: "voorgesteld", approved: "goedgekeurd", running: "loopt", measured: "gemeten", kept: "behouden", dropped: "verworpen", rejected: "afgewezen" };

/** A tiny inline sparkline of a KPI's daily points (SVG built with DOM calls, no HTML strings). */
function spark(points) {
  if (!points?.length || points.length < 2) return h("span", { class: "muted" }, "–");
  const ns = "http://www.w3.org/2000/svg";
  const w = 90, ht = 22;
  const vs = points.map((p) => p.value);
  const lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(w));
  svg.setAttribute("height", String(ht));
  svg.setAttribute("aria-hidden", "true");
  const line = document.createElementNS(ns, "polyline");
  line.setAttribute("fill", "none");
  line.setAttribute("stroke", "currentColor");
  line.setAttribute("stroke-width", "1.5");
  line.setAttribute("points", vs.map((v, i) => `${(i / (vs.length - 1)) * (w - 2) + 1},${ht - 2 - ((v - lo) / span) * (ht - 4)}`).join(" "));
  svg.append(line);
  return svg;
}

function scoreboard(v) {
  if (!v.scoreboard?.length) return empty("Nog geen KPI's.");
  return table(["KPI", "Laatste", "7 dagen", "7 dagen ervoor", "Verschil", "Verloop"], v.scoreboard.map((k) => h("tr", {},
    h("td", {}, k.label),
    h("td", {}, num(k.latest, k.unit ?? "")),
    h("td", {}, num(k.last7, k.unit ?? "")),
    h("td", {}, num(k.prev7, k.unit ?? "")),
    h("td", { class: k.good == null ? "" : k.good ? "good" : "bad" }, k.changePct == null ? "–" : `${k.changePct > 0 ? "+" : ""}${k.changePct}%`),
    h("td", {}, spark(k.points)),
  )));
}

function testRow(agentId, e) {
  const base = `/api/learning/${encodeURIComponent(agentId)}/experiments/${encodeURIComponent(e.id)}`;
  const buttons = [];
  if (e.status === "proposed") {
    buttons.push(h("button", { class: "btn btn-sm btn-primary", onclick: (ev) => act(ev.currentTarget, `${base}/approve`, null, e.paid ? `Goedkeuren? Jij zet de betaalde test daarna zelf aan (${eur(e.budgetCents ?? 0)}).` : null) }, "Goedkeuren"));
    buttons.push(h("button", { class: "btn btn-sm", onclick: (ev) => act(ev.currentTarget, `${base}/reject`) }, "Afwijzen"));
  }
  if (e.status === "approved" && e.paid) buttons.push(h("button", { class: "btn btn-sm", onclick: (ev) => act(ev.currentTarget, `${base}/start`, { costCents: e.budgetCents ?? 0 }, "Heb je de advertentie zelf aangezet? De agent begint dan te meten.") }, "Gestart"));
  const money = e.paid ? `betaald: ${eur(e.dailyBudgetCents ?? 0)}/dag, ${eur(e.budgetCents ?? 0)} totaal` : "organisch (€0)";
  const res = e.result != null ? ` · ${num(e.baseline)} → ${num(e.result)}${e.liftPct != null ? ` (${e.liftPct > 0 ? "+" : ""}${e.liftPct}%)` : ""}` : e.baseline != null ? ` · basislijn ${num(e.baseline)}` : "";
  return h("div", { class: "panel" },
    h("div", {}, h("strong", {}, e.title), " ", h("span", { class: "muted" }, `${STATUS_NL[e.status] ?? e.status} · ${e.metric} · ${e.durationDays} dagen · ${money}${res}`)),
    h("p", { class: "flush" }, e.action),
    e.hypothesis && h("p", { class: "muted flush" }, `Hypothese: ${e.hypothesis}`),
    e.critic && h("p", { class: "muted flush" }, `Criticus: ${e.critic}`),
    e.verdict && h("p", { class: "muted flush" }, `Uitslag: ${e.verdict}`),
    (e.evidenceUrls ?? []).length ? h("p", { class: "muted flush" }, "Bronnen: ", ...e.evidenceUrls.map((u) => h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, `${new URL(u).hostname} `))) : null,
    buttons.length ? h("div", { class: "actions" }, buttons) : null,
  );
}

function tests(agentId, v) {
  const x = v.experiments;
  const list = [...x.proposed, ...x.approved, ...x.running, ...x.done];
  return list.length ? list.map((e) => testRow(agentId, e)) : [empty("Nog geen tests. Voorstellen komen hoogstens 2 keer per week.")];
}

function lessons(v) {
  const li = (l) => h("li", {}, h("span", { class: "muted" }, `${l.kind === "hard" ? "hard" : `${l.support}↑ ${l.against}↓`} `), `${l.polarity === "prefer" ? "WEL" : "NIET"}: ${l.rule}`);
  return [
    h("h4", {}, `Behouden (${v.lessons.kept.length})`), h("ul", {}, v.lessons.kept.map(li)),
    v.lessons.candidate.length ? [h("h4", {}, `Kandidaat (${v.lessons.candidate.length})`), h("ul", {}, v.lessons.candidate.map(li))] : null,
    v.lessons.dropped.length ? h("details", {}, h("summary", {}, `Verworpen (${v.lessons.dropped.length})`), h("ul", {}, v.lessons.dropped.map(li))) : null,
  ];
}

function evidence(v) {
  if (!v.evidence.latest.length) return empty("Nog geen bewijs; het onderzoek draait elke dag.");
  return h("ul", {}, v.evidence.latest.map((e) => h("li", {},
    `${e.claim}${e.numbers ? ` (${e.numbers})` : ""} `,
    h("a", { href: e.url, target: "_blank", rel: "noopener noreferrer" }, new URL(e.url).hostname),
    h("span", { class: "muted" }, ` · ${ago(e.createdAt)}`))));
}

function versions(agentId, kind, doc) {
  if (!doc?.history?.length || doc.history.length < 2) return null;
  return h("details", {}, h("summary", {}, `Versies (nu ${doc.version})`), h("ul", {}, doc.history.filter((x) => x.version !== doc.version).map((x) => h("li", {},
    `v${x.version} · ${ago(x.createdAt)} · ${x.reason} `,
    h("button", { class: "btn btn-sm", onclick: (ev) => act(ev.currentTarget, `/api/learning/${encodeURIComponent(agentId)}/docs/${kind}/revert`, { version: x.version }, `Terug naar versie ${x.version}?`) }, "Terugzetten")))));
}

function strategy(agentId, s) {
  if (!s) return null;
  const b = s.body;
  return h("div", { class: "panel" },
    h("h3", {}, `Strategie (versie ${s.version}, ${ago(s.at)})`),
    h("p", {}, b.summary),
    h("p", {}, h("strong", {}, "Positionering: "), b.positioning),
    h("h4", {}, "Doelgroepen"), h("ul", {}, b.audiences.map((a) => h("li", {}, h("strong", {}, a.name), `: ${a.why} Waar: ${a.where}.`))),
    h("h4", {}, "Kanaalmix"), table(["Kanaal", "Rol", "Aandeel", "KPI", "Waarom"], b.channels.map((c) => h("tr", {}, [c.name, c.role, `${c.sharePct}%`, c.kpi, c.why].map((t) => h("td", {}, t))))),
    h("h4", {}, "Budgetscenario's"), table(["Per dag", "Plan", "Verwacht", "Meten"], b.budgets.map((x) => h("tr", {}, [`€${x.eurPerDay}`, x.plan, x.expected, x.measure].map((t) => h("td", {}, t))))),
    h("h4", {}, "Invalshoeken"), h("ul", {}, b.angles.map((a) => h("li", {}, h("strong", {}, a.hook), `: ${a.why}`))),
    h("h4", {}, "Testplan (2 weken)"), table(["Dagen", "Actie", "Meten"], b.testPlan.map((t) => h("tr", {}, [t.days, t.action, t.metric].map((x) => h("td", {}, x))))),
    b.openQuestions?.length ? [h("h4", {}, "Open vragen"), h("ul", {}, b.openQuestions.map((q) => h("li", {}, q)))] : null,
    b.sources?.length ? h("p", { class: "muted" }, "Bronnen: ", ...b.sources.map((u) => h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, `${new URL(u).hostname} `))) : null,
    versions(agentId, "strategy", s),
  );
}

const VERDICT_NL = { a: "wint", b: "wint", unclear: "onduidelijk" };

/** The paper study on the agent's own numbers (lib/paperStudy.ts): each question with both sides, then segment tables. */
function study(s) {
  if (!s?.body) return null;
  const b = s.body;
  const side = (f, k) => `${f[k]} (${num(f[k === "a" ? "valueA" : "valueB"])}, n=${f[k === "a" ? "nA" : "nB"]})`;
  return h("div", { class: "panel" },
    h("h3", {}, `Papierstudie op eigen cijfers (versie ${s.version}, ${ago(s.at)})`),
    h("p", { class: "muted flush" }, `${b.sample} · gemeten: ${b.metric}. Een winnaar telt pas met genoeg data aan beide kanten; een les wordt pas behouden als hij in twee weken standhoudt.`),
    b.findings?.length ? table(["Vraag", "A", "B", "Uitslag"], b.findings.map((f) => h("tr", {},
      h("td", {}, f.question),
      h("td", { class: f.verdict === "a" ? "good" : "" }, side(f, "a")),
      h("td", { class: f.verdict === "b" ? "good" : "" }, side(f, "b")),
      h("td", { class: f.verdict === "unclear" ? "muted" : "" }, f.verdict === "unclear" ? `${VERDICT_NL.unclear}: ${f.why}` : `${f.verdict === "a" ? f.a : f.b} ${VERDICT_NL[f.verdict]}${f.liftPct != null ? ` (${f.liftPct > 0 ? "+" : ""}${f.liftPct}%)` : ""}`),
    ))) : null,
    ...(b.groups ?? []).filter((g) => g.rows?.length).map((g) => [h("h4", {}, g.title), table(g.columns, g.rows.map((r) => h("tr", {}, r.map((c) => h("td", {}, c)))))]).flat(),
  );
}

/** Renders the learning blocks of every agent whose id starts with `prefix` (e.g. one per YouTube channel), from the API list. */
export async function renderLearningGroup(prefix, target) {
  const root = typeof target === "string" ? document.getElementById(target) : target;
  if (!root) return;
  try {
    const { agents } = await api("/api/learning");
    const mine = agents.filter((a) => a.id.startsWith(prefix));
    if (!mine.length) { fill(root, empty("Nog geen lerende agents hier.")); return; }
    const boxes = mine.map((a) => h("div", { class: "stack", "data-agent": a.id }, h("p", { class: "muted" }, `${a.name} laden…`)));
    fill(root, ...boxes);
    await Promise.all(mine.map((a, i) => renderLearning(a.id, boxes[i])));
  } catch (err) {
    if (err.message !== "unauthorized") fill(root, empty(`Leerblokken laden mislukt: ${err.message}`));
  }
}

/**
 * Renders the learning block of one agent into a container (element or id). `tests: false` leaves out the loop's tests
 * and their weekly limit, for an agent that proposes through its own queue (the marketing & SEO strategists).
 */
export async function renderLearning(agentId, target, o = {}) {
  const root = typeof target === "string" ? document.getElementById(target) : target;
  if (!root) return;
  try {
    const v = await api(`/api/learning/${encodeURIComponent(agentId)}`);
    const pct = v.settings.capCents ? Math.min(100, Math.round((v.spentTodayCents / v.settings.capCents) * 100)) : 100;
    fill(root,
      h("div", { class: "panel" },
        h("h3", {}, `${v.agent.name}: leert elke dag`),
        h("p", { class: "muted flush" }, `Kost vandaag ${eur(v.spentTodayCents)} van ${eur(v.settings.capCents)} (${pct}%) · ${v.evidence.count} stukken bewijs · ${o.tests === false ? "" : `max ${v.settings.proposalsPerWeek} voorstel(len) per week · `}geeft niets uit en post niets zelf`),
        h("div", { class: "actions" },
          [10, 15, 30, 50].map((c) => h("button", { class: `btn btn-sm ${v.settings.capCents === c ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, `/api/learning/${encodeURIComponent(agentId)}/settings`, { capCents: c }) }, `max ${eur(c)}/dag`)),
          o.tests === false ? null : [1, 2].map((n) => h("button", { class: `btn btn-sm ${v.settings.proposalsPerWeek === n ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, `/api/learning/${encodeURIComponent(agentId)}/settings`, { proposalsPerWeek: n }) }, `${n} voorstel/week`)))),
      strategy(agentId, v.strategy),
      h("div", { class: "panel" }, h("h3", {}, "Scorebord"), scoreboard(v)),
      study(v.study),
      o.tests === false ? null : h("div", { class: "stack" }, h("h3", {}, "Tests"), ...tests(agentId, v)),
      h("div", { class: "panel" }, h("h3", {}, "Lessen"), ...lessons(v).flat()),
      h("div", { class: "panel" }, h("h3", {}, `Bewijs (laatste ${v.evidence.latest.length} van ${v.evidence.count})`), evidence(v)),
      // Overleg (16 Dec): what colleagues shared with this agent and what the CEO agent decided for it (hypotheses, not its lessons).
      v.colleagues?.length ? h("div", { class: "panel" }, h("h3", {}, "Van collega's (Overleg)"),
        h("ul", {}, v.colleagues.map((c) => h("li", {}, c.kind === "decision" ? "Besluit: " : `Van ${c.fromName}: `, c.text, h("span", { class: "muted" }, ` · ${ago(c.at)}`)))),
        h("button", { class: "link-btn", onclick: () => openSection("overleg") }, "Alle gesprekken")) : null,
      v.guidance ? h("div", { class: "panel" }, h("h3", {}, `Richtlijnen uit de retro (versie ${v.guidance.version})`),
        v.guidance.notes?.generator ? h("p", {}, `Bedenker: ${v.guidance.notes.generator}`) : null,
        v.guidance.notes?.critic ? h("p", {}, `Criticus: ${v.guidance.notes.critic}`) : null,
        versions(agentId, "guidance", { ...v.guidance, history: v.guidance.history })) : null,
    );
  } catch (err) {
    if (err.message !== "unauthorized") fill(root, empty(`Leerblok laden mislukt: ${err.message}`));
  }
}
