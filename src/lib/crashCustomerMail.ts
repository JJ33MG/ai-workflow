// Crash Explainer customer mails (Jarne, 24 Dec: "controleer dat dit ook gebeurt voor roamgem en crash explainer"):
// until now a firm got nothing from us after ordering (only Stripe's receipt) and its animation went out by hand. Now
// one confirmation when the order comes in and one delivery mail with the download links. Transactional, sent from the
// Crash Explainer mailbox outside the cold-mail warm-up count; nothing under DRY_RUN.
import { config } from "../config.js";
import { db } from "../db.js";
import { deliver, smtpTransport } from "./crashSending.js";
import { echoText } from "./echoText.js";

export interface CrashOrderInfo { id: string; firmName: string; email: string; credits: number; preview: boolean; addUrl: string | null }
export interface DeliveredFile { label: string; url: string }
export interface Mail { subject: string; text: string }

const SIGN = "Jarne · Crash Explainer · crashexplainer.com";

export function crashOrderReceivedMail(o: CrashOrderInfo): Mail {
  const lines = [
    "Hello,",
    `Thank you, we received the order from ${echoText(o.firmName)} (order ${o.id}).`,
    o.preview
      ? "You asked for the free preview: we send one still from your case within 24 hours. You only pay if you want the full animation."
      : "Your 72 hours start once the payment is in; we then read the case facts and the files from your share link and deliver the animation by e-mail.",
    ...(o.credits > 1 && o.addUrl ? [`Your pack has ${o.credits} cases. Add the next cases with this private link: ${o.addUrl}`] : []),
    "Please never send case files by e-mail; they stay in your own share link.",
    "Questions? Just reply to this e-mail.",
  ];
  return { subject: `Crash Explainer: order ${o.id} received`, text: [...lines, "", SIGN].join("\n\n") };
}

export function crashDeliveredMail(o: CrashOrderInfo & { caseN: number }, files: DeliveredFile[], note = ""): Mail {
  const lines = [
    "Hello,",
    `The animation for case ${o.caseN} of order ${o.id} (${o.firmName}) is ready:`,
    files.map((f) => `${f.label}: ${f.url}`).join("\n"),
    ...(note ? [note] : []),
    'It is labeled "Illustrative animation" and built only from the facts you gave us. If anything should change, reply and we revise it.',
    "As promised, the case files we copied are deleted 30 days after this delivery, or sooner if you ask.",
  ];
  return { subject: `Crash Explainer: your animation is ready (order ${o.id})`, text: [...lines, "", SIGN].join("\n\n") };
}

/** Sends one customer mail from the first usable Crash Explainer mailbox. */
export async function sendCrashCustomerMail(to: string, m: Mail): Promise<{ sent: boolean; reason?: string }> {
  if (config.dryRun) return { sent: false, reason: "DRY_RUN" };
  const box = (await db.crashMailbox.findMany({ orderBy: { createdAt: "asc" } })).find((b) => b.enabled);
  if (!box) return { sent: false, reason: "geen Crash Explainer-mailbox" };
  try {
    const t = await smtpTransport(box);
    const name = box.displayName.replace(/["\r\n]/g, "").trim();
    await deliver(t, { from: `"${name}" <${box.address}>`, to, subject: m.subject.replace(/[\r\n]+/g, " "), text: m.text, headers: {} }, config.dryRun);
    return { sent: true };
  } catch (err) {
    return { sent: false, reason: (err as Error).message };
  }
}
