// Craft, Bag and Chest panels. They read the state on every open/refresh and call back for changes.
import { h, $, clear } from "./dom.js";
import { iconURL } from "../art/textures.js";
import { ITEMS, RECIPES, recipeName } from "../logic/items.js";
import { canCraft } from "../logic/inventory.js";

const icon = (id) => h("img", { src: iconURL(id), alt: "" });
const GOAL_RECIPE = { rope: "rope", tiles: "tile", catcher: "catcher", fish: "rod", cook: "grill", spear: "spear", chest: "chest", bed: "bed", sail: "sail" };
const ORDER = ["tool", "place", "food", "material"];
const sorted = (inv) => Object.entries(inv).filter(([, n]) => n > 0).sort((a, b) => ORDER.indexOf(ITEMS[a[0]]?.kind) - ORDER.indexOf(ITEMS[b[0]]?.kind));

export function createPanels(cb) {
  let open = null, ctx = null;
  const root = () => $("panel");
  const close = () => { open = null; root().classList.remove("show"); clear(root()); cb.onClose?.(); };
  root().addEventListener("click", (e) => { if (e.target === root()) close(); });

  const head = (title, ic) => h("h2", {}, h("span", { style: "display:flex;gap:8px;align-items:center" }, h("img", { src: iconURL(ic), alt: "", style: "width:32px;height:32px" }), title),
    h("button", { class: "btn alt x", onclick: () => { cb.sound?.("click"); close(); }, "aria-label": "Close" }, "✕"));

  const itemGrid = (inv, onPick) => h("div", { class: "grid" }, sorted(inv).map(([id, n]) =>
    h("div", { class: "slot", title: ITEMS[id]?.name ?? id, onclick: onPick ? () => onPick(id, n) : null }, icon(id), h("span", { class: "n" }, String(n)))));

  function render() {
    const s = cb.state();
    if (open === "craft") {
      const goalRecipe = GOAL_RECIPE[cb.goalId()];
      const list = RECIPES.filter((r) => r.out !== "hook" || s.hookLevel === r.minHook);
      clear(root(), h("div", { class: "panel card" }, head("Craft", "hammer"),
        h("div", { class: "recipes" }, list.map((r) => {
          const ok = canCraft(s, r);
          return h("div", { class: `recipe${r.id === goalRecipe ? " goal" : ""}`, "data-recipe": r.id },
            icon(r.out === "hook" ? "hook" : r.out),
            h("div", {}, h("div", { class: "nm" }, recipeName(r)),
              h("div", { class: "needs" }, Object.entries(r.needs).map(([id, n]) => h("span", { class: (s.inv[id] ?? 0) < n ? "short" : "", title: ITEMS[id].name }, icon(id), `${s.inv[id] ?? 0}/${n}`)))),
            h("button", { class: "btn", disabled: !ok, onclick: () => { cb.craft(r); render(); } }, "Craft"));
        }))));
    } else if (open === "bag") {
      clear(root(), h("div", { class: "panel card" }, head("Backpack", "backpack"),
        Object.keys(s.inv).length ? itemGrid(s.inv, (id) => cb.pickBag(id)) : h("p", { class: "hint" }, "Empty. Throw your hook at floating things!"),
        h("p", { class: "hint" }, "Tap food to eat it. Things in your backpack are lost if you pass out, so keep valuables in a chest.")));
    } else if (open === "chest") {
      const chest = s.raft.objects[ctx]?.items;
      if (!chest) return close();
      clear(root(), h("div", { class: "panel card" }, head("Chest", "chest"),
        h("div", { class: "cols" },
          h("div", {}, h("h3", {}, h("img", { src: iconURL("backpack"), alt: "" }), "Backpack"), itemGrid(s.inv, (id, n) => { cb.move(s.inv, chest, id, n); render(); })),
          h("div", {}, h("h3", {}, h("img", { src: iconURL("chest"), alt: "" }), "Chest"), itemGrid(chest, (id, n) => { cb.move(chest, s.inv, id, n); render(); }))),
        h("div", { style: "display:flex;gap:8px;margin-top:10px;flex-wrap:wrap" },
          h("button", { class: "btn", id: "storeall", onclick: () => { for (const [id, n] of Object.entries(s.inv)) if (ITEMS[id]?.kind !== "tool") cb.move(s.inv, chest, id, n); render(); } }, "Store all"),
          h("button", { class: "btn alt", onclick: () => { for (const [id, n] of Object.entries(chest)) cb.move(chest, s.inv, id, n); render(); } }, "Take all")),
        h("p", { class: "hint" }, "Chest items are always safe. Tap an item to move it.")));
    }
    root().classList.add("show");
  }

  return {
    get open() { return open; },
    show(which, context) { open = which; ctx = context; render(); cb.onOpen?.(); },
    toggle(which, context) { if (open === which) close(); else this.show(which, context); },
    refresh() { if (open) render(); },
    close,
  };
}
