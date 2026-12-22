// Scout's ideas: how they look in Telegram, their buttons, and what Scout learns from Jarne's votes.
import type { Button } from "./telegram.js";

export const IDEA_KINDS = ["new_business", "grow", "brain", "trend"] as const;
export type IdeaKind = (typeof IDEA_KINDS)[number];

export interface IdeaView {
  id: string;
  kind: string;
  title: string;
  summary: string;
  whyNow: string;
  money: string;
  cost: string;
  effort: string;
  firstStep: string;
  risks: string;
  outsideBox: boolean;
  sources: { url: string; title?: string }[];
}

/** Ja / Nee / Later under every idea (the commands stay idea_build / idea_no / idea_later). */
export const ideaButtons = (id: string): Button[][] => [
  [
    { text: "👍 Ja", callback_data: `idea_build:${id}` },
    { text: "👎 Nee", callback_data: `idea_no:${id}` },
    { text: "🕐 Later", callback_data: `idea_later:${id}` },
  ],
];

const cut = (s: string, n: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};
const firstSentence = (s: string, n: number) => cut(s.replace(/\s+/g, " ").trim().match(/^.+?[.!?](\s|$)/)?.[0]?.trim() ?? s, n);
/** The sentence with an amount per month if there is one (the money field often starts with time to the first euro). */
const monthly = (s: string, n: number) => {
  const sentences = s.replace(/\s+/g, " ").trim().match(/[^.!?]+[.!?]?/g) ?? [s];
  const perMonth = (x: string) => /€\s?\d[^.]*(per maand|\/maand|per month|\/month|p\/m)/i.test(x);
  const range = (x: string) => /€\s?\d[\d.,]*\s?[-–]\s?€?\d/.test(x);
  const hit = sentences.find((x) => perMonth(x) && range(x)) ?? sentences.find(perMonth);
  return hit ? cut(hit.trim(), n) : firstSentence(s, n);
};
const host = (u: string) => {
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; }
};

/**
 * One idea as a Telegram message, in Jarne's fixed format (12 Dec): what it is, how much he can earn (and where that
 * number comes from), the cost, the risk. At most six short lines; everything else is on the dashboard (Ideeën).
 */
export function formatIdea(i: Pick<IdeaView, "title" | "summary" | "money" | "cost" | "effort" | "risks" | "outsideBox"> & { sources?: { url: string }[] }, o: { feedbackUrl?: string } = {}): string {
  const src = host(i.sources?.[0]?.url ?? "");
  const money = monthly(i.money, 80);
  return [
    `💡 ${cut(i.title, 70)}${i.outsideBox ? " (buiten de lijntjes)" : ""}`,
    `Wat: ${firstSentence(i.summary, 110)}`,
    `Verdienen: ${money}${src && !money.includes(src) ? ` (bron: ${src})` : ""}`,
    `Kost: ${firstSentence(i.cost, 60)} · moeite ${cut(i.effort, 20)}`,
    `Risico: ${firstSentence(i.risks, 100)}`,
    ...(o.feedbackUrl ? [feedbackLine(o.feedbackUrl)] : []),
  ].join("\n");
}

/**
 * Jarne, 22 Dec: under every pitch the place to say (or dictate) why he likes it or not; the lab adapts to it. Since the
 * same day ("Autonomy widened") a pitch is information, not a blocking approval: Claude may build on the evidence.
 */
export const feedbackLine = (url: string) => `🎙️ Jouw mening stuurt het lab; zonder reactie beslist Claude op het bewijs. Zeg waarom (typen of inspreken): ${url}`;

const VOTE: Record<string, string> = { build: "BUILD", later: "LATER", no: "NO" };

/** Jarne's earlier votes (newest first) for the idea writer, so Scout learns his taste. */
export function tasteDigest(decided: { title: string; status: string; feedback: string | null }[]): string {
  if (!decided.length) return "Jarne has no votes yet: explore broadly.";
  return decided.map((d) => `${VOTE[d.status] ?? d.status.toUpperCase()}: ${d.title}${d.feedback ? ` (${d.feedback})` : ""}`).join("\n");
}

/** Telegram's limit for one text message. */
export const PITCH_MAX = 4096;

/**
 * A pitch (Jarne, 14 Dec: "goed voorgesteld en goed uitgelegd"): the long text written for it, or, without one, every
 * section built from the fields. The first source's domain is added when the text does not name it. Never above
 * Telegram's 4096 characters.
 */
export function formatPitch(i: Pick<IdeaView, "title" | "summary" | "whyNow" | "money" | "cost" | "effort" | "firstStep" | "risks" | "outsideBox"> & { body?: string | null; sources?: { url: string }[] }, o: { feedbackUrl?: string } = {}): string {
  const src = host(i.sources?.[0]?.url ?? "");
  let text = i.body?.trim()
    ? i.body.trim()
    : [
        `💡 ${i.title}${i.outsideBox ? " (buiten de lijntjes)" : ""}`,
        `Het idee: ${i.summary}`,
        i.whyNow && `Waarom nu: ${i.whyNow}`,
        `Verdienen: ${i.money}`,
        `Kost: ${i.cost}${i.effort ? ` · moeite ${i.effort}` : ""}`,
        `Risico: ${i.risks}`,
        i.firstStep && `Eerste stap: ${i.firstStep}`,
      ].filter(Boolean).join("\n\n");
  if (src && !text.includes(src)) text += `\n\nBron: ${src}`;
  // The feedback link always fits: the pitch is cut first.
  const tail = o.feedbackUrl ? `\n\n${feedbackLine(o.feedbackUrl)}` : "";
  const room = PITCH_MAX - tail.length;
  return `${text.length > room ? `${text.slice(0, room - 1).trimEnd()}…` : text}${tail}`;
}
