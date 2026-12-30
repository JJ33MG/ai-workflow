// The garage screen: six cars in a row, what the one you look at can do, its settings, paint and number. It only draws and
// calls back; the rules are in garage.js. The car itself is the one of the game's scene: look() puts the camera round it.
import { CARS, TUNES, PAINTS, WORLD_KEYS, carOf, setupOf, change, choose, isOpen, missing, goalText, markSeen, barsOf, liveryOf } from "./garage.js";

const h = (tag, props = {}, ...kids) => { const { data, attrs, ...p } = props, e = Object.assign(document.createElement(tag), p); for (const [k, v] of Object.entries(attrs ?? {})) e.setAttribute(k, v); if (data) e.dataset.k = data; e.append(...kids.filter((x) => x != null)); return e; };
const NS = "http://www.w3.org/2000/svg", draw = (box, ...shapes) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); for (const [t, a] of shapes) { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); s.append(e); } return s; };
const WORLD_NAMES = { snow: "Snow", desert: "Desert", autumn: "Autumn", volcano: "Volcano" };
// side views, nose to the right
const SIDE = { pikko: "M3 18V11L9 5 5 4V2H14L15 4H34L44 10 58 12 61 18Z", brakka: "M3 18V10H15L20 3H36L43 10H61V18Z", skarv: "M4 16V13H12L22 3H36L42 10 58 14 61 16V18H4ZM25 6 20 12H38L33 6Z", langfar: "M3 18V9L6 4H9V1H28V4H35L46 10 58 12 61 18Z", bjarg: "M3 17V9H24L25 2H36L43 9H60V17Z", vindra: "M3 17V11L2 7H9L22 6 32 6 42 11 57 13 62 17Z" };
const side = (key) => { const r = key === "skarv" || key === "bjarg" ? 5.6 : 4.8; return draw("0 0 64 24", ["path", { d: SIDE[key], fill: "currentColor", "fill-rule": "evenodd" }], ...[14.5, 50].flatMap((x) => [["circle", { cx: x, cy: 22.8 - r, r: r + 1.3, fill: "var(--ga-hole)" }], ["circle", { cx: x, cy: 22.8 - r, r, fill: "currentColor" }]])); };
const lock = () => draw("0 0 24 24", ["path", { d: "M7 11V8a5 5 0 0 1 10 0v3", fill: "none", stroke: "currentColor", "stroke-width": 2.6 }], ["rect", { x: 4, y: 11, width: 16, height: 11, rx: 1.5, fill: "currentColor" }]);

/**
 * get() the garage state, set(state) saves it, progress() { medals }. onChange(livery) shows this car now (also a closed one that
 * is only looked at), onExit() goes back to where the player came from.
 */
export function makeGarageUI({ get, set, progress, onChange = () => {}, onExit = () => {}, root = document.body }) {
  const box = h("div", { className: "screen", id: "garage" }), body = document.body; root.append(box);
  let at = CARS[0].key, tab = "tune", said = "", hold = 0, holdT = 0, panel = null, cam = null, shown = "", drag = null, turn = 0, since = null, news = [];
  const isUp = () => body.classList.contains("garage"), open = () => isOpen(get(), at);
  const show3d = () => { const l = liveryOf(get(), at), k = JSON.stringify(l); if (k !== shown) { shown = k; onChange(l); } };
  const edit = (what) => { set(change(get(), what, at)); render(); show3d(); };
  function view(key) { at = key; said = ""; const g = choose(get(), key); if (g.car !== get().car) set(g); render(); show3d(); }
  const pick = (cls, on, label, data, fn, ...kids) => { const b = h("button", { type: "button", className: cls + (on ? " on" : ""), data, attrs: { "aria-pressed": String(on), ...(label ? { "aria-label": label } : {}) } }, ...kids); b.onclick = fn; return b; };

  function strip() {
    const g = get(); return h("div", { className: "ga-cars", attrs: { role: "group", "aria-label": "Cars" } }, ...CARS.map((c) => {
      const o = isOpen(g, c.key), n = missing(c.key, progress()); return pick("ga-car" + (o ? "" : " shut"), c.key === at, o ? c.name : `${c.name}, locked, ${goalText(Math.max(1, n))}`, "car-" + c.key, () => view(c.key), side(c.key), o ? h("span", { textContent: c.name }) : h("span", { className: "ga-lock" }, lock(), String(c.medals)), o && news.includes(c.key) ? h("i", { className: "ga-new", textContent: "New" }) : null);
    }));
  }
  const line = (v, cls = "") => { const i = h("i"); i.style.width = Math.round(v * 100) + "%"; return h("div", { className: "ga-bar " + cls }, i, h("u")); };
  function numbers() {
    const b = barsOf(get(), at); return h("div", { className: "ga-nums" },
      ...b.bars.map((x) => h("div", { className: "ga-num", attrs: { role: "img", "aria-label": `${x.name} ${Math.round(x.v * 100)} of 100` } }, h("span", { textContent: x.name }), line(x.v))),
      h("div", { className: "ga-worlds" }, h("span", { textContent: "Grip" }), ...WORLD_KEYS.map((w) => h("div", { attrs: { role: "img", "aria-label": `Grip ${WORLD_NAMES[w]} ${Math.round(b.worlds[w] * 100)} of 100` } }, h("span", { textContent: WORLD_NAMES[w] }), line(b.worlds[w], w)))));
  }
  function tuning() {
    const s = setupOf(get(), at); return h("div", { className: "ga-tune" }, ...TUNES.map((t) => h("div", { className: "ga-set", attrs: { role: "group", "aria-label": t.name } }, h("span", { textContent: t.name }), h("div", { className: "ga-seg" }, ...t.options.map((o) => pick("", s.tune[t.key] === o.key, "", `${t.key}-${o.key}`, () => { said = o.line; edit({ [t.key]: o.key }); }, o.name))))),
      h("p", { className: "ga-said", textContent: said || "Tap a setting to see what it does.", attrs: { "aria-live": "polite" } }));
  }
  function paint() {
    const s = setupOf(get(), at), step = (d) => { const n = setupOf(get(), at).num + d; edit({ num: n > 99 ? 1 : n < 1 ? 99 : n }); };
    const plus = (d, name) => { const b = h("button", { type: "button", data: "num" + d, textContent: d > 0 ? "+" : "−", attrs: { "aria-label": name } }); // hold for the next numbers
      b.onclick = (e) => { if (e.detail === 0 || !hold) step(d); hold = 0; }; b.onpointerdown = () => { stop(); hold = 0; holdT = setTimeout(function go() { hold++; step(d); holdT = setTimeout(go, 90); }, 420); }; return b; };
    return h("div", { className: "ga-paint" }, h("div", { className: "ga-cols", attrs: { role: "group", "aria-label": "Paint" } }, ...PAINTS.map((p) => { const b = pick("ga-col", s.paint === p.key, p.name, "paint-" + p.key, () => edit({ paint: p.key })), i = h("i"); i.style.background = `linear-gradient(115deg,${p.paint} 58%,${p.stripe} 58%)`; b.append(i); return b; })),
      h("div", { className: "ga-no", attrs: { role: "group", "aria-label": "Number" } }, h("span", { textContent: "Number" }), plus(-1, "Lower number"), h("b", { textContent: String(s.num), attrs: { "aria-live": "polite" } }), plus(1, "Higher number")));
  }
  function shut() {
    const c = carOf(at), have = Math.min(c.medals, progress().medals), n = Math.max(1, c.medals - have);
    return h("div", { className: "ga-shut" }, h("b", { textContent: `${goalText(n)} to open it` }), line(have / c.medals, "gold"), h("p", { textContent: `${have} of ${c.medals} medals. Every course has one on each level.` }));
  }
  function stop() { clearTimeout(holdT); }
  function render() {
    const f = document.activeElement, key = box.contains(f) ? f.dataset.k : null, sc = box.querySelector(".ga-more")?.scrollTop ?? 0, c = carOf(at), g = get(), o = isOpen(g, at);
    const tabs = h("div", { className: "ga-tabs", attrs: { role: "group", "aria-label": "Settings" } }, ...[["tune", "Tuning"], ["paint", "Paint"]].map(([k, name]) => pick("", tab === k, "", "tab-" + k, () => { tab = k; render(); }, name)));
    const done = h("button", { type: "button", className: "go main", data: "done" }, h("div", {}, h("b", { textContent: "Done" }), h("span", { textContent: `You drive the ${carOf(g.car).name}` }))); done.onclick = exit;
    panel = h("div", { className: "ga-panel" }, h("div", { className: "ga-head" }, h("h2", { textContent: c.name }), h("span", { textContent: c.kind }), h("p", { textContent: c.line })), strip(), numbers(), h("div", { className: "ga-more" }, ...(o ? [tabs, tab === "tune" ? tuning() : paint()] : [shut()])), done);
    box.replaceChildren(panel); box.querySelector(".ga-more").scrollTop = sc; edge(); if (key) box.querySelector(`[data-k="${key}"]`)?.focus({ preventScroll: true });
  }
  /** More below than fits: the last lines fade, so it shows that it scrolls. */
  function edge() { const m = box.querySelector(".ga-more"); if (!m) return; m.onscroll = edge; m.classList.toggle("fade", m.scrollHeight - m.scrollTop - m.clientHeight > 3); }
  addEventListener("resize", edge); document.fonts?.ready.then(edge);
  function exit() { hide(); onExit(); }
  function show() {
    const g = get(); news = g.open.filter((k) => !g.seen.includes(k)); if (news.length) set(markSeen(g)); body.classList.remove("title", "race", "over", "career"); body.classList.add("garage"); at = g.car; said = ""; tab = "tune"; turn = 0; since = null; shown = ""; render(); show3d();  // the badges stay as long as this visit
  }
  function hide() { if (!isUp()) return; stop(); body.classList.remove("garage"); at = get().car; show3d(); box.replaceChildren(); cam?.clearViewOffset(); cam = null; }

  // keys: left and right inside a row, up and down between the rows; nothing reaches the game behind
  addEventListener("keydown", (e) => {
    if (!isUp() || e.code === "KeyM" || e.ctrlKey || e.metaKey || e.altKey) return; e.stopPropagation(); const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.code]; if (!d) return; e.preventDefault();
    const f = document.activeElement, all = [...box.querySelectorAll("button")], row = (b) => b.closest("[role=group]") ?? b; if (!box.contains(f)) { box.querySelector(".ga-car.on").focus(); return; }
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") { const r = [...row(f).querySelectorAll("button")]; r[(r.indexOf(f) + d + r.length) % r.length]?.focus(); return; }
    const rows = [...new Set(all.map(row))], n = rows[(rows.indexOf(row(f)) + d + rows.length) % rows.length]; (n.matches("button") ? n : n.querySelector(".on") ?? n.querySelector("button")).focus();
  }, true);
  // drag beside the panel turns the car
  box.addEventListener("pointerdown", (e) => { if (e.target === box) { drag = e.clientX; box.setPointerCapture?.(e.pointerId); } }); box.addEventListener("pointermove", (e) => { if (drag != null) { turn -= (e.clientX - drag) * 0.009; drag = e.clientX; } });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { drag = null; stop(); });

  return {
    show, hide, box, get open() { return isUp(); }, get car() { return at; },
    /** Camera at angle `a` of the car at { x, y, z }; the car turns (see turn()) and stays in the middle of the free part of the screen. Call every frame while open, after the game's own camera; hide() undoes the offset. */
    /** Heading of the car on its turntable for a camera that stands at angle `a`. */
    turn(a, clock) { return a - 0.62 - turn - (clock - (since ??= clock)) * 0.22; },
    look(camera, P, clock, a = P.h + 0.62) {
      cam = camera; const w = innerWidth, H = innerHeight, r = panel?.getBoundingClientRect(), tall = w / H < 0.75, x0 = tall ? 0 : r?.right ?? 0, h0 = tall ? 34 : 0, h1 = tall ? r?.top ?? H : H, fw = Math.max(80, w - x0), fh = Math.max(80, h1 - h0);
      const fov = 30, need = Math.max(5.1 / (2 * Math.tan(fov * Math.PI / 360) * fw / H), 2.7 / (2 * Math.tan(fov * Math.PI / 360) * fh / H)) + 1.6;
      camera.up.set(0, 1, 0); camera.position.set(P.x + Math.sin(a) * need, P.y + 0.75 + need * 0.2, P.z + Math.cos(a) * need); camera.lookAt(P.x, P.y + 0.68, P.z); camera.fov = fov; camera.setViewOffset(w, H, -(x0 + fw / 2 - w / 2), -((h0 + h1) / 2 - H / 2), w, H); camera.updateProjectionMatrix();
    },
  };
}

export const CSS = `
.garage #garage{display:block;pointer-events:auto;touch-action:none}
.ga-panel{--ga-hole:#0f2331;position:absolute;left:0;top:0;bottom:0;width:min(33em,52vw);display:flex;flex-direction:column;justify-content:center;gap:clamp(8px,1.8vh,18px);padding:calc(var(--st) + .4em) .6em calc(var(--sb) + .4em) calc(var(--sl) + .8em);background:rgba(9,22,34,.92);animation:in .3s cubic-bezier(.2,.9,.3,1) both}
.ga-panel::after{content:"";position:absolute;left:100%;top:0;bottom:0;width:48px;background:linear-gradient(90deg,rgba(9,22,34,.92),rgba(9,22,34,0));pointer-events:none}
.ga-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 .7em}.ga-head h2{font:italic 700 clamp(34px,8.4vmin,76px)/.9 "Barlow Condensed";letter-spacing:-.02em}.ga-head span{font:italic 700 1.4em/1 "Barlow Condensed";color:var(--ice)}.ga-head p{flex-basis:100%;font-size:1.2em;line-height:1.25;margin-top:.15em}
.ga-panel button{border:0;cursor:pointer;color:var(--cream);font:inherit}.ga-panel button:focus-visible{outline:3px solid var(--gold);outline-offset:1px;position:relative;z-index:1}
.ga-cars{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.ga-car{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.2em;min-width:0;min-height:48px;padding:.4em .2em .35em;background:var(--ga-hole);border-bottom:3px solid transparent!important}.ga-car>svg{width:min(100%,4.4em);display:block}.ga-car span{font-size:1em;line-height:1.1}.ga-car:hover{--ga-hole:#1b3c52}
.ga-car.on{--ga-hole:var(--cream);color:var(--ink)!important;border-bottom-color:var(--coral)!important}.ga-car.shut>svg{opacity:.5}.ga-lock{display:flex;align-items:center;gap:.25em;color:var(--gold)}.ga-lock svg{width:.95em}.ga-car.on .ga-lock{color:var(--ink)}
.ga-new{position:absolute;right:-2px;top:-.5em;background:var(--coral);color:var(--cream);font:italic 700 1em/1 "Barlow Condensed";padding:.12em .35em}
.ga-nums{display:grid;grid-template-columns:1fr 1fr;gap:.5em 1.4em}.ga-num span{display:block;font-size:1.1em;line-height:1.1;margin-bottom:.22em}
.ga-bar{position:relative;height:8px;background:rgba(248,241,226,.2);transform:skewX(-14deg)}.ga-bar i{position:absolute;inset:0 auto 0 0;background:var(--cream);transition:width .25s}.ga-bar u{position:absolute;left:55%;top:-2px;bottom:-2px;width:2px;background:rgba(9,22,34,.85);box-shadow:1px 0 0 rgba(248,241,226,.5)}
.ga-bar.snow i{background:var(--ice)}.ga-bar.desert i{background:#f0b06a}.ga-bar.autumn i{background:#e0783a}.ga-bar.volcano i{background:var(--coral)}.ga-bar.gold{height:10px}.ga-bar.gold i{background:var(--gold)}.ga-bar.gold u{display:none}
.ga-worlds{grid-column:1/-1;display:grid;grid-template-columns:auto repeat(4,minmax(0,1fr));gap:0 .9em;align-items:end}.ga-worlds>span{font:italic 700 1.3em/1 "Barlow Condensed";color:var(--ice)}.ga-worlds div>span{display:block;font-size:1em;line-height:1.1;margin-bottom:.22em}
.ga-more{display:flex;flex-direction:column;gap:.7em;flex:0 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(248,241,226,.5) transparent;padding:4px}
.ga-tabs{display:flex;gap:4px;padding-left:4px;flex:none}.ga-tabs button{min-height:40px;padding:.4em 1.3em;background:rgba(24,52,72,.95);font:italic 700 1.2em/1 "Barlow Condensed";transform:skewX(-8deg)}
.ga-tabs .on,.ga-seg .on{background:var(--cream)!important;color:var(--ink)!important}
.ga-tune{display:grid;gap:.45em}.ga-set{display:grid;grid-template-columns:6.4em minmax(0,1fr);align-items:center;gap:.5em}.ga-set>span{font-size:1.15em}.ga-seg{display:flex;gap:3px;padding:0 3px}.ga-seg button{flex:1 1 0;min-width:0;min-height:40px;padding:.3em .2em;background:rgba(24,52,72,.95);font-size:1.1em;transform:skewX(-8deg)}.ga-seg button:hover,.ga-tabs button:hover{background:rgba(38,76,102,.95)}
.ga-more.fade{-webkit-mask:linear-gradient(#000 calc(100% - 34px),transparent);mask:linear-gradient(#000 calc(100% - 34px),transparent)}
.ga-said{font-size:1.15em;line-height:1.25;min-height:1.25em;color:var(--ice)}
.ga-paint{display:grid;gap:.9em}.ga-cols{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;max-width:24em}.ga-col{height:44px;padding:4px;background:rgba(24,52,72,.95)}.ga-col i{display:block;height:100%}.ga-col.on{background:var(--cream)}
.ga-no{display:flex;align-items:center;gap:.6em}.ga-no span{font-size:1.15em;margin-right:.6em}.ga-no b{font:italic 700 2.4em/1 "Barlow Condensed";width:1.5em;text-align:center;font-variant-numeric:tabular-nums}.ga-no button{width:46px;height:44px;background:rgba(24,52,72,.95);font-size:1.8em;line-height:1}
.ga-shut{padding:.3em 0;max-width:28em}.ga-shut b{display:block;font:italic 700 2em/1 "Barlow Condensed";color:var(--gold);margin-bottom:.45em}.ga-shut p{font-size:1.15em;line-height:1.3;margin-top:.6em}
.ga-panel .go{flex:none;min-width:0;width:min(100%,21em)}
@media (max-height:800px) and (min-aspect-ratio:3/4){.ga-panel{gap:9px}.ga-tune{gap:.3em}.ga-more{gap:.5em}.ga-panel .go{padding:.35em 1.4em .4em 1em}.ga-panel .go div{display:flex;align-items:baseline;gap:.8em}}
@media (max-height:640px) and (min-aspect-ratio:3/4){.ga-panel{width:min(44em,62vw);gap:7px;padding-top:max(8px,env(safe-area-inset-top));padding-bottom:max(8px,env(safe-area-inset-bottom))}.ga-head h2{font-size:clamp(26px,7.4vmin,44px)}.ga-head p{flex-basis:auto;margin:0;font-size:1.08em}.ga-head span{font-size:1.2em}.ga-car{min-height:44px;padding:.25em .2em .2em}.ga-car>svg{width:min(100%,3.7em)}.ga-tabs button{min-height:34px}.ga-more{gap:6px}.ga-tune{grid-template-columns:1fr 1fr;gap:4px 14px}.ga-set{grid-template-columns:minmax(0,1fr);gap:1px}.ga-set>span{font-size:1.05em;line-height:1.1}.ga-seg button{min-height:32px}.ga-said{grid-column:1/-1;font-size:1.05em}.ga-panel .go{padding:.3em 1.4em .34em 1em}.ga-panel .go div{display:flex;align-items:baseline;gap:.8em}.ga-panel .go b{font-size:1.5em}.ga-paint{grid-template-columns:minmax(0,1.5fr) auto;align-items:center}.ga-no{flex-wrap:wrap;gap:.3em;justify-content:center}.ga-no span{flex-basis:100%;text-align:center;margin:0}.ga-col{height:38px}}
@media (max-height:430px) and (min-aspect-ratio:3/4){.ga-more{position:relative}.ga-panel{gap:5px}.ga-nums{grid-template-columns:repeat(4,minmax(0,1fr));gap:.3em 1.1em}.ga-nums .ga-worlds{grid-column:1/-1}.ga-seg button,.ga-tabs button{min-height:clamp(32px,10.2vh,40px)}.ga-said{position:absolute;left:14em;right:0;top:.85em}.ga-panel .go{min-height:40px}}
@media (max-aspect-ratio:3/4){.ga-panel{top:auto;width:100%;max-height:68%;justify-content:flex-end;gap:12px;padding:16px var(--sr) calc(var(--sb) + 4px) var(--sl);background:linear-gradient(rgba(9,22,34,.80),rgba(9,22,34,.95) 12%)}.ga-panel .go{width:100%}.ga-panel::after{display:none}.ga-cols{max-width:none}}
@media (max-aspect-ratio:3/4) and (max-height:740px){.ga-panel{max-height:74%;gap:7px;padding-top:9px}.ga-head h2{font-size:32px}.ga-head p{flex-basis:auto;font-size:1.05em}.ga-nums{gap:.35em 1em}.ga-more{gap:.35em;position:relative}.ga-said{position:absolute;left:12.5em;right:0;top:.5em;font-size:1.05em}.ga-tune{gap:.25em}.ga-panel .go{padding:.35em 1.4em .4em 1em}}
@media (prefers-reduced-motion:reduce){.ga-panel{animation:none}.ga-bar i{transition:none}}
`;
