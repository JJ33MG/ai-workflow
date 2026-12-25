// Routify: its numbers from the app, the steps to the soft and the hard launch (Jarne's and
// Claude's), and ideas for later. Steps Routify reports on tick themselves off.
import { $, act, fill, h, kpi, table } from "./core.js";
import { openDoc } from "./docs.js";
import { adsBlock, adsJumpLine } from "./roamgemAds.js";
import { freshLine } from "./freshness.js";
import { plannerBlock } from "./plannerWatch.js";
import { roamgemTiles } from "./roamgemReal.js";
import { STEPS, engagementModel, funnelModel } from "./roamgemFunnel.js";
import { PRIORITY_LABEL, countsLine, priorityOf, rankTodos } from "./todoPriority.js";

const STAGES = [
  ["soft", "Soft launch", "Echte mensen kunnen plannen en betalen; een kleine groep testers. Doel: half december."],
  ["hard", "Harde lancering", "Alles wat een reiziger verwacht, met marketing. Doel: eind januari of februari."],
];
const OWNERS = [
  ["jarne", "Jij"],
  ["claude", "Claude"],
];
const MARK = { done: "✓", doing: "≈", waiting: "⏳", todo: "○" };

export function line(item) {
  const done = item.status === "done";
  return h(
    "div",
    { class: `plan-line status-${item.status}` },
    h("span", { class: "plan-mark", "aria-hidden": "true" }, MARK[item.status] ?? "○"),
    h(
      "div",
      {},
      // To-do priority (22 Dec): Jarne's open steps carry their level; on Mijn to-do also the business.
      h(
        "div",
        { class: "plan-title" },
        item.owner === "jarne" && !done ? h("span", { class: `prio prio-${priorityOf(item)}` }, PRIORITY_LABEL[priorityOf(item)]) : null,
        item.businessName ? h("span", { class: "prio-biz" }, item.businessName) : null,
        item.title,
      ),
      item.detail && h("div", { class: "muted" }, item.detail),
      item.link && h("div", {}, h("a", { href: item.link, target: "_blank", rel: "noopener noreferrer" }, item.link.replace(/^https?:\/\//, "").replace(/\/$/, ""))),
      item.steps && h("ol", { class: "launch-steps" }, item.steps.map((st) => h("li", {}, st))),
      item.auto && h("div", { class: "auto-note" }, item.liveCheck ? "Automatisch afgevinkt: de live controle bewijst het" : "Automatisch afgevinkt: Routify meldt dat het klaar is"),
      item.liveNote && !item.auto && h("div", { class: "live-note" }, item.liveNote),
      item.doc && h("div", { class: "actions" }, h("button", { class: "btn btn-sm", onclick: () => openDoc(item.doc) }, "Stappen lezen")),
    ),
    !item.auto &&
      !item.liveCheck &&
      h(
        "button",
        {
          class: `btn btn-sm ${done ? "" : "btn-primary"}`,
          onclick: (e) => act(e.currentTarget, `/api/routify/launch/${item.id}`, { status: done ? "todo" : "done" }),
        },
        done ? "Toch niet klaar" : "Klaar",
      ),
  );
}

/** "Bijna gekocht": betaalmuur gezien → aanbod geopend → naar Stripe → betaald, real visitors only. */
export function funnelBlock(s, freshText) {
  const m = funnelModel(s);
  // 25 Dec: of the opened trip pages, how many stayed 10 s, 30 s and scrolled half (all, via the ads, other sources).
  const e = engagementModel(s);
  const heads = STEPS.map(([, label]) => label);
  const row = (r) => h("tr", {}, [r.label, ...r.counts.map(String)].map((t) => h("td", {}, t)));
  return h(
    "section",
    { class: "panel", "aria-labelledby": "routify-funnel-head" },
    h("h2", { id: "routify-funnel-head", class: "flush" }, "Bijna gekocht"),
    h("p", { class: "muted flush" }, `Hoe dicht echte bezoekers bij een aankoop kwamen (eigen scripts, team en tests niet meegeteld) · ${freshText}`),
    h("p", {}, m.headline),
    h("p", { class: "muted flush" }, e.text),
    e.rows.length ? h("ul", { class: "flush" }, e.rows.map((r) => h("li", {}, h("strong", {}, `${r.label}: `), r.text))) : null,
    ...(m.measured
      ? [
          h("div", { class: "kpis" }, m.steps.map((st) => kpi(st.label, String(st.d30), `30 dagen · ${st.d7} deze week`))),
          m.products.length ? table(["Product (30 dagen)", ...heads], m.products.map(row)) : h("p", { class: "muted" }, "Nog geen enkel product bekeken of aangeklikt."),
          table(["Kanaal (30 dagen)", ...heads], m.channels.map(row)),
          h("p", { class: "muted" }, "Tellingen zijn stappen, geen personen: RoamGem bewaart geen id. Een stap telt hoogstens één keer per paginabezoek."),
          m.ownNote ? h("p", { class: "muted" }, m.ownNote) : null,
        ]
      : []),
  );
}

export function renderRoutify(d) {
  const r = d?.routify;
  if (!r) return;
  const s = r.stats;
  // Fresh on every refresh (23 Dec): the app's own time, and a failed refresh said plainly.
  const fresh = freshLine(s?.generatedAt ?? null, d.freshness?.["roamgem-stats"], new Date(), 15);
  const notes = s ? roamgemTiles(s).filter((t) => t.note).map((t) => `${t.label}: ${t.note}.`) : [];
  fill(
    "routify-kpis",
    s
      ? [
          // 23 Dec (Jarne: "deze cijfers kloppen toch niet?"): real customers only; team, test and own traffic small beside.
          ...roamgemTiles(s).map((t) => kpi(t.label, t.value, t.sub)),
          kpi("Cijfers van de app", fresh.text.replace(/^bijgewerkt /, ""), "elke 10 minuten, en meteen als je kijkt"),
        ]
      : [kpi("RoamGem", "Nog geen cijfers", fresh.failed ? fresh.text : "De RoamGem-agent haalt ze elke 10 minuten op")],
  );

  // 24 Dec (Jarne: "dit mag echt niet nog eens gebeuren"): planner health and the Anthropic credit, above the ads.
  fill("routify-planner", plannerBlock(r.planner, d.freshness?.["roamgem-stats"]));
  // 22 Dec: the paid traction test (€8 a day, 21 days): spend, results, cost per trip, stop rules.
  fill("routify-ads", adsBlock(r.ads, new Date(), d.freshness?.["roamgem-ads"]));
  // "Reclame" near the top of the page (22 Dec): where the ads stand in one line, one tap to the block.
  fill("routify-jump", h(
    "button",
    { type: "button", class: "ads-jump", onclick: () => $("routify-ads")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
    h("span", { class: "ads-jump-name" }, "Reclame"),
    h("span", { class: "ads-jump-line" }, adsJumpLine(r.ads)),
    h("span", { class: "ads-jump-go", "aria-hidden": "true" }, "→"),
  ));

  // 24 Dec (Jarne: "kan je ook checken of er mensen al dichtbij geweest zijn om iets aan te kopen"): the funnel.
  fill("routify-funnel", funnelBlock(s, fresh.text));

  // 12 Dec (Jarne: "why 7 users before launch?"): who the accounts are; addresses masked by RoamGem itself.
  const people = s?.people;
  const KIND = { team: "Team (jij/admin)", test: "Testaccount", real: "Echte bezoeker" };
  fill("routify-people", [
    ...notes.map((t) => h("p", { class: "muted flush" }, t)),
    ...(people ? [
    h("p", { class: "muted" }, `Accounts: ${people.counts.real} echte bezoeker(s), ${people.counts.test} testaccount(s), ${people.counts.team} van het team.`),
    table(["Sinds", "Account", "Soort", "Trips", "Plus"], people.list.map((u) => h("tr", {}, [u.since, u.email, KIND[u.kind] ?? u.kind, String(u.trips), u.plus ? "ja" : "nee"].map((t) => h("td", {}, t))))),
    ] : []),
  ]);

  const mine = $("routify-mine")?.checked;
  fill(
    "routify-launch",
    STAGES.map(([stage, title, why]) => {
      const p = r.progress[stage];
      const pct = Math.round((p.done / p.total) * 100);
      return h(
        "section",
        { class: "panel routify-stage", "aria-label": title },
        h("h2", { class: "flush" }, title),
        h("p", { class: "muted flush" }, why),
        h(
          "div",
          { class: "plan-progress" },
          h("div", {}, h("strong", {}, `${p.done} van ${p.total} stappen klaar`), h("span", { class: "muted" }, ` · jij nog ${p.jarneOpen}, Claude nog ${p.claudeOpen}`)),
          h("div", { class: "meter", role: "meter", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": `Voortgang ${title}` }, h("span", { style: `width:${pct}%` })),
        ),
        h(
          "div",
          { class: "plan-board" },
          OWNERS.filter(([owner]) => !mine || owner === "jarne").map(([owner, who]) => {
            // Open steps first, ranked by priority (22 Dec: high to low), finished ones at the bottom.
            const all = r.items.filter((i) => i.stage === stage && i.owner === owner);
            const open = rankTodos(all.filter((i) => i.status !== "done"));
            const list = [...open, ...all.filter((i) => i.status === "done")];
            return h(
              "div",
              { class: "plan-col" },
              h("h3", { class: "flush" }, h("span", { class: `owner owner-${owner}` }, who), ` ${open.length} open`),
              owner === "jarne" && open.length ? h("p", { class: "prio-counts" }, countsLine(open)) : null,
              list.map((i) => h("div", { class: "plan-item" }, line(i))),
            );
          }),
        ),
      );
    }),
  );
  fill("routify-ideas", r.ideas.map((i) => h("div", { class: "routify-idea" }, h("div", { class: "plan-title" }, i.title), h("div", { class: "muted" }, i.detail))));
}
