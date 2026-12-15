// Crash Explainer site v2. The experience (immersive | lite) is chosen by the inline script in <head> before first
// paint. Lite (phones, weak GPUs, reduced motion, no WebGL) loads only this file; immersive pulls in GSAP, Lenis and,
// once the page is idle, three.js.
const root = document.documentElement;
const reduced = root.classList.contains("reduced");

if (root.classList.contains("immersive")) {
  import("./immersive.js").then((m) => m.start({ onDowngrade: startLite })).catch((err) => {
    console.warn("immersive experience unavailable", err);
    root.classList.remove("immersive"); root.classList.add("lite"); startLite();
  });
} else startLite();

export function startLite() {
  // phones and weak GPUs get a short muted loop of the same scene; reduced motion keeps the still poster
  if (reduced) return;
  const media = document.querySelector(".stage-media");
  const poster = media.querySelector(".poster");
  const phone = matchMedia("(max-width: 767px)").matches;
  const v = document.createElement("video");
  v.className = "loop";
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: "none", poster: poster.currentSrc || poster.src });
  v.setAttribute("aria-hidden", "true");
  // relative to this module, so the same files work in the prototype folder and under the Brain's /crash-explainer/assets/
  v.src = new URL(phone ? "../media/loop-phone.mp4" : "../media/loop-desktop.mp4", import.meta.url).href;
  media.insertBefore(v, media.querySelector(".mark"));
  new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }, { threshold: 0.25 }).observe(media);
}

