// Marketing & SEO per business (Jarne, 15 Dec): one block per strategist, built from the API list (/api/marketing/sites),
// so a business that gets a site shows up without edits here. Per block: the strategy (own, or shared with another
// agent), the night's SEO check (score, basics, broken links, issues per page), the proposals with their exact texts and
// buttons, then the shared learning block (scoreboard, lessons, evidence, cost). All server text goes in through h().
import { act, ago, api, empty, fill, h, table } from "./core.js";
import { updatedAt } from "./freshness.js";
import { renderLearning } from "./learning.js";

const STATUS_NL = { proposed: "wacht op jou", approved: "in de wachtrij", rejected: "afgewezen", done: "uitgevoerd, wordt gemeten", kept: "werkte (behouden)", dropped: "werkte niet" };
const KIND_NL = {
  title: "Titel", "meta-description": "Meta description", h1: "H1", "internal-link": "Interne link", "structured-data": "Gestructureerde data", "new-page": "Nieuwe pagina",
  content: "Tekst", technical: "Techniek", "listing-title": "Listingtitel", "listing-description": "Listingbeschrijving", readme: "README",
};
const num = (v, unit = "") => (v == null ? "–" : `${Math.round(v * 10) / 10}${unit}`);

function link(u, text) {
  try {
    const x = new URL(u);
    if (x.protocol !== "https:" && x.protocol !== "http:") return h("span", {}, text ?? u);
    return h("a", { href: x.toString(), target: "_blank", rel: "noopener noreferrer" }, text ?? `${x.hostname}${x.pathname}${x.search}`);
  } catch {
    return h("span", {}, text ?? String(u ?? ""));
  }
}

function strategy(v) {
  const s = v.marketingStrategy;
  if (!s) return h("div", { class: "panel" }, h("h3", {}, "Marketingstrategie"), empty("Nog geen strategie: de eerste versie komt na de eerste nacht (goedkoop model, uit de bedrijfsdefinitie, de SEO-check en het bewijs)."));
  const b = s.body ?? {};
  const versions = !s.shared && s.history?.length > 1 ? h("details", {}, h("summary", {}, `Versies (nu ${s.version})`), h("ul", {}, s.history.filter((x) => x.version !== s.version).map((x) => h("li", {},
    `v${x.version} · ${ago(x.createdAt)} · ${x.reason} `,
    h("button", { class: "btn btn-sm", onclick: (ev) => act(ev.currentTarget, `/api/learning/${encodeURIComponent(v.agent.id)}/docs/strategy/revert`, { version: x.version }, `Terug naar versie ${x.version}?`) }, "Terugzetten"))))) : null;
  return h("div", { class: "panel" },
    h("h3", {}, `Marketingstrategie (versie ${s.version}, ${ago(s.at)})`),
    s.shared ? h("p", { class: "muted flush" }, `Gedeeld: deze strategie houdt ${s.from} bij (volledig in zijn eigen blok); deze agent doet de website en de SEO ernaast.`) : null,
    b.summary ? h("p", {}, b.summary) : null,
    b.positioning ? h("p", {}, h("strong", {}, "Positionering: "), b.positioning) : null,
    b.buyers?.length ? [h("h4", {}, "Wie koopt, en waar ze zoeken"), h("ul", {}, b.buyers.map((x) => h("li", {}, h("strong", {}, x.who), `: ${x.need} Waar: ${x.where}.`)))] : null,
    b.channels?.length ? [h("h4", {}, "Kanalen voor dit bedrijf, op volgorde"), table(["#", "Kanaal", "Waarom", "KPI"], b.channels.map((c, i) => h("tr", {}, [String(c.rank ?? i + 1), c.name, c.why ?? c.role ?? "", c.kpi ?? ""].map((t) => h("td", {}, t)))))] : null,
    b.seo?.targetQueries?.length ? [h("h4", {}, "Zoekopdrachten waarop we willen scoren"), h("p", {}, b.seo.targetQueries.join(" · "))] : null,
    b.seo?.pageIdeas?.length ? [h("h4", {}, "Pagina-ideeën"), h("ul", {}, b.seo.pageIdeas.map((x) => h("li", {}, x)))] : null,
    b.seo?.technical?.length ? [h("h4", {}, "Techniek"), h("ul", {}, b.seo.technical.map((x) => h("li", {}, x)))] : null,
    b.nextSteps?.length ? [h("h4", {}, "Volgende stappen"), h("ul", {}, b.nextSteps.map((x) => h("li", {}, x)))] : null,
    b.openQuestions?.length ? [h("h4", {}, "Open vragen"), h("ul", {}, b.openQuestions.map((x) => h("li", {}, x)))] : null,
    b.sources?.length ? h("p", { class: "muted" }, "Bronnen: ", ...b.sources.map((u) => [link(u), " "])) : null,
    versions,
  );
}

function audit(v) {
  const a = v.audit;
  if (!a) return h("div", { class: "panel" }, h("h3", {}, "SEO-check"), empty("Nog geen check; die draait elke nacht en om 11 en 17 uur."));
  const s = a.body.summary;
  const label = (code) => v.issueLabels?.[code] ?? code;
  const score = v.scoreboard.find((k) => k.key === "seo_score");
  const pages = [...(a.body.pages ?? [])].sort((x, y) => x.score - y.score);
  return h("div", { class: "panel" },
    h("h3", {}, `SEO-check (${updatedAt(v.checkedAt ?? a.at, new Date(), 13 * 60).text}, versie ${a.version} van ${ago(a.at)})`),
    h("p", { class: "flush" },
      h("strong", {}, `Score ${num(s.score)}`),
      score?.changePct != null ? h("span", { class: score.good ? "good" : "bad" }, ` (${score.changePct > 0 ? "+" : ""}${score.changePct}% tegen vorige week)`) : null,
      ` · basis in orde: ${num(s.basicsOkPct, "%")} van ${s.checked} · kapotte links: ${s.brokenLinks}` +
      `${s.sitemapPages != null ? ` · sitemap: ${s.sitemapPages} pagina's` : ""}${s.moneyLinkPct != null ? ` · met link naar de betaalpagina: ${num(s.moneyLinkPct, "%")}` : ""}${s.keywordPct != null ? ` · zoekwoorden: ${num(s.keywordPct, "%")}` : ""}`),
    s.siteIssues?.length ? [h("h4", {}, "Voor de hele site"), h("ul", {}, s.siteIssues.map((i) => h("li", {}, `${label(i.code)}${i.detail ? ` (${i.detail})` : ""}`)))] : null,
    s.topIssues?.length ? [h("h4", {}, "Meest voorkomend"), h("ul", {}, s.topIssues.map((i) => h("li", {}, `${i.label ?? label(i.code)}: ${i.count} pagina('s)`)))] : null,
    pages.length ? h("details", {}, h("summary", {}, `Per pagina (${pages.length}, zwakste eerst)`), table(["Pagina", "Score", "Titel", "Problemen"], pages.map((p) => h("tr", {},
      h("td", {}, link(p.url)), h("td", { class: p.score >= 80 ? "good" : p.score < 50 ? "bad" : "" }, String(p.score)), h("td", {}, p.title ?? "–"),
      h("td", {}, p.issues.map((i) => `${label(i.code)}${i.detail ? ` (${i.detail})` : ""}`).join("; ") || "geen"))))) : null,
    a.body.broken?.length ? h("details", {}, h("summary", {}, `Kapotte links (${a.body.broken.length})`), h("ul", {}, a.body.broken.map((b) => h("li", {}, link(b.url), ` ${b.status} · op `, link(b.from))))) : null,
  );
}

function proposal(p) {
  const base = `/api/marketing/proposals/${encodeURIComponent(p.id)}`;
  const buttons = [];
  if (p.status === "proposed") {
    buttons.push(h("button", { class: "btn btn-sm btn-primary", onclick: (ev) => act(ev.currentTarget, `${base}/approve`) }, "Goedkeuren"));
    buttons.push(h("button", { class: "btn btn-sm", onclick: (ev) => act(ev.currentTarget, `${base}/reject`) }, "Afwijzen"));
  }
  if (p.status === "approved") buttons.push(h("button", { class: "btn btn-sm", onclick: (ev) => act(ev.currentTarget, `${base}/done`, { note: "dashboard" }, "Is dit op de site of listing uitgevoerd? De agent meet het effect na een week.") }, "Uitgevoerd"));
  const res = p.result != null ? ` · ${num(p.baseline)} → ${num(p.result)}${p.liftPct != null ? ` (${p.liftPct > 0 ? "+" : ""}${p.liftPct}%)` : ""}` : "";
  return h("div", { class: "panel" },
    h("div", {}, h("strong", {}, KIND_NL[p.kind] ?? p.kind), " ", p.page ? link(p.page) : null, " ",
      h("span", { class: "muted" }, `${STATUS_NL[p.status] ?? p.status}${p.autonomy === "after-check" ? " · mag zonder jou na controle" : ""} · meet ${p.metric}${res}`)),
    p.current ? h("p", { class: "muted flush" }, `Nu: ${p.current}`) : null,
    h("p", { class: "flush", style: "white-space: pre-wrap" }, `Voorstel: ${p.proposed}`),
    p.targetQuery ? h("p", { class: "muted flush" }, `Zoekvraag: ${p.targetQuery}`) : null,
    p.why ? h("p", { class: "muted flush" }, `Waarom: ${p.why}`) : null,
    p.critic ? h("p", { class: "muted flush" }, `Criticus (${p.score}/10): ${p.critic}`) : null,
    p.verdict ? h("p", { class: "muted flush" }, `Uitslag: ${p.verdict}`) : null,
    p.doneNote ? h("p", { class: "muted flush" }, `Uitgevoerd: ${p.doneNote}`) : null,
    buttons.length ? h("div", { class: "actions" }, buttons) : null,
  );
}

function proposals(v) {
  const open = v.proposals.filter((p) => p.status === "proposed" || p.status === "approved");
  const rest = v.proposals.filter((p) => !(p.status === "proposed" || p.status === "approved"));
  return h("div", { class: "stack" },
    h("h3", {}, `Voorstellen (${open.length} open)`),
    h("p", { class: "muted flush" }, "Hoogstens 6 per week, elk met de exacte tekst. Goedgekeurde voorstellen voert een werkblok uit (wachtrij: /api/marketing/queue); de agent verandert zelf nooit iets."),
    ...(open.length ? open.map(proposal) : [empty("Geen open voorstellen.", true)]),
    rest.length ? h("details", {}, h("summary", {}, `Eerder (${rest.length})`), ...rest.map(proposal)) : null,
  );
}

/**
 * Real search data (22 Dec): Bing Webmaster Tools, refreshed with the SEO check 3 times a day. Nothing without a key
 * (the to-do says how); an error says what went wrong (never the key).
 */
function search(v) {
  const b = v.search;
  if (!b || v.site.kind !== "website") return null;
  if (!b.ok || !b.summary) return h("div", { class: "panel" }, h("h3", {}, `Zoeken in Bing (${updatedAt(b.at, new Date(), 13 * 60).text})`), h("p", { class: "flush bad" }, `Geen cijfers: ${b.error ?? "onbekend"}`));
  const m = b.summary;
  return h("div", { class: "panel" },
    h("h3", {}, `Zoeken in Bing (${updatedAt(b.at, new Date(), 13 * 60).text})`),
    h("p", { class: "flush" }, h("strong", {}, `${m.clicks7d} klikken`), ` · ${m.impressions7d} vertoningen (7 dagen) · 28 dagen ${m.clicks28d} / ${m.impressions28d}${m.ctr28dPct != null ? ` (klikratio ${num(m.ctr28dPct, "%")})` : ""} · gemiddelde positie ${num(m.avgPosition)}`),
    b.topQueries?.length ? table(["Zoekopdracht", "Vertoningen", "Klikken", "Positie"], b.topQueries.slice(0, 15).map((q) => h("tr", {},
      h("td", {}, q.query), h("td", {}, String(q.impressions)), h("td", {}, String(q.clicks)), h("td", {}, num(q.avgImpressionPosition))))) : h("p", { class: "flush muted" }, "Nog geen zoekopdrachten (Bing werkt ze wekelijks bij)."),
    b.topPages?.length ? h("details", {}, h("summary", {}, `Pagina's (${b.topPages.length})`), table(["Pagina", "Vertoningen", "Klikken", "Positie"], b.topPages.slice(0, 15).map((q) => h("tr", {},
      h("td", {}, link(q.query)), h("td", {}, String(q.impressions)), h("td", {}, String(q.clicks)), h("td", {}, num(q.avgImpressionPosition)))))) : null,
    h("p", { class: "flush muted" }, `Sleutel gevonden als ${b.keyName}.`));
}

/** One strategist's block (header, strategy, SEO check, proposals, then the learning block). */
async function siteBlock(s, box) {
  const v = await api(`/api/marketing/sites/${encodeURIComponent(s.agentId)}`);
  const learn = h("div", { class: "stack" });
  fill(box,
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, `Marketing & SEO: ${v.business.name}`),
      h("p", { class: "muted flush" }, link(v.site.url), ` · ${v.site.kind === "website" ? "website" : "store-listing"}${v.business.status ? ` · ${v.business.status}` : ""}`)),
    strategy(v), search(v), audit(v), proposals(v), learn);
  await renderLearning(s.agentId, learn, { tests: false });
}

/** Every strategist from the API list, or only those of one business (its own page). */
export async function renderMarketing(target, businessId) {
  const root = typeof target === "string" ? document.getElementById(target) : target;
  if (!root) return;
  try {
    const { sites } = await api("/api/marketing/sites");
    const mine = sites.filter((s) => !businessId || s.businessId === businessId);
    if (!mine.length) { fill(root, empty("Nog geen website of listing voor marketing en SEO.")); return; }
    const active = mine.filter((s) => s.active);
    const inactive = mine.filter((s) => !s.active);
    const boxes = active.map((s) => h("div", { class: "stack", "data-agent": s.agentId }, h("p", { class: "muted" }, `${s.name} laden…`)));
    const summary = businessId ? null : h("div", { class: "panel" }, table(["Bedrijf", "Site", "SEO-score", "Bing (7 d)", "Open", "In de wachtrij", "Kost vandaag"], sites.map((s) => h("tr", {},
      h("td", {}, s.name), h("td", {}, link(s.site.url)), h("td", {}, `${num(s.score)}${s.scoreChangePct != null ? ` (${s.scoreChangePct > 0 ? "+" : ""}${s.scoreChangePct}%)` : ""}`),
      h("td", {}, s.search?.summary ? `${s.search.summary.clicks7d} klikken, ${s.search.summary.impressions7d} vert. · ${updatedAt(s.search.at).text}` : s.search ? "fout" : "–"),
      h("td", {}, String(s.open)), h("td", {}, String(s.queued)), h("td", {}, `€${(s.spentTodayCents / 100).toFixed(2).replace(".", ",")}`)))));
    fill(root, summary, ...boxes,
      inactive.length ? h("details", {}, h("summary", {}, `Niet actief (${inactive.length})`), h("ul", {}, inactive.map((s) => h("li", {}, `${s.name}: ${s.status}`)))) : null);
    await Promise.all(active.map((s, i) => siteBlock(s, boxes[i]).catch((err) => fill(boxes[i], empty(`${s.name} laden mislukt: ${err.message}`)))));
  } catch (err) {
    if (err.message !== "unauthorized") fill(root, empty(`Marketing & SEO laden mislukt: ${err.message}`));
  }
}
