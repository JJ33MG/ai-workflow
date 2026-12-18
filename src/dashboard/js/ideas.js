// Scout's ideas: new ones first with vote buttons, then what Jarne chose to build, later, or not.
import { act, ago, api, empty, fill, h, table } from "./core.js";

const KIND = { new_business: "Nieuw bedrijf", grow: "Meer verdienen", brain: "Brain beter maken", trend: "Trend" };
const GROUPS = [
  ["new", "Nieuw: wacht op jouw stem"],
  ["build", "Bouwen (Claude bouwt ze in je volgende sessie)"],
  ["later", "Later"],
  ["done", "Gebouwd"],
  ["no", "Afgewezen"],
];
const VOTES = [
  ["build", "👍 Bouwen", "btn-primary"],
  ["later", "🕐 Later", ""],
  ["no", "👎 Nee", ""],
];

function card(i) {
  return h(
    "div",
    { class: "panel idea-card" },
    h(
      "div",
      { class: "muted" },
      `${KIND[i.kind] ?? i.kind}${i.outsideBox ? " · buiten de lijntjes" : ""} · ${ago(i.createdAt)}${i.origin === "weekly" ? " · Brain-review" : ""}${i.origin === "pitch" ? " · Pitch" : ""}`,
    ),
    h("h3", { class: "flush" }, i.title),
    h("p", {}, i.summary),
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
    h(
      "div",
      { class: "idea-actions" },
      VOTES.filter(([v]) => v !== i.status).map(([v, label, cls]) =>
        h("button", { class: `btn btn-sm ${cls}`, onclick: (e) => act(e.currentTarget, `/api/ideas/${i.id}/${v}`, {}) }, label),
      ),
      i.status === "build" &&
        h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/ideas/${i.id}/done`, {}) }, "✓ Gebouwd"),
    ),
  );
}

export function renderIdeas(d) {
  renderIdeaLab();
  const ideas = d?.ideas ?? [];
  if (!ideas.length) {
    fill("ideas-list", empty("Nog geen ideeën. Scout stuurt de eerste morgen om 08:00, of vraag er nu één met /idee in Telegram."));
    return;
  }
  fill(
    "ideas-list",
    ...GROUPS.filter(([status]) => ideas.some((i) => i.status === status)).map(([status, label]) =>
      h("div", { class: "stack" }, h("h2", {}, label), ideas.filter((i) => i.status === status).map(card)),
    ),
  );
}

// ---------- the idea lab (15 Dec): evidence bank, today's candidates with the debate, lessons, scoreboard, cost ----------

const eurc = (c) => `€${((c ?? 0) / 100).toFixed(2).replace(".", ",")}`;
const pct = (x) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const DIM = { novelty: "nieuw", evidence: "bewijs", timeToSale: "snel €", cost: "goedkoop", risk: "veilig", fit: "past", taste: "smaak" };
const VERDICT = { pitched: "gepitcht", shortlist: "debat overleefd", rejected: "afgevallen" };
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

export async function renderIdeaLab() {
  const box = globalThis.document?.getElementById("idea-lab");
  if (!box) return;
  let v;
  try { v = await api("/api/idea-lab"); } catch (err) { fill(box, empty(`Ideeënlab niet geladen: ${err.message}`)); return; }
  const sb = v.scoreboard ?? { weeks: [] };
  const run = v.lastRun;
  fill(box,
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Ideeënlab: zelflerend"),
      h("p", { class: "muted" }, "Elke nacht bewijs zoeken (web + X), elke ochtend ~20 ruwe ideeën, een criticus en een rechter met jouw smaak vallen ze aan, " +
        "de besten gaan in debat en hoogstens 2 worden een pitch. Leert van je stemmen en je reden (/waarom). Zondag een retro."),
      h("p", {}, `Kost vandaag: ${eurc(v.spentToday.claudeCents)} Claude${v.spentToday.grokCents ? ` + ${eurc(v.spentToday.grokCents)} Grok` : ""} van max ${eurc(v.settings.capCents)} · ` +
        `${v.settings.pitchesPerDay} pitch(es) per dag · laatste run: ${run ? `${ago(run.at)}, ${run.candidates} kandidaten, ${run.passedGates} door de poorten, ${(run.pitched ?? []).length} gepitcht` : "nog niet"}`),
      h("div", { class: "idea-actions" },
        [20, 40, 60].map((c) => h("button", { class: `btn btn-sm ${v.settings.capCents === c ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/idea-lab/settings", { capCents: c }) }, `max ${eurc(c)}/dag`)),
        [1, 2].map((n) => h("button", { class: `btn btn-sm ${v.settings.pitchesPerDay === n ? "btn-primary" : ""}`, onclick: (e) => act(e.currentTarget, "/api/idea-lab/settings", { pitchesPerDay: n }) }, `${n} pitch/dag`)),
      ),
    ),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, "Scorebord"),
      h("p", { class: "muted" }, `Gekozen van wat je beoordeelde: ${pct(sb.acceptanceAll)} · gebouwd: ${sb.built ?? 0} · eerste euro: ${sb.firstEuro ? `${sb.firstEuro.title} (${eurc(sb.firstEuro.cents)})` : "nog niet"}`),
      sb.weeks.length ? table(["Week", "Gepitcht", "Ja", "Nee", "Later", "Open", "Gekozen", "\"te basic\""],
        sb.weeks.map((w) => h("tr", {}, [w.week, w.pitched, w.build, w.no, w.later, w.open, pct(w.acceptance), w.basicComplaints].map((x) => h("td", {}, String(x)))))) : empty("Nog geen pitches van het lab."),
    ),
    h("div", { class: "panel" },
      h("h3", { class: "flush" }, `Kandidaten van de laatste run (${v.candidates.length})`),
      v.candidates.length ? v.candidates.map(candidateRow) : empty("Nog geen run. Het lab draait elke ochtend om 06:37."),
    ),
    calibrationPanel(v),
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
}
