// Jarne's own to-do list, per business: everything only he can do, with the link and steps, in one place.
import { $, empty, fill, h } from "./core.js";
import { line } from "./routify.js";

const GROUPS = [
  ["roamgem", "RoamGem", "Voor de soft launch: accounts, partners, testers."],
  ["copytrade", "Copy-trade", "Wat nodig is om met echt geld te handelen."],
  ["sticks", "The Sticks", "Het YouTube-kanaal met de stokfiguurfamilie."],
  ["etsy", "Etsy", "De winkel."],
  ["ebay", "eBay", "Dezelfde producten als de winkel, op eBay."],
  ["general", "Algemeen", "Geldt voor alle bedrijven."],
];

export function renderTodo(d) {
  if (!$("todo-body")) return;
  const all = (d?.routify?.items ?? []).filter((i) => i.owner === "jarne");
  // Steps of a business Jarne stopped or parked (15 Dec: Etsy, eBay) are not to do any more: folded away at the bottom.
  const items = all.filter((i) => !i.stopped);
  const stopped = all.filter((i) => i.stopped && i.status !== "done");
  // Waiting on a partner or service is not something Jarne can do now: shown apart, not counted.
  const open = items.filter((i) => i.status !== "done" && i.status !== "waiting");
  const badge = $("todo-count");
  if (badge) {
    badge.textContent = String(open.length);
    badge.hidden = open.length === 0;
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
