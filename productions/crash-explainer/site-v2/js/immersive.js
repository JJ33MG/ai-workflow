// The immersive experience: Lenis smooth scroll, the scroll-scrubbed scene and restrained reveals.
import { gsap, ScrollTrigger } from "gsap";
import Lenis from "lenis";
import data from "./scene-data.js";
import { storyAt, clockLabel, carAt, eventIndex } from "./story.js";

const root = document.documentElement;
const params = new URLSearchParams(location.search);
const capture = params.has("capture");   // tools/capture.cjs: renders posters and loops from the live scene
if (capture) root.classList.add("capture");
let immersive = true, onDowngrade = () => {};
const stops = [];   // undone on downgrade

export function start(opts = {}) {
  onDowngrade = opts.onDowngrade || onDowngrade;
  startImmersive();
}

function startImmersive() {
  const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.09 });
  lenis.on("scroll", ScrollTrigger.update);
  const lenisRaf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(lenisRaf);
  stops.push(() => { gsap.ticker.remove(lenisRaf); lenis.destroy(); });
  gsap.ticker.lagSmoothing(0);

  const panel = document.querySelector(".panel");
  const clock = panel.querySelector(".clock"), modeEl = panel.querySelector(".mode");
  const speeds = [...panel.querySelectorAll(".car-speed")];
  const phaseBars = [...panel.querySelectorAll(".phases i")];
  const events = [...panel.querySelectorAll(".events li")];
  const tags = [...document.querySelectorAll(".tag")];
  const canvas = document.querySelector(".stage-media canvas");
  const story = document.querySelector(".story");

  let progress = 0, dirty = true, scene = null;
  const last = {};
  const put = (key, el, text) => { if (last[key] !== text) { last[key] = text; el.textContent = text; } };

  ScrollTrigger.create({
    trigger: story, start: "top top", end: "bottom bottom",
    onUpdate: (self) => { progress = self.progress; dirty = true; },
    onRefresh: (self) => { progress = self.progress; dirty = true; },
  });

  function apply() {
    const s = storyAt(progress);
    // panel: appears once the hero text has scrolled away
    const show = Math.max(0, Math.min(1, (progress - 0.06) / 0.04));
    if (last.show !== show) { last.show = show; gsap.set(panel, { autoAlpha: show }); }
    put("clock", clock, clockLabel(s.t));
    put("mode", modeEl, s.modeLabel);
    data.cars.forEach((car, i) => put("v" + i, speeds[i], `${carAt(data, car, s.t)[3]} mph`));
    s.phaseProgress.forEach((k, i) => { const v = k.toFixed(3); if (last["ph" + i] !== v) { last["ph" + i] = v; phaseBars[i].style.transform = `scaleX(${v})`; } });
    const ev = eventIndex(data, s.t);
    if (last.ev !== ev) { last.ev = ev; events.forEach((li, i) => { li.classList.toggle("past", i < ev); li.classList.toggle("now", i === ev); }); }
    const facts = s.mode === "overview" && progress > 0.83;
    if (last.facts !== facts) { last.facts = facts; panel.classList.toggle("show-facts", facts); }
    if (scene) {
      const pos = scene.update(s);
      pos.forEach((p, i) => {
        const txt = `${p.label}  ${p.mph} mph`;
        put("tag" + i, tags[i], txt);
        tags[i].style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) ${i === 0 ? "translate(-50%, 30px)" : "translate(-50%, calc(-100% - 34px))"}`;
        tags[i].style.visibility = p.visible ? "visible" : "hidden";
      });
    }
  }
  const perf = params.has("perf") ? (window.__perf = []) : null;
  const tick = () => {
    if (!dirty) return;
    dirty = false;
    if (perf) { const t0 = performance.now(); apply(); perf.push(performance.now() - t0); } else apply();
  };
  gsap.ticker.add(tick);
  stops.push(() => { gsap.ticker.remove(tick); if (scene) { scene.dispose(); scene = null; } });

  // the 3D scene: loaded after first paint, when the browser is idle
  const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  const boot = () => later(async () => {
    try {
      const [{ createScene }] = await Promise.all([import("./scene.js"), document.fonts?.ready]);
      const sc = createScene(canvas, data, { maxDpr: matchMedia("(max-width: 767px)").matches ? 1.5 : 2 });
      const size = () => {
        const r = canvas.getBoundingClientRect();
        const panelW = innerWidth >= 1024 && !capture ? panel.offsetWidth + 24 : 0;
        sc.resize(Math.round(r.width), Math.round(r.height), panelW);
        dirty = true;
      };
      size();
      // Warm-up: a short frame-time sample of the real scene while the canvas is still invisible (the reader is
      // normally still reading the hero), so a machine that cannot keep up switches to lite before the scene starts.
      if (!params.has("mode") && !capture) {
        const ms = await warmUp(sc);
        root.dataset.warmup = ms.toFixed(1);
        if (ms > SLOW_FRAME_MS) { sc.dispose(); downgrade(true); return; }
      }
      if (!immersive) { sc.dispose(); return; }
      scene = sc;
      window.addEventListener("resize", size);
      stops.push(() => window.removeEventListener("resize", size));
      apply();
      root.classList.add("scene-ready");
      if (capture) window.__story = { set(p) { progress = p; apply(); }, ready: true };
      if (!params.has("mode")) watchFrameRate(() => downgrade(true));
    } catch (err) {
      console.warn("3D scene unavailable, showing the still", err);
      downgrade();
    }
  }, { timeout: 1500 });
  if (document.readyState === "complete") boot(); else addEventListener("load", boot, { once: true });

  reveals();
  if (params.has("perf")) window.__crash = { downgrade: () => downgrade(false) };
}

const SLOW_FRAME_MS = 36;   // median frame time above this (under ~28 fps) means lite

/** Median frame time (ms) of ~20 frames of the busiest shots; the first frames compile shaders and are not counted. */
function warmUp(sc) {
  return new Promise((resolve) => {
    if (document.hidden) { resolve(0); return; }   // a background tab gets no frames; the scroll check stays on
    const times = [];
    let prev = 0, n = 0;
    const frame = (now) => {
      sc.update(storyAt(0.12 + (n % 20) * 0.03));
      if (prev && n > 4) times.push(now - prev);
      prev = now; n++;
      if (times.length < 20 && !document.hidden) requestAnimationFrame(frame);
      else { times.sort((a, b) => a - b); resolve(times.length ? times[times.length >> 1] : 0); }
    };
    requestAnimationFrame(frame);
  });
}

/** Safety net while scrolling: if the first frames in the scene average under ~24 fps, fall back to lite. */
function watchFrameRate(onSlow) {
  const times = [];
  let prev = 0, rendering = 0;
  const tick = (now) => {
    if (prev && window.scrollY > 0) { times.push(now - prev); rendering++; }
    prev = now;
    if (rendering < 90) requestAnimationFrame(tick);
    else {
      times.sort((a, b) => a - b);
      const median = times[Math.floor(times.length / 2)];
      if (median > 42) onSlow();
    }
  };
  requestAnimationFrame(tick);
}

/**
 * Switch to lite without moving what the reader is looking at: the scene's 760svh of scroll room collapses to one
 * figure and the hero stops overlaying it, so the scroll position is re-anchored: in the hero or below the scene, the
 * first block on screen stays exactly where it was; inside the scene, the reader lands on the figure and its timeline.
 * `slow` remembers the result for this visit, so the next page load starts in lite at once.
 */
const ANCHORS = ".hero h1, .hero .lead, .hero .facts, .hero .served, .hero .cta, main > .sec, .foot";
function downgrade(slow = false) {
  if (!immersive) return;
  immersive = false;
  if (slow) { try { sessionStorage.setItem("ce-experience", "slow"); } catch { /* private mode */ } }
  const story = document.querySelector(".story");
  const y0 = window.scrollY, vh = window.innerHeight;
  const b0 = story.getBoundingClientRect(), top0 = b0.top + y0, end0 = top0 + b0.height;
  const inScene = y0 > top0 + vh * 0.5 && y0 < end0 - vh;
  const anchor = inScene ? null : [...document.querySelectorAll(ANCHORS)].find((el) => el.getBoundingClientRect().bottom > 0);
  const anchorTop = anchor ? anchor.getBoundingClientRect().top : 0;
  stops.forEach((fn) => fn());
  ScrollTrigger.getAll().forEach((t) => t.kill());
  gsap.killTweensOf(".panel, .reveal");
  gsap.set(".panel, .reveal", { clearProps: "all" });
  root.classList.remove("immersive", "scene-ready", "lenis", "lenis-smooth", "lenis-scrolling", "lenis-stopped");
  root.classList.add("lite", "downgraded");
  let y = y0;
  if (inScene) y = story.getBoundingClientRect().top + window.scrollY;
  else if (anchor) y = window.scrollY + anchor.getBoundingClientRect().top - anchorTop;
  window.scrollTo(0, Math.max(0, Math.round(y)));
  ScrollTrigger.refresh();
  onDowngrade();
}

function reveals() {
  const items = gsap.utils.toArray(".reveal");
  gsap.set(items, { autoAlpha: 0, y: 20 });
  ScrollTrigger.batch(items, {
    start: "top 88%", once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power2.out", stagger: 0.12, overwrite: true }),
  });
}
