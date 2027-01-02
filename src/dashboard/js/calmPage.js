// The calm layout of Beleggen and Vastgoed (Jarne, 2 Jan: "Een goede, duidelijke, simpele layout"): one answer on top,
// then tabs, and in a tab plain rows that open. Both pages are built from these few parts, so they look the same.
import { h } from "./core.js";

/** What he should know or do now, in one sentence, with at most one button. */
export function answer({ page, title, text, button, note }) {
  return h("div", { class: "panel calm-answer" }, h("h1", { class: "flush calm-page" }, page), h("p", { class: "flush calm-now" }, title), h("p", { class: "flush" }, text),
    button ? h("button", { type: "button", class: "btn btn-primary", onclick: button.go }, button.label) : null, note ? h("p", { class: "flush muted calm-note" }, note) : null);
}

/** Tabs that remember the choice in `state.tab`; what is inside a tab is made when it first opens. */
export function tabs(state, items) {
  if (!items.some((x) => x.id === state.tab)) state.tab = items[0].id;
  const panes = new Map(), buttons = new Map(), box = h("div", { class: "stack" });
  const show = (id, focus) => {
    state.tab = id;
    if (!panes.has(id)) { const pane = h("div", { class: "stack", role: "tabpanel", id: `calm-${state.key}-${id}`, "aria-labelledby": `calm-${state.key}-${id}-tab` }, items.find((x) => x.id === id).make()); panes.set(id, pane); box.append(pane); }
    for (const [k, pane] of panes) pane.hidden = k !== id;
    for (const [k, b] of buttons) { b.setAttribute("aria-selected", String(k === id)); b.tabIndex = k === id ? 0 : -1; }
    if (focus) buttons.get(id).focus();
  };
  const step = (e) => {
    const i = items.findIndex((x) => x.id === state.tab), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); show(items[(to + items.length) % items.length].id, true);
  };
  const bar = h("div", { class: "calm-tabs", role: "tablist", onkeydown: step }, items.map((x) => { const b = h("button", { type: "button", role: "tab", id: `calm-${state.key}-${x.id}-tab`, "aria-controls": `calm-${state.key}-${x.id}`, onclick: () => show(x.id) }, x.label); buttons.set(x.id, b); return b; }));
  show(state.tab);
  return { el: h("div", { class: "stack" }, bar, box), show };
}

/** One row: a name, one line under it, and at the right the single number that matters. Opens to everything else. */
export function row(state, key, title, sub, make, right) {
  const box = h("div", { class: "fold-body" }), put = () => { if (!box.childNodes.length) box.append(...make().flat().filter((n) => n != null)); };
  const el = h("details", { class: "fold calm-row", open: state.open.has(key), ontoggle: (e) => { if (e.currentTarget.open) { put(); state.open.add(key); } else state.open.delete(key); } },
    h("summary", {}, h("span", { class: "calm-row-text" }, h("span", { class: "fold-title" }, title), sub ? h("span", { class: "fold-sub" }, sub) : null), right != null ? h("span", { class: "calm-row-right" }, right) : null), box);
  if (state.open.has(key)) put();
  return el;
}
/** A score out of 100: the number and a short bar. */
export const score = (v) => (v == null ? h("span", { class: "muted" }, "geen score") : h("span", { class: "calm-score" }, h("strong", {}, String(Math.round(v))), h("span", { class: "calm-bar", "aria-hidden": "true" }, h("span", { style: `width:${Math.max(0, Math.min(100, v))}%` })), h("span", { class: "sr-only" }, " van 100 punten")));

/** A titled block with rows. */
export const block = (title, intro, ...rows) => h("div", { class: "panel calm-block" }, h("h2", {}, title), intro ? h("p", { class: "flush muted" }, intro) : null, h("div", { class: "calm-rows" }, rows));
