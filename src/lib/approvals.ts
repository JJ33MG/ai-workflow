import { db } from "../db.js";
import { hasOwnMedia } from "./approvalView.js";
import { queueApproval, showPending } from "./notify.js";

const STATUS_NL: Record<string, string> = {
  approved: "goedgekeurd",
  rejected: "afgewezen",
  executed: "uitgevoerd",
  failed: "mislukt",
};

export type ApprovalExecutor = (payload: Record<string, unknown>) => Promise<string>;

const executors = new Map<string, ApprovalExecutor>();

/** Agents register what should happen when Jarne approves a given kind. */
export function registerApprovalExecutor(kind: string, fn: ApprovalExecutor) {
  executors.set(kind, fn);
}

export async function requestApproval(input: {
  agentId: string;
  kind: string;
  title: string;
  details: string;
  amountCents?: number;
  currency?: string;
  payload?: Record<string, unknown>;
  /** 12 Dec: not shown on Telegram yet. The autopost check (lib/autopost.ts) decides it, or shows it to Jarne with its reasons. */
  quiet?: boolean;
}) {
  const { quiet, ...data } = input;
  // Improve yourself (Jarne, 17 Dec): before Jarne is asked, what he already said about it travels with the question as
  // one line in the details (shown on the drawn card and on Beslissingen; the Telegram caption stays at 3 lines). Only a
  // strong match (lib/jarneSaid.ts); never for a quiet request; never blocks or fails the request.
  if (!quiet && !/Jarne zei eerder/.test(data.details)) {
    const precedent = await withTimeout(import("./jarneSaid.js").then((m) => m.precedentFor(data.title, data.details)), 3000, []);
    if (precedent.length) data.details = `${data.details}\n\n${precedent.map((p) => p.line).join("\n")}`.slice(0, 8000);
  }
  const approval = await db.approval.create({
    data: { ...data, payload: (data.payload ?? {}) as object },
  });
  if (!quiet) await announce({ ...data, id: approval.id });
  return approval;
}

const withTimeout = <T>(p: Promise<T>, ms: number, fallback: T): Promise<T> =>
  Promise.race([p.catch(() => fallback), new Promise<T>((r) => setTimeout(() => r(fallback), ms).unref?.())]);

/**
 * Shows an approval to Jarne on Telegram (12 Dec): queued, and the Telegram tick (lib/notify.ts, every 5 minutes) sends
 * it with the media first (video, photos or a picture card), three short lines and the buttons; several together as one
 * album with buttons per item. Never in the quiet hours; above the daily cap it is counted in the next digest instead.
 */
export async function announce(a: { id: string; kind: string; title: string; details: string; amountCents?: number | null; currency?: string | null; payload?: unknown }) {
  await queueApproval(a.id);
}

/** Sends the pending approvals that went out as text only again, now visual (30 Nov); or just the given ones (2 Dec). */
export async function resendPending(ids?: string[]): Promise<number> {
  const open = await db.approval.findMany({ where: { status: "pending", ...(ids?.length ? { id: { in: ids } } : {}) }, orderBy: { createdAt: "asc" } });
  const textOnly = open.filter((a) => !hasOwnMedia(a));
  if (textOnly.length) await showPending(textOnly.map((a) => a.id));
  return textOnly.length;
}

export async function decide(id: string, approve: boolean): Promise<string> {
  // Claim the pending row atomically so a double tap can't run it twice.
  const claimed = await db.approval.updateMany({
    where: { id, status: "pending" },
    data: { status: approve ? "approved" : "rejected", decidedAt: new Date() },
  });
  if (claimed.count !== 1) {
    const existing = await db.approval.findUnique({ where: { id } });
    return existing ? `Al ${STATUS_NL[existing.status] ?? existing.status}: ${existing.title}` : `Geen beslissing met id ${id}`;
  }
  const approval = await db.approval.findUniqueOrThrow({ where: { id } });
  const short = approval.title.length > 60 ? `${approval.title.slice(0, 59)}…` : approval.title;
  if (!approve) return `❌ Afgewezen: ${short}`;

  const executor = executors.get(approval.kind);
  if (!executor) return `✅ Goedgekeurd: ${short}`;
  try {
    const outcome = await executor(approval.payload as Record<string, unknown>);
    await db.approval.update({ where: { id }, data: { status: "executed" } });
    const first = String(outcome ?? "").split("\n")[0];
    return `✅ Goedgekeurd: ${short}${first ? `\n${first.length > 140 ? `${first.slice(0, 139)}…` : first}` : ""}`;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.approval.update({ where: { id }, data: { status: "failed" } });
    return `⚠️ Goedgekeurd, maar mislukt: ${short}\n${message.slice(0, 200)}`;
  }
}

/** Approves every pending decision of one kind in one go (e.g. all "publish listings" requests). */
export async function decideAll(kind: string): Promise<string> {
  const pending = await db.approval.findMany({ where: { kind, status: "pending" }, orderBy: { createdAt: "asc" } });
  if (!pending.length) return "Er wacht niets van deze soort.";
  const results: string[] = [];
  for (const a of pending) results.push(await decide(a.id, true));
  const failed = results.filter((r) => /mislukt/i.test(r)).length;
  return `${pending.length} goedgekeurd${failed ? `, ${failed} mislukt (zie Problemen)` : ""}.`;
}
