// Praat met de CEO (Jarne, 22 Dec; src/ceoTalk.ts): the dashboard page's API and Claude's reading-along endpoints.
// POST /api/ceo/threads/:id/messages streams the answer as NDJSON lines: {type:"start",message}, {type:"delta",text}…,
// {type:"done",message,tasks,rule} or {type:"error",error}. With { author: "claude" } it only stores Claude's message.
import type { Express, NextFunction, Request, Response } from "express";
import {
  CeoBusyError, CeoTalkError, ceoSummary, createThread, deleteThread, dispatchMessage, dispatchTask, inbox, listRules, listThreads, postMessage,
  renameThread, setRuleStatus, setTaskStatus, talk, threadView, warmContext,
} from "./ceoTalk.js";

type Mw = (req: Request, res: Response, next: NextFunction) => void;

/** Keep-alive line in the answer stream while nothing else is written. */
export const PING_MS = 10_000;

export function ceoTalkRoutes(app: Express, requireAdmin: Mw, opts: { pingMs?: number } = {}) {
  const run = (fn: (req: Request) => Promise<unknown>) => async (req: Request, res: Response) => {
    try {
      res.json(await fn(req));
    } catch (err) {
      res.status(err instanceof CeoTalkError ? 400 : 500).json({ error: (err as Error).message });
    }
  };
  const body = (req: Request) => (req.body ?? {}) as Record<string, unknown>;
  const id = (req: Request) => String(req.params.id);

  // Opening the page builds the CEO's numbers ahead, so the first answer does not wait on them.
  app.get("/api/ceo/threads", requireAdmin, run(async () => { warmContext(); return { threads: await listThreads() }; }));
  app.post("/api/ceo/threads", requireAdmin, run(async (req) => createThread(typeof body(req).title === "string" ? String(body(req).title) : undefined)));
  app.get("/api/ceo/threads/:id", requireAdmin, run(async (req) => {
    const t = await threadView(id(req));
    if (!t) throw new CeoTalkError("Gesprek niet gevonden");
    return t;
  }));
  app.post("/api/ceo/threads/:id/title", requireAdmin, run(async (req) => renameThread(id(req), String(body(req).title ?? ""))));
  app.delete("/api/ceo/threads/:id", requireAdmin, run(async (req) => { await deleteThread(id(req)); return { message: "Gesprek verwijderd" }; }));

  app.post("/api/ceo/threads/:id/messages", requireAdmin, async (req: Request, res: Response) => {
    const b = body(req);
    const author = typeof b.author === "string" ? b.author : "jarne";
    const text = String(b.text ?? "");
    if (author !== "jarne") {
      try {
        res.json({ message: await postMessage(id(req), author, text) });
      } catch (err) {
        res.status(400).json({ error: (err as Error).message });
      }
      return;
    }
    res.status(200).setHeader("content-type", "application/x-ndjson; charset=utf-8");
    res.setHeader("cache-control", "no-cache, no-transform");
    res.setHeader("x-accel-buffering", "no");
    // Headers out at once and a small ping every 10 s (23 Dec, Jarne: "het blijft haperen"): no proxy holds the
    // response back or drops it as idle while the context is gathered or the hidden plan is written.
    res.flushHeaders();
    req.socket.setNoDelay(true);
    // A lost connection (phone locked, proxy, deploy) does not stop the answer: it is still stored, and the page
    // re-reads the thread. Only the writing stops.
    const open = () => !res.writableEnded && !res.destroyed;
    const line = (o: unknown) => { if (open()) res.write(`${JSON.stringify(o)}\n`); };
    const ping = setInterval(() => line({ type: "ping" }), opts.pingMs ?? PING_MS);
    try {
      const out = await talk(id(req), text, {
        onStart: (message) => line({ type: "start", message }),
        onDelta: (t) => line({ type: "delta", text: t }),
        onPhase: (phase) => line({ type: "phase", phase }),
      });
      line({ type: "done", ...out });
    } catch (err) {
      line({ type: "error", error: (err as Error).message, ...(err instanceof CeoBusyError ? { busy: true } : {}) });
    } finally {
      clearInterval(ping);
      if (open()) res.end();
    }
  });

  app.post("/api/ceo/messages/:id/dispatch", requireAdmin, run(async (req) => {
    const tasks = await dispatchMessage(id(req));
    return { tasks, message: tasks.length ? `${tasks.length} planpunt(en) verdeeld` : "Niets meer te verdelen" };
  }));
  app.post("/api/ceo/tasks/:id/dispatch", requireAdmin, run(async (req) => {
    const t = await dispatchTask(id(req));
    return { ...t, message: t.status === "advies" ? `Alleen advies: ${t.note ?? ""}` : t.note ?? `Planpunt: ${t.status}` };
  }));
  app.post("/api/ceo/tasks/:id/status", requireAdmin, run(async (req) => ({ message: "Bijgewerkt", task: await setTaskStatus(id(req), String(body(req).status ?? ""), typeof body(req).note === "string" ? String(body(req).note) : undefined) })));

  app.get("/api/ceo/rules", requireAdmin, run(async (req) => ({ rules: await listRules(typeof req.query.status === "string" ? req.query.status : undefined) })));
  app.post("/api/ceo/rules/:id", requireAdmin, run(async (req) => {
    const r = await setRuleStatus(id(req), String(body(req).status ?? ""), typeof body(req).note === "string" ? String(body(req).note) : undefined);
    return { rule: r, message: r.status === "bevestigd" ? "Bevestigd: Claude zet de regel bij je vaste regels" : `Regel: ${r.status}` };
  }));

  app.get("/api/ceo/inbox", requireAdmin, run(async (req) => {
    const s = typeof req.query.since === "string" ? Date.parse(req.query.since) : NaN;
    return inbox(Number.isFinite(s) ? new Date(s) : new Date(Date.now() - 24 * 3_600_000));
  }));
  app.get("/api/ceo/summary", requireAdmin, run(async () => ceoSummary()));
}
