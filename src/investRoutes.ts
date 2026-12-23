// Beleggen (split out of server.ts, 16 Dec): the investment radar, Jarne's holdings and deposits, Coinbase (read-only)
// and the crypto scores, backtest and notes.
import { freshnessView, kickRefresh } from "./lib/freshRefresh.js";
import type { Express, NextFunction, Request, Response } from "express";
import { config } from "./config.js";
import { depositPlan, loadBook, loadRadar, saveBook } from "./agents/invest.js";
import { loadBacktest, loadSnapshots } from "./agents/investCrypto.js";
import { signalCheck, watchlist } from "./lib/cryptoReport.js";
import { getSetting, setSetting } from "./db.js";
import { coinbasePortfolio } from "./integrations/coinbase.js";
import { dayOf } from "./lib/calendar.js";
import { enqueue } from "./lib/tasks.js";
import { toDigest } from "./lib/notify.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

export function investRoutes(app: Express, requireAdmin: Mw) {
  // The investment radar (Jarne, 1 Dec): the weekly picks, his plan and holdings, and how to split a deposit.
  app.get("/api/invest", requireAdmin, async (_req, res) => {
    res.json({ radar: await loadRadar(), book: await loadBook() });
  });

  // Run the weekly radar scan now (6 Dec: after the caveat checks were added).
  app.post("/api/invest/scan", requireAdmin, async (_req, res) => {
    await enqueue("invest", "radar_scan", {}, { maxAttempts: 1 });
    res.json({ message: "De radar scant nu opnieuw; over ongeveer een kwartier staat het resultaat op Telegram en in Beleggen." });
  });

  app.post("/api/invest/holdings", requireAdmin, async (req, res) => {
    const b = req.body as { ticker?: string; name?: string; valueEur?: number; core?: boolean };
    const ticker = String(b.ticker ?? "").trim().toUpperCase().slice(0, 20);
    const valueEur = Number(b.valueEur);
    if (!ticker || !Number.isFinite(valueEur) || valueEur < 0) { res.status(400).json({ error: "ticker en bedrag (€) zijn verplicht" }); return; }
    const book = await loadBook();
    book.holdings = [...book.holdings.filter((h) => h.ticker !== ticker), { ticker, name: String(b.name ?? "").slice(0, 80) || undefined, valueEur: Math.round(valueEur), core: Boolean(b.core) }];
    await saveBook(book);
    res.json(book);
  });

  app.delete("/api/invest/holdings", requireAdmin, async (req, res) => {
    const ticker = String((req.body as { ticker?: string } | undefined)?.ticker ?? req.query.ticker ?? "").toUpperCase();
    const book = await loadBook();
    book.holdings = book.holdings.filter((h) => h.ticker !== ticker);
    await saveBook(book);
    res.json(book);
  });

  app.post("/api/invest/deposit", requireAdmin, async (req, res) => {
    const amount = Number((req.body as { amount?: number }).amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) { res.status(400).json({ error: "een bedrag in euro" }); return; }
    res.json(await depositPlan(amount));
  });

  // Jarne's crypto on Coinbase (read-only key): holdings in euro for the investment page.
  app.get("/api/invest/coinbase", requireAdmin, async (_req, res) => {
    const { keyName, privateKey } = config.coinbase;
    if (!keyName || !privateKey) { res.json({ linked: false }); return; }
    try {
      res.json({ linked: true, ...(await coinbasePortfolio(keyName, privateKey)) });
    } catch (err) {
      res.json({ linked: true, error: (err as Error).message });
    }
  });

  // Crypto (Jarne, 9 Dec): the latest scores, the last 60 daily snapshots, the watchlist and the weekly backtest.
  app.get("/api/invest/crypto", requireAdmin, async (_req, res) => {
    kickRefresh(["crypto"]);
    const history = await loadSnapshots(60);
    res.json({
      freshness: await freshnessView(["crypto"]),
      latest: history.at(-1) ?? null,
      history: history.map((s) => ({ day: s.day, top5: s.top5, portfolioEur: s.portfolio?.totalEur ?? null, scores: Object.fromEntries(s.coins.map((c) => [c.product, c.score])) })),
      watchlist: watchlist(history, 1),
      signalCheck: signalCheck(history, 7),
      backtest: await loadBacktest(),
    });
  });

  // Update the crypto numbers now (the first run fetches about 4 years of daily prices), then the backtest.
  app.post("/api/invest/crypto/run", requireAdmin, async (_req, res) => {
    await enqueue("invest", "crypto_daily", {}, { maxAttempts: 1 });
    await enqueue("invest", "crypto_backtest", {}, { maxAttempts: 1, runAfter: new Date(Date.now() + 60_000) });
    res.json({ message: "De crypto-cijfers worden nu bijgewerkt (de eerste keer 4 jaar terug, een paar minuten); het bericht komt op Telegram en hier. De backtest volgt erna." });
  });

  // The daily crypto research (Jarne, 10 Dec): Claude reads the numbers and the news each morning and writes why coins
  // move and what that means for buying; kept 60 days, shown on Beleggen and sent on Telegram.
  app.get("/api/invest/crypto/notes", requireAdmin, async (_req, res) => {
    res.json((await getSetting<{ day: string; text: string; at: string }[]>("crypto.notes")) ?? []);
  });

  app.post("/api/invest/crypto/notes", requireAdmin, async (req, res) => {
    const text = String((req.body as { text?: string })?.text ?? "").trim().slice(0, 6000);
    if (!text) { res.status(400).json({ error: "text is verplicht" }); return; }
    const day = dayOf(new Date());
    const list = ((await getSetting<{ day: string; text: string; at: string }[]>("crypto.notes")) ?? []).filter((n) => n.day !== day);
    await setSetting("crypto.notes", [{ day, text, at: new Date().toISOString() }, ...list].slice(0, 60));
    // 12 Dec: one line in the morning digest; the full note is on Beleggen.
    if ((req.body as { notify?: boolean })?.notify !== false) await toDigest("beleggen", `Crypto-notitie: ${text.split("\n").find((l) => /€/.test(l))?.replace(/^\W+/, "").slice(0, 70) ?? "nieuw"} → Beleggen`, { kind: "crypto_note", key: "crypto-note" });
    res.json({ ok: true, day });
  });
}
