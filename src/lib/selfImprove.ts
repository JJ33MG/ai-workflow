// The Verbeterlijst (Jarne, 17 Dec: "het agency brain moet constant zichzelf verbeteren; fouten die we zien niet aan mij
// vragen maar zelf oplossen; alles optimaliseren om geld binnen te halen"). Pure parts, no database, no network:
//   findings   every finding the Brain already makes about itself, from the stores that hold them (SEO audits per site,
//              approved-but-unexecuted proposals, paid tests waiting for Jarne, repeated task failures, warn/error checks,
//              the live check's mismatches, KPIs that got worse week over week, idea-lab days with 0 passing ideas,
//              Crash Explainer sending paused or mails without any answer), each one item with the numbers, a suggested
//              fix, its autonomy class ("zelf" = allowed without Jarne by CLAUDE.md, or "jarne" with the exact rule that
//              reserves it), an expected revenue impact with a reason, an effort and a stable dedupe key
//   reconcile  items close by themselves when their finding is gone in a later run, and reopen when it comes back
//   ranking    expected revenue impact first, then effort, then age
//   auto-start what the Brain can fix itself with machinery it already has starts right away (a failed job re-run once
//              its error was passing, the live check re-run); code changes wait for Claude's work blocks; Jarne's items
//              go to him once, with what he said before
//   precedent  "Wat zei Jarne al?": keyword scoring (BM25) over his dated CLAUDE.md rules, the werklijst, his decisions on
//              approvals, ideas, Overleg threads, lessons and the calendar; the top matches with date and quote
// The DB side (agents/selfImprove.ts) gathers the inputs, stores the items and serves them.
import { PHONE_FREE } from "./youtubePhone.js";
import type { Incident } from "./opsLearning.js";
import { failurePatterns } from "./opsLearning.js";
import { ISSUE_NL, WEIGHT } from "./siteAudit.js";

export type Autonomy = "zelf" | "jarne";
export type Impact = "high" | "medium" | "low";
export type ItemStatus = "open" | "doing" | "done" | "dropped";
export const ITEM_STATUSES: ItemStatus[] = ["open", "doing", "done", "dropped"];
export type Source = "seo" | "proposal" | "experiment" | "failure" | "check" | "live" | "kpi" | "idealab" | "crash" | "posting" | "trader" | "topic" | "plotflight" | "overleg" | "research" | "barrier" | "gap";

export interface Finding {
  /** Stable dedupe key, e.g. "seo:mkt-roadgem:h1-missing". */
  key: string;
  source: Source;
  businessId: string | null;
  title: string;
  /** What is wrong, with the numbers. */
  problem: string;
  fix: string;
  autonomy: Autonomy;
  /** The CLAUDE.md rule that allows it ("zelf") or reserves it for Jarne. */
  rule: string;
  impact: Impact;
  impactWhy: string;
  /** 1 small, 2 medium, 3 big. */
  effort: 1 | 2 | 3;
  link?: string | null;
  data?: Record<string, unknown>;
  /** When each piece of evidence happened, and how many it takes: a fixed item only comes back on that many new ones. */
  events?: { at: string[]; min: number };
}

export interface Item extends Finding {
  id: string;
  status: ItemStatus;
  statusNote: string | null;
  closedBy: string | null;
  firstSeen: Date;
  lastSeen: Date;
  doneAt: Date | null;
  precedent?: Precedent[];
}

// ---------- the rules (quoted from CLAUDE.md) ----------

export const RULES = {
  selfFix: "Improve yourself, don't ask (Jarne, 17 Dec): elke bevinding wordt een werkpunt dat zonder Jarne wordt opgelost, binnen de bestaande regels",
  roamgemSeo: "Autonomy (Jarne, 12 Dec): kleine RoamGem-fixes en tekstverbeteringen en nieuwe RoamGem-SEO-pagina's mogen zonder zijn akkoord, na controle door een tweede agent",
  approved: "Al goedgekeurd: uitvoeren is geen nieuwe vraag aan Jarne (Improve yourself, 17 Dec)",
  visible: "Autonomy widened (Jarne, 22 Dec): zichtbare wijzigingen aan RoamGem en de andere sites mogen zonder Jarne, als alles perfect werkt (tests groen, screenshots vóór/na nagekeken, live-check, meteen terugdraaien bij een fout)",
  spend: "Every agent learns (Jarne, 15 Dec): een betaalde test start alleen Jarne zelf; uitgaven boven SPEND_APPROVAL_LIMIT_EUR via requestApproval",
  account: "Autonomy widened (Jarne, 22 Dec): nieuwe accounts en banrisico beslissen de agents zelf; alleen een stap die Jarnes eigen login, telefoon, identiteit of betaalkaart vraagt gaat naar hem als één lijst",
} as const;

// ---------- helpers ----------

const DAY = 86_400_000;
const IMPACT_ORDER: Record<Impact, number> = { high: 0, medium: 1, low: 2 };
const up = (i: Impact): Impact => (i === "low" ? "medium" : "high");
export const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
export const cut = (s: string, n: number) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };
const days = (from: Date | string, now: Date) => Math.max(0, Math.floor((now.getTime() - new Date(from).getTime()) / DAY));
const nlDate = (d: Date | string) => new Date(d).toISOString().slice(0, 10);

// ---------- SEO audits ----------

export interface SiteInput {
  agentId: string; businessId: string; name: string; kind: "website" | "store-listing"; url: string;
  summary: { checked: number; score: number | null; topIssues: { code: string; count: number }[]; siteIssues?: { code: string; detail?: string }[] } | null;
  auditAt: string | null;
  /** Approved proposals of this strategist that wait for a work block. */
  queued: number;
  /** Proposal kinds Jarne himself approved for this site (not the autonomy ones): his yes covers that kind of fix. */
  jarneApproved?: { kind: string; at: string | null }[];
}

/** Which proposal kind fixes which audit issue (a Jarne-approved proposal of that kind answers the question). */
export const FIX_KIND: Record<string, string[]> = {
  "title-long": ["title", "listing-title"], "title-short": ["title", "listing-title"], "title-missing": ["title"], "title-duplicate": ["title"],
  "description-long": ["meta-description", "listing-description"], "description-short": ["meta-description", "listing-description"], "description-missing": ["meta-description"], "description-duplicate": ["meta-description"],
  "description-listing-long": ["listing-description"], "h1-missing": ["h1"], "h1-multiple": ["h1"], "jsonld-missing": ["structured-data"], "jsonld-invalid": ["structured-data"],
  "no-money-link": ["internal-link"], "thin-html": ["content", "new-page"], "readme-missing": ["readme"], "readme-keywords": ["readme", "listing-description"], "readme-example": ["readme"],
  "readme-usecases": ["readme"], "readme-ai-agents": ["readme"],
};

/** Fixes that change nothing a visitor sees: our own bugs, allowed without Jarne on any of our websites. */
export const TECH_CODES = new Set(["http-error", "noindex", "canonical-missing", "canonical-other-host", "lang-missing", "hreflang-missing", "viewport-missing", "jsonld-missing", "jsonld-invalid",
  "og-missing", "img-alt-missing", "heavy", "robots-missing", "robots-blocks-all", "sitemap-missing", "broken-links"]);
/** Businesses whose small text fixes and new SEO pages go without Jarne (CLAUDE.md, Autonomy). */
export const AUTONOMY_SEO = new Set(["roadgem"]);

export const SEO_FIX: Record<string, string> = {
  "h1-missing": "Eén h1 per pagina in de server-HTML (de route of het onderwerp van de pagina, zelfde zoekwoord als de titel)",
  "thin-html": "Inhoud in de HTML zelf zetten (server-side of prerender): minstens 150 woorden echte tekst per pagina, zodat Google en AI-crawlers meer zien dan een lege schil",
  "jsonld-missing": "JSON-LD toevoegen in de HTML (Organization/WebSite op de home; Trip/FAQPage/Product waar het past), gevalideerd",
  "jsonld-invalid": "De JSON-LD repareren tot geldige JSON (testen met de Rich Results-test)",
  "no-money-link": "Een interne link naar de planner/het bestelformulier op elke pagina (boven de vouw en onderaan)",
  "title-long": "Titels inkorten tot hoogstens 65 tekens, zoekwoord vooraan, merk achteraan",
  "title-short": "Titels aanvullen tot 20-65 tekens met het zoekwoord",
  "title-missing": "Een <title> per pagina",
  "title-duplicate": "Elke pagina een eigen titel",
  "description-long": "Meta descriptions inkorten tot hoogstens 160 tekens",
  "description-short": "Meta descriptions aanvullen tot 70-160 tekens",
  "description-missing": "Een meta description per pagina (70-160 tekens, met de belofte en het zoekwoord)",
  "description-duplicate": "Elke pagina een eigen meta description",
  "canonical-missing": "Een canonical-link per pagina naar de eigen URL",
  "canonical-other-host": "De canonical naar de eigen host laten wijzen",
  "hreflang-missing": "hreflang-links tussen de taalversies",
  "lang-missing": "lang-attribuut op <html>",
  "viewport-missing": "viewport-meta toevoegen",
  "og-missing": "og:title, og:description en og:image toevoegen",
  "img-alt-missing": "alt-tekst op elke afbeelding",
  heavy: "De HTML lichter maken (< 500 KB): inline data en scripts eruit",
  "broken-links": "De kapotte interne links repareren of laten doorverwijzen",
  "sitemap-missing": "Een sitemap.xml maken en in robots.txt zetten",
  "robots-missing": "Een robots.txt met de sitemap",
  "robots-blocks-all": "robots.txt mag de site niet blokkeren",
  noindex: "noindex weghalen op pagina's die moeten scoren",
  "http-error": "De pagina's met een foutcode herstellen",
  "readme-missing": "Een README schrijven: wat het doet, voorbeeld-uitvoer, use cases",
  "readme-keywords": "De zoekwoorden van de strategie in de README en de titel",
  "readme-example": "Een JSON-voorbeeld van de uitvoer in de README",
  "readme-usecases": "Een kop met use cases in de README",
  "readme-ai-agents": "In de README zeggen dat het werkt voor AI-agents (MCP)",
  "pricing-missing": "De prijs tonen op de listing",
  "listing-missing": "De listing publiek zetten",
  "description-listing-long": "De Store-beschrijving inkorten tot 300 tekens",
};
const EFFORT_SEO: Record<string, 1 | 2 | 3> = {
  "thin-html": 3, heavy: 3, "readme-missing": 3, "jsonld-missing": 2, "jsonld-invalid": 2, "no-money-link": 2, "hreflang-missing": 2, "broken-links": 2, "sitemap-missing": 2,
  "readme-keywords": 2, "readme-example": 2, "readme-usecases": 2, "listing-missing": 2,
};

export function seoFindings(sites: SiteInput[]): Finding[] {
  const out: Finding[] = [];
  for (const s of sites) {
    const sum = s.summary;
    if (!sum || !sum.checked) continue;
    const issues = [...sum.topIssues.map((i) => ({ code: i.code, count: i.count })), ...(sum.siteIssues ?? []).map((i) => ({ code: i.code, count: sum.checked }))];
    for (const { code, count } of issues) {
      const share = Math.min(1, count / sum.checked);
      const w = ((WEIGHT[code] ?? 5) / 12) * share;
      let impact: Impact = w >= 0.7 ? "high" : w >= 0.35 ? "medium" : "low";
      if (code === "no-money-link" || code === "http-error") impact = up(impact);
      const roamgem = AUTONOMY_SEO.has(s.businessId);
      const tech = TECH_CODES.has(code) && s.kind === "website";
      const yes = (s.jarneApproved ?? []).find((a) => (FIX_KIND[code] ?? []).includes(a.kind));
      // 22 Dec (Autonomy widened): visible fixes on every site and Store listing no longer wait for Jarne; the rule
      // line still names the most specific reason (RoamGem's own rule, an invisible fix, his earlier yes, or the widening).
      const autonomy: Autonomy = "zelf";
      out.push({
        key: `seo:${s.agentId}:${code}`, source: "seo", businessId: s.businessId,
        title: `${s.name}: ${ISSUE_NL[code] ?? code}`,
        problem: `${count} van ${sum.checked} gecontroleerde pagina's${sum.score != null ? `; SEO-score ${sum.score}/100` : ""}${s.auditAt ? ` (controle ${nlDate(s.auditAt)})` : ""}`,
        fix: `${SEO_FIX[code] ?? "Oplossen volgens de SEO-controle"}${s.queued ? `; ${s.queued} goedgekeurd(e) voorstel(len) hiervoor wachten al in de marketingwachtrij` : ""}`,
        autonomy, rule: roamgem ? RULES.roamgemSeo : tech ? RULES.selfFix : yes ? `${RULES.approved}: Jarne keurde${yes.at ? ` op ${nlDate(yes.at)}` : ""} een voorstel van deze soort (${yes.kind}) goed voor deze site` : RULES.visible,
        impact,
        impactWhy: code === "no-money-link" ? "elke pagina zonder link naar de betaalpagina is een bezoeker die niet kan kopen"
          : impact === "high" ? `raakt ${Math.round(share * 100)}% van de pagina's en weegt zwaar in Google: minder bezoekers = minder verkopen`
          : impact === "medium" ? `raakt ${Math.round(share * 100)}% van de pagina's; middelzwaar voor vindbaarheid` : "klein effect op vindbaarheid",
        effort: EFFORT_SEO[code] ?? 1,
        link: s.url,
        data: { agentId: s.agentId, code, count, checked: sum.checked, score: sum.score },
      });
    }
  }
  return out;
}

// ---------- proposals approved but not executed ----------

export interface ProposalInput {
  id: string; agentId: string; businessId: string; business: string; kind: string; page: string | null; proposed: string; status: string;
  autonomy: "after-check" | "jarne"; approvedAt: string | null; approvedBy: string | null; createdAt: string; doneAt: string | null;
}
const KIND_NL: Record<string, string> = { title: "titel", "meta-description": "meta description", h1: "h1", "internal-link": "interne link", "structured-data": "gestructureerde data",
  "new-page": "nieuwe pagina", content: "inhoud", technical: "techniek", "listing-title": "listingtitel", "listing-description": "listingbeschrijving", readme: "README" };

/** `bingKey` false: a proposal about Bing Webmaster cannot be done yet; setting that key is a step on Jarne's own list. */
export function proposalFindings(list: ProposalInput[], now: Date, o: { bingKey?: boolean } = {}): Finding[] {
  return list.filter((p) => p.status === "approved" && !p.doneAt && !(o.bingKey === false && /bing webmaster/i.test(p.proposed))).map((p) => {
    const since = p.approvedAt ?? p.createdAt;
    const age = days(since, now);
    const big = ["new-page", "content", "internal-link"].includes(p.kind);
    const f: Finding = {
      key: `proposal:${p.id}`, source: "proposal", businessId: p.businessId,
      title: `${p.business}: ${KIND_NL[p.kind] ?? p.kind} uitvoeren${p.page ? ` op ${p.page.replace(/^https?:\/\//, "")}` : ""}`,
      problem: `Goedgekeurd op ${nlDate(since)} (${p.approvedBy ?? "?"}), al ${age} dag(en) niet uitgevoerd`,
      fix: `Uitvoeren: "${cut(p.proposed, 240)}". Daarna POST /api/marketing/proposals/${encodeURIComponent(p.id)}/done met { note }`,
      autonomy: "zelf",
      rule: p.autonomy === "after-check" ? `${AUTONOMY_SEO.has(p.businessId) ? RULES.roamgemSeo : RULES.visible} (tweede agent controleert tekst, feiten en links)` : `${RULES.approved}: Jarne keurde dit voorstel goed`,
      impact: big || age >= 2 ? "high" : "medium",
      impactWhy: big ? "nieuwe inhoud of links brengen rechtstreeks bezoekers naar de betaalpagina" : age >= 2 ? `al ${age} dagen goedgekeurd: elke dag wachten is gemiste vindbaarheid` : "goedgekeurde verbetering, klaar om uit te voeren",
      effort: p.kind === "new-page" || p.kind === "content" ? 3 : p.kind === "structured-data" || p.kind === "internal-link" ? 2 : 1,
      link: p.page,
      data: { proposalId: p.id, agentId: p.agentId, kind: p.kind, ageDays: age },
    };
    return f;
  });
}

// ---------- paid tests waiting for Jarne ----------

export interface ExperimentInput { id: string; agentId: string; businessId: string | null; title: string; status: string; paid: boolean; budgetCents: number | null; approvedAt: Date | null }

export function experimentFindings(list: ExperimentInput[], now: Date): Finding[] {
  return list.filter((e) => e.status === "approved" && e.paid).map((e) => ({
    key: `experiment:${e.id}`, source: "experiment" as const, businessId: e.businessId,
    title: `Betaalde test wacht op Jarne: ${cut(e.title, 80)}`,
    problem: `Goedgekeurd${e.approvedAt ? ` op ${nlDate(e.approvedAt)} (${days(e.approvedAt, now)} dagen)` : ""}, nog niet gestart${e.budgetCents != null ? `; budget €${(e.budgetCents / 100).toFixed(2)}` : ""}`,
    fix: "Jarne zet hem zelf aan op het dashboard (Leren → test → Start) of wijst hem af; daarna meet de agent hem",
    autonomy: "jarne" as const, rule: RULES.spend,
    impact: "medium" as const, impactWhy: "een goedgekeurde test die niet loopt levert geen les en geen groei op",
    effort: 1 as const, link: null, data: { experimentId: e.id, agentId: e.agentId },
  }));
}

// ---------- experiments whose lever needs a work block (Jarne, 22 Dec: experiment without asking) ----------

export interface ManualLeverInput {
  id: string; agentId: string; agentName: string; businessId: string | null; title: string; lever: string | null; leverLabel: string | null; how: string | null;
  variants: string[]; metric: string; conditions: string[]; startedAt: Date | null;
}

/**
 * A running test the agent started itself whose lever the code cannot carry out (titles, hooks, page texts, schedules,
 * a free-form test): "handmatige hefboom nodig". A work block applies it and marks it applied; it closes by itself then
 * (or when the test ends). Never pretended to have run: until applied it is not measured.
 */
export function manualLeverFindings(list: ManualLeverInput[], now: Date): Finding[] {
  return list.map((e) => ({
    key: `lever:${e.id}`, source: "experiment" as const, businessId: e.businessId,
    title: `Handmatige hefboom nodig: ${cut(e.agentName, 40)}: ${cut(e.title, 70)}`,
    problem: `De agent startte deze test zelf${e.startedAt ? ` op ${nlDate(e.startedAt)} (${days(e.startedAt, now)} dagen)` : ""}, maar de ${e.leverLabel ?? "vrije test"} kan de code niet zelf uitvoeren; ` +
      `zonder uitvoering wordt hij niet gemeten en na 7 dagen gesloten. Variant: ${cut(e.variants.join(" | ") || "-", 200)}. Meet: ${e.metric}.`,
    fix: `${e.how ?? "Voer de test uit zoals beschreven."}${e.conditions.length ? ` Voorwaarden: ${e.conditions.join("; ")}.` : ""} Daarna POST /api/experiments/${e.id}/applied met { note }.`,
    autonomy: "zelf" as const, rule: "Experiment without asking (Jarne, 22 Dec): agents testen zelf; een werkblok voert uit wat de code niet kan",
    impact: e.businessId ? ("medium" as const) : ("low" as const), impactWhy: "een test die niet loopt levert geen les en geen groei op",
    effort: (e.lever === "page_text" || e.lever === "schedule" ? 2 : 1) as 1 | 2, link: null, data: { experimentId: e.id, agentId: e.agentId, lever: e.lever },
  }));
}

// ---------- a conclusion of the Overleg is work (30 Dec: 35 conversations, nothing of it was carried out) ----------

export function outcomeFindings(list: { id: string; topic: string; businessId: string | null; action: string; metricLabel: string; until: string; at: Date; chain: boolean }[], now: Date): Finding[] {
  return list.map((t) => ({
    key: `overleg:${t.id}`, source: "overleg" as const, businessId: t.businessId,
    title: `Uitvoeren uit het Overleg: ${cut(t.topic, 90)}`,
    problem: `De agents besloten dit op ${nlDate(t.at)} (${days(t.at, now)} dagen geleden), maar niemand voerde het uit. Besluit: ${cut(t.action, 420)}`,
    fix: "Kijk eerst of het klopt met de regels en de cijfers. Zo ja: voer het uit en zet dit punt op done met een notitie (dan start de meting); zo nee: zet het op dropped met de reden.",
    autonomy: "zelf" as const, rule: "Elke Overleg-vraag eindigt in een experiment met metric en einddatum (Jarne, 29 Dec); het telt pas als het uitgevoerd is",
    impact: t.chain ? ("high" as const) : t.businessId ? ("medium" as const) : ("low" as const), impactWhy: t.chain ? "gaat over de stap waar dit bedrijf vastloopt op weg naar de eerste euro" : `meet ${t.metricLabel}`,
    effort: 2 as const, link: null, data: { threadId: t.id, until: t.until },
  }));
}

// ---------- one topic list for YouTube and SEO (29 Dec) ----------

/** An open topic signal (lib/topicSignals.ts): a work block makes the page or the Short; it closes once that exists. */
export function topicFindings(list: { key: string; topic: string; want: "cost-page" | "short"; why: string; url?: string }[], max = 4): Finding[] {
  return list.slice(0, max).map((t) => ({
    key: `topic:${t.key}`, source: "topic" as const, businessId: "roadgem",
    title: t.want === "cost-page" ? `Kostenpagina maken voor ${cut(t.topic, 60)}` : `Short maken over ${cut(t.topic, 60)}`,
    problem: `${t.why}.`,
    fix: t.want === "cost-page" ? "Route in roadgem backend/src/seo/costRoutes.ts met nagerekende kilometers per land, tests groen, live nagekeken; daarna staat de link in de beschrijving van de video."
      : "De nachtelijke verhaalproductie neemt deze route als eerste; feiten van de kostenpagina en een echte trip.",
    autonomy: "zelf" as const, rule: RULES.roamgemSeo, impact: "medium" as const, impactWhy: "een onderwerp dat op het ene kanaal al werkt, brengt ook bezoek op het andere", effort: 2 as const, link: t.url ?? null,
  }));
}

// ---------- repeated task failures ----------

export interface FailureInput {
  incidents: Incident[];
  /** Clean runs (done on the first try) per agent:type. */
  clean: { key: string; at: Date }[];
  /** agentId -> business, name, whether it only learns, and whether its business is active. */
  agents: Record<string, { businessId: string | null; name: string; learningOnly?: boolean; active: boolean }>;
}

/** Errors that pass by themselves (a re-run is the fix); everything else needs a code change. */
export const TRANSIENT = /(time-?out|timed out|ETIMEDOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|socket hang up|fetch failed|\b429\b|rate.?limit|te veel aanvragen|\b50[234]\b|overloaded|temporar)/i;

/** Same agent:type failed 2+ times in 7 days (deploy noise left out); fixed once two clean runs followed the last failure. */
export function failureFindings(i: FailureInput, now: Date): Finding[] {
  const out: Finding[] = [];
  for (const p of failurePatterns(i.incidents, now, 7)) {
    const [agentId, type] = p.key.split(":");
    const a = i.agents[agentId];
    if (a && !a.active) continue;
    const latest = Date.parse(p.latest);
    if (i.clean.filter((c) => c.key === p.key && c.at.getTime() > latest).length >= 2) continue;
    const xs = i.incidents.filter((x) => x.key === p.key && x.at.getTime() >= now.getTime() - 7 * DAY).sort((x, y) => y.at.getTime() - x.at.getTime());
    const open = xs.filter((x) => !x.fixedAt).length;
    const err = xs.map((x) => x.error).find(Boolean) ?? null;
    const paper = /^(learner|swing|copytrade|invest)$/.test(agentId) || Boolean(a?.learningOnly);
    const impact: Impact = paper ? "low" : a?.businessId ? "high" : "medium";
    out.push({
      key: `failure:${p.key}`, source: "failure", businessId: a?.businessId ?? null,
      title: `${a?.name ?? agentId}: ${type} faalt herhaaldelijk`,
      problem: `${p.count}× mislukt in 7 dagen, ${open} nog open${err ? `; fout: ${cut(err, 140)}` : ""}`,
      fix: `Oorzaak vinden en in de code oplossen (niet blind opnieuw proberen): ${cut(p.rule, 200)}`,
      autonomy: "zelf", rule: RULES.selfFix,
      impact,
      impactWhy: paper ? "papierhandel of leren: kost geen omzet, wel kosten en ruis" : a?.businessId ? `werk van een bedrijf dat geld moet opbrengen (${a.businessId}) ligt stil` : "Brain-brede taak: raakt alle bedrijven",
      effort: 2, link: null,
      data: { agentId, type, count: p.count, open, transient: err ? TRANSIENT.test(err) : false, lastError: err ? cut(err, 200) : null },
    });
  }
  return out;
}

// ---------- checks and the live check ----------

export interface CheckInput { id: string; name: string; status: string; detail: string }
const NEEDS_JARNE = /\b(sleutel|token|api[- ]?key|koppel\w*|opnieuw verbinden|inlog\w*|login|wachtwoord|account|verlopen|expired|oauth|toestemming)\b/i;

export function checkFindings(checks: CheckInput[]): Finding[] {
  // Waiting decisions are Jarne's own approvals, already on Telegram and in the digest (19 Dec): no work item.
  const OWN_LIST = new Set(["approvals"]);
  return checks.filter((c) => (c.status === "warn" || c.status === "error") && !OWN_LIST.has(c.id)).map((c) => {
    const jarne = NEEDS_JARNE.test(c.detail);
    const f: Finding = {
      key: `check:${c.id}`, source: "check", businessId: null,
      title: `Controle ${c.name}: ${c.status === "error" ? "fout" : "waarschuwing"}`,
      problem: cut(c.detail, 220),
      fix: jarne ? "Jarne moet inloggen of een sleutel/koppeling vernieuwen; stuur hem één lijst met directe links" : "Oorzaak in de code of de configuratie oplossen tot de controle weer groen is",
      autonomy: jarne ? "jarne" : "zelf", rule: jarne ? RULES.account : RULES.selfFix,
      impact: c.status === "error" ? "high" : "medium",
      impactWhy: c.status === "error" ? "een kapotte koppeling stopt het werk dat erop rust" : "een waarschuwing wordt anders een storing",
      effort: 1, link: null, data: { checkId: c.id, status: c.status },
    };
    return f;
  });
}

export function liveFindings(live: { at: string; mismatches: string[] } | null, now: Date): Finding[] {
  if (!live) return [];
  const out: Finding[] = live.mismatches.map((m) => ({
    key: `live:${slug(m)}`, source: "live" as const, businessId: null,
    title: `Dashboard klopt niet: ${cut(m, 80)}`,
    problem: `Dagelijkse brein-controle van ${nlDate(live.at)}: ${cut(m, 200)}`,
    fix: "De afgeleide status of de onderliggende taak herstellen, zodat het dashboard de werkelijkheid toont (Brain always current)",
    autonomy: "zelf" as const, rule: RULES.selfFix, impact: "low" as const, impactWhy: "verkeerde cijfers leiden tot verkeerde keuzes, maar kosten niet rechtstreeks omzet",
    effort: 1 as const, link: null, data: { line: m },
  }));
  if (days(live.at, now) >= 2) out.push({
    key: "live:stale", source: "live", businessId: null, title: "De dagelijkse brein-controle liep niet",
    problem: `Laatste controle ${nlDate(live.at)} (${days(live.at, now)} dagen geleden)`, fix: "ceo:live_check opnieuw laten lopen; nagaan waarom hij niet draaide",
    autonomy: "zelf", rule: RULES.selfFix, impact: "low", impactWhy: "zonder controle merkt niemand verouderde cijfers", effort: 1, link: null,
    data: { rerun: { agentId: "ceo", type: "live_check" } },
  });
  return out;
}

// ---------- KPIs worse week over week ----------

export interface KpiInput { agentId: string; agentName: string; businessId: string | null; key: string; label: string; better: "up" | "down"; last7: number | null; prev7: number | null; changePct: number | null; good: boolean | null }
/** KPIs where a drop means less money or fewer buyers. */
const MONEY_KPI = /(user|visit|click|order|sale|revenue|omzet|signup|subscri|repl|lead|conver|plus|paid|view|watch|follow|install|bezoek|kijk|antwoord|bestel)/i;
export const KPI_DROP_PCT = 15;

export function kpiFindings(list: KpiInput[]): Finding[] {
  return list.filter((k) => k.good === false && k.changePct != null && Math.abs(k.changePct) >= KPI_DROP_PCT && k.prev7 != null && k.last7 != null).map((k) => {
    const money = MONEY_KPI.test(k.key) || MONEY_KPI.test(k.label);
    const r = (x: number) => Math.round(x * 10) / 10;
    const f: Finding = {
      key: `kpi:${k.agentId}:${k.key}`, source: "kpi", businessId: k.businessId,
      title: `${k.agentName}: ${k.label} ${k.better === "up" ? "daalt" : "stijgt"}`,
      problem: `Gemiddeld ${r(k.last7!)} de laatste 7 dagen tegen ${r(k.prev7!)} de 7 dagen ervoor (${k.changePct! > 0 ? "+" : ""}${k.changePct}%)`,
      fix: "Oorzaak zoeken in de eigen cijfers (wat veranderde die week?) en de grootste hefboom aanpakken; de agent stelt een test voor",
      autonomy: "zelf", rule: RULES.selfFix,
      impact: money ? (Math.abs(k.changePct!) >= 30 ? "high" : "medium") : "low",
      impactWhy: money ? "minder bezoekers, kijkers of antwoorden betekent minder kans op verkoop" : "interne maat; effect op omzet onrechtstreeks",
      effort: 2, link: null, data: { agentId: k.agentId, kpi: k.key, changePct: k.changePct },
    };
    return f;
  });
}

// ---------- idea lab and Crash Explainer ----------

export function ideaLabFindings(daysIn: { day: string; candidates: number; passed: number }[]): Finding[] {
  const zero = daysIn.filter((d) => d.candidates > 0 && d.passed === 0).sort((a, b) => a.day.localeCompare(b.day));
  // Only a current problem while the latest lab day is empty too (19 Dec): older empty days after a fix are history.
  const latest = daysIn.filter((d) => d.candidates > 0).sort((a, b) => b.day.localeCompare(a.day))[0];
  if (!zero.length || !latest || latest.passed > 0) return [];
  const total = zero.reduce((s, d) => s + d.candidates, 0);
  return [{
    key: "idealab:zero-pass", source: "idealab", businessId: null,
    title: "Ideeënlab: dagen zonder één idee dat de poorten haalt",
    problem: `${zero.length} van de laatste ${daysIn.length} labdag(en) 0 ideeën door de poorten (${total} kandidaten weggegooid; ${zero.map((d) => d.day.slice(5)).join(", ")})`,
    fix: "Kijken welke poort alles tegenhoudt (gates per kandidaat) en de generator bijsturen met die les, niet de poort losser maken",
    autonomy: "zelf", rule: RULES.selfFix, impact: "medium", impactWhy: "zonder nieuwe ideeën geen nieuwe bedrijven en dus geen nieuwe omzet",
    effort: 2, link: null, data: { days: zero.map((d) => d.day), candidates: total },
  }];
}

/** The idea critic's weekly calibration (18 Dec): Jarne's approved ideas must pass it, his rejected ones fail. */
export interface CalibrationInput { at: string; ok: boolean; misses: string[]; positives: { passed: number; of: number }; negatives: { failed: number; of: number } }

export function calibrationFindings(c: CalibrationInput | null): Finding[] {
  if (!c || c.ok) return [];
  return [{
    key: "idealab:calibration", source: "idealab", businessId: null,
    title: "Ideeënlab: de criticus oordeelt niet zoals Jarne",
    problem: `IJking van ${nlDate(c.at)}: ${c.positives.passed}/${c.positives.of} goedgekeurde ideeën door, ${c.negatives.failed}/${c.negatives.of} afgewezen tegengehouden. ${cut(c.misses.join("; "), 400)}`,
    fix: "De rubriek of de ankers van de criticus bijsturen (src/lib/ideaLab.ts CRITIC_RUBRIC, src/lib/ideaCalibration.ts) tot de ijkset klopt; nooit een harde regel losser maken; daarna scout:idea_calibrate opnieuw",
    autonomy: "zelf", rule: RULES.selfFix, impact: "high", impactWhy: "een verkeerd afgestelde criticus gooit elk goed idee weg: geen nieuwe bedrijven, geen nieuwe omzet",
    effort: 2, link: null, data: { misses: c.misses },
  }];
}

export interface CrashInput {
  gateOk: boolean; reasons: string[]; paused: { address: string; reason: string | null }[]; globalPause: string | null;
  sent14: number; replies: number; orders14: number;
}
const BAN_RISK = /\b(bounce\w*|complaint\w*|klacht\w*|spam|blacklist|blocklist)\b/i;

export function crashFindings(c: CrashInput | null): Finding[] {
  if (!c) return [];
  const out: Finding[] = [];
  const stopped = [c.globalPause && `alles gepauzeerd: ${c.globalPause}`, ...c.paused.map((m) => `${m.address} gepauzeerd${m.reason ? `: ${m.reason}` : ""}`), ...(!c.gateOk ? c.reasons : [])].filter(Boolean) as string[];
  if (stopped.length) {
    const risk = stopped.some((s) => BAN_RISK.test(s) || NEEDS_JARNE.test(s) || /\bjarne\b/i.test(s));
    out.push({
      key: "crash:sending-paused", source: "crash", businessId: "crash-explainer",
      title: "Crash Explainer: mails gaan niet de deur uit",
      problem: cut(stopped.join("; "), 260),
      // 22 Dec: ban risk is the agents' own call now; the bounce pauses stay as the safety net.
      fix: risk ? "Oorzaak oplossen (lijst opschonen, adressen controleren), dan de mailbox zelf weer aanzetten" : "De poort weer openzetten door de oorzaak op te lossen (concepten, leads, instellingen)",
      autonomy: "zelf", rule: risk ? RULES.account : RULES.selfFix,
      impact: "high", impactWhy: "de mails zijn de enige weg naar de eerste klanten van Crash Explainer", effort: 2, link: null,
    });
  }
  if (c.sent14 >= 15 && c.replies === 0 && c.orders14 === 0) out.push({
    key: "crash:no-replies", source: "crash", businessId: "crash-explainer",
    title: "Crash Explainer: mails zonder één antwoord",
    problem: `${c.sent14} mails verstuurd in 14 dagen, 0 antwoorden, 0 bestellingen`,
    fix: "Onderwerp, eerste zin en doelgroep scherper maken (A/B binnen de bestaande controle), en het aanbod met een gratis voorbeeld vooraan zetten",
    autonomy: "zelf", rule: `${RULES.selfFix} (zwakke conversie); concepten blijven door de bestaande automatische controle gaan`,
    impact: "high", impactWhy: "zonder antwoorden geen bestellingen: dit is de omzet van Crash Explainer", effort: 2, link: null,
    data: { sent14: c.sent14 },
  });
  return out;
}

// ---------- 22 Dec (audit): problems the list missed ----------

const hoursSince = (at: string | null, now: Date) => (at ? (now.getTime() - Date.parse(at)) / 3600_000 : Infinity);
/** A reason without its numbers and quotes, so "20% korting" and "25% korting" are the same problem. */
const reasonKey = (r: string) => r.toLowerCase().replace(/["'“”‘’]/g, "").replace(/[-+]?\d+([.,]\d+)?/g, "#").replace(/\s+/g, " ").trim().slice(0, 80);

export interface QuietChannelInput { business: string; label: string; platform: string; auto: boolean; paused: boolean; lastPostAt: string | null }
/** A channel that may post on its own (toggle on, not paused) but posted nothing for more than 2 days. */
export function quietChannelFindings(list: QuietChannelInput[], now: Date): Finding[] {
  return list.filter((c) => c.auto && !c.paused && hoursSince(c.lastPostAt, now) > 48).map((c) => {
    const days = Number.isFinite(hoursSince(c.lastPostAt, now)) ? Math.floor(hoursSince(c.lastPostAt, now) / 24) : null;
    return {
      key: `post:quiet:${c.business}:${c.platform}`, source: "posting" as const, businessId: null,
      title: `${c.label} op ${c.platform}: zelf plaatsen staat aan, maar er gaat niets online`,
      problem: days == null ? "nog nooit iets geplaatst terwijl de schakelaar aan staat" : `${days} dagen niets geplaatst terwijl de schakelaar aan staat`,
      fix: "Uitzoeken waar het vastloopt (autopost-log, controle, wachtrij, koppeling) en dat oplossen; de controle zelf blijft",
      autonomy: "zelf" as const, rule: RULES.selfFix, impact: "high" as const, impactWhy: "een kanaal dat niet post groeit niet en verdient niets", effort: 2 as const, link: "#videos",
      data: { business: c.business, platform: c.platform, lastPostAt: c.lastPostAt },
    };
  });
}

export interface CheckEventInput { title: string; reasons: string[]; at: string; outcome: string }
/** The same video-check failure reason three or more times in 7 days: the cause is upstream (a prompt, a source, a setting). */
export function checkFailureFindings(events: CheckEventInput[], now: Date): Finding[] {
  const by = new Map<string, { reason: string; titles: string[]; at: string[] }>();
  for (const e of events) {
    if (e.outcome !== "jarne" || hoursSince(e.at, now) > 7 * 24) continue;
    for (const r of e.reasons) {
      const k = reasonKey(r);
      const g = by.get(k) ?? { reason: r, titles: [], at: [] };
      g.titles.push(e.title);
      g.at.push(e.at);
      by.set(k, g);
    }
  }
  return [...by.entries()].filter(([, g]) => g.titles.length >= 3).map(([k, g]) => ({
    key: `check:repeat:${slug(k)}`, source: "check" as const, businessId: null,
    title: `Videocontrole: dezelfde fout ${g.titles.length}x in 7 dagen`,
    problem: cut(`${g.reason} (${[...new Set(g.titles)].slice(0, 4).join("; ")})`, 300),
    fix: "De oorzaak bij de bron oplossen (prompt, bronnen voor de controle, geluidsniveau of instelling van de maker), niet elke video apart",
    autonomy: "zelf" as const, rule: RULES.selfFix, impact: "medium" as const, impactWhy: "elke afgekeurde video is een gemiste upload", effort: 2 as const, link: "#videos",
    data: { count: g.titles.length }, events: { at: g.at, min: 3 },
  }));
}

/** Warnings an upload result carries in brackets ("thumbnail lukte niet: …", "vertalen lukte niet; …"). */
const UPLOAD_WARNING = /\(?(thumbnail lukte niet|vertalen lukte niet|ondertitels? lukte(?:n)? niet|[a-z ]{3,30} lukte niet)[:;]?\s*([^;)]*\)?[^;)]*)/gi;
/** The same warning in two or more upload results within 7 days. A thumbnail refused with HTTP 403 needs a verified channel: Jarne's phone. */
/**
 * A video we marked as online that YouTube does not have (29 Dec: What If's 19:36 compilation was refused after the upload,
 * and the Brain kept saying it was live). Three hours for processing; only channels whose list we could read.
 */
export function vanishedUploadFindings(lib: { title: string; business: string; postedUrl?: string; postedAt?: string }[], channels: { business: string; ids: string[] }[], now: Date): Finding[] {
  const by = new Map(channels.filter((c) => c.ids.length).map((c) => [c.business, new Set(c.ids)]));
  return lib.flatMap((v) => {
    const id = /youtube\.com\/watch\?v=([\w-]{11})|youtu\.be\/([\w-]{11})/.exec(v.postedUrl ?? "")?.slice(1).find(Boolean);
    const h = v.postedAt ? hoursSince(v.postedAt, now) : 0;
    const ids = by.get(v.business);
    if (!id || !ids || ids.has(id) || h < 3 || h > 14 * 24) return [];
    return [{
      key: `upload:vanished:${id}`, source: "posting" as const, businessId: null, title: `Staat niet op YouTube: ${cut(v.title, 80)}`,
      problem: "De upload leek gelukt, maar de video staat niet op het kanaal.",
      fix: "Oorzaak zoeken (langer dan 15 minuten op een niet-geverifieerd kanaal, claim of verwijderd), herstellen en opnieuw plaatsen", autonomy: "zelf" as const, rule: RULES.selfFix,
      impact: "high" as const, impactWhy: "een video die niemand kan zien levert niets op, terwijl wij denken dat hij loopt", effort: 1 as const, link: "#videos",
    }];
  });
}

export function uploadWarningFindings(logs: { message: string; at: string }[], now: Date, phoneFree: boolean = PHONE_FREE): Finding[] {
  const by = new Map<string, { what: string; detail: string; n: number }>();
  for (const l of logs) {
    if (hoursSince(l.at, now) > 7 * 24) continue;
    for (const m of l.message.matchAll(UPLOAD_WARNING)) {
      const what = m[1].toLowerCase().trim();
      const detail = (m[2] ?? "").trim();
      const k = `${what}|${/HTTP (\d+)/.exec(detail)?.[1] ?? ""}`;
      const g = by.get(k) ?? { what, detail, n: 0 };
      g.n++;
      by.set(k, g);
    }
  }
  return [...by.entries()].filter(([, g]) => g.n >= 2 && (phoneFree || !(/thumbnail/.test(g.what) && /HTTP 403/.test(g.detail)))).map(([k, g]) => {
    const thumb403 = /thumbnail/.test(g.what) && /HTTP 403/.test(g.detail);
    return {
      key: `upload:warning:${slug(k)}`, source: "posting" as const, businessId: null,
      title: `Uploads: "${g.what}" ${g.n}x in 7 dagen`,
      problem: cut(`${g.what}${g.detail ? `: ${g.detail}` : ""}`, 260),
      fix: thumb403
        ? "Het YouTube-kanaal laten verifiëren (youtube.com/verify, met Jarnes telefoon), dan mogen eigen thumbnails; tot dan de thumbnail met de hand in Studio"
        : "De oorzaak in de uploadstap oplossen en de getroffen video's achteraf bijwerken",
      autonomy: thumb403 ? "jarne" as const : "zelf" as const, rule: thumb403 ? RULES.account : RULES.selfFix,
      impact: "medium" as const, impactWhy: thumb403 ? "zonder eigen thumbnail minder klikken op lange video's" : "een stap die stil mislukt maakt elke upload zwakker", effort: 1 as const, link: "#videos",
      data: { count: g.n },
    };
  });
}

const CUT_OFF = /cut off|max_tokens|unterminated string|unexpected end of json|afgekapt/i;
/** A job failing because Claude's JSON answer was cut off: it needs more room (maxTokens), not a retry. */
export function cutOffJsonFindings(failures: { agentId: string; type: string; error: string | null; at: string }[], now: Date): Finding[] {
  const by = new Map<string, { agentId: string; type: string; n: number; error: string }>();
  for (const f of failures) {
    if (!f.error || !CUT_OFF.test(f.error) || hoursSince(f.at, now) > 7 * 24) continue;
    const k = `${f.agentId}:${f.type}`;
    const g = by.get(k) ?? { agentId: f.agentId, type: f.type, n: 0, error: f.error };
    g.n++;
    by.set(k, g);
  }
  return [...by.entries()].map(([k, g]) => ({
    key: `failure:cutoff:${k}`, source: "failure" as const, businessId: null,
    title: `${g.type} (${g.agentId}): antwoord van Claude afgekapt`,
    problem: cut(`${g.n}x in 7 dagen: ${g.error}`, 260),
    fix: "maxTokens van die askJson-oproep verhogen (het denken telt mee) of het antwoord kleiner maken; opnieuw proberen helpt niet",
    autonomy: "zelf" as const, rule: RULES.selfFix, impact: "medium" as const, impactWhy: "het leerwerk van die agent valt elke keer weg en kost toch geld", effort: 1 as const, link: null,
    data: { count: g.n },
  }));
}

/** Rows of a paused agent or of an agent whose business is stopped or parked are left out (Jarne parked copy-trade,
 *  22 Dec: its idle trader and its "uitleg lukte niet" warnings are no work). An agent the map does not know stays. */
export function fromLiveAgents<T extends { agentId: string }>(rows: T[], agents: Record<string, { businessId: string | null; enabled: boolean }>, isActive: (businessId: string | null) => boolean): T[] {
  return rows.filter((r) => {
    const a = agents[r.agentId];
    return !a || (a.enabled && isActive(a.businessId));
  });
}

/** The paper trader opened nothing for more than 24 hours (Trader mistakes, 21 Dec: "standing still is a failure too"). Digest only. */
export function traderIdleFindings(t: { lastEntryAt: string | null; openPositions: number }, now: Date): Finding[] {
  const h = hoursSince(t.lastEntryAt, now);
  if (h <= 24) return [];
  return [{
    // 22 Dec: the paper trader is copy-trade's (learner); parked since 22 Dec, so the scan drops this finding.
    key: "trader:idle", source: "trader", businessId: "copy-trade",
    title: "Papieren trader: geen nieuwe instap",
    problem: Number.isFinite(h) ? `${Math.floor(h)} uur geen nieuwe papieren positie (${t.openPositions} open)` : "nog nooit een papieren positie geopend",
    fix: "Nagaan welke filter elke kans tegenhoudt (veiligheid, scamcheck, budget, dode posities) en dat bijstellen; nooit dezelfde munt twee keer",
    autonomy: "zelf", rule: "Trader mistakes (Jarne, 21 Dec): stilstaan is ook een fout; papier alleen, nooit echt geld",
    impact: "low", impactWhy: "zonder trades leert de trader niets en verdient hij nooit een budget", effort: 2, link: null,
    data: { lastEntryAt: t.lastEntryAt },
  }];
}

/** Crash Explainer's pipeline: approved mails plus new leads for fewer than 2 days of sending, and drafts held after their one rewrite. */
export function crashPipelineFindings(c: { dailyBudget: number; approvedWaiting: number; newLeads: number; heldDrafts: number }): Finding[] {
  const out: Finding[] = [];
  const stock = c.approvedWaiting + c.newLeads;
  if (c.dailyBudget > 0 && stock < 2 * c.dailyBudget) out.push({
    key: "crash:leads-low", source: "crash", businessId: "crash-explainer",
    title: "Crash Explainer: te weinig leads voor 2 dagen verzenden",
    problem: `${stock} klaar (${c.approvedWaiting} goedgekeurd, ${c.newLeads} nieuwe leads) bij ${c.dailyBudget} mails per dag`,
    fix: "Meer leads zoeken (OpenStreetMap-staten, websitelijsten) binnen de adrescontrole; de nachtelijke doelen ophogen",
    autonomy: "zelf", rule: `${RULES.selfFix}; Crash Explainer sending (21 Dec): elke adrescontrole blijft`,
    impact: "high", impactWhy: "zonder leads blijft de opwarming van de mailbox onbenut: minder mails, minder kans op klanten", effort: 2, link: null,
    data: { stock, dailyBudget: c.dailyBudget },
  });
  if (c.heldDrafts > 0) out.push({
    key: "crash:held-drafts", source: "crash", businessId: "crash-explainer",
    title: `Crash Explainer: ${c.heldDrafts} concept(en) vastgehouden na herschrijven`,
    problem: `${c.heldDrafts} concept(en) haalden een controle niet, ook niet na één keer herschrijven`,
    fix: "In het werkblok lezen, de tekst of de prompt verbeteren tot elke controle slaagt (nooit een controle versoepelen); niet naar Jarne",
    autonomy: "zelf", rule: "Autonomy widened (Jarne, 22 Dec): mailen naar een nieuwe doelgroep zonder hem; Claude leest elk concept",
    impact: "medium", impactWhy: "vastgehouden concepten zijn leads die niet gemaild worden", effort: 1, link: null,
    data: { held: c.heldDrafts },
  });
  return out;
}

/** PlotFlight's mails (Jarne, 29 Dec: always the most a day that is allowed): drafts Claude still has to read, and too few read ones. */
export function plotflightMailFindings(p: { enabled: boolean; cap: number; approved: number; drafts: number }): Finding[] {
  const out: Finding[] = [];
  const common = { source: "plotflight" as const, businessId: "plotflight", autonomy: "zelf" as const, effort: 1 as const, link: null };
  if (p.drafts > 0) out.push({
    ...common, key: "plotflight:read-drafts",
    title: p.drafts === 1 ? "1 PlotFlight-mail wacht op nalezen" : `${p.drafts} PlotFlight-mails wachten op nalezen`,
    problem: `${p.drafts} concept(en) van de nachtelijke zoeker zijn nog niet gelezen; er vertrekt niets zonder dat`,
    fix: "In het werkblok elk concept naast de kavelpagina lezen, dan goedkeuren (mails/:id/approve met read: true), verbeteren of schrappen",
    rule: "Autonomy widened (Jarne, 22 Dec): mailen zonder hem, Claude leest elk concept",
    impact: "high", impactWhy: "ongelezen concepten zijn mails die vandaag niet vertrekken", data: { drafts: p.drafts },
  });
  if (p.enabled && p.approved < p.cap) out.push({
    ...common, key: "plotflight:drafts-low",
    title: "PlotFlight: te weinig nagelezen mails voor de volgende verzenddag",
    problem: `${p.approved} klaar om te vertrekken, ${p.cap} mogen er op de volgende verzenddag weg (${p.drafts} nog te lezen)`,
    fix: "Eerst de concepten nalezen; zijn er te weinig, de zoeker nog eens starten (POST /api/plotflight/outreach/find { max }) en kijken waarom kantoren afvallen; nooit een controle versoepelen",
    rule: "Jarne, 29 Dec: altijd het maximaal aantal mails per dag dat mag, gratis",
    impact: "high", impactWhy: "ongebruikte ruimte in de opwarming komt niet terug", data: { approved: p.approved, cap: p.cap },
  });
  return out;
}

// ---------- reconcile, rank, metrics ----------

export interface Reconciled { upserts: { key: string; finding: Finding; status: ItemStatus; reopened: boolean; isNew: boolean }[]; closed: string[] }

/**
 * New findings become open items; findings that are still there refresh their item (a done item that comes back is
 * reopened, but one fixed by hand only on new evidence, `rests`; a dropped one stays dropped); open or doing items whose finding is gone are closed as done ("auto").
 */
export function reconcile(existing: (Pick<Item, "key" | "status"> & Partial<Pick<Item, "doneAt" | "closedBy">>)[], findings: Finding[], now = new Date()): Reconciled {
  const byKey = new Map(existing.map((e) => [e.key, e]));
  const seen = new Set<string>();
  const upserts: Reconciled["upserts"] = [];
  for (const f of findings) {
    if (seen.has(f.key)) continue;
    seen.add(f.key);
    const e = byKey.get(f.key);
    if (!e) upserts.push({ key: f.key, finding: f, status: "open", reopened: false, isNew: true });
    else if (e.status === "done" && !rests(e, f, now)) upserts.push({ key: f.key, finding: f, status: "open", reopened: true, isNew: false });
    else upserts.push({ key: f.key, finding: f, status: e.status, reopened: false, isNew: false });
  }
  const closed = existing.filter((e) => (e.status === "open" || e.status === "doing") && !seen.has(e.key)).map((e) => e.key);
  return { upserts, closed };
}

/** 28 Dec: the evidence stays in the 7-day window after a fix, so what a work block closed came back every scan. */
function rests(e: Partial<Pick<Item, "doneAt" | "closedBy">>, f: Finding, now: Date): boolean {
  if (!e.doneAt || !e.closedBy || e.closedBy === "auto") return false;
  const done = e.doneAt.getTime();
  if (f.events) return f.events.at.filter((t) => Date.parse(t) > done).length < f.events.min;
  return f.source === "kpi" && now.getTime() - done < 7 * 86_400_000;
}

/** Expected revenue impact first, then the smaller effort, then the oldest. */
export function rankItems<T extends Pick<Item, "impact" | "effort" | "firstSeen" | "key">>(items: T[]): T[] {
  return [...items].sort((a, b) => IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact] || a.effort - b.effort || a.firstSeen.getTime() - b.firstSeen.getTime() || a.key.localeCompare(b.key));
}

export const IMPROVER_KPIS = [
  { key: "items_found_7d", label: "Nieuwe werkpunten gevonden (7 dagen)", better: "up" as const },
  { key: "fixed_48h_7d", label: "Binnen 48 uur opgelost (7 dagen)", better: "up" as const },
  { key: "open_over_7d", label: "Langer dan 7 dagen open", better: "down" as const },
  { key: "open_items", label: "Open werkpunten", better: "down" as const },
  { key: "open_zelf", label: "Open en zelf op te lossen", better: "down" as const },
  { key: "auto_started_7d", label: "Vanzelf gestart (7 dagen)", better: "up" as const },
];

export function improverMetrics(items: (Pick<Item, "status" | "firstSeen" | "doneAt" | "autonomy"> & { autoStartedAt?: Date | null })[], now: Date): Record<string, number> {
  const week = now.getTime() - 7 * DAY;
  const open = items.filter((i) => i.status === "open" || i.status === "doing");
  return {
    items_found_7d: items.filter((i) => i.firstSeen.getTime() >= week).length,
    fixed_48h_7d: items.filter((i) => i.status === "done" && i.doneAt && i.doneAt.getTime() >= week && i.doneAt.getTime() - i.firstSeen.getTime() <= 2 * DAY).length,
    open_over_7d: open.filter((i) => i.firstSeen.getTime() < week).length,
    open_items: open.length,
    open_zelf: open.filter((i) => i.autonomy === "zelf").length,
    auto_started_7d: items.filter((i) => i.autoStartedAt && i.autoStartedAt.getTime() >= week).length,
  };
}

/** One line for the evening digest. */
export function digestLine(o: { solved: number; created: number; started: number; open: number; openZelf: number; top?: string | null }): string {
  return `Brain verbeterde zichzelf: ${o.solved} opgelost, ${o.created} nieuw${o.started ? `, ${o.started} vanzelf gestart` : ""}; ${o.open} open (${o.openZelf} zelf te doen)${o.top ? `. Bovenaan: ${cut(o.top, 70)}` : ""}`;
}

// ---------- auto-start ----------

/**
 * What happens with an open item right away (Jarne, 17 Dec: "fouten zelf beginnen oplossen, automatisch"):
 *   rerun     a failed job whose error passes by itself (timeout, rate limit, 5xx), or the live check: the owning agent's
 *             existing job is enqueued once; never a job that posts, uploads, sends, orders or spends per try
 *   jarne     an item a rule reserves for Jarne: one approval, with what he said before
 *   workblock a code or text change: Claude's work blocks take it from GET /api/self-improve, no question to Jarne
 *   none      already started, already asked, or nothing to do
 */
export type AutoPlan = { kind: "rerun"; agentId: string; type: string } | { kind: "jarne" } | { kind: "workblock"; why: string } | { kind: "none"; why: string };

/** Jobs that are never started by the improver: they post, upload, send, order or cost money on every try. */
export const NEVER_RERUN = /(post|upload|publish|send|autopost|order|checkout|buy|trade|clip_make|imagine|render)/i;

export function planAutoStart(
  item: Pick<Item, "autonomy" | "source" | "status" | "data">,
  o: { askedJarne: boolean; autoStarted: boolean; blocked: (agentId: string, type: string) => string | null; maxAttempts: (agentId: string, type: string) => number | undefined; running: (agentId: string, type: string) => boolean },
): AutoPlan {
  if (item.status !== "open") return { kind: "none", why: `status ${item.status}` };
  if (item.autonomy === "jarne") return o.askedJarne ? { kind: "none", why: "Jarne heeft het al gekregen" } : { kind: "jarne" };
  const d = (item.data ?? {}) as Record<string, unknown>;
  const rerun = d.rerun as { agentId?: string; type?: string } | undefined;
  const target = item.source === "failure" && d.transient ? { agentId: String(d.agentId), type: String(d.type) } : rerun?.agentId && rerun.type ? { agentId: rerun.agentId, type: rerun.type } : null;
  if (!target) return { kind: "workblock", why: item.source === "failure" ? "de fout gaat niet vanzelf over: code aanpassen" : "vraagt een aanpassing in code of tekst" };
  if (o.autoStarted) return { kind: "none", why: "al eens vanzelf gestart; volgt nu het werkblok" };
  const blocked = o.blocked(target.agentId, target.type);
  if (blocked) return { kind: "none", why: blocked };
  if (NEVER_RERUN.test(target.type)) return { kind: "workblock", why: "post, verstuurt of kost geld per poging: nooit vanzelf" };
  if (o.maxAttempts(target.agentId, target.type) === 1) return { kind: "workblock", why: "kost geld per poging (maxAttempts 1): nooit vanzelf" };
  if (o.running(target.agentId, target.type)) return { kind: "none", why: "draait al of staat al klaar" };
  return { kind: "rerun", ...target };
}

// ---------- "Wat zei Jarne al?" ----------

export interface JarneDoc {
  source: "claude.md" | "werklijst" | "approval" | "idea" | "lesson" | "calendar" | "overleg" | "test" | "gedachte";
  date: string | null; quote: string; ref?: string | null;
  /** 29 Dec: the note a rule stands in ("CLAUDE.md" = for every task) and whether a newer rule replaces it in so many words. */
  note?: string; replaced?: boolean;
}
export interface Precedent extends JarneDoc { score: number }

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, maa: 3, mrt: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12 };

/** "15 Dec" / "9 dec" -> YYYY-MM-DD in the year of `now` (the year before when that month is still ahead). */
export function parseDay(text: string, now: Date): string | null {
  const m = /\b(\d{1,2})\s+(jan|feb|mar|maa|mrt|apr|may|mei|jun|jul|aug|sep|oct|okt|nov|dec)[a-z]*\b/i.exec(text);
  if (!m) return null;
  const month = MONTHS[m[2].toLowerCase()];
  if (!month || Number(m[1]) < 1 || Number(m[1]) > 31) return null;
  const year = month > now.getUTCMonth() + 1 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  return `${year}-${String(month).padStart(2, "0")}-${String(Number(m[1])).padStart(2, "0")}`;
}

/** Longest passage of a CLAUDE.md rule (without its prefix): short enough that BM25 favours the matching part and the quote is never cut. */
const PASSAGE_MAX = 260;

/** Greedy: join pieces (split after `sep`) up to `max` characters; a piece still too long goes one level finer. */
function pack(text: string, max: number, seps: RegExp[]): string[] {
  if (text.length <= max) return [text];
  const [sep, ...rest] = seps;
  const parts = sep ? text.split(sep).map((x) => x.trim()).filter(Boolean) : text.split(/\s+/);
  if (parts.length < 2 && sep) return pack(text, max, rest);
  const out: string[] = [];
  let cur = "";
  for (const part of parts) {
    if (part.length > max && sep) { if (cur) out.push(cur); cur = ""; out.push(...pack(part, max, rest)); continue; }
    if (cur && cur.length + 1 + part.length > max) { out.push(cur); cur = part; } else cur = cur ? `${cur} ${part}` : part;
  }
  if (cur) out.push(cur);
  return out;
}

/** A rule's text as sentence-sized passages: sentences, then clauses after ";", then after "," or ":", then words. */
export function rulePassages(body: string, max = PASSAGE_MAX): string[] {
  return ruleSentences(body).flatMap((x) => piecesOf(x, max));
}
export const ruleSentences = (body: string) => {
  const sentences = body.split(/(?<=[.!?])\s+(?=[A-Z`"])/).map((x) => x.trim()).filter((x) => x.length > 20);
  return sentences.length ? sentences : [body.trim()];
};
const piecesOf = (sentence: string, max = PASSAGE_MAX) => pack(sentence, max, [/(?<=;)\s+/, /(?<=[,:])\s+/]);

/**
 * CLAUDE.md and the notes in docs/brein: every bullet that carries "(Jarne, <day>" or "Jarne, <day>:", one doc per passage (rulePassages), each
 * starting with the rule's name and date ("Autonomy (Jarne, 12 Dec): ...") so the best-matching passage of a long rule
 * wins on its own words and its quote holds them.
 */
export function parseClaudeRules(md: string, now: Date): JarneDoc[] {
  const out: JarneDoc[] = [];
  for (const raw of md.split("\n")) {
    const line = raw.trim();
    if (!line.startsWith("- ") || !/Jarne,?\s+\d{1,2}\s+[A-Za-z]{3}/.test(line)) continue;
    const body = line.slice(2);
    // The name runs up to "(Jarne, ...", also when it holds a colon or brackets are far away.
    const name = /^(.{2,100}?)\s*\((?=[^)]*?Jarne)/.exec(body)?.[1].trim() ?? null;
    const dayText = /Jarne,?\s+(\d{1,2}\s+[A-Za-z]{3,})/.exec(body)?.[1] ?? "";
    const date = parseDay(dayText, now);
    const prefix = name ? `${name} (Jarne, ${dayText})` : `Jarne, ${dayText}`;
    for (const sentence of ruleSentences(body)) {
      // A sentence that names its own later day ("... (Jarne, 25 Dec: ...") carries that day from there on.
      let day = date;
      for (const s of piecesOf(sentence)) {
        const own = [...s.matchAll(/Jarne,?\s+(\d{1,2}\s+[A-Za-z]{3,})/g)].map((m) => parseDay(m[1], now)).filter((d): d is string => !!d).sort().pop();
        if (own && (!day || own > day)) day = own;
        out.push({ source: "claude.md", date: day, quote: cut(name && s.startsWith(name) ? s : `${prefix}: ${s}`, 400), ref: name });
      }
    }
  }
  return out;
}

/** docs/werklijst.md: every bullet, dated by the first day in it. */
export function parseWerklijst(md: string, now: Date): JarneDoc[] {
  return md.split("\n").map((l) => l.trim()).filter((l) => /^- \[[ x]\]/.test(l) || (l.startsWith("- ") && l.length > 25))
    .map((l) => ({ source: "werklijst" as const, date: parseDay(l, now), quote: cut(l.replace(/^- (\[[ x]\]\s*)?/, ""), 400), ref: l.startsWith("- [x]") ? "afgewerkt" : l.startsWith("- [ ]") ? "open" : null }));
}

const STOP = new Set(("the and for with that this from are was not but have has had you your all any can will one our out his her its into than then them they what when where which who why how " +
  "de het een van en in op te dat die is er voor met als zijn aan om niet ook maar bij nog naar dan wat wordt worden door over uit tot meer kan zo al of hij zij wij ik je we ze mag moet geen elke elk alles " +
  "jarne dec nov zonder").split(" "));

export function tokens(text: string): string[] {
  return String(text ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/)
    .filter((t) => (t.length >= 3 || /^\dd$/.test(t)) && !STOP.has(t) && !/^\d+$/.test(t))
    .map((t) => (t.length > 6 && t.endsWith("en") ? t.slice(0, -2) : t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t));
}

/** BM25 over the docs; a match needs at least `minTerms` different query words. Newest first on equal score. */
export function searchPrecedents(query: string, docs: JarneDoc[], o: { k?: number; minTerms?: number; minScore?: number } = {}): Precedent[] {
  const q = [...new Set(tokens(query))];
  if (!q.length || !docs.length) return [];
  const toks = docs.map((d) => tokens(d.quote));
  const avgLen = toks.reduce((s, t) => s + t.length, 0) / toks.length || 1;
  const df = new Map<string, number>();
  for (const t of toks) for (const w of new Set(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const N = docs.length;
  const k1 = 1.2;
  const b = 0.75;
  const scored = docs.map((d, i) => {
    const tf = new Map<string, number>();
    for (const w of toks[i]) tf.set(w, (tf.get(w) ?? 0) + 1);
    let score = 0;
    let hits = 0;
    for (const w of q) {
      const f = tf.get(w) ?? 0;
      if (!f) continue;
      hits++;
      const n = df.get(w) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * toks[i].length) / avgLen));
    }
    return { doc: d, score: Math.round(score * 100) / 100, hits };
  });
  return scored.filter((s) => s.hits >= (o.minTerms ?? 2) && s.score >= (o.minScore ?? 0))
    .sort((a, b2) => b2.score - a.score || (b2.doc.date ?? "").localeCompare(a.doc.date ?? ""))
    .slice(0, o.k ?? 5)
    .map((s) => ({ ...s.doc, score: s.score }));
}

/** "Jarne zei eerder (2026-12-15, claude.md): …" */
export function precedentLine(p: Pick<Precedent, "date" | "source" | "quote">, n = 160): string {
  return `Jarne zei eerder (${p.date ?? "?"}, ${p.source}): ${cut(p.quote, n)}`;
}
