// What the Onderzoeker and the Drempelzoeker found and nobody solved yet (Jarne, 31 Dec: "als ze dingen vinden, fouten …
// mogen ze die gewoon zelf oplossen"). Read by the work blocks the moment it is found; the outcome goes back to both agents.
import { db } from "../db.js";
import { barrierFindings } from "../lib/barrier.js";
import { gapFindings } from "../lib/gaps.js";
import { researchFindings } from "../lib/researcher.js";
import { barrierState, closeBarrier } from "./barrier.js";
import { readGaps } from "./gaps.js";
import { closeResearch, researchView } from "./researcher.js";

export class FoundError extends Error {}
const WEIGHT: Record<string, number> = { high: 3, medium: 2, low: 1 };

export async function openFound(now = new Date()) {
  const s = await barrierState();
  return [...barrierFindings(s.items, s.pages), ...gapFindings(await readGaps(now)), ...researchFindings((await researchView(now)).items)].sort((a, b) => WEIGHT[b.impact] - WEIGHT[a.impact] || a.effort - b.effort);
}

export async function settleFound(key: string, status: string, note: string, now = new Date()) {
  if (status !== "done" && status !== "dropped") throw new FoundError("status is done of dropped");
  if (note.trim().length < 5) throw new FoundError("Schrijf erbij wat er gedaan is, of waarom niet");
  const item = await db.improveItem.findUnique({ where: { key }, select: { id: true } });
  const [kind, ref] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
  if (kind !== "barrier" && kind !== "research") throw new FoundError("Onbekende vondst (een gat of een pagina die niet laadt sluit vanzelf zodra het opgelost is)");
  if (!(await openFound(now)).some((f) => f.key === key)) throw new FoundError("Deze vondst staat niet meer open");
  // Already on the Verbeterlijst: closed there too, which also tells the agent.
  if (item) await (await import("./selfImprove.js")).setItemStatus(item.id, status, note.trim(), "claude", now);
  else if (kind === "barrier") await closeBarrier(ref, status === "done", note.trim(), now);
  else await closeResearch(ref, status === "done", note.trim(), now);
  return { message: "Vastgelegd" };
}
