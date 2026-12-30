// The front page (what this game is: a season or a single race), the course picker for single races and the starting grid after
// qualifying. Only draws and calls back. One click on Season is driving. Classes and ids start with fr-.
import { formatTime, LEVELS, LEVEL_KEYS } from "./logic.js";
import { ROUNDS, PROMOTED, POINTS, MONTHS, eventOf, standings } from "./career.js";
import { COURSES, ORDER, WORLDS } from "./courses.js";
import { who } from "./drivers.js";
import { carOf, hasNew } from "./garage.js";

const NTH = ["1st", "2nd", "3rd", "4th", "5th"], val = (x) => (typeof x === "function" ? x() : x), isTime = (x) => Number.isFinite(x) && x > 0;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const div = (cls, ...kids) => el("div", { className: cls }, ...kids), span = (cls, text) => el("span", { className: cls, textContent: text });
const svg = (inner) => { const t = document.createElement("template"); t.innerHTML = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true">${inner}</svg>`; return t.content.firstChild; }; // only the fixed drawings below
const ICON = {
  clock: '<circle cx="16" cy="18.5" r="10"/><path d="M12.5 3.5h7M16 4v4M16 18.5l4.5-4.5M25 8.5l2.5 2.5"/>',
  flag: '<path d="M7 3v27M7 5h20v14H7"/><path d="M7 5h5v4.7H7zM17 5h5v4.7h-5zM12 9.7h5v4.6h-5zM22 9.7h5v4.6h-5zM7 14.3h5V19H7zM17 14.3h5V19h-5z" fill="currentColor" stroke="none"/>',
  medal: '<path d="M10 2.5l4 8M22 2.5l-4 8"/><circle cx="16" cy="20" r="9"/><path d="m16 14.5 1.7 3.5 3.8.5-2.8 2.6.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.6 3.8-.5z" fill="currentColor" stroke="none"/>',
};
export const STEPS = [
  { icon: "clock", title: "Qualify", text: "One timed run. Your time sets your grid place." },
  { icon: "flag", title: "Race", text: `Beat 4 rivals. Up to ${POINTS[0]} points.` },
  { icon: "medal", title: "Win medals", text: "Medals open new cars. Tune them." },
];

/** What the page says, without any drawing. next: what nextRace() gives, with `grid` once the qualifying of that round is done. */
export function frontText(career, level = "beginner", next = null) {
  const n = career?.results.length ?? 0, start = next?.grid?.order?.indexOf("player") ?? -1, running = !!career && (n > 0 || career.season > 1 || start >= 0);
  if (!running) return { running, title: "Season", sub: `${ROUNDS[level]} rallies, 4 rivals. Score points: the top ${PROMOTED} move up.`, note: "Short rally races on snow, sand, leaves and lava." };
  const total = career.calendar.length, over = n >= total, place = NTH[standings(career).find((x) => x.id === "player").place - 1], name = `Season ${career.season}, ${LEVELS[career.level].name}`;
  if (over) return { running, title: "Season is over", sub: `You finished ${place}. See the champion.`, note: name };
  const round = `Round ${n + 1} of ${total}, ${eventOf(career.calendar[n]).name}`, at = n ? `. You are ${place}` : "";
  return { running, note: `${name}, ${MONTHS[n]}`, ...(start >= 0 ? { title: `Continue: race, you start ${NTH[start]}`, sub: round + at } : { title: "Continue: qualify", sub: round + at }) };
}
/** The rows of the grid from { order, times }. cars may name or paint a car differently: { player: { name, color, number } }. */
export function gridRows(grid, cars = {}) {
  return grid.order.map((id, i) => { const d = who(id), c = cars[id] ?? {}; return { id, me: id === "player", name: c.name ?? d?.name ?? `Rival ${i + 1}`, color: c.color ?? d?.livery.paint ?? "#828c94", number: c.number ?? d?.num ?? "", time: isTime(grid.times?.[i]) ? grid.times[i] : null }; });
}
export function gridText(rows) {
  const i = rows.findIndex((x) => x.me), gap = (a, b) => (a?.time && b?.time ? Math.abs(a.time - b.time).toFixed(2) : null);
  if (i < 0) return { title: "Starting grid", sub: "" };
  const g = gap(rows[i], rows[i === 0 ? 1 : i - 1]), ahead = rows[i - 1]?.name;
  return { title: `You start ${NTH[i]}`, sub: i === 0 ? (g ? `Fastest, by ${g} s.` : "Fastest of all.") : !rows[i].time ? "No time in qualifying." : g ? `${g} s behind ${ahead}.` : `Behind ${ahead}.` };
}

/**
 * Callbacks: onSeason(), onSingle(kind) (a course of courses.js or "daily"), onCalendar(), onGarage(), setLevel(key), setQualify(bool).
 * Values, read again at every drawing: level(), qualify(), best(kind) (seconds, or an object with time), medal(kind), career(), nextRace().
 * Optional: garage (the garage state, for its car and "New car"), touch (true on a touch screen), letters ("W A S D"), root.
 */
export function makeFrontUI({ onSeason, onSingle, onCalendar, onGarage, level, setLevel, qualify, setQualify, best = () => null, medal = () => null, career = () => null, nextRace = () => null, garage = null, touch = false, letters = "W A S D", root = document.body }) {
  const box = el("div", { id: "front", className: "screen" }), grid = el("div", { id: "grid", className: "screen" }), body = document.body; root.append(box, grid);
  let help = false, main = null, shownAt = 0, view = "home";
  const open = () => (body.classList.contains("front") ? box : body.classList.contains("grid") ? grid : null);
  const click = (b, fn) => { b.onclick = () => { if (open()) fn(); }; return b; };
  const away = (fn, ...a) => () => { hide(); fn(...a); }; // the page is gone before the game takes over
  const go = (cls, title, sub, fn) => click(el("button", { type: "button", className: "go " + cls }, div("", el("b", { textContent: title }), span("", sub))), fn);

  // No key reaches the driving keys while one of these screens is open, except M. Arrows walk over the buttons. A key still held from driving does nothing.
  document.addEventListener("keydown", (e) => {
    const at = open(); if (!at || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code !== "KeyM") e.stopPropagation();
    const press = ["Space", "Enter", "NumpadEnter"].includes(e.code) || (at === grid && e.code === "KeyR"), on = document.activeElement, mine = at.contains(on) && on.tagName === "BUTTON";
    if (press) { if (e.repeat || (at === grid && performance.now() - shownAt < 400)) e.preventDefault(); else if (on === body || !on) { e.preventDefault(); main?.click(); } return; }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.code]; if (!step) return; e.preventDefault(); if (e.repeat && performance.now() - shownAt < 1000) return;
    const all = [...at.querySelectorAll("button")]; (mine ? all[(all.indexOf(on) + step + all.length) % all.length] : main)?.focus();
  });

  const steps = () => el("ol", { className: "fr-steps", id: "fr-steps" }, ...STEPS.map((s, i) => el("li", {}, div("fr-ico", svg(ICON[s.icon])), div("", el("b", { textContent: `${i + 1} ${s.title}` }), span("", s.text)))));
  const levels = () => { const s = div("fr-lv", ...LEVEL_KEYS.map((k) => { const on = k === val(level), b = el("button", { type: "button", className: on ? "on" : "", textContent: LEVELS[k].name }); b.setAttribute("aria-pressed", String(on)); b.dataset.k = k; return click(b, () => { setLevel(k); if (open() === box) draw(`[data-k=${k}]`); }); })); s.setAttribute("role", "group"); s.setAttribute("aria-label", "Level"); return s; };
  const small = (title, sub, fn, cls = "") => click(el("button", { type: "button", className: "fr-small " + cls }, el("b", { textContent: title }), sub && span("", sub)), fn);
  const keys = () => (val(touch) ? el("p", { className: "fr-keys", textContent: "Hold left or right to steer, both to slide. Hold a pedal in a corner to brake." }) : el("p", { className: "fr-keys" }, el("kbd", { textContent: "↑ ← ↓ →" }), " or ", el("kbd", { textContent: val(letters) }), " drive, ", el("kbd", { textContent: "Space" }), " slide, ", el("kbd", { textContent: "R" }), " restart"));

  function home() {
    const t = frontText(val(career), val(level), val(nextRace)), g = val(garage), fresh = !!g && hasNew(g);
    main = go("main", t.title, t.sub, away(onSeason));
    const how = t.running && small("How it works", "", () => { help = !help; draw(".fr-how"); }, "fr-how"); if (how) { how.setAttribute("aria-expanded", String(help)); if (help) how.setAttribute("aria-controls", "fr-steps"); }
    box.className = "screen fr-home" + (t.running ? " fr-back" : "");
    box.replaceChildren(div("fr-top", el("h1", { className: "sh" }, "Nordlight ", span("", "Rally")), el("p", { className: "fr-say", textContent: t.note })),
      div("fr-menu", !t.running && levels(), div("fr-two", main, go("fr-one", "Single race", `${ORDER.length} courses, any level.`, () => { view = "single"; draw(); })), (!t.running || help) && steps(),
        div("fr-row", small("Garage", fresh ? "New car" : g ? carOf(g.car).name : "", away(onGarage), fresh ? "fr-new" : ""), small(t.running ? "Standings" : "Calendar", "", away(onCalendar)), how), keys()));
  }
  /** One tap on a course starts the race there. All twelve are in view, a column (or on a phone upright: a block) per world. */
  function single() {
    const course = (k, name, note) => {
      const b = best(k), time = isTime(b?.time ?? b) ? b?.time ?? b : null, m = medal(k), dot = m && span("fr-medal " + m, "");
      const e = el("button", { type: "button", className: "fr-course" + (k === "daily" ? " daily" : "") }, div("", el("b", { textContent: name }), span(time ? "fr-best" : "fr-note", time ? `Best ${formatTime(time)}` : note)), dot); if (m) e.setAttribute("aria-label", `${name}, ${m} medal${time ? `, best ${formatTime(time)}` : ""}`); return click(e, away(onSingle, k));
    };
    const q = !!val(qualify), sw = el("button", { type: "button", className: "fr-switch" + (q ? " on" : "") }, el("i"), el("b", { textContent: "Qualify first" })); sw.setAttribute("role", "switch"); sw.setAttribute("aria-checked", String(q)); click(sw, () => { setQualify(!q); if (open() === box) draw(".fr-switch"); });
    box.className = "screen fr-single";
    box.replaceChildren(div("fr-bar", el("h2", { textContent: "Single race" }), small("Back", "", () => { view = "home"; draw(".fr-one"); }, "fr-backb"), levels(), sw),
      div("fr-worlds", ...Object.entries(WORLDS).map(([w, name]) => { const s = el("section", { className: "fr-w " + w }, el("h3", { textContent: name }), ...ORDER.filter((k) => COURSES[k].world === w).map((k) => course(k, COURSES[k].name, COURSES[k].moment))); return s; })), course("daily", "Today’s stage", "A new course every day, the same for everyone"));
    main = box.querySelector(".fr-course");
  }
  function draw(focus) { (view === "single" ? single : home)(); (focus ? box.querySelector(focus) : view === "single" ? main : null)?.focus({ preventScroll: true }); }
  const only = (cls) => { body.classList.remove("title", "race", "over", "career", "garage", "front", "grid"); body.classList.add(cls); shownAt = performance.now(); };
  /** where: "home" (default) or "single" (the course picker, for example after a single race). */
  function show(where) { view = where === "single" ? "single" : "home"; help = false; grid.replaceChildren(); only("front"); draw(); }
  function hide() { body.classList.remove("front", "grid"); box.replaceChildren(); grid.replaceChildren(); main = null; }
  /** Draw again when something changed while the page is open (a first touch, the letters of the keyboard, a new car). */
  function refresh() { if (open() !== box) return; const i = [...box.querySelectorAll("button")].indexOf(document.activeElement); draw(); if (i > 0) box.querySelectorAll("button")[i]?.focus({ preventScroll: true }); }

  /** After qualifying. grid: { order, times } of nextRace(). title: for example "Round 3 of 8, Mail Train Rally". onStart: the race starts now. */
  function showGrid({ grid: g, title = "Qualifying", cars = {}, onStart }) {
    const rows = gridRows(g, cars), t = gridText(rows), t0 = rows[0]?.time; box.replaceChildren(); only("grid");
    const light = (hex) => { const n = parseInt(String(hex).slice(1), 16); return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140; };
    main = go("main", "Start the race", rows[0]?.me ? "Stay in front" : "Time to overtake", () => { if (performance.now() - shownAt < 400) return; hide(); onStart(); });
    const list = el("ol", { className: "fr-grid" }, ...rows.map((x, i) => { const no = span("fr-no", String(x.number)); no.style.background = x.color; no.style.color = light(x.color) ? "#0b1a24" : "#fff";
      return el("li", { className: x.me ? "me" : "" }, span("fr-p", String(i + 1)), no, el("b", { textContent: x.name }), span("fr-t", !x.time ? "No time" : i === 0 || !t0 ? formatTime(x.time) : `+${(x.time - t0).toFixed(2)}`)); })); list.setAttribute("aria-label", "Starting grid");
    grid.replaceChildren(div("fr-left", div("", span("fr-lab", title), el("h2", { textContent: t.title }), el("p", { textContent: t.sub })), main), div("fr-right", el("h3", { textContent: "Starting grid" }), list));
  }
  return { show, hide, refresh, showGrid, get open() { return !!open(); }, box, grid };
}

export const CSS = `
.front #front{display:flex}.grid #grid{display:grid}
#front{pointer-events:auto;flex-direction:column;justify-content:space-between;gap:.6em;padding:var(--st) var(--sr) var(--sb) calc(var(--sl) + .5em);background:linear-gradient(90deg,rgba(9,22,34,.80),rgba(9,22,34,.52) 44%,transparent 66%)}
#front.fr-single{justify-content:center;gap:clamp(6px,1.8vmin,14px);background:rgba(9,22,34,.74)}
#front h1{font:italic 700 clamp(38px,11.5vmin,104px)/.86 "Barlow Condensed";letter-spacing:-.025em}#front h1 span{display:inline;padding:0}
#front p{line-height:1.25}.fr-say{font-size:1.3em;margin-top:.62em;text-shadow:0 1px 6px rgba(6,16,26,.8)}
.fr-menu{display:flex;flex-direction:column;gap:clamp(7px,1.7vmin,13px);width:min(100%,43em)}
#front button{font-family:inherit}#front button:focus-visible,#grid button:focus-visible{outline:3px solid var(--gold);outline-offset:-3px}
.fr-lab{display:block;font-size:1.2em;color:var(--ice)}
.fr-lv{display:flex;gap:4px;padding-left:3px}.fr-lv button{border:0;cursor:pointer;min-height:40px;padding:.4em 1em;color:var(--cream);background:rgba(9,24,36,.84);font:italic 700 1.15em/1 "Barlow Condensed";transform:skewX(-8deg)}.fr-lv button:hover{background:rgba(24,52,72,.95)}.fr-lv .on,.fr-lv .on:hover{background:var(--cream);color:var(--ink)}
.fr-two{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:6px}#front .go{min-width:0;align-items:flex-start;padding:.7em 1.5em .75em 1em}#front .go:hover{transform:none;filter:brightness(1.12)}#front .go b{font-size:2.1em}#front .go span{display:block;font-size:1.08em;line-height:1.2;margin-top:.2em;opacity:1}#front .go span,#front .go b,.fr-steps span,#grid p{text-wrap:balance}.fr-one{background:rgba(9,24,36,.88)}
.fr-steps{list-style:none;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;border-top:3px solid var(--coral)}.fr-steps li{display:flex;gap:.6em;align-items:flex-start;padding:.6em .7em .65em;background:rgba(9,24,36,.80)}
.fr-steps b{display:block;font:italic 700 1.3em/1.1 "Barlow Condensed";color:var(--gold)}.fr-steps span{display:block;font-size:1.02em;line-height:1.2}.fr-ico{flex:none;width:2.3em;color:var(--cream)}.fr-ico svg{display:block;width:100%}
.fr-row{display:flex;flex-wrap:wrap;gap:5px}.fr-small{display:flex;align-items:center;gap:.6em;border:0;cursor:pointer;min-height:40px;padding:.3em 1em;color:var(--cream);background:rgba(9,24,36,.84);font-size:1em}.fr-small:hover{background:rgba(24,52,72,.95)}.fr-small b{font:italic 700 1.2em/1 "Barlow Condensed"}.fr-new span{color:var(--gold)}.fr-how{background:none;text-decoration:underline;text-underline-offset:.25em;text-shadow:0 1px 6px rgba(6,16,26,.9)}
.fr-keys{font-size:1.05em;text-shadow:0 1px 5px rgba(6,16,26,.9)}.fr-keys kbd{font:inherit;padding:0 .4em;background:rgba(9,24,36,.7);border-radius:3px}
.fr-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 1.2em;padding-right:50px}.fr-bar h2{font:italic 700 clamp(30px,8vmin,64px)/.9 "Barlow Condensed";letter-spacing:-.02em}
.fr-switch{display:flex;align-items:center;gap:.6em;min-height:40px;padding:.2em .4em;border:0;background:none;color:var(--cream);cursor:pointer;font-size:1em}.fr-switch b{font:italic 700 1.2em/1 "Barlow Condensed"}.fr-switch i{position:relative;width:2.9em;height:1.5em;background:rgba(248,241,226,.28);transform:skewX(-8deg)}.fr-switch i::after{content:"";position:absolute;left:3px;top:3px;bottom:3px;width:1.15em;background:var(--cream);transition:left .15s}.fr-switch.on i{background:var(--teal)}.fr-switch.on i::after{left:calc(100% - 1.15em - 3px)}
.fr-worlds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.fr-w{display:grid;gap:4px;align-content:start;--w:#bfe9f2}.fr-w.desert{--w:#f0b070}.fr-w.autumn{--w:#e0803a}.fr-w.volcano{--w:#f2553d}.fr-w h3{font:italic 700 1.35em/1 "Barlow Condensed";color:var(--w)}
.fr-course{display:flex;align-items:center;gap:.5em;justify-content:space-between;width:100%;border:0;border-left:4px solid var(--w,var(--cream));cursor:pointer;text-align:left;min-height:44px;padding:.5em .7em;color:var(--cream);background:rgba(9,24,36,.88);font-size:1em}.fr-course:hover{background:rgba(24,52,72,.98)}.fr-course b{display:block;font:italic 700 1.35em/1.05 "Barlow Condensed"}.fr-course span{display:block;font-size:1em;line-height:1.15;margin-top:.1em}.fr-w .fr-course{min-height:4.4em}
.fr-best{color:var(--ice);font-variant-numeric:tabular-nums}.fr-course .fr-medal{flex:none;width:1.4em;height:1.4em;margin:0;border-radius:50%}.fr-medal.gold{background:var(--gold)}.fr-medal.silver{background:var(--silver)}.fr-medal.bronze{background:var(--bronze)}
.fr-course.daily{width:min(100%,calc(50% - 5px))}
#grid{pointer-events:auto;grid-template-columns:minmax(0,.8fr) minmax(0,1fr);gap:0 clamp(18px,4vw,64px);align-items:center;padding:var(--st) var(--sr) var(--sb) calc(var(--sl) + .8em);background:linear-gradient(90deg,rgba(9,22,34,.88),rgba(9,22,34,.62));animation:fr-in .25s both}@keyframes fr-in{from{opacity:0}}
.fr-left{display:flex;flex-direction:column;gap:1.1em;min-width:0}#grid h2{font:italic 700 clamp(38px,11vmin,96px)/.88 "Barlow Condensed";letter-spacing:-.02em;margin:.08em 0 .15em}#grid p{font-size:1.3em;line-height:1.3}#grid .go{min-width:0;width:min(100%,21em)}
.fr-right{min-width:0;max-width:44em}#grid h3{font:italic 700 1.35em/1 "Barlow Condensed";color:var(--ice);margin-bottom:.5em}
.fr-grid{list-style:none;padding:0;display:grid;gap:4px}.fr-grid li{display:flex;align-items:center;gap:.7em;padding:.5em .9em;min-height:2.9em;background:rgba(9,24,36,.80);width:91%}.fr-grid li:nth-child(even){margin-left:9%}.fr-grid .me{background:rgba(29,138,146,.85)}
.fr-p{font:italic 700 1.6em/1 "Barlow Condensed";width:.8em;text-align:center;flex:none}.fr-no{font:italic 700 1.1em/1.5 "Barlow Condensed";width:1.75em;min-height:1.5em;text-align:center;transform:skewX(-8deg);flex:none}.fr-grid .me .fr-no{background:var(--cream)!important;color:var(--ink)!important}#grid .go:hover{transform:none;filter:brightness(1.12)}.fr-grid b{flex:1;min-width:0;font:italic 700 1.4em/1.05 "Barlow Condensed"}.fr-t{font-size:1.15em;font-variant-numeric:tabular-nums;flex:none}
@media (max-height:520px) and (min-aspect-ratio:3/4){.fr-menu{width:min(66%,46em)}.fr-say{font-size:1.15em;margin-top:.5em}#front .go{padding:.45em 1.4em .5em .9em}#front .go b{font-size:1.7em}.fr-steps li{padding:.4em .55em .45em}.fr-ico{width:1.9em}.fr-grid li{min-height:0;padding:.42em .9em}.fr-w .fr-course{min-height:44px;padding:.25em .7em}.fr-worlds .fr-note{display:none}.fr-bar{gap:6px 1em}}
@media (max-aspect-ratio:3/4){#front.fr-home{background:linear-gradient(rgba(9,22,34,.72),transparent 27%,transparent 38%,rgba(9,22,34,.86) 62%)}#front h1{font-size:clamp(38px,12.6vw,84px);padding-right:50px}
.fr-steps li{flex-direction:column;gap:.3em;padding:.5em .55em .55em}.fr-ico{width:1.9em}.fr-lv button{flex:1;padding:.4em .3em}.fr-two{grid-template-columns:minmax(0,1.75fr) minmax(0,1fr)}.fr-row .fr-small{flex:1;justify-content:center;padding:.3em .4em}.fr-keys{text-align:center}#front .go{padding:.6em 1.2em .65em .8em}#front .go b{font-size:1.75em}
.fr-worlds{grid-template-columns:repeat(2,minmax(0,1fr))}.fr-worlds .fr-note{display:none}.fr-w .fr-course{min-height:46px}.fr-bar{padding:0}.fr-bar .fr-lv{flex:1 0 100%;order:3}.fr-switch{order:4}.fr-course.daily{width:100%}
.grid #grid{display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:1em;background:linear-gradient(rgba(9,22,34,.85),rgba(9,22,34,.62))}.fr-left{display:contents}.fr-left>:first-child{padding-right:100px}.fr-left .go{order:9}#grid .go{width:100%}}
@media (prefers-reduced-motion:reduce){#grid{animation:none}.fr-switch i::after{transition:none}}
`;
