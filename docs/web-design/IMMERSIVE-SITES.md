# Immersive, scroll-driven sites: skills, libraries, recommendation

Research of 15 Dec 2026, for Jarne ("our sites are too basic; it should feel like you walk through the site, 3D"). Covers the two kinds of site we build:

- **(a) Plain HTML pages served by the Brain** (no build step), e.g. `src/crashExplainer/offer.html` (210 lines, no external scripts today).
- **(b) RoamGem** (`/home/user/roadgem/frontend`): React **18.3** + Vite 5 + Tailwind. Already has `framer-motion` 12.40, `globe.gl` 2.46 (which pulls in `three` 0.185, loaded lazily) and `maplibre-gl` 5.24, plus a global `prefers-reduced-motion` rule in `src/styles/base.css`.

Nothing was installed and no accounts were made. Versions were read from the npm registry today. Sizes were measured from the npm tarballs (min + gzip -9).

---

## 1. Claude Code skills and plugins

| Skill / plugin | What it adds | Install (Claude Code) | Licence | Trust notes |
|---|---|---|---|---|
| **frontend-design** (Anthropic, official) | Design direction: real subject matter, deliberate type, a list of "AI-default" looks to avoid, a two-pass plan → critique process, reduced motion respected. It says "one orchestrated motion moment" and has no 3D/scroll code. | `/plugin install frontend-design@claude-plugins-official` (official marketplace). Also in `/plugin marketplace add anthropics/skills` → `example-skills@anthropic-agent-skills` | Apache-2.0 (`LICENSE.txt`) | Read in full: instructions only, no scripts. Safe. [source](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) |
| **gsap-skills** (GreenSock, official) | 8 skills: `gsap-core`, `gsap-timeline`, **`gsap-scrolltrigger`** (pin, scrub, batch, refresh, scrollerProxy), `gsap-plugins` (ScrollSmoother, SplitText, Flip…), `gsap-utils`, **`gsap-react`** (`useGSAP`, cleanup), `gsap-performance`, `gsap-frameworks` | `/plugin marketplace add greensock/gsap-skills` then `/plugin install gsap-skills@gsap-skills`; or copy `skills/*` into `.claude/skills/` | MIT (© 2026 GreenSock) | Read `gsap-scrolltrigger/SKILL.md`: markdown + code samples, links only to gsap.com docs, no scripts. Its README tells agents to "recommend GSAP" by default (marketing bias, harmless). [repo](https://github.com/greensock/gsap-skills) |
| **threejs-skills** (CloudAI-X, community) | 13 skills pinned to three r186, R3F 9.8, drei 10.7: fundamentals, loaders (Draco/KTX2), shaders/TSL, postprocessing, **performance**, **react-three-fiber**, asset pipeline (gltf-transform). Includes "common mistakes" from old three APIs. | Copy `skills/*` into `.claude/skills/` (project) or `~/.claude/skills/`; or `npx skills add cloudai-x/threejs-skills` | MIT (© 2026 CloudAI-X) | Read R3F skill head: markdown only. Note it targets **React 19** (see R3F below). [repo](https://github.com/cloudai-x/threejs-skills) |
| **hallmark** (already in this session; copies in the RoamGem scratch clones) | Strong anti-"generated look" floor, themes, and `references/scroll-choreography.md`: pinned chapters, CSS `animation-timeline: view()`, static end state, reduced-motion fallback | Already present: `.claude/skills/hallmark/` | MIT | Ships Node scripts (`capture.mjs`, `sloplint.mjs`, `install-hook.mjs`…). `imagegen.mjs` sends prompts to **api.together.xyz** only if `TOGETHER_API_KEY` is set (it is not). Its rule is **one scroll pattern per page**, which is deliberately restrained. |
| freshtechbro/claudedesignskills (community) | 27 plugins: Three.js, GSAP, R3F, Motion, Babylon, Locomotive, Barba, Spline, Rive… each with slash commands, sub-agents and `scripts/` | `/plugin marketplace add freshtechbro/claudedesignskills` | MIT | **Not recommended.** Big surface (agents + scripts per plugin), one maintainer, overlaps the official GSAP skills. Review every script before using any part. [repo](https://github.com/freshtechbro/claudedesignskills) |

Star counts: the GitHub API is blocked in this session, so they are not listed (third-party directories show about 12k for gsap-skills; unverified).

**Install order:** frontend-design → gsap-skills → threejs-skills (only the `react-three-fiber`, `performance`, `loaders`, `asset-pipeline`, `fundamentals` folders are needed). Put them **per project** in `.claude/skills/` (committed, so cloud sessions and every agent get them), not only in `~/.claude`.

---

## 2. Libraries

| Library | Version (npm, today) | Licence / cost | Size (min+gz) | Role | (a) plain HTML | (b) RoamGem |
|---|---|---|---|---|---|---|
| **GSAP** core + **ScrollTrigger** | 3.15.1 | Free incl. **all** plugins and commercial use since 30 Apr 2025 (Webflow). "Standard no-charge licence", not OSI: forbidden only in no-code visual animation builders that compete with Webflow. [Webflow](https://webflow.com/blog/gsap-becomes-free) | 28.4 KB + 18.0 KB (SplitText 3.7, ScrollSmoother 5.5) | Timelines, pin, scrub, camera paths | Yes: ESM from npm via the Brain's own static route, or CDN | Yes, with `@gsap/react` 2.1.2 (`useGSAP`, React ≥17) |
| **Lenis** | 1.3.30 | MIT | 6.3 KB | Smooth (inertial) wheel scroll keeping native scroll; `respectReducedMotion` defaults to **true** | Yes | Yes (`lenis/react`) |
| **three.js** | 0.187.0 | MIT | Small scene tree-shaken ≈ **130 KB**; full module ≈ 90 KB min + core | WebGL/WebGPU 3D | Yes (ESM, import map) | Already in the bundle via globe.gl (0.185) |
| **React Three Fiber** + **drei** | 9.8.2 / 10.7.9 | MIT | ≈ 40–50 KB on top of three (estimate) | Declarative 3D; drei `ScrollControls` + `useScroll` (offset 0–1, damped) for scroll-driven camera. [docs](https://drei.docs.pmnd.rs/controls/scroll-controls) | No | **Needs React 19.** For React 18 the last versions are **fiber 8.18.0 / drei 9.122.0** (Feb 2025, unmaintained line) |
| **Motion** (ex framer-motion) | 15.0.3 (`motion` and `framer-motion`) | MIT | Full UMD 72 KB; React apps tree-shake | `useScroll`/`useTransform`, layout and page transitions | Possible (`motion` vanilla `scroll()`), but GSAP is stronger | Already used (12.40); fine for UI, not for 3D camera journeys |
| **Theatre.js** | 0.7.2 | Apache-2.0 (core) / AGPL (studio) | — | Visual timeline editor for camera keyframes | No | **Avoid**: last public release 2023, development moved private |
| **Spline** | runtime 2.0.249 (no licence field) | Free plan shows Spline logo; paid plans remove it; self-hosted export Enterprise only. [pricing](https://spline.design/pricing) | Runtime is heavy (several hundred KB + scene file) | No-code 3D scenes | Embeddable | Possible but heavy; a monthly cost and a lock-in |
| **Rive** | @rive-app/canvas 2.60.0 | Runtimes MIT; editor has free and paid plans | ≈ 80–150 KB WASM | Interactive vector animation (state machines) | Yes | Yes (`@rive-app/react-canvas` 4.44.0) |
| **Native CSS scroll-driven animations** | — | Free, 0 KB | 0 KB | `animation-timeline: view()/scroll()` for reveals, progress bars, parallax | Yes | Yes |

CSS scroll timelines: Chrome/Edge since 115, Safari 26 (Sept 2025) per [WebKit](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/); Firefox 159 reportedly on by default ([InfoQ, Dec 2026](https://infoq.com/news/2026/12/firefox-159-scroll-animations), not checked on MDN). Always wrap in `@supports (animation-timeline: view())`.

### Performance, accessibility, SEO

- **Mobile:** WebGL full-screen canvases cost battery and heat. Use `dpr` max 1.5 on phones, one canvas only, glTF compressed with Draco/meshopt + KTX2 textures, pause the render loop when off-screen (`frameloop="demand"` in R3F).
- **Reduced motion:** GSAP `gsap.matchMedia()` with `(prefers-reduced-motion: reduce)`; Lenis turns itself off; CSS gets a static end state by default. RoamGem's `base.css` already kills CSS animations but **not** JS (GSAP/WebGL) animations, so they need their own guard.
- **SEO:** real text stays in the HTML (never only in the canvas or in images), the canvas is `aria-hidden`, headings stay in order. Lazy-load the 3D after LCP so it does not delay it. Scroll hijacking (fake scroll with a fixed body, like drei `ScrollControls` without `htmlScroll`) breaks anchors, find-in-page and keyboard; prefer native scroll + ScrollTrigger.

---

## 3. Reference sites and patterns

| Site | Pattern | What makes it work |
|---|---|---|
| [Igloo Inc](https://www.awwwards.com/sites/igloo-inc) — Awwwards Site of the Year 2024 ([case study](https://awwwards.com/igloo-inc-case-study.html)) | Scroll moves a camera through one continuous 3D world of ice | Three.js + GSAP + Svelte + Vite; one world, not separate sections; text arrives in sync with the camera; custom fluid sim as the single "wow" |
| [Aircord](https://www.awwwards.com/aircord-case-study.html) (Awwwards case study, 2024) | 2D layout that turns into 3D layers on scroll | Three.js + GSAP + **Lenis**; they cut about 1 MB of mobile code for phones |
| Apple product pages (e.g. AirPods/iPhone) | Pinned section, scroll scrubs a video/image sequence or a 3D model; text crossfades | Native scroll, sticky pin, scrub 1:1 to scroll (linear), heavy asset preloading, static fallback |
| [Codrops: cinematic 3D scroll with GSAP](https://tympanus.net/codrops/2025/11/19/how-to-build-cinematic-3d-scroll-experiences-with-gsap/) (Nov 2025) | Camera follows a spline path (CatmullRomCurve3) scrubbed by ScrollTrigger | Best tutorial for exactly the "walking through" feel; works without React |
| [Builder.io: Apple-style WebGL scroll with R3F](https://www.builder.io/blog/webgl-scroll-animation) (Oct 2025) | Waypoints for camera and model per scroll section | Same idea in React; maps to RoamGem |

The common recipe: **one continuous scene + a camera on a path + native smooth scroll (Lenis) + ScrollTrigger scrub + HTML text overlaid in sync + a single signature effect**. What makes them feel cheap when done badly: many unrelated fade-ins, scroll-jacking, slow first paint.

---

## 4. Recommendation

### Install for Claude (no cost)

1. In both repos, commit to `.claude/skills/`: `frontend-design` (Anthropic), `gsap-skills` (GreenSock, all 8), and from `threejs-skills` the folders `threejs-fundamentals`, `threejs-react-three-fiber`, `threejs-performance`, `threejs-loaders`, `threejs-asset-pipeline`.
   ```bash
   # from the repo root (manual copy is the most transparent; review before commit)
   git clone --depth 1 https://github.com/greensock/gsap-skills /tmp/gsap-skills
   git clone --depth 1 https://github.com/CloudAI-X/threejs-skills /tmp/threejs-skills
   mkdir -p .claude/skills && cp -r /tmp/gsap-skills/skills/* .claude/skills/
   cp -r /tmp/threejs-skills/skills/threejs-{fundamentals,react-three-fiber,performance,loaders,asset-pipeline} .claude/skills/
   ```
   frontend-design: `/plugin install frontend-design@claude-plugins-official` (or copy `plugins/frontend-design/skills/frontend-design` from that repo).
2. Keep **hallmark** for the design direction, but tell it the page is a "scroll story" so it uses `scroll-choreography.md`; its "one pattern per page" rule is the right brake: the journey is the one pattern.
3. Add one short house rule (a 20-line `immersive-site` skill or a CLAUDE.md section) with the budgets and fallbacks below, so every agent follows the same recipe.

### Stack (a): Brain plain HTML pages, no build step

- **GSAP 3.15 + ScrollTrigger + Lenis 1.3**; **three.js 0.187** only when the page really needs 3D.
- Load as ES modules through an **import map**. Best: serve copies from the Brain itself (`node_modules/gsap/dist/…` via an Express static route) so pages do not depend on a third-party CDN; jsDelivr/unpkg work too.
- Default level: CSS scroll timelines + Lenis + GSAP pins (no WebGL), ≈ 55 KB gz. Hero 3D only for flagship pages.

### Stack (b): RoamGem (React 18 + Vite)

- **GSAP + `@gsap/react` + Lenis (`lenis/react`)** for the journey; keep **Motion** for UI transitions.
- 3D: **plain three.js** inside a lazy `useEffect` component (three is already in the bundle via globe.gl) driven by ScrollTrigger, camera on a route-shaped spline (a road trip "drive" through the itinerary fits RoamGem's subject perfectly).
- **Do not add R3F/drei now**: the current versions need React 19; the React 18 line (fiber 8.18 / drei 9.122) is no longer developed. Revisit R3F 9 + drei `ScrollControls` (with `htmlScroll`) after a React 19 upgrade.
- Lazy-load the immersive section with `React.lazy` + `IntersectionObserver`, so `/` and the planner keep their current LCP.

### Budgets (every page)

| Metric | Budget |
|---|---|
| LCP (mobile, 4G, p75) | ≤ 2.5 s; the LCP element is HTML text or a poster image, never the canvas |
| INP / CLS | ≤ 200 ms / ≤ 0.1 |
| JS before LCP | ≤ 100 KB gz (GSAP + ScrollTrigger + Lenis ≈ 53 KB) |
| 3D chunk (lazy) | ≤ 250 KB gz JS + ≤ 1.5 MB assets (Draco/KTX2) |
| Frame rate | 60 fps desktop, ≥ 30 fps on a mid-range Android; `dpr` ≤ 1.5 on phones |

### Fallbacks

- `prefers-reduced-motion: reduce` → no Lenis smoothing, no scrub, no camera moves; show the finished layout and a still poster of the 3D scene (GSAP `matchMedia`).
- Phones (< 768 px), no WebGL, a software renderer (`WEBGL_debug_renderer_info`: SwiftShader, llvmpipe…, or a context refused with `failIfMajorPerformanceCaveat`) or a warm-up frame-time sample over ~36 ms → poster image/short muted loop + CSS scroll reveals only. Core count alone is not a reason (15 Dec: normal 4-core laptops get 3D). A switch after load keeps the reader's place (see `productions/crash-explainer/site-v2/js/immersive.js`, `downgrade`).
- No JS → all content readable; animations are enhancement only.

### Risks

- **Licences:** GSAP is free but not open source (Standard licence; we are fine as long as we never build a no-code visual animation builder). Spline costs money for logo-free/self-host; skip it. Theatre.js: stalled.
- **Performance/SEO:** heavy WebGL can hurt Core Web Vitals and conversions on phones; measure with Lighthouse before every publish. Scroll-jacking hurts accessibility and SEO.
- **Skills:** third-party skills are text that steers the agent; pin to a commit, read on update. Avoid big community packs with scripts and sub-agents.
- **Scope:** "big visible RoamGem changes" still need Jarne's approval with screenshots (CLAUDE.md autonomy rule); start with one page (e.g. the RoamGem landing hero or the crash-explainer offer) as a pilot.
- **Network:** gsap.com and cdn.jsdelivr.net are not reachable from this cloud session; GSAP's licence page was read via Webflow's announcement and search results.
