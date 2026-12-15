// The CrazyGames zip as the portal runs it: unzipped, served from its own origin, inside a sandboxed <iframe> on another
// origin, with the real SDK URL answered by a stand-in SDK v3 (or blocked like an adblocker, or absent). Real clicks and
// keys, no ?debug in the main run. Records every request: only the game's own files and sdk.crazygames.com are allowed.
// Usage: node build.mjs --zip && node tools/test_iframe.mjs   (screenshots go to $SHOTS, default /tmp/p3d-iframe)
import { chromium } from "./pw.mjs";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

const here = path.dirname(new URL(import.meta.url).pathname);
const zip = path.join(here, "../store/plank-to-paradise-3d.zip");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "p3d-unzip-"));
execFileSync("unzip", ["-q", zip, "-d", dir]);
const SHOTS = process.env.SHOTS || "/tmp/p3d-iframe";
fs.mkdirSync(SHOTS, { recursive: true });

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mp3": "audio/mpeg", ".txt": "text/plain" };
const serve = (port, handler) => new Promise((ok) => { const s = http.createServer(handler).listen(port, () => ok(s)); });
const gameSrv = await serve(8771, (req, res) => {
  const f = path.join(dir, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(res);
});
// the "portal" page: a different origin, the game in a sandboxed iframe like CrazyGames' (scripts, same-origin, pointer lock)
const hostSrv = await serve(8772, (req, res) => {
  const u = new URL(req.url, "http://x");
  const w = Number(u.searchParams.get("w") || 1280), h = Number(u.searchParams.get("h") || 720), q = u.searchParams.get("q") || "";
  res.writeHead(200, { "content-type": "text/html" });
  res.end(`<!doctype html><html><body style="margin:0;background:#222">
<iframe id="g" src="http://127.0.0.1:8771/index.html${q}" width="${w}" height="${h}" style="border:0;display:block"
 sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups" allow="autoplay; fullscreen; gamepad"></iframe></body></html>`);
});

// a stand-in for https://sdk.crazygames.com/crazygames-sdk-v3.js: records every call in window.__cg
const STANDIN = (o) => `(() => {
  const o = ${JSON.stringify(o)}; const log = [], listeners = [];
  const store = JSON.parse(sessionStorage.getItem("cgstore") || "{}"); // the data module keeps its own copy
  const persist = () => sessionStorage.setItem("cgstore", JSON.stringify(store));
  const dis = () => { if (o.dataDisabled) throw { code: "dataModuleDisabled", message: "disabled" }; };
  let inited = false; const need = (n) => { if (!inited) log.push("BEFORE_INIT:" + n); };
  window.__cg = { log, store, listeners, pendingAd: null };
  window.CrazyGames = { SDK: {
    init: async () => { await new Promise((r) => setTimeout(r, 150)); inited = true; log.push("init"); },
    game: {
      get settings() { return { muteAudio: !!o.muteAudio, disableChat: false }; },
      addSettingsChangeListener: (f) => listeners.push(f), removeSettingsChangeListener: () => {},
      loadingStart: () => { need("loadingStart"); log.push("loadingStart"); }, loadingStop: () => { need("loadingStop"); log.push("loadingStop"); },
      gameplayStart: () => { need("gameplayStart"); log.push("gameplayStart"); }, gameplayStop: () => { need("gameplayStop"); log.push("gameplayStop"); },
      happytime: () => log.push("happytime"), reportGameCompletedPercentage: (p) => log.push("progress:" + p),
    },
    user: { get systemInfo() { return { locale: o.locale, countryCode: "BE", device: { type: "desktop" }, os: { name: "Windows" }, browser: { name: "Chrome" }, applicationType: "web" }; } },
    ad: {
      requestAd: (type, cb) => { log.push("requestAd:" + type); window.__cg.pendingAd = cb;
        if (o.ads === "disabled") setTimeout(() => cb.adError?.({ code: "adsDisabled", message: "Basic Launch" }), 300); },
      hasAdblock: async () => false,
    },
    data: {
      getItem: (k) => { need("data.getItem"); dis(); return k in store ? store[k] : null; },
      setItem: (k, v) => { need("data.setItem"); dis(); store[k] = String(v); persist(); },
      removeItem: (k) => { dis(); delete store[k]; persist(); }, clear: () => { dis(); for (const k in store) delete store[k]; persist(); },
    },
  } };
})();`;

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
let fails = 0;
const check = (ok, msg, extra) => { console.log(`${ok ? "PASS" : "FAIL"} ${msg}${extra !== undefined ? "  " + JSON.stringify(extra) : ""}`); if (!ok) fails++; };
const OWN = new Set(["127.0.0.1:8771", "127.0.0.1:8772", "sdk.crazygames.com"]);

async function open({ w = 1280, h = 720, sdk = null, q = "", locale = "en-US" }) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale });
  const p = await ctx.newPage();
  const errors = [], outside = [];
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  p.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !/GPU stall|swiftshader|WebGL/i.test(m.text())) errors.push(`${m.type()}: ${m.text()}`); });
  ctx.on("request", (r) => { const u = new URL(r.url()); if (/^https?:$/.test(u.protocol) && !OWN.has(u.host)) outside.push(r.url()); });
  await ctx.route("https://sdk.crazygames.com/**", (route) => {
    if (sdk === "blocked") return route.abort("blockedbyclient");
    if (!sdk) return route.abort("internetdisconnected");
    return route.fulfill({ status: 200, contentType: "text/javascript", body: STANDIN(sdk) });
  });
  await p.goto(`http://127.0.0.1:8772/?w=${w}&h=${h}&q=${encodeURIComponent(q)}`);
  const f = () => p.frames().find((x) => x.url().startsWith("http://127.0.0.1:8771/"));
  for (let i = 0; i < 50 && !f(); i++) await p.waitForTimeout(100);
  await f().waitForFunction(() => !document.getElementById("loading"), null, { timeout: 45000 });
  return { p, ctx, errors, outside, f, ev: (fn, a) => f().evaluate(fn, a), log: () => f().evaluate(() => window.__cg?.log.slice() ?? null) };
}
const clickIn = async (o, sel) => { const box = await (await o.f().$(sel)).boundingBox(); await o.p.mouse.click(box.x + box.width / 2, box.y + box.height / 2); };
const lockedIn = (o) => o.ev(() => !!document.pointerLockElement);

// A: the portal with the SDK (Basic Launch: ads disabled), 1280x720, a real player: new game, prologue, play, pause, reload, continue
{
  const o = await open({ sdk: { locale: "en-US", ads: "disabled" } });
  let log = await o.log();
  check(log[0] === "init" && log.indexOf("loadingStart") > 0 && log.indexOf("loadingStop") > log.indexOf("loadingStart"), "SDK init first, then loadingStart, loadingStop", log);
  check(!log.some((x) => x.startsWith("BEFORE_INIT")), "no SDK call before init finished", log);
  check(!log.includes("gameplayStart"), "the menu is not gameplay (no gameplayStart yet)", log);
  await o.p.screenshot({ path: `${SHOTS}/A_menu_1280.png` });
  await clickIn(o, "#btnNew");
  await o.p.waitForTimeout(600);
  check(await lockedIn(o), "New game locks the pointer inside the sandboxed iframe");
  log = await o.log();
  check(!log.includes("gameplayStart"), "the prologue is not gameplay yet", log);
  await o.p.keyboard.press("Space"); // any key skips the prologue
  await o.f().waitForFunction(() => window.__cg.log.includes("gameplayStart"), null, { timeout: 8000 }).catch(() => {});
  log = await o.log();
  check(log.includes("gameplayStart"), "a key skips the prologue, then gameplayStart", log);
  // play a little: look and walk with real input
  await o.p.mouse.move(700, 360); await o.p.mouse.move(760, 340);
  await o.p.keyboard.down("KeyW"); await o.p.waitForTimeout(700); await o.p.keyboard.up("KeyW");
  // Enter / Space are game keys (craft, build, cards): they must never press the hidden menu button that was clicked
  // to start (a focused "New game" button would ask "sure?" on the first Enter and wipe the game on the second)
  const before = await o.ev(() => document.getElementById("btnNew").textContent);
  for (const k of ["Enter", "Space", "Enter", "Tab", "Enter"]) { await o.p.keyboard.press(k); await o.p.waitForTimeout(120); }
  const after = await o.ev(() => ({ txt: document.getElementById("btnNew").textContent, intro: document.getElementById("intro").classList.contains("show"), focus: document.activeElement?.id || document.activeElement?.tagName }));
  check(after.txt === before && !after.intro && !/^btn|gear/.test(after.focus), "Enter/Space/Tab while playing do not press a menu button (no restart)", { before, ...after });
  await o.p.waitForTimeout(2500);
  const hp = await o.ev(() => ({ toast: document.getElementById("toast").textContent, hp: parseFloat(document.querySelector("#bar_hp i").style.width || "100") }));
  check(!/shark bit you/i.test(hp.toast) && hp.hp > 95, "walking off the first plank at the start does not get you bitten (health stays up)", hp);
  await o.p.screenshot({ path: `${SHOTS}/A_play_1280.png` });
  // pause (what Esc does in a browser: the pointer is released)
  await o.ev(() => document.exitPointerLock());
  await o.p.waitForTimeout(400);
  log = await o.log();
  check(log.lastIndexOf("gameplayStop") > log.lastIndexOf("gameplayStart"), "releasing the pointer (Esc) pauses: gameplayStop", log.slice(-3));
  check(await o.ev(() => !document.getElementById("overlay").classList.contains("hidden")), "the pause menu shows");
  const saved = await o.ev(() => ({ cg: !!window.__cg.store["ptp3d.save.v2"], ls: !!localStorage.getItem("ptp3d.save.v2") }));
  check(saved.cg && !saved.ls, "the save went to the data module only", saved);
  await o.p.screenshot({ path: `${SHOTS}/A_pause_1280.png` });
  // reload the game (same tab, like coming back): Continue loads from the data module
  await o.ev(() => location.reload());
  await o.p.waitForTimeout(500);
  await o.f().waitForFunction(() => !document.getElementById("loading"), null, { timeout: 45000 });
  check(await o.ev(() => getComputedStyle(document.getElementById("btnContinue")).display !== "none"), "after a reload the menu offers Continue (save read back)");
  await clickIn(o, "#btnContinue");
  await o.f().waitForFunction(() => window.__cg.log.includes("gameplayStart"), null, { timeout: 8000 }).catch(() => {});
  check((await o.log()).includes("gameplayStart") && await lockedIn(o), "Continue goes straight back into play", await o.log());
  check(o.errors.length === 0, "no console errors or warnings (SDK, 1280x720)", o.errors);
  check(o.outside.length === 0, "no requests outside the game's files and sdk.crazygames.com", o.outside);
  await o.ctx.close();
}

// B: chapter break with a real ad (debug hooks only to jump to the chapter card): pause, mute only on adStarted, resume
{
  const o = await open({ sdk: { locale: "nl-NL" }, q: "?debug" });
  await o.f().waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  check(await o.ev(() => window.__p3d.lang()) === "en", "English by default, also with systemInfo.locale nl-NL (Jarne 15 dec)");
  await o.ev(() => { window.__p3d.audio(); window.__p3d.completeChapter(); });
  await o.p.waitForTimeout(300);
  await clickIn(o, "#cardGo");
  await o.p.waitForTimeout(200);
  check(await o.ev(() => window.__cg.log.filter((x) => x === "requestAd:midgame").length === 1 && window.__p3d.card() && !window.__p3d.muted() && !window.__p3d.gameplay()), "click: one midgame ad requested, the card blocks input, not muted yet, gameplay stopped");
  await clickIn(o, "#cardGo");
  check(await o.ev(() => window.__cg.log.filter((x) => x === "requestAd:midgame").length === 1), "a second click while the ad loads is ignored");
  await o.ev(() => window.__cg.pendingAd.adStarted());
  check(await o.ev(() => window.__p3d.muted() && window.__p3d.card() && !window.__p3d.gameplay()), "adStarted: muted and paused");
  await o.p.waitForTimeout(500);
  check(await o.ev(() => window.__p3d.G.chapter === 1), "the game does not progress during the ad");
  await o.ev(() => window.__cg.pendingAd.adFinished());
  await o.p.waitForTimeout(400);
  check(await o.ev(() => !window.__p3d.muted() && !window.__p3d.card() && window.__p3d.G.chapter === 2), "adFinished: unmuted, chapter 2");
  // adblock / unfilled / cooldown: adError continues
  await o.ev(() => { window.__p3d.newGame(false); window.__p3d.completeChapter(); document.exitPointerLock(); }); // ?debug keeps the lock on cards
  await o.p.waitForTimeout(300);
  await clickIn(o, "#cardGo");
  await o.ev(() => window.__cg.pendingAd.adError({ code: "adblock", message: "adblock" }));
  await o.p.waitForTimeout(400);
  check(await o.ev(() => !window.__p3d.muted() && window.__p3d.G.chapter === 2), "adError (adblock) continues the game");
  check(o.errors.length === 0, "no console errors (ads)", o.errors);
  check(o.outside.length === 0, "no outside requests (ads)", o.outside);
  await o.ctx.close();
}

// C: the SDK script blocked (adblocker) and D: no SDK reachable at all, in the small 821x462 frame
for (const [name, sdk] of [["C sdk blocked", "blocked"], ["D no sdk", null]]) {
  const o = await open({ w: 821, h: 462, sdk });
  await o.p.screenshot({ path: `${SHOTS}/${name[0]}_menu_821.png` });
  const fit = await o.ev(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); const b = r("btnNew"); return { inside: b.right <= innerWidth && b.bottom <= innerHeight, w: innerWidth, h: innerHeight }; });
  check(fit.inside && fit.w === 821 && fit.h === 462, `${name}: menu fits the 821x462 frame`, fit);
  await clickIn(o, "#btnNew");
  await o.p.waitForTimeout(500);
  await o.p.keyboard.press("Space");
  await o.p.waitForTimeout(1800);
  check(await lockedIn(o) && await o.ev(() => document.body.classList.contains("paused") === false), `${name}: the game starts and runs`);
  await o.p.keyboard.down("KeyW"); await o.p.waitForTimeout(500); await o.p.keyboard.up("KeyW");
  await o.p.waitForTimeout(3500); // the opening diary line and goals are on screen
  await o.p.screenshot({ path: `${SHOTS}/${name[0]}_play_821.png` });
  const hud = await o.ev(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); const g = r("goalbox"), k = r("keys"), s = r("stats"), h = r("hotwrap");
    const over = (a, b) => a.width && b.width && !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
    return { goalKeys: over(g, k), statsHot: over(s, h), offscreen: [g, k, s, h].some((x) => x.left < 0 || x.top < 0 || x.right > innerWidth + 1 || x.bottom > innerHeight + 1) }; });
  check(!hud.goalKeys && !hud.statsHot && !hud.offscreen, `${name}: HUD readable at 821x462 (no overlaps, nothing off-screen)`, hud);
  await o.ev(() => document.exitPointerLock());
  await o.p.waitForTimeout(300);
  check(await o.ev(() => !!localStorage.getItem("ptp3d.save.v2")), `${name}: saves in localStorage without the SDK`);
  const errs = o.errors.filter((e) => !/sdk\.crazygames\.com|ERR_BLOCKED_BY_CLIENT|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  check(errs.length === 0, `${name}: no console errors besides the blocked SDK script`, o.errors);
  check(o.outside.length === 0, `${name}: no outside requests`, o.outside);
  await o.ctx.close();
}

// E: the portal mutes from the start (muteAudio): the game stays silent through New game
{
  const o = await open({ sdk: { locale: "en-US", muteAudio: true }, q: "?debug" });
  await o.f().waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await o.ev(() => window.__p3d.audio());
  check(await o.ev(() => window.__p3d.muted()), "muteAudio at start keeps the game silent");
  await o.ctx.close();
}

await b.close(); gameSrv.close(); hostSrv.close();
fs.rmSync(dir, { recursive: true, force: true });
console.log(`screenshots: ${SHOTS}`);
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
