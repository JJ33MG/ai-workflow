// Jarne's own to-do list, per business: everything only he can do, with the link and steps, in one place.
import { $, empty, fill, h, openSection } from "./core.js";
import { openDoc } from "./docs.js";
import { line } from "./routify.js";

const GROUPS = [
  ["roamgem", "RoamGem", "Voor de soft launch: accounts, partners, testers."],
  ["copytrade", "Copy-trade", "Wat nodig is om met echt geld te handelen."],
  ["sticks", "The Sticks", "Het YouTube-kanaal met de stokfiguurfamilie."],
  ["etsy", "Etsy", "De winkel."],
  ["ebay", "eBay", "Dezelfde producten als de winkel, op eBay."],
  ["general", "Algemeen", "Geldt voor alle bedrijven."],
];

// Steps other businesses derive from their own state (lib/jarneTodo.ts): no "Klaar" button, they disappear on their own
// once done. Links: the business's dashboard page, its steps document, and an outside page when there is one.
function derivedLine(item) {
  return h(
    "div",
    { class: "plan-line status-todo" },
    h("span", { class: "plan-mark", "aria-hidden": "true" }, "○"),
    h(
      "div",
      {},
      h("div", { class: "plan-title" }, item.title),
      item.detail && h("div", { class: "muted" }, item.detail),
      item.link && h("div", {}, h("a", { href: item.link, target: "_blank", rel: "noopener noreferrer" }, item.link.replace(/^https?:\/\//, "").replace(/\/$/, ""))),
      h(
        "div",
        { class: "actions" },
        item.section && h("button", { class: "btn btn-sm", onclick: () => openSection(item.section) }, "Naar de pagina"),
        item.doc && h("button", { class: "btn btn-sm", onclick: () => openDoc(item.doc) }, "Stappen lezen"),
      ),
      h("div", { class: "auto-note" }, "Verdwijnt vanzelf als het gedaan is"),
    ),
  );
}

function businessGroup(g) {
  return h(
    "div",
    { class: "panel" },
    h("h2", {}, `${g.name} · ${g.items.length ? `${g.items.length} te doen` : "alles klaar ✓"}`),
    g.error ? h("p", { class: "muted flush" }, `Kon de stappen niet nakijken: ${g.error}`) : null,
    g.items.length ? h("div", { class: "plan-lines" }, g.items.map(derivedLine)) : empty("Niets meer te doen.", true),
  );
}

export function renderTodo(d) {
  if (!$("todo-body")) return;
  const all = (d?.routify?.items ?? []).filter((i) => i.owner === "jarne");
  // Steps of a business Jarne stopped or parked (15 Dec: Etsy, eBay) are not to do any more: folded away at the bottom.
  const items = all.filter((i) => !i.stopped);
  const stopped = all.filter((i) => i.stopped && i.status !== "done");
  // Waiting on a partner or service is not something Jarne can do now: shown apart, not counted.
  const open = items.filter((i) => i.status !== "done" && i.status !== "waiting");
  // Every other business with its own to-do (Crash Explainer, Datawinkel ...); stopped/parked ones fold away below.
  const groups = d?.jarneTodo ?? [];
  const activeGroups = groups.filter((g) => !g.stopped);
  const stoppedGroups = groups.filter((g) => g.stopped && g.items.length);
  const openCount = open.length + activeGroups.reduce((n, g) => n + g.items.length, 0);
  const badge = $("todo-count");
  if (badge) {
    badge.textContent = String(openCount);
    badge.hidden = openCount === 0;
  }
  const showDone = $("todo-done")?.checked;
  fill(
    "todo-body",
    GROUPS.map(([id, name, sub]) => {
      const mine = items.filter((i) => i.business === id);
      const todo = mine.filter((i) => i.status !== "done" && i.status !== "waiting");
      const waiting = mine.filter((i) => i.status === "waiting");
      const done = mine.filter((i) => i.status === "done");
      if (!mine.length) return null;
      return h(
        "div",
        { class: "panel" },
        h("h2", {}, `${name} · ${todo.length ? `${todo.length} te doen` : waiting.length ? "niets te doen, wacht" : "alles klaar ✓"}`),
        h("p", { class: "muted flush" }, sub),
        todo.length ? h("div", { class: "plan-lines" }, todo.map(line)) : empty("Niets meer te doen.", true),
        waiting.length ? h("h3", { class: "muted" }, `Wacht op goedkeuring of iets anders (${waiting.length})`) : null,
        waiting.length ? h("div", { class: "plan-lines" }, waiting.map(line)) : null,
        showDone && done.length ? h("div", { class: "plan-lines" }, done.map(line)) : null,
      );
    }),
    activeGroups.map(businessGroup),
    stoppedGroups.length > 0 &&
      h(
        "details",
        { class: "panel" },
        h("summary", {}, `Gestopt / geparkeerd · ${stoppedGroups.map((g) => g.name).join(", ")}`),
        h("p", { class: "muted flush" }, stoppedGroups.map((g) => g.stopped).join(" · ")),
        h("div", { class: "plan-lines" }, stoppedGroups.flatMap((g) => g.items).map(derivedLine)),
      ),
    stopped.length > 0 &&
      h(
        "details",
        { class: "panel" },
        h("summary", {}, `Gestopt / geparkeerd · ${stopped.length} stap${stopped.length === 1 ? "" : "pen"} niet meer nodig`),
        h("p", { class: "muted flush" }, [...new Set(stopped.map((i) => i.stopped))].join(" · ")),
        h("div", { class: "plan-lines" }, stopped.map(line)),
      ),
  );
}
