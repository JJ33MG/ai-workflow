// The heads-up display (DOM over the canvas): goal list top-left, stats top-right, hotbar, action buttons,
// toasts, banner, storm warning, fishing bar, onboarding hand. Icons come from the same drawn textures.
import { h, $, clear } from "./dom.js";
import { iconURL } from "../art/textures.js";
import { ITEMS } from "../logic/items.js";
import { isMuted } from "../audio.js";

const icon = (id, cls = "ic") => h("img", { class: cls, src: iconURL(id), alt: "", draggable: "false" });
const GOAL_ICON = { hook: "crate", gather: "plank", rope: "rope", tiles: "tile", catcher: "catcher", fish: "fish", cook: "grillOn",
  spear: "spear", shark: "fin", chest: "chest", storm: "droplet", bed: "bed", sail: "sail" };

export function createHud(cb) {
  const ui = $("ui");
  const bar = (id, ic, color) => h("div", { class: "bar", id }, icon(ic), h("div", { class: "track" }, h("div", { class: "fill", style: `background:${color}` })));
  clear(ui,
    h("div", { id: "goals", class: "card" }),
    h("div", { id: "stats", class: "card" }, bar("hp", "heart", "#e45a46"), bar("food", "drumstick", "#ee8a3a"), bar("water", "droplet", "#5aa8e0"),
      h("div", { id: "clock" }, h("span", { id: "day" }), h("span", { id: "time" }))),
    h("button", { id: "mute", class: "btn alt live", title: "Sound (M)", onclick: () => cb.onMute() }, icon(isMuted() ? "speakerOff" : "speakerOn")),
    h("div", { id: "toasts" }),
    h("div", { id: "storm", class: "card" }),
    h("div", { id: "banner" }),
    h("div", { id: "hotbar", class: "card live" }),
    h("div", { id: "actions", class: "live" },
      h("button", { id: "bag", class: "btn alt act", onclick: () => cb.onAction("bag") }, icon("backpack"), h("span", {}, "Bag ", h("span", { class: "key" }, "B"))),
      h("button", { id: "craft", class: "btn act", onclick: () => cb.onAction("craft") }, icon("hammer"), h("span", {}, "Craft ", h("span", { class: "key" }, "C"))),
      h("button", { id: "use", class: "btn act off", onclick: () => cb.onAction("use") }, h("img", { class: "ic", id: "useic", src: iconURL("hand"), alt: "" }), h("span", {}, "Use ", h("span", { class: "key" }, "E")))),
    h("div", { id: "fishbar", class: "card" }, h("div", { class: "zone" }), h("div", { class: "mark" })),
    h("div", { id: "stick" }, h("div", { class: "nub" })),
    h("div", { id: "tip", class: "card" }),
    h("div", { id: "hand" }, h("div", { class: "ring" }), h("img", { src: iconURL("hand"), alt: "", style: "width:100%;height:100%" })),
    h("div", { id: "panel", class: "overlay" }),
    h("div", { id: "fade" }));
  // Keep taps on the HUD from reaching the game world.
  for (const id of ["hotbar", "actions", "mute", "panel"]) for (const ev of ["pointerdown", "pointerup"]) $(id).addEventListener(ev, (e) => e.stopPropagation());

  let lastGoal = null, lastHot = "", lastUse = "";
  const hud = {
    goal(goal, progress, next) {
      const g = $("goals");
      const key = `${goal?.id}|${progress}`;
      if (key === lastGoal) return;
      const changed = lastGoal && lastGoal.split("|")[0] !== goal?.id;
      lastGoal = key;
      clear(g,
        goal ? h("div", { class: "now" }, icon(GOAL_ICON[goal.id] ?? "crate"), h("div", {}, goal.text, progress ? h("div", { class: "prog" }, progress) : null))
          : h("div", { class: "now" }, icon("island"), h("div", {}, "Sail to the island", h("div", { class: "prog" }, "Coming in the next update"))),
        next ? h("div", { class: "next" }, "Next: ", next.text) : null);
      if (changed) { g.classList.remove("done-anim"); void g.offsetWidth; g.classList.add("done-anim"); }
    },
    stats(s, day, time) {
      for (const [id, v] of [["hp", s.health], ["food", s.hunger], ["water", s.thirst]]) {
        const el = $(id); el.querySelector(".fill").style.width = `${Math.max(0, v)}%`; el.classList.toggle("low", v < 22);
      }
      $("day").textContent = `Day ${day}`; $("time").textContent = time;
    },
    hotbar(slots, sel) {
      const key = JSON.stringify([slots, sel]);
      if (key === lastHot) return;
      lastHot = key;
      clear($("hotbar"), slots.map((s, i) => h("div", { class: `slot${s.id === sel ? " sel" : ""}`, "data-id": s.id, title: s.id === "hook" ? "Hook" : ITEMS[s.id]?.name ?? s.id, onclick: () => cb.onSlot(s.id) },
        h("span", { class: "k" }, i < 9 ? String(i + 1) : ""), icon(s.icon ?? s.id), s.id !== "hook" && (s.n > 1 || (s.n === 1 && ITEMS[s.id]?.kind !== "tool")) ? h("span", { class: "n" }, String(s.n)) : null)));
    },
    use(active, ic) {
      const key = `${active}|${ic}`;
      if (key === lastUse) return;
      lastUse = key;
      $("use").classList.toggle("off", !active); $("use").classList.toggle("ready", active);
      $("useic").src = iconURL(ic ?? "hand");
    },
    toast(text, ic) {
      const t = h("div", { class: "toast card" }, ic ? icon(ic) : null, text);
      $("toasts").append(t);
      while ($("toasts").children.length > 3) $("toasts").firstChild.remove();
      setTimeout(() => t.remove(), 3300);
    },
    banner(text, small, ms = 3200) {
      const b = $("banner");
      clear(b, text, small ? h("small", {}, small) : null);
      b.classList.add("show");
      clearTimeout(hud._bt); hud._bt = setTimeout(() => b.classList.remove("show"), ms);
    },
    storm(text) { const el = $("storm"); el.classList.toggle("show", !!text); if (text) clear(el, icon("droplet"), text); },
    pulse(id) { for (const el of document.querySelectorAll(".pulse")) el.classList.remove("pulse"); if (id) document.querySelector(id)?.classList.add("pulse"); },
    mute(m) { clear($("mute"), icon(m ? "speakerOff" : "speakerOn")); },
    fade(on) { $("fade").classList.toggle("show", on); },
    fishbar(show, zone, mark) {
      const f = $("fishbar"); f.classList.toggle("show", show);
      if (!show) return;
      const z = f.querySelector(".zone"); z.style.left = `${zone[0] * 100}%`; z.style.width = `${(zone[1] - zone[0]) * 100}%`;
      f.querySelector(".mark").style.left = `${mark * 100}%`;
    },
    // Onboarding gesture: a hand at screen point (x,y) that presses (hold) or not, with a short tip under it.
    hand(p, press, tip) {
      const hd = $("hand"), tp = $("tip");
      if (!p) { hd.classList.remove("show"); tp.classList.remove("show"); return; }
      hd.classList.add("show"); hd.classList.toggle("press", !!press);
      hd.style.left = `${p.x}px`; hd.style.top = `${p.y}px`;
      if (tip) { tp.classList.add("show"); tp.textContent = tip; tp.style.left = `${p.x}px`; tp.style.top = `${p.y + 82}px`; } else tp.classList.remove("show");
    },
  };
  return hud;
}
