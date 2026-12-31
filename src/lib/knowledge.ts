// The shared notes the agents read (Geheugen). Jarne, 31 Dec ("echt gewoon alles is up-to-date"): notes of stopped businesses
// and notes the present contradicts get the tag "archief": nothing is deleted, but no agent and no page reads them any more.
import { db } from "../db.js";

export const ARCHIVED_TAG = "archief";
/** For every read of the shared notes. */
export const CURRENT_KNOWLEDGE = { NOT: { tags: { has: ARCHIVED_TAG } } };

/** Only the shop ever wrote these kinds. */
const OLD_KINDS = ["niche", "etsy_stats"];
/** Overtaken notes by the start of their title; only while they are from before 10 December. */
const OLD_TITLES = [
  "Huidige RoamGem-video's niet goed genoeg", // Tom and Nina since 29 Dec
  "Regel: RoamGem-posts vóór de lancering", // launched on 17 Dec
  "Brain controleert om de 6 uur", // every hour now
  "RoamGem-accounts (stand 5 december)",
  "Beslissing: scout-ideeën alleen nog", // the idea lab stands still
  "Beslissing: verkoopmachine op pauze", // Crash Explainer and PlotFlight mail on his word
  "Grok/xAI-tegoed is op",
  "Nieuwe Claude-sleutel sinds 5 december",
  "Test met korte titels gestart", "Etsy ",
];

/** At every start; safe to re-run. */
export async function archiveKnowledge(): Promise<number> {
  const old = await db.knowledge.findMany({
    where: { ...CURRENT_KNOWLEDGE, createdAt: { lt: new Date("2026-12-10") }, OR: [{ kind: { in: OLD_KINDS } }, ...OLD_TITLES.map((t) => ({ title: { startsWith: t } }))] },
    select: { id: true, tags: true },
  });
  for (const k of old) await db.knowledge.update({ where: { id: k.id }, data: { tags: [...k.tags, ARCHIVED_TAG] } });
  return old.length;
}
