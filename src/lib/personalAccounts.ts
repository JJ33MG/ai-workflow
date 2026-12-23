// No personal accounts (Jarne, 22 Dec, on doing LinkedIn outreach himself: "ik ga dat ook niet met mijn eigen account
// doen"): nothing in the Brain asks Jarne to post, message, share or connect from his personal accounts for any business;
// outreach runs from the business's own accounts and channels, never from fake or bought accounts either. Pure check
// used by the CEO's plan items (src/lib/ceoTalk.ts) and the guard on Jarne's to-dos (test/personal-accounts.test.ts).

/** Words that only make sense from a person's own network or profile, whoever the item is for. */
const PERSONAL: RegExp[] = [
  /\beigen netwerk\b|\bown network\b/i,
  /\bpersoonlijke?\s+(account|profiel|netwerk)|\bpersonal\s+(account|profile|network)/i,
  /\b(je|jouw|jarnes?|zijn|your|his)\s+(eigen\s+|own\s+|persoonlijke\s+)?(linkedin|facebook|instagram|reddit|tiktok|x|twitter|whatsapp|telegram)[- ]?(account|profiel|profile)\b/i,
  /\b(vanaf|via|met|op|from|with)\s+(je|jouw|your)\s+(eigen|persoonlijke|own|personal)\s+(account|profiel|profile|accounts)\b/i,
];

/** Sharing actions on social or chat platforms: from Jarne himself that can only be his personal account. */
const SHARE_VERB = /\b(post(en|t)?|plaats(en)?|deel|delen|share|stuur|sturen|send|bericht(en)?|dm'?s?|message|connect(en)?|reageer|reageren|comment(en)?|uitnodig\w*|invite)\b/i;
const SOCIAL = /\b(reddit|r\/\w+|facebook|fb|instagram|insta|linkedin|tiktok|twitter|x\.com|whatsapp|telegram|discord|slack|forum|fora|groep(en)?|group|subreddit|hacker news|product hunt)\b/i;

/** Sharing with people one knows ("stuur het naar 10-20 vrienden op WhatsApp"): only from a personal account. A WhatsApp
 * share button on the site or a Short about family trips is fine. */
const SHARE_PRIVATE = new RegExp(`${SHARE_VERB.source}[^.!?\\n]{0,80}?\\b(whats\\s?app|vrienden|familie|kennissen|oud-collega'?s|friends|family|contacten|contacts)\\b`, "i");
const SHARE_ON_SOCIAL = new RegExp(`${SHARE_VERB.source}[^.!?\\n]{0,80}?${SOCIAL.source}`, "i");

/** Fake or bought accounts, followers, reviews or lists: never, for anyone. */
const FAKE = /\b(nep|fake|gekochte?|bought|purchased|gekocht)[- ]?(accounts?|profielen|profiles|volgers|followers|reviews?|likes|lijsten|lists?)\b|\b(accounts?|volgers|followers|reviews?|likes|lijsten|lists?)\s+(kopen|inkopen|buy|buying|purchase)\b|\b(koop|kopen|buy|inkopen)\s+(\d[\d.,]*k?\s+)?(volgers|followers|reviews?|likes|accounts?|abonnees|subscribers)\b/i;

export const PERSONAL_WHY = "Jarne post, stuurt of connecteert nooit vanaf zijn persoonlijke accounts (regel 22 dec); dit loopt via de eigen kanalen van het bedrijf";
export const FAKE_WHY = "nooit nep- of gekochte accounts, volgers, reviews of lijsten (regel 22 dec)";

/**
 * Why this text breaks the rule, or null. `forJarne`: the item is something Jarne himself would do, so any posting,
 * messaging or connecting on a social or chat platform counts (he has no business account of his own to do it from).
 */
export function personalAccountWhy(text: string, o: { forJarne?: boolean } = {}): string | null {
  const t = String(text ?? "");
  if (FAKE.test(t)) return FAKE_WHY;
  if (PERSONAL.some((re) => re.test(t)) || SHARE_PRIVATE.test(t)) return PERSONAL_WHY;
  // The action and the platform in one sentence, the action first ("post op r/SideProject", "stuur een DM op LinkedIn"),
  // so a step that only mentions where the Brain itself posts ("de app waarmee de Brain op Facebook post") passes.
  if (o.forJarne && SHARE_ON_SOCIAL.test(t)) return PERSONAL_WHY;
  return null;
}
