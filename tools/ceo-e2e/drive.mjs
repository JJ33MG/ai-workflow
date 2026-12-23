// Drives "Praat met de CEO" like Jarne does, on desktop and on an emulated iPhone (23 Dec, Jarne: "als ik op de knop
// druk, dat het werkt"). Needs tools/ceo-e2e/server.ts running (fake model stream). Run:
//   NODE_PATH=/opt/node-tools/node_modules PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers BASE=http://localhost:5077 TOKEN=e2e node tools/ceo-e2e/drive.mjs
// Checks per device: the thinking bubble right after the tap, words arriving smoothly (no long main-thread stalls), the
// button locked during and free after, the plan shown, a second question, a reload that shows the whole thread, a
// connection lost mid-answer (the saved answer appears by itself), and a failing server (a retry button, nothing stuck).
// Prints one JSON report and exits 1 when a check fails.
import { createRequire } from "node:module";

// Playwright is not a dependency of the Brain: take it from NODE_PATH (preinstalled in the work container).
const require = createRequire(import.meta.url);
const { chromium, devices } = require(require.resolve("playwright", { paths: (process.env.NODE_PATH ?? "").split(":").filter(Boolean) }));

const BASE = process.env.BASE ?? "http://localhost:5077";
const TOKEN = process.env.TOKEN ?? "e2e";
const failures = [];
const report = {};
const check = (dev, name, ok, detail) => {
  (report[dev] ??= {})[name] = { ok: Boolean(ok), ...(detail !== undefined ? { detail } : {}) };
  if (!ok) failures.push(`${dev}: ${name}${detail !== undefined ? ` (${JSON.stringify(detail)})` : ""}`);
};

/** In the page: watch the live answer and the main thread from the moment of the tap. */
const instrument = () => {
  window.__ceo = { longTasks: [], updates: [], t0: 0 };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__ceo.longTasks.push({ at: e.startTime, ms: e.duration }); }).observe({ type: "longtask", buffered: false });
  } catch { /* not supported */ }
  const watch = () => {
    const box = document.getElementById("ceo-messages");
    if (!box) return setTimeout(watch, 50);
    new MutationObserver(() => {
      const live = document.querySelector("#ceo-live .ceo-msg-text");
      if (live) window.__ceo.updates.push({ at: performance.now(), len: live.textContent.length, thinking: Boolean(live.querySelector(".ceo-thinking")) });
    }).observe(box, { subtree: true, childList: true, characterData: true });
  };
  watch();
};

async function ask(page, dev, label, text, opts = {}) {
  const input = page.locator("#ceo-input");
  await input.fill(text);
  const t0 = await page.evaluate(() => { window.__ceo.updates = []; window.__ceo.longTasks = []; window.__ceo.t0 = performance.now(); return window.__ceo.t0; });
  if (opts.tap) await page.locator("#ceo-send").tap(); else await page.locator("#ceo-send").click();
  // The thinking bubble must be there at once.
  await page.locator("#ceo-live .ceo-thinking, #ceo-live .ceo-msg-text").first().waitFor({ timeout: 2000 });
  const thinkingAt = await page.evaluate(() => performance.now() - window.__ceo.t0);
  check(dev, `${label}: denkt na meteen zichtbaar`, thinkingAt < 400, Math.round(thinkingAt));
  check(dev, `${label}: knop vergrendeld tijdens het antwoord`, await page.locator("#ceo-send").isDisabled());
  if (opts.during) await opts.during();
  // The answer is done when the live bubble is gone and the button is free again.
  await page.waitForFunction(() => !document.getElementById("ceo-live") && !document.getElementById("ceo-send").disabled, null, { timeout: opts.timeout ?? 30_000 });
  const m = await page.evaluate(() => window.__ceo);
  const firstWord = m.updates.find((u) => u.len > 0 && !u.thinking);
  const textUpdates = m.updates.filter((u) => u.len > 0 && !u.thinking);
  let maxGap = 0;
  for (let i = 1; i < textUpdates.length; i++) maxGap = Math.max(maxGap, textUpdates[i].at - textUpdates[i - 1].at);
  const streamLong = m.longTasks.filter((t) => t.at > m.t0 && t.ms > 100);
  return { t0, firstWordMs: firstWord ? Math.round(firstWord.at - m.t0) : null, textUpdates: textUpdates.length, maxGapMs: Math.round(maxGap), longTasks: streamLong.map((t) => Math.round(t.ms)) };
}

async function run(dev, contextOpts, tap) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ ...contextOpts });
  await context.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch { /* */ } }, ["agency-brain-token", TOKEN]);
  await context.addInitScript(instrument);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/dashboard/#ceo`);
  await page.locator("#ceo-input").waitFor();
  // A fresh conversation for this device, and the question asked while that thread is still loading slowly (a slow
  // load landing after the tap used to wipe the live answer: nothing seemed to happen until the end).
  await page.route("**/api/ceo/threads/*", async (r) => {
    if (r.request().method() === "GET") await new Promise((ok) => setTimeout(ok, 1500));
    await r.continue();
  }, { times: 1 });
  await page.locator(".ceo-new").first().evaluate((b) => b.click());
  await page.waitForTimeout(500);

  // 1. First question.
  const a1 = await ask(page, dev, "vraag 1", "Hoe staan de advertenties ervoor?", { tap });
  check(dev, "vraag 1: eerste woord verschijnt", a1.firstWordMs !== null && a1.firstWordMs < 8000, a1.firstWordMs);
  check(dev, "vraag 1: woorden stromen vloeiend (veel kleine stappen)", a1.textUpdates >= 10, a1.textUpdates);
  check(dev, "vraag 1: geen hapering langer dan 1 s tussen woorden", a1.maxGapMs < 1000, a1.maxGapMs);
  check(dev, "vraag 1: geen lange blokkade van de pagina (>200 ms)", a1.longTasks.every((x) => x < 200), a1.longTasks);
  check(dev, "vraag 1: knop weer vrij", !(await page.locator("#ceo-send").isDisabled()));
  check(dev, "vraag 1: antwoord en plan staan er", (await page.locator(".ceo-msg.a-ceo").count()) === 1 && (await page.locator(".ceo-plan").count()) === 1);
  report[dev].timings1 = a1;

  // 2. A second question in the same thread.
  const a2 = await ask(page, dev, "vraag 2", "En wat doen we morgen?", { tap });
  check(dev, "vraag 2: tweede antwoord staat er", (await page.locator(".ceo-msg.a-ceo").count()) === 2, await page.locator(".ceo-msg.a-ceo").count());
  check(dev, "vraag 2: woorden stromen vloeiend", a2.textUpdates >= 10 && a2.maxGapMs < 1000, a2);

  // 3. Reload: the whole thread is back.
  await page.reload();
  await page.locator(".ceo-msg.a-ceo").nth(1).waitFor({ timeout: 8000 }).catch(() => {});
  check(dev, "herladen: gesprek terug (2 vragen, 2 antwoorden)", (await page.locator(".ceo-msg.a-jarne").count()) === 2 && (await page.locator(".ceo-msg.a-ceo").count()) === 2,
    [await page.locator(".ceo-msg.a-jarne").count(), await page.locator(".ceo-msg.a-ceo").count()]);

  // 4. Connection lost mid-answer (phone locked, proxy, deploy): the server cuts the socket after 2.5 s and keeps
  //    answering; the saved answer must still show up by itself, nothing stuck, the question not doubled.
  await page.request.post(`${BASE}/__e2e/cut-next`);
  const a3 = await ask(page, dev, "vraag 3 (verbinding weg)", "Test met verbinding die wegvalt", { tap, timeout: 40_000 }).catch((e) => ({ error: e.message }));
  check(dev, "verbinding weg: pagina hangt niet", !a3.error, a3.error);
  await page.waitForFunction(() => document.querySelectorAll(".ceo-msg.a-ceo").length >= 3, null, { timeout: 25_000 }).catch(() => {});
  check(dev, "verbinding weg: bewaard antwoord verschijnt vanzelf", (await page.locator(".ceo-msg.a-ceo").count()) === 3, await page.locator(".ceo-msg.a-ceo").count());
  check(dev, "verbinding weg: vraag niet dubbel", (await page.locator(".ceo-msg.a-jarne").count()) === 3, await page.locator(".ceo-msg.a-jarne").count());

  // 5. The server fails (a deploy, a 502 from the proxy): a clear message and a retry button, then the retry works.
  await page.route("**/api/ceo/threads/*/messages", (r) => r.fulfill({ status: 502, contentType: "text/html", body: "<html>Bad gateway</html>" }), { times: 1 });
  await page.locator("#ceo-input").fill("Vraag tijdens een deploy");
  await page.locator("#ceo-send").click();
  const retry = page.locator("#ceo-retry");
  const sawRetry = await retry.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
  check(dev, "server faalt: knop 'Opnieuw' verschijnt", sawRetry);
  check(dev, "server faalt: verstuurknop weer vrij", !(await page.locator("#ceo-send").isDisabled()));
  if (sawRetry) {
    await retry.click();
    await page.waitForFunction(() => document.querySelectorAll(".ceo-msg.a-ceo").length >= 4 && !document.getElementById("ceo-live"), null, { timeout: 20_000 }).catch(() => {});
    check(dev, "server faalt: opnieuw proberen geeft een antwoord", (await page.locator(".ceo-msg.a-ceo").count()) === 4, await page.locator(".ceo-msg.a-ceo").count());
    check(dev, "server faalt: vraag niet dubbel", (await page.locator(".ceo-msg.a-jarne").count()) === 4, await page.locator(".ceo-msg.a-jarne").count());
  }
  check(dev, "geen JS-fouten op de pagina", errors.length === 0, errors);
  await page.screenshot({ path: `${process.env.SHOTS ?? "/tmp"}/ceo-${dev}.png`, fullPage: false });
  await browser.close();
}

await run("desktop", { viewport: { width: 1366, height: 860 } }, false);
await run("iphone", { ...devices["iPhone 13"] }, true);
console.log(JSON.stringify({ failures, report }, null, 2));
process.exit(failures.length ? 1 : 0);
