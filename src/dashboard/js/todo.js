// Jarne's own to-do list: everything only he can do, with the link and steps, in one place.
// To-do priority (Jarne, 22 Dec: "altijd de prioriteit van hoogst naar laag, zodat ik zie wat dringend is en wat minder"):
// one list for all businesses, in three blocks (Dringend, Deze week, Later), each ranked by todoPriority.js, every line
// with its level and its business. Waiting steps and steps of stopped businesses are not on the list.
import { $, act, fill, h, openSection } from "./core.js";
import { openDoc } from "./docs.js";
import { line } from "./routify.js";
import { PRIORITIES, PRIORITY_LABEL, countsLine, priorityOf, rankTodos } from "./todoPriority.js";

/** The launch list's to-do groups (routifyLaunch.ts businessOf) by name. */
const GROUP_NAME = { roamgem: "RoamGem", copytrade: "Copy-trade", sticks: "The Sticks", etsy: "Etsy", ebay: "eBay", general: "Algemeen" };
const LEVEL_SUB = {
  dringend: "Blokkeert geld of is nu kapot: eerst dit.",
  "deze-week": "Brengt deze week bezoekers of geld.",
  later: "Mag wachten.",
};

export const prioBadge = (item) => h("span", { class: `prio prio-${priorityOf(item)}` }, PRIORITY_LABEL[priorityOf(item)]);

// Steps other businesses derive from their own state (lib/jarneTodo.ts): they disappear on their own once done; a
// manual one (no live proof possible, e.g. Apify KYC) has a Klaar button. Links: the business's dashboard page, its
// steps document, and an outside page when there is one.
function derivedLine(item) {
  return h(
    "div",
    { class: "plan-line status-todo" },
    h("span", { class: "plan-mark", "aria-hidden": "true" }, "○"),
    h(
      "div",
      {},
      h("div", { class: "plan-title" }, prioBadge(item), item.businessName ? h("span", { class: "prio-biz" }, item.businessName) : null, item.title),
      item.detail && h("div", { class: "muted" }, item.detail),
      item.link && h("div", {}, h("a", { href: item.link, target: "_blank", rel: "noopener noreferrer" }, item.link.replace(/^https?:\/\//, "").replace(/\/$/, ""))),
      h(
        "div",
        { class: "actions" },
        item.section && h("button", { class: "btn btn-sm", onclick: () => openSection(item.section) }, "Naar de pagina"),
        item.doc && h("button", { class: "btn btn-sm", onclick: () => openDoc(item.doc) }, "Stappen lezen"),
      ),
      item.manual ? null : h("div", { class: "auto-note" }, "Verdwijnt vanzelf als het gedaan is"),
    ),
    item.manual && h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/todo/${encodeURIComponent(item.id)}`, { status: "done" }) }, "Klaar"),
  );
}

/** Every open step for Jarne, from the launch list and every active business, with where it came from. Pure. */
export function openTodos(d) {
  const launch = (d?.routify?.items ?? [])
    .filter((i) => i.owner === "jarne" && !i.stopped && i.status !== "done" && i.status !== "waiting")
    .map((i) => ({ ...i, kind: "launch", businessName: GROUP_NAME[i.business] ?? i.business }));
  const derived = (d?.jarneTodo ?? [])
    .filter((g) => !g.stopped)
    .flatMap((g) => g.items.map((i) => ({ ...i, kind: "derived", businessName: g.name.replace(/\s*\(.*\)\s*$/, "") })));
  return rankTodos([...launch, ...derived]);
}

export function renderTodo(d) {
  if (!$("todo-body")) return;
  const open = openTodos(d);
  const all = (d?.routify?.items ?? []).filter((i) => i.owner === "jarne" && !i.stopped);
  // Waiting on a partner or service is not something Jarne can do now: shown apart, not counted.
  const waiting = rankTodos(all.filter((i) => i.status === "waiting"));
  const done = all.filter((i) => i.status === "done");
  const groups = d?.jarneTodo ?? [];
  const failed = groups.filter((g) => !g.stopped && g.error);
  const stoppedNames = [...new Set([...groups.filter((g) => g.stopped).map((g) => g.name), ...(d?.routify?.items ?? []).filter((i) => i.owner === "jarne" && i.stopped).map((i) => GROUP_NAME[i.business] ?? i.business)])];
  const badge = $("todo-count");
  if (badge) {
    badge.textContent = String(open.length);
    badge.hidden = open.length === 0;
  }
  const showDone = $("todo-done")?.checked;
  const row = (i) => (i.kind === "launch" ? line(i) : derivedLine(i));
  fill(
    "todo-body",
    h("div", { class: "panel" }, h("p", { class: "prio-counts" }, open.length ? `${open.length} te doen: ${countsLine(open)}` : "Niets te doen ✓"), h("p", { class: "muted flush" }, "Van hoogste naar laagste prioriteit. Elke regel zegt voor welk bedrijf hij is.")),
    PRIORITIES.map((p) => {
      const list = open.filter((i) => priorityOf(i) === p);
      if (!list.length) return null;
      return h(
        "div",
        { class: "panel" },
        h("h2", {}, `${PRIORITY_LABEL[p]} · ${list.length}`),
        h("p", { class: "muted flush" }, LEVEL_SUB[p]),
        h("div", { class: "plan-lines" }, list.map(row)),
      );
    }),
    waiting.length > 0 && h("div", { class: "panel" }, h("h2", {}, `Wacht op iemand anders · ${waiting.length}`), h("p", { class: "muted flush" }, "Niets te doen tot de partner of dienst antwoordt."), h("div", { class: "plan-lines" }, waiting.map(line))),
    failed.length > 0 && h("div", { class: "panel" }, h("h2", {}, "Kon niet nakijken"), failed.map((g) => h("p", { class: "muted flush" }, `${g.name}: ${g.error}`))),
    showDone && done.length > 0 && h("div", { class: "panel" }, h("h2", {}, `Klaar · ${done.length}`), h("div", { class: "plan-lines" }, done.map(line))),
    // Steps of a business Jarne stopped or parked (15 Dec: Etsy, eBay) are not to do any more: only named, not listed (22 Dec).
    stoppedNames.length > 0 && h("p", { class: "muted" }, `Gestopt of geparkeerd, dus niet op je lijst: ${stoppedNames.join(", ")}.`),
  );
}
