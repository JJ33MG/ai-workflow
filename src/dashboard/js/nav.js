// The menu on screen (Jarne, 16 Dec): 6 top items from js/menu.js. Video's, Proeven and Meer open a list of their pages
// (in the sidebar on a computer, as a sheet under the top bar on the phone); inside Video's and Proeven a row of tabs
// links the sibling pages. Built once from the sections in index.html, so a new section shows up under Meer by itself.
import { $, h, openFold, openSection } from "./core.js";
import { groupOf, menuModel } from "./menu.js";

// Count badges other modules fill by id (renderDecisions, renderTodo, render in app.js).
const BADGE = { decisions: ["decision-count", "count count-warn"], todo: ["todo-count", "count"], problems: ["problem-count", "count"], today: ["today-count", "count count-warn"] };

let model = [];
const phone = () => window.matchMedia("(max-width: 900px)").matches;

function sectionIds() {
  return [...document.querySelectorAll("main > .section")].map((s) => s.id.replace(/^section-/, ""));
}
/** The label a page gives itself, for a section the menu does not know yet. */
const ownLabel = (id) => document.querySelector(`#section-${id} h1, #section-${id} h2`)?.textContent?.trim() || undefined;

function badge(section) {
  const b = BADGE[section];
  return b ? h("span", { id: b[0], class: b[1], hidden: true }) : null;
}

/** Opens a menu item: a page, or a folded block inside one (Swing → Copy-trade). */
function go(item) {
  closeSheets();
  openSection(item.section);
  if (item.target) {
    const key = item.target.replace(/^fold-/, "");
    // the page may still be loading its blocks: try again shortly
    if (!openFold(key)) [400, 1200, 2500].forEach((ms) => setTimeout(() => openFold(key), ms));
  }
}

function closeSheets(except) {
  document.querySelectorAll(".nav-group-box").forEach((g) => {
    if (g === except) return;
    if (phone() || !g.classList.contains("has-current")) setOpen(g, false);
  });
}
function setOpen(box, open) {
  box.classList.toggle("open", open);
  box.querySelector(".nav-toggle")?.setAttribute("aria-expanded", String(open));
}

function subItem(it) {
  if (it.heading) return h("div", { class: "nav-heading" }, it.heading);
  return h(
    "button",
    { type: "button", class: "nav-sub-btn", ...(it.target ? { "data-target": it.target } : { "data-section": it.section }), onclick: () => go(it) },
    h("span", {}, it.label),
    it.target ? null : badge(it.section),
  );
}

function topItem(g) {
  if (g.items.length === 1 && !g.items[0].target) {
    const it = g.items[0];
    return h("button", { type: "button", class: "nav-top", "data-section": it.section, "data-group": g.id, onclick: () => go(it) }, h("span", { class: "nav-full" }, g.label), h("span", { class: "nav-short" }, g.short), badge(it.section));
  }
  const box = h("div", { class: "nav-group-box", "data-group": g.id });
  const toggle = h(
    "button",
    {
      type: "button",
      class: "nav-top nav-toggle",
      "aria-expanded": "false",
      "aria-controls": `nav-sub-${g.id}`,
      onclick: () => {
        const open = !box.classList.contains("open");
        closeSheets(box);
        setOpen(box, open);
      },
    },
    h("span", { class: "nav-full" }, g.label),
    h("span", { class: "nav-short" }, g.short),
    h("span", { class: "nav-caret", "aria-hidden": "true" }),
  );
  box.append(toggle, h("div", { class: "nav-sub", id: `nav-sub-${g.id}` }, g.items.map(subItem)));
  return box;
}

/** On a phone the row is wider than the screen: the open page must be in view. */
function centreTab() {
  const box = $("subnav"), on = box?.querySelector('[aria-current="true"]');
  if (on) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
}

/** The tabs above a page of Video's or Proeven: its sibling pages. */
function renderSubnav(section) {
  const box = $("subnav");
  if (!box) return;
  const g = model.find((x) => x.id === groupOf(model, section));
  const show = g && g.id !== "more" && g.items.filter((i) => i.section).length > 1;
  box.hidden = !show;
  if (!show) return box.replaceChildren();
  box.replaceChildren(
    h("span", { class: "subnav-title" }, g.label),
    ...g.items.filter((i) => i.section).map((i) =>
      h("button", { type: "button", class: "subnav-btn", "aria-current": String(!i.target && i.section === section), onclick: () => go(i) }, i.label),
    ),
  );
  centreTab();
}

/** Marks the top item that holds the open page, and keeps its list open in the sidebar. */
function markCurrent(section) {
  const gid = groupOf(model, section);
  document.querySelectorAll(".nav-group-box").forEach((box) => {
    const here = box.dataset.group === gid;
    box.classList.toggle("has-current", here);
    setOpen(box, here && !phone());
  });
  document.querySelectorAll(".nav-top[data-group]").forEach((b) => b.classList.toggle("has-current", b.dataset.group === gid));
  renderSubnav(section);
}

export function initNav() {
  model = menuModel(sectionIds(), ownLabel);
  $("nav").replaceChildren(...model.map(topItem));
  window.addEventListener("section", (e) => markCurrent(e.detail));
  // The first page is chosen while the dashboard is still hidden, so without a width.
  if ($("subnav")) new ResizeObserver(centreTab).observe($("subnav"));
  // a tap outside an open sheet closes it (phone)
  document.addEventListener("click", (e) => {
    if (phone() && !e.target.closest?.(".nav-group-box")) closeSheets();
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeSheets());
}
