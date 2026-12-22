// Routify: its numbers from the app, the steps to the soft and the hard launch (Jarne's and
// Claude's), and ideas for later. Steps Routify reports on tick themselves off.
import { $, act, fill, h, kpi, table } from "./core.js";
import { openDoc } from "./docs.js";
import { adsBlock, adsJumpLine } from "./roamgemAds.js";
import { updatedAt } from "./freshness.js";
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

export function renderRoutify(d) {
  const r = d?.routify;
  if (!r) return;
  const s = r.stats;
  fill(
    "routify-kpis",
    s
      ? [
          kpi("Gebruikers", String(s.users.total), `${s.users.last7d} nieuw deze week`),
          kpi("Trips", String(s.trips.total), `${s.trips.last7d} deze week`),
          kpi("Plus-leden", String(s.plus)),
          kpi("Boekingskliks", String(s.affiliateClicks.last7d), "deze week"),
          kpi("Cijfers van de app", updatedAt(s.generatedAt, new Date(), 150).text.replace(/^bijgewerkt /, ""), "elk uur om :10 opgehaald"),
          s.gems && kpi("Gems in de bibliotheek", s.gems.library.toLocaleString("nl-NL"), s.gems.seedBudget ? `seed: ${s.gems.seedSearches} van ${s.gems.seedBudget} zoekopdrachten` : "seed nog niet gestart"),
        ]
      : [kpi("Routify", "Nog geen cijfers", "De RoamGem-agent haalt ze elk uur om :10 op")],
  );

  // 22 Dec: the paid traction test (€8 a day, 21 days): spend, results, cost per trip, stop rules.
  fill("routify-ads", adsBlock(r.ads));
  // "Reclame" near the top of the page (22 Dec): where the ads stand in one line, one tap to the block.
  fill("routify-jump", h(
    "button",
    { type: "button", class: "ads-jump", onclick: () => $("routify-ads")?.scrollIntoView({ behavior: "smooth", block: "start" }) },
    h("span", { class: "ads-jump-name" }, "Reclame"),
    h("span", { class: "ads-jump-line" }, adsJumpLine(r.ads)),
    h("span", { class: "ads-jump-go", "aria-hidden": "true" }, "→"),
  ));

  // 12 Dec (Jarne: "why 7 users before launch?"): who the accounts are; addresses masked by RoamGem itself.
  const people = s?.people;
  const KIND = { team: "Team (jij/admin)", test: "Testaccount", real: "Echte bezoeker" };
  fill("routify-people", people ? [
    h("p", { class: "muted" }, `Accounts: ${people.counts.real} echte bezoeker(s), ${people.counts.test} testaccount(s), ${people.counts.team} van het team.`),
    table(["Sinds", "Account", "Soort", "Trips", "Plus"], people.list.map((u) => h("tr", {}, [u.since, u.email, KIND[u.kind] ?? u.kind, String(u.trips), u.plus ? "ja" : "nee"].map((t) => h("td", {}, t))))),
  ] : []);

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
