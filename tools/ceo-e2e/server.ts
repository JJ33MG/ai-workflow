// End-to-end harness for "Praat met de CEO" (23 Dec, Jarne: "het blijft haperen; als ik op de knop druk, moet het werken").
// Starts the real Brain app (routes, dashboard, database) without cron, worker or Telegram, with only the model stream
// faked: a first word after FIRST_MS, deltas every DELTA_MS, then the hidden plan block for PLAN_MS (as the real model
// writes it). Run: DATABASE_URL=… ADMIN_TOKEN=e2e PORT=5077 npx tsx tools/ceo-e2e/server.ts, then drive.mjs.
// FIRST_MS / DELTA_MS / PLAN_MS set the fake model's timing.
process.env.VITEST = "1"; // import the app without starting the scheduler, worker or Telegram polling
process.env.ANTHROPIC_API_KEY ||= "e2e-fake";
const { app } = await import("../../src/server.js");
const { realDeps } = await import("../../src/ceoTalk.js");
const { PLAN_MARK } = await import("../../src/lib/ceoTalk.js");

const FIRST_MS = Number(process.env.FIRST_MS ?? 1500);
const DELTA_MS = Number(process.env.DELTA_MS ?? 40);
const PLAN_MS = Number(process.env.PLAN_MS ?? 1500);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let n = 0;

realDeps.stream = (async (o: { onText: (d: string) => void; model?: string }) => {
  n += 1;
  const answer = `Antwoord ${n}: eerlijk gezegd zou ik eerst kijken naar wat de cijfers zeggen, want zonder echte bezoekers is elke conclusie een gok. ` +
    "Laat de advertenties nog een week lopen en meet de geplande trips per kanaal, dan weten we waar het geld het hardst werkt.";
  const plan = `\n${PLAN_MARK}\n${JSON.stringify({ sources: [{ label: "trips", from: "RoamGem" }], plan: [{ owner: "claude", kind: "werklijst", title: `Meet trips per kanaal (${n})`, what: "per bron" }] })}`;
  await sleep(FIRST_MS);
  const words = answer.match(/\S+\s*/g) ?? [];
  for (const w of words) { o.onText(w); await sleep(DELTA_MS); }
  const steps = 10;
  for (let i = 0; i < steps; i++) { o.onText(plan.slice(Math.floor((i * plan.length) / steps), Math.floor(((i + 1) * plan.length) / steps))); await sleep(PLAN_MS / steps); }
  return { text: answer + plan, model: o.model ?? "fake", costUsdCents: 1 };
}) as typeof realDeps.stream;

// POST /__e2e/cut-next: the next answer's connection is cut 2.5 s after the question (a phone locked, a proxy or a
// deploy dropping it), while the Brain keeps answering and saves the answer, as in production.
const { default: express } = await import("express");
const outer = express();
let cutNext = false;
outer.post("/__e2e/cut-next", (_req, res) => { cutNext = true; res.json({ ok: true }); });
outer.use((req, _res, next) => {
  if (cutNext && req.method === "POST" && /^\/api\/ceo\/threads\/[^/]+\/messages$/.test(req.path)) {
    cutNext = false;
    setTimeout(() => req.socket.destroy(), 2500);
  }
  next();
});
outer.use(app);
const port = Number(process.env.PORT ?? 5077);
outer.listen(port, () => console.log(`ceo-e2e on :${port}`));
