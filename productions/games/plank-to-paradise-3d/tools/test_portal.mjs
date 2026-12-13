// Portal layer checks (src/platform.js) against a stand-in CrazyGames SDK v3 injected before the game loads, and
// without any SDK (our own site). Serve build/ first: python3 -m http.server 8766 --directory build.
// Usage: node tools/test_portal.mjs
import { chromium } from "./pw.mjs";

const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let fails = 0;
const check = (ok, msg, extra) => { console.log(`${ok ? "PASS" : "FAIL"} ${msg}${extra !== undefined ? "  " + JSON.stringify(extra) : ""}`); if (!ok) fails++; };

// A stand-in for window.CrazyGames.SDK: records every call; ads play when the test says so.
const MOCK = ({ locale, dataDisabled, muteAudio }) => {
  const log = [], store = {}, listeners = [];
  window.__cg = { log, store, listeners, pendingAd: null };
  window.CrazyGames = { SDK: {
    init: async () => { log.push("init"); },
    game: {
      settings: { muteAudio, disableChat: false },
      addSettingsChangeListener: (f) => listeners.push(f),
      loadingStart: () => log.push("loadingStart"), loadingStop: () => log.push("loadingStop"),
      gameplayStart: () => log.push("gameplayStart"), gameplayStop: () => log.push("gameplayStop"),
      happytime: () => log.push("happytime"), reportGameCompletedPercentage: (p) => log.push("progress:" + p),
    },
    user: { systemInfo: { locale, countryCode: "BE", device: { type: "desktop" } } },
    ad: { requestAd: (type, cb) => { log.push("requestAd:" + type); window.__cg.pendingAd = cb; } },
    data: {
      getItem: (k) => { if (dataDisabled) throw { code: "dataModuleDisabled" }; return k in store ? store[k] : null; },
      setItem: (k, v) => { if (dataDisabled) throw { code: "dataModuleDisabled" }; store[k] = String(v); },
      removeItem: (k) => { if (dataDisabled) throw { code: "dataModuleDisabled" }; delete store[k]; },
      clear: () => {},
    },
  } };
};

async function page(url, mock) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, locale: "en-US" });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => { if (m.type() === "error" && !/GPU stall/.test(m.text())) errors.push(m.text()); });
  if (mock) await p.addInitScript(MOCK, mock);
  await p.goto(url);
  return { p, ctx, errors, ev: (fn, a) => p.evaluate(fn, a) };
}

// 1 with the SDK: init, loading events, Dutch from systemInfo.locale, saves in the data module, mute setting, gameplay events
{
  const { p, ctx, errors, ev } = await page("http://localhost:8766/index.html?debug", { locale: "nl-BE", dataDisabled: false, muteAudio: false });
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await p.waitForFunction(() => window.__cg.log.includes("gameplayStart"), null, { timeout: 15000 }).catch(() => {});
  const log = await ev(() => window.__cg.log.slice());
  check(log[0] === "init" && log.includes("loadingStart") && log.includes("loadingStop"), "SDK init, then loadingStart and loadingStop", log);
  check(log.indexOf("loadingStop") < log.indexOf("gameplayStart"), "gameplayStart once the game runs, after loading", log);
  check(await ev(() => window.__p3d.lang()) === "nl", "language from the portal's locale (nl-BE -> Dutch)");
  await ev(() => window.__p3d.save());
  check(await ev(() => !!window.__cg.store["ptp3d.save.debug"] && !localStorage.getItem("ptp3d.save.debug")), "the save goes to the SDK data module, not localStorage");
  check(await ev(() => window.__p3d.save()) === await ev(() => window.__cg.store["ptp3d.save.debug"]), "and loads back from it");
  await ev(() => window.__p3d.audio());
  check(await ev(() => !window.__p3d.muted()), "sound on while the portal does not mute");
  await ev(() => window.__cg.listeners.forEach((f) => f({ muteAudio: true })));
  check(await ev(() => window.__p3d.muted()), "the portal's muteAudio setting silences the game");
  await ev(() => window.__cg.listeners.forEach((f) => f({ muteAudio: false })));
  check(await ev(() => !window.__p3d.muted()), "…and turning it off brings the sound back");
  // chapter 1 done: the card is a break (gameplayStop), progress 25 %; "next chapter" asks a midgame ad
  await ev(() => window.__p3d.completeChapter());
  await p.waitForTimeout(400);
  let l2 = await ev(() => window.__cg.log.slice());
  check(l2.lastIndexOf("gameplayStop") > l2.lastIndexOf("gameplayStart") && l2.includes("progress:25"), "chapter card: gameplayStop and 25 % progress", l2.slice(-4));
  await ev(() => document.getElementById("cardGo").click());
  await ev(() => document.getElementById("cardGo")?.click()); // a second click while the ad loads does nothing
  l2 = await ev(() => window.__cg.log.slice());
  check(l2.filter((x) => x === "requestAd:midgame").length === 1, "one midgame ad requested at the chapter break", l2.slice(-3));
  check(await ev(() => window.__p3d.card() && window.__p3d.G.chapter === 1 && !window.__p3d.muted()), "while the ad is requested the card stays up and the sound is not muted yet");
  await ev(() => window.__cg.pendingAd.adStarted());
  check(await ev(() => window.__p3d.muted()), "adStarted mutes the game");
  await ev(() => window.__cg.pendingAd.adFinished());
  await p.waitForTimeout(300);
  check(await ev(() => !window.__p3d.muted() && !window.__p3d.card() && window.__p3d.G.chapter === 2), "adFinished unmutes and chapter 2 begins");
  // an ad error (Basic Launch: adsDisabled) just continues
  await ev(() => { window.__p3d.newGame(false); window.__p3d.completeChapter(); document.getElementById("cardGo").click(); window.__cg.pendingAd.adError({ code: "adsDisabled" }); });
  await p.waitForTimeout(300);
  check(await ev(() => !window.__p3d.muted() && window.__p3d.G.chapter === 2), "adError (ads disabled in Basic Launch) continues the game");
  check(errors.length === 0, "no page errors with the SDK", errors);
  await ctx.close();
}

// 2 data module disabled (Progress Save not picked) and the portal muted from the start: localStorage, silent
{
  const { p, ctx, errors, ev } = await page("http://localhost:8766/index.html?debug", { locale: "en-US", dataDisabled: true, muteAudio: true });
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.save());
  check(await ev(() => !!localStorage.getItem("ptp3d.save.debug")), "data module disabled: the save falls back to localStorage");
  await ev(() => window.__p3d.audio());
  check(await ev(() => window.__p3d.muted()), "muteAudio at start: the game starts silent");
  check(errors.length === 0, "no page errors", errors);
  await ctx.close();
}

// 3 our own site: no SDK at all
{
  const { p, ctx, errors, ev } = await page("http://localhost:8766/index.html?debug", null);
  await p.waitForFunction(() => window.__p3d, null, { timeout: 30000 });
  await ev(() => window.__p3d.save());
  check(await ev(() => !!localStorage.getItem("ptp3d.save.debug")), "no SDK: saves in localStorage");
  check(await ev(() => window.__p3d.lang()) === "en", "no SDK: browser language (en-US -> English)");
  await ev(() => { window.__p3d.completeChapter(); document.getElementById("cardGo").click(); });
  await p.waitForTimeout(300);
  check(await ev(() => window.__p3d.G.chapter === 2), "no SDK: the next-chapter button goes straight on");
  check(errors.length === 0, "no page errors without an SDK", errors);
  // the build for our own site loads nothing from outside
  const html = await (await fetch("http://localhost:8766/index.html")).text();
  check(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, "")), "build/index.html has no outside URLs");
  await ctx.close();
}

await b.close();
console.log(fails ? `${fails} FAILED` : "ALL PASSED");
process.exit(fails ? 1 : 0);
