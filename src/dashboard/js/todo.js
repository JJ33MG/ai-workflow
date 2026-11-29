// Jarne's own to-do list, per business: everything only he can do, with the link and steps, in one place.
import { $, empty, fill, h } from "./core.js";
import { line } from "./routify.js";

const GROUPS = [
  ["roamgem", "RoamGem", "Voor de soft launch: accounts, partners, testers."],
  ["copytrade", "Copy-trade", "Om live te gaan met echt geld."],
  ["sticks", "The Sticks", "Het YouTube-kanaal met de stokfiguurfamilie."],
  ["etsy", "Etsy", "De winkel."],
  ["ebay", "eBay", "Wacht op toestemming van eBay."],
  ["general", "Algemeen", "Geldt voor alle bedrijven."],
];

export function renderTodo(d) {
  if (!$("todo-body")) return;
  const items = (d?.routify?.items ?? []).filter((i) => i.owner === "jarne");
  const open = items.filter((i) => i.status !== "done");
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
      const todo = mine.filter((i) => i.status !== "done");
      const done = mine.filter((i) => i.status === "done");
      if (!mine.length) return null;
      return h(
        "div",
        { class: "panel" },
        h("h2", {}, `${name} · ${todo.length ? `${todo.length} te doen` : "alles klaar ✓"}`),
        h("p", { class: "muted flush" }, sub),
        todo.length ? h("div", { class: "plan-lines" }, todo.map(line)) : empty("Niets meer te doen.", true),
        showDone && done.length ? h("div", { class: "plan-lines" }, done.map(line)) : null,
      );
    }),
  );
}
