// The career screens: start, season (calendar and boards), round result, end of the season. Only draws and calls back; the rules are in
// career.js and the save in save.js. Everything is built from text nodes. Classes and ids start with cr-.
import { formatTime, LEVELS, LEVEL_KEYS } from "./logic.js";
import { TOUR, POINTS, MONTHS, ROUNDS, PROMOTED, eventOf, standings, teamStandings, moved, seasonEnd, goalText, goalsDone } from "./career.js";
import { CREWS, TEAMS, who } from "./drivers.js";

const NTH = ["1st", "2nd", "3rd", "4th", "5th"], WORLD = { snow: "#bfe9f2", desert: "#f0b070", autumn: "#e0803a", volcano: "#f2553d" };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null && k !== false)); return e; };
const div = (cls, ...kids) => el("div", { className: cls }, ...kids), span = (cls, text) => el("span", { className: cls, textContent: text });
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** What the button on the title says: { title, sub, running }. */
export function careerEntry(c) {
  if (!c) return { title: "Career", sub: "A season against 4 rivals", running: false };
  if (c.phase === "end") return { title: "Career", sub: `Season ${c.season} is over: see the winner`, running: true };
  const me = standings(c).find((x) => x.id === "player"), at = Math.min(c.results.length, c.calendar.length - 1);
  return { title: "Career", sub: c.results.length ? `Season ${c.season}, round ${at + 1} of ${c.calendar.length}, you are ${NTH[me.place - 1]}` : `Season ${c.season}, round 1 of ${c.calendar.length}`, running: true };
}

/**
 * app: what openSave() gives. courses: COURSES of courses.js (for the names). onRace(race): start this round now (race = app.nextRace()).
 * onExit(): back to the title. The screen shows itself by the body class "career".
 */
export function makeCareerUI({ app, courses, onRace, onExit, root = document.body }) {
  const box = el("div", { id: "career", className: "screen" }), body = document.body; root.append(box);
  let tab = "calendar", level = "beginner", view = "season";
  const courseName = (k) => courses[k]?.name ?? "Old road", moment = (k) => courses[k]?.moment ?? "";
  let main1 = null, shownAt = 0, extra = null;
  // While a career screen is open no key reaches the driving keys (main.js listens on window), except M. A key still held from the race does nothing.
  document.addEventListener("keydown", (e) => {
    if (!body.classList.contains("career") || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code !== "KeyM") e.stopPropagation();
    const act = ["Space", "Enter", "KeyR"].includes(e.code), on = document.activeElement, mine = box.contains(on) && on.tagName === "BUTTON";
    if (act && (e.repeat || (view === "result" && performance.now() - shownAt < 400))) { e.preventDefault(); return; }
    if ((view === "result" && e.code === "KeyR") || (act && e.code !== "KeyR" && !mine && on.tagName !== "BUTTON")) { e.preventDefault(); main1?.click(); return; }
    const t = mine && on.closest(".cr-tabs button, .cr-seg button"); if (!t || !["ArrowLeft", "ArrowRight"].includes(e.code)) return;
    const all = [...t.parentNode.children], i = (all.indexOf(t) + (e.code === "ArrowRight" ? 1 : all.length - 1)) % all.length, cls = t.parentNode.classList[0]; e.preventDefault(); all[i].click(); box.querySelector("." + cls)?.children[i]?.focus();
  });

  const go = (cls, title, sub, fn) => { const b = el("button", { type: "button", className: "go " + cls }, div("", el("b", { textContent: title }), span("", sub))); b.onclick = fn; return b; };
  const link = (text, fn) => { const b = el("button", { type: "button", className: "cr-link", textContent: text }); b.onclick = fn; return b; };
  const plate = (id) => { const d = who(id), p = span("cr-no", d ? String(d.num) : "?"); p.style.background = d?.livery.paint ?? "#888"; const c = parseInt((d?.livery.paint ?? "#888888").slice(1), 16); p.style.color = ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) > 140 ? "#0b1a24" : "#fff"; return p; };
  const move = (up) => { const m = span("cr-mv" + (up > 0 ? " up" : up < 0 ? " down" : ""), up > 0 ? `▲${up}` : up < 0 ? `▼${-up}` : "–"); m.setAttribute("aria-label", up > 0 ? `up ${up}` : up < 0 ? `down ${-up}` : "same place"); return m; };
  const seg = (cls, label, list, on, pick) => { const s = div(cls, ...list.map(([k, text]) => { const b = el("button", { type: "button", className: k === on ? "on" : "", textContent: text }); b.setAttribute("aria-pressed", String(k === on)); b.onclick = () => { const had = b === document.activeElement; pick(k); if (had) box.querySelector(`.${cls} .on`)?.focus({ preventScroll: true }); }; return b; })); s.setAttribute("role", "group"); s.setAttribute("aria-label", label); return s; };
  const list = (label, ...rows) => { const l = el("ol", { className: "cr-list" }, ...rows); l.setAttribute("aria-label", label); return l; };
  const row = (id, ...kids) => el("li", { className: "cr-row" + (id === "player" || id === "nordlight" ? " me" : "") }, ...kids);

  const drivers = (c, note = true) => list("Drivers' standings", ...moved(standings, c).map((d) => row(d.id, span("cr-p", String(d.place)), move(d.up), plate(d.id), div("cr-who", el("b", { textContent: who(d.id).name }), span("", note && d.id !== "player" ? who(d.id).line : TEAMS[who(d.id).team].name)), span("cr-pts", String(d.points)))));
  const teams = (c) => list("Teams' standings", ...moved(teamStandings, c).map((t) => { const p = span("cr-no", ""); p.style.background = TEAMS[t.id].paint; return row(t.id, span("cr-p", String(t.place)), move(t.up), p, div("cr-who", el("b", { textContent: TEAMS[t.id].name }), span("", standings(c).filter((d) => who(d.id).team === t.id).map((d) => who(d.id).name).join(", ") + (t.cars === 1 ? ", counts twice" : ""))), span("cr-pts", String(t.points))); }));
  const calendar = (c) => list("Calendar", ...c.calendar.map((k, i) => {
    const ev = eventOf(k), res = c.results[i], next = !res && i === c.results.length, mine = res ? res.order.indexOf("player") : -1, li = el("li", { className: "cr-day" + (res ? " done" : next ? " next" : "") });
    li.style.setProperty("--w", WORLD[ev.world]); if (next) li.setAttribute("aria-current", "step");
    li.append(span("cr-mon", MONTHS[i]), el("b", { textContent: ev.name }), span("cr-res" + (mine === 0 ? " win" : ""), res ? `${NTH[mine]}, +${POINTS[mine]}` : next ? "Next" : courseName(k))); return li;
  }));

  /** One screen: head, one main button that is always in view, and one part that may scroll. */
  function draw(cls, { head, main, side, more = [], focus = true }) {
    const scroll = div("cr-scroll", ...side); box.className = "screen cr-" + cls;
    box.replaceChildren(div("cr-left", ...head, div("cr-act", main, ...more)), scroll);
    main1 = main; if (focus) main.focus({ preventScroll: true }); scroll.scrollTop = 0;
  }
  const goalLine = (g, mark) => { const l = div("cr-goal" + (mark == null ? "" : mark ? " yes" : " no"), span("cr-tick", mark == null ? "" : mark ? "✓" : "–"), span("", `Goal: ${goalText(g)}`)); if (mark != null) l.setAttribute("aria-label", `Goal ${mark ? "reached" : "missed"}: ${goalText(g)}`); return l; };
  const medal = (m) => { const d = span("cr-medal", ""); d.style.background = `var(--${m})`; return d; };
  const title = (small, big) => div("cr-head", span("cr-small", small), el("h2", { textContent: big }));
  const leave = () => link("Main menu", () => { hide(); onExit(); });

  function start(pick) {
    if (LEVELS[pick]) level = pick; const crew = CREWS[level], old = app.career; view = "start";
    draw("start", {
      head: [title("Career", TOUR), el("p", { textContent: `${ROUNDS[level]} races, about 90 seconds each. Every place gives points. Finish the season in the top ${PROMOTED} to move up a level.${old ? ` This replaces season ${old.season}.` : ""}` }), seg("cr-seg", "Level", LEVEL_KEYS.map((k) => [k, LEVELS[k].name]), level, (k) => { level = k; start(); })],
      main: go("main", "Start season 1", "First up: " + courseName("aurora"), () => { app.start(level); race(); }), more: [old ? link("Back to season " + old.season, show) : leave()],
      side: [el("h3", { textContent: "Your rivals" }), list("Your rivals", ...crew.map((id) => row(id, plate(id), div("cr-who", el("b", { textContent: who(id).name }), span("", who(id).line)))))],
    });
  }
  function season() {
    const c = app.career, r = app.nextRace(), ev = eventOf(r.course), me = standings(c).find((x) => x.id === "player");
    draw("season", {
      head: [title(`Season ${c.season}, ${LEVELS[c.level].name}`, TOUR), div("cr-next", span("cr-small", `Round ${r.round + 1} of ${r.rounds}, ${MONTHS[r.round]}`), el("b", { textContent: ev.name }), span("", `${courseName(r.course)}. ${moment(r.course)}.`), goalLine(r.goal)), c.results.length ? el("p", { textContent: `You are ${NTH[me.place - 1]} with ${plural(me.points, "point")}. ${plural(goalsDone(c), "goal")} reached.` }) : null],
      main: go("main", `Race round ${r.round + 1}`, "Progress is saved after every race", race), more: [leave(), link("New career", () => start())],
      side: [seg("cr-tabs", "Season", [["calendar", "Calendar"], ["drivers", "Drivers"], ["teams", "Teams"]], tab, (k) => { tab = k; season(); }), tab === "drivers" ? drivers(c) : tab === "teams" ? teams(c) : calendar(c)],
    });
  }
  function result() {
    const c = app.career, i = c.results.length - 1, res = c.results[i], ev = eventOf(res.course), mine = res.order.indexOf("player"), last = c.results.length >= c.calendar.length, r = last ? null : app.nextRace(), board = moved(standings, c), me = board.find((x) => x.id === "player");
    const say = c.results.length < 2 ? `You are ${NTH[me.place - 1]} in the championship.` : me.up > 0 ? `Up to ${NTH[me.place - 1]} in the championship.` : me.up < 0 ? `Down to ${NTH[me.place - 1]} in the championship.` : me.place === 1 ? "You still lead the championship." : `Still ${NTH[me.place - 1]} in the championship.`;
    const t0 = res.times[0], rows = res.order.map((id, k) => row(id, span("cr-p", String(k + 1)), plate(id), div("cr-who", el("b", { textContent: who(id).name })), span("cr-time", res.times[k] == null ? "" : k === 0 || t0 == null ? formatTime(res.times[k]) : `+${Math.max(0, res.times[k] - t0).toFixed(2)}`), span("cr-pts", `+${POINTS[k]}`)));
    const up = last ? null : app.tooEasy(c.level, true); // two clear wins in a row: offered, never forced
    draw("result", {
      head: [title(`Round ${i + 1} of ${c.calendar.length}, ${ev.name}`, `${NTH[mine]} place`), div("cr-won", span("cr-big", `+${POINTS[mine]}`), el("p", { textContent: `${plural(POINTS[mine], "point")}. ${say}` })),
        extra?.medal || extra?.isBest || extra?.unlocked?.length || extra?.next ? div("cr-extra", extra.medal && el("div", {}, medal(extra.medal), extra.medal[0].toUpperCase() + extra.medal.slice(1)), extra.isBest && el("div", {}, "New best time"), ...(extra.unlocked ?? []).map((n) => el("div", { className: "cr-new" }, `New car: ${n}`)), !extra.unlocked?.length && extra.next && el("div", { className: "cr-soon" }, extra.next)) : null, res.goal ? goalLine(res.goal, res.goal.done) : null,
        up ? div("cr-easy", el("p", { textContent: `Too easy? This season stays on ${LEVELS[c.level].name}. For ${LEVELS[up].name}, start a new one.` })) : null],
      main: last ? go("main", "See the champion", "The season is over", () => { app.proceed(); end(); }) : go("main", `Race round ${r.round + 1}`, `${eventOf(r.course).name}. Goal: ${r.goal.text}`, race), more: [link("Season", () => { app.proceed(); show(); }), up ? link(`Try ${LEVELS[up].name}`, () => start(up)) : null, leave()].slice(last ? 1 : 0),
      side: [div("cr-two", div("", el("h3", { textContent: "This round" }), list("This round", ...rows)), div("", el("h3", { textContent: "Championship" }), list("Championship", ...board.map((d) => row(d.id, span("cr-p", String(d.place)), move(d.up), plate(d.id), div("cr-who", el("b", { textContent: who(d.id).name })), span("cr-pts", String(d.points)))))))],
    });
  }
  function end() {
    const c = app.career, e = seasonEnd(c), won = e.place === 1, name = LEVELS[c.level].name;
    const text = won ? `${plural(e.wins, "win")}, ${e.points} points. Nobody did better.` : `You finished ${NTH[e.place - 1]} with ${plural(e.points, "point")}.`;
    const then = e.up ? `You move up to ${LEVELS[e.next].name}.` : c.level === "professional" ? (won ? "They will be faster next season." : "One more season for the title.") : `The top ${PROMOTED} move up. Another season in ${name}.`;
    draw("end" + (won ? " cr-gold" : ""), {
      head: [title(`Season ${c.season}, ${name} champion`, won ? "You are the champion" : who(e.champion).name), el("p", { textContent: `${text} ${then}` })],
      main: go("main", `Start season ${c.season + 1}`, `${LEVELS[e.next].name}, ${ROUNDS[e.next]} races, new calendar`, () => { app.nextSeason(); tab = "calendar"; show(); }), more: [leave()],
      side: [div("cr-two", div("", el("h3", { textContent: "Drivers" }), drivers(c, false)), div("", el("h3", { textContent: "Teams" }), teams(c)))],
    });
  }
  function race() { app.proceed(); const r = app.nextRace(); if (!r) return end(); hide(); onRace(r); }
  /** Shows where the player is: a new career, the season, the last result or the end.
   *  more (right after a race): { medal, isBest, unlocked: [car names] } for the result screen. */
  function show(more) {
    const c = app.career; extra = more?.isTrusted === undefined ? more ?? null : null; shownAt = performance.now(); body.classList.remove("title", "race", "over"); body.classList.add("career");
    view = !c ? "start" : c.phase === "end" ? "end" : c.phase === "result" ? "result" : "season"; ({ start, season, result, end })[view]();
  }
  function hide() { body.classList.remove("career"); box.replaceChildren(); }
  return { show, hide, get open() { return body.classList.contains("career"); }, box };
}

export const CSS = `
.career #career{display:grid}
#career{grid-template-columns:minmax(0,.82fr) minmax(0,1fr);gap:0 clamp(18px,4vw,64px);padding:calc(var(--st) + .9em) var(--sr) calc(var(--sb) + .7em) calc(var(--sl) + .8em);background:linear-gradient(90deg,rgba(9,22,34,.90),rgba(9,22,34,.72));pointer-events:auto;animation:in .3s cubic-bezier(.2,.9,.3,1) both}
#career p{font-size:1.2em;line-height:1.3;max-width:26em}
.cr-left{display:flex;flex-direction:column;justify-content:center;gap:1em;min-width:0;min-height:0}
.cr-head h2{font:italic 700 clamp(30px,8.4vmin,76px)/.88 "Barlow Condensed";letter-spacing:-.02em;margin-top:.1em}
.cr-small{display:block;font-size:1.2em;color:var(--ice)}
.cr-gold .cr-head h2{color:var(--gold)}
.cr-next{border-left:4px solid var(--coral);padding-left:.8em}
.cr-next b{display:block;font:italic 700 2em/1.05 "Barlow Condensed"}.cr-next>span:last-of-type{font-size:1.12em}
.cr-won{display:flex;align-items:center;gap:.9em}.cr-big{font:italic 700 clamp(46px,12vmin,104px)/.85 "Barlow Condensed";color:var(--gold)}
.cr-goal{display:flex;gap:.5em;align-items:center;font-size:1.15em}.cr-next .cr-goal{margin-top:.35em;color:var(--gold)}.cr-tick:empty{display:none}.cr-goal .cr-tick{font:italic 700 1.1em/1.35 "Barlow Condensed";width:1.4em;text-align:center;background:rgba(9,24,36,.8);flex:none}.cr-goal.yes .cr-tick{background:var(--gold);color:var(--ink)}
.cr-extra{display:flex;flex-wrap:wrap;gap:.3em 1.2em;font:italic 700 1.35em/1.2 "Barlow Condensed"}.cr-extra div{display:flex;align-items:center;gap:.4em}.cr-new{color:var(--gold)}.cr-soon{color:var(--ice)}.cr-medal{width:1.1em;height:1.1em;border-radius:50%;flex:none}
.cr-act{display:flex;flex-wrap:wrap;gap:.35em 1.1em;align-items:center}
.cr-act::after{content:"";order:1;flex-basis:100%;height:0}.cr-act .cr-link{order:2;margin-left:-.5em;margin-right:.5em}
#career .go{min-width:0;width:min(100%,21em);flex:none}#career .go:focus-visible,#career .cr-link:focus-visible,.cr-tabs button:focus-visible,.cr-seg button:focus-visible{outline:3px solid var(--gold);outline-offset:-3px}
.cr-link{border:0;background:none;color:var(--cream);font:inherit;font-size:1.08em;cursor:pointer;min-height:40px;padding:.3em .5em;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.25em}.cr-link:hover{color:var(--gold)}
.cr-tabs,.cr-seg{display:flex;gap:4px;padding-left:3px;flex:none}.cr-tabs{margin-bottom:.7em}
.cr-tabs button,.cr-seg button{border:0;cursor:pointer;color:var(--cream);background:rgba(24,52,72,.9);min-height:40px;padding:.4em 1em;font:italic 700 1.15em/1 "Barlow Condensed";transform:skewX(-8deg)}.cr-tabs .on,.cr-seg .on{background:var(--cream);color:var(--ink)}
.cr-scroll{min-width:0;min-height:0;align-self:center;max-height:100%;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(248,241,226,.5) transparent;padding-right:4px}
.cr-season .cr-scroll,.cr-start .cr-scroll,.cr-result .cr-scroll,.cr-end .cr-scroll{padding-top:49px}
#career h3{font:italic 700 1.35em/1 "Barlow Condensed";color:var(--ice);margin-bottom:.4em}
.cr-list{list-style:none;padding:0;display:grid;gap:3px}
.cr-row{display:flex;align-items:center;gap:.6em;background:rgba(9,24,36,.72);padding:.42em .8em;min-height:2.7em}.cr-row.me{background:rgba(29,138,146,.62)}
.cr-p{font:italic 700 1.5em/1 "Barlow Condensed";width:.8em;text-align:center;flex:none}
.cr-mv{font-size:.95em;width:1.9em;text-align:center;opacity:.75;flex:none}.cr-mv.up{color:#8ff0c8;opacity:1}.cr-mv.down{color:#ffb39f;opacity:1}
.cr-no{font:italic 700 1.1em/1.5 "Barlow Condensed";width:1.75em;height:1.5em;text-align:center;transform:skewX(-8deg);flex:none}
.cr-who{min-width:0;flex:1}.cr-who b{display:block;font:italic 700 1.3em/1.05 "Barlow Condensed"}.cr-who span{display:block;font-size:.98em;line-height:1.15;opacity:.9}
.cr-pts{font:italic 700 1.5em/1 "Barlow Condensed";font-variant-numeric:tabular-nums;min-width:1.6em;text-align:right;flex:none}.cr-time{font-size:1.1em;font-variant-numeric:tabular-nums;flex:none}
.cr-two{display:grid;gap:1.1em}
.cr-day{display:grid;grid-template-columns:6.6em minmax(0,1fr) auto;gap:.6em;align-items:center;background:rgba(9,24,36,.72);border-left:5px solid var(--w);padding:.42em .8em}
.cr-day b{font:italic 700 1.3em/1.05 "Barlow Condensed"}.cr-mon,.cr-res{opacity:.88}.cr-res{text-align:right}.cr-day.done .cr-res{font:italic 700 1.2em/1 "Barlow Condensed";opacity:1}.cr-res.win{color:var(--gold)}
.cr-day.next{background:var(--cream);color:var(--ink)}.cr-day.next .cr-res{font:italic 700 1.2em/1 "Barlow Condensed"}
@media (min-aspect-ratio:3/4){#career.cr-result,#career.cr-end{grid-template-columns:minmax(0,.55fr) minmax(0,1fr)}.cr-two{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(10px,1.4vw,22px);align-items:start}}
@media (max-height:520px) and (min-aspect-ratio:3/4){#career{gap:0 20px}.cr-left{gap:.55em}.cr-head h2{font-size:clamp(28px,9.5vmin,46px)}.cr-row{min-height:0;padding:.24em .7em}.cr-day{padding:.2em .7em}.cr-two .cr-row{gap:.4em;padding:.24em .5em}.cr-big{font-size:44px}}
@media (max-aspect-ratio:3/4){#career{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:.8em;background:linear-gradient(rgba(9,22,34,.90),rgba(9,22,34,.80))}
.cr-left{display:contents}.cr-left>*{grid-column:1}.cr-head{padding-right:104px;grid-row:auto}#career .cr-scroll{align-self:stretch;padding-top:0;grid-row:auto}.cr-act{order:9}.cr-scroll{order:5}#career{display:none}.career #career{display:flex;flex-direction:column}.cr-scroll{flex:1}#career .go{width:100%}.cr-act{justify-content:space-between}.cr-act .cr-link{margin:0}.cr-head h2{font-size:clamp(30px,11vmin,64px)}}
@media (prefers-reduced-motion:reduce){#career{animation:none}}
`;
