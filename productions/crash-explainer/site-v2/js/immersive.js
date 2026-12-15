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
      scene = createScene(canvas, data, { maxDpr: matchMedia("(max-width: 767px)").matches ? 1.5 : 2 });
      const size = () => {
        const r = canvas.getBoundingClientRect();
        const panelW = innerWidth >= 1024 && !capture ? panel.offsetWidth + 24 : 0;
        scene.resize(Math.round(r.width), Math.round(r.height), panelW);
        dirty = true;
      };
      size();
      window.addEventListener("resize", size);
      apply();
      root.classList.add("scene-ready");
      if (capture) window.__story = { set(p) { progress = p; apply(); }, ready: true };
      if (!params.has("mode")) watchFrameRate(downgrade);
    } catch (err) {
      console.warn("3D scene unavailable, showing the still", err);
      downgrade();
    }
  }, { timeout: 1500 });
  if (document.readyState === "complete") boot(); else addEventListener("load", boot, { once: true });

  reveals();
}

/** Weak GPU check: if the first frames while scrolling average under ~24 fps, fall back to the still. */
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

function downgrade() {
  if (!immersive) return;
  immersive = false;
  stops.forEach((fn) => fn());
  ScrollTrigger.getAll().forEach((t) => t.kill());
  gsap.killTweensOf(".panel, .reveal");
  gsap.set(".panel, .reveal", { clearProps: "all" });
  root.classList.remove("immersive", "scene-ready", "lenis", "lenis-smooth", "lenis-scrolling", "lenis-stopped");
  root.classList.add("lite", "downgraded");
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
