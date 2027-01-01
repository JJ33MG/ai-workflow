// "Vraag het" (Jarne, 29 Dec): a plain Dutch question against everything he said and the agents learned, free and at once.
// The search is the BM25 of lib/selfImprove.ts with two things added: Dutch words also find their English ones (he asks in
// Dutch, the rules are written in English around his Dutch quotes), and a question that names a business prefers that
// business, while one that names none prefers the rules that count for everything.
import { type JarneDoc, tokens } from "./selfImprove.js";

/** Words that mean the same in his questions and in the rules. One line = one meaning. */
const SAME = `huis huizen woning house houses home homes
plattegrond plattegronden grondplan floor
verplicht verplichte moeten required optional must
mail mails email emails mailbox mailboxes
bericht berichten message messages
dag dagen dagelijks day days daily
week weken wekelijks weekly weeks
nacht nachten night nightly
geld geldt money euro budget
uitgeven uitgave uitgaven betalen spend spending spends
kost kosten kostprijs cost costs
prijs prijzen price prices
goedkeuren goedkeuring akkoord toestemming approval approve approved yes
beleggen belegger investeren investing investor
verkopen verkoop sell sells sale sales sold
klant klanten customer customers buyer buyers
stoppen gestopt stilgelegd stopped stopping stop
geparkeerd parkeren parked
pauze gepauzeerd pause paused
stem stemmen voice voices
grap grappen grappig mop joke jokes funny
video videos film films filmpje short shorts
uploaden upload uploads geupload geuploade uploaded posten plaatsen post posts posting
titel titels title titles
advertentie advertenties reclame ads advert paid
route routes trip trips reis
bezoeker bezoekers visitor visitors
gratis free
eigen own
dieren dier animal animals
advocaat advocaten lawyer lawyers firm firms
makelaar makelaars broker brokers agents
lang lange lengte minuten long minutes length
nieuw nieuwe new
beter verbeteren better improve
fout fouten mistake mistakes wrong fault
dubbel twee tweemaal two twice
drie three third
een one
vier four
vijf five
foto fotos photo photos picture pictures
kleur kleuren colour colours
idee ideeen idea ideas
aflevering afleveringen episode episodes
nederland nederlandse netherlands dutch
belgie belgische vlaanderen vlaams belgium belgian flanders
duitsland germany
europa europe european
amerika amerikaanse texas us
sturen verstuurd verzonden send sending sent outreach
wet wettelijk mogen toegelaten law legal allowed allows
naam name
taal talen language languages
nep fake
kopen gekocht buy buys bought
persoonlijk persoonlijke personal
rekening accounts account
wachten wacht waits wait
verzekering insurance
goud gold
zilver silver
belasting belastingen tax taxes
grond perceel percelen land parcel parcels`;

/** "Hoeveel ..." wants a passage with a number in it (a date is no answer). */
const HOW_MANY = /\bhoeveel\b|\bhoe (vaak|veel|lang|duur)\b/i;
const hasNumber = (s: string) => /\d/.test(s.replace(/\b\d{1,2}\s+(jan|feb|mar|mrt|apr|may|mei|jun|jul|aug|sep|oct|okt|nov|dec)[a-z]*\b/gi, "").replace(/`[^`]*`/g, ""));

/** Only in a question: they say nothing about the subject. */
const ASK = new Set("waarom hoeveel hoe wat wanneer welke welk waar wie per kunnen kan mogen willen wil doen gaan toch eens hebben heb hebt heeft moet moeten staat stond".split(" "));

const groups = new Map<string, Set<string>>();
for (const line of SAME.split("\n")) {
  const set = new Set(line.split(" ").flatMap((w) => tokens(w)));
  for (const w of set) groups.set(w, new Set([...(groups.get(w) ?? []), ...set]));
}

/** The meanings in a question: per word every form it may have in the rules. */
export function meanings(question: string): string[][] {
  const out: string[][] = [];
  const seen = new Set<string>();
  for (const raw of String(question ?? "").toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (ASK.has(raw)) continue;
    for (const w of tokens(raw)) {
      if (seen.has(w)) continue;
      const all = [w, ...(groups.get(w) ?? [])];
      all.forEach((x) => seen.add(x));
      out.push([...new Set(all)]);
    }
  }
  return out;
}

export interface Hit<T extends JarneDoc = JarneDoc> { doc: T; score: number; hits: number }

/** BM25 per meaning; `boost` weighs a document (1 = as it is). A word of the question itself counts more than its translation. */
export function searchDocs<T extends JarneDoc>(question: string, docs: T[], o: { k?: number; boost?: (d: T) => number } = {}): Hit<T>[] {
  const q = meanings(question);
  if (!q.length || !docs.length) return [];
  const counts = docs.map((d) => { const m = new Map<string, number>(); const t = tokens(d.quote); for (const w of t) m.set(w, (m.get(w) ?? 0) + 1);
    // The rule's name says what a passage is about, but weighs less than the passage itself.
    if (d.source === "claude.md" && d.ref) for (const w of tokens(d.ref)) m.set(w, (m.get(w) ?? 0) + 0.3);
    return { m, len: t.length }; });
  const avg = counts.reduce((s, c) => s + c.len, 0) / counts.length || 1;
  const tf = (c: Map<string, number>, m: string[]) => m.reduce((s, w, i) => s + (c.get(w) ?? 0) * (i ? 0.8 : 1), 0);
  const idf = q.map((m) => { const n = counts.filter((c) => m.some((w) => c.m.has(w))).length; return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5)); });
  const wantsNumber = HOW_MANY.test(question);
  // "Wanneer …", "hoe laat …": a passage that names an hour answers it, one that only talks about the subject does not.
  const wantsTime = /\b(wanneer|hoe laat)\b/i.test(question);
  const need = q.length > 1 ? 2 : 1;
  const all = docs.map((doc, i) => {
    let score = 0, hits = 0;
    q.forEach((m, j) => {
      const f = tf(counts[i].m, m);
      if (!f) return;
      hits++;
      score += (idf[j] * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * counts[i].len) / avg));
    });
    // Two words of the question together say more than one rare word twice.
    return { doc, hits, score: score * (0.5 + (0.5 * hits) / q.length) * (wantsNumber && hasNumber(doc.quote) ? 1.3 : 1) * (wantsTime && /\b([01]?\d|2[0-3]):[0-5]\d\b/.test(doc.quote) ? 1.3 : 1) * (o.boost?.(doc) ?? 1) };
  });
  // A short question of which only one word is known still gets an answer; a longer one then has none.
  const enough = all.some((x) => x.hits >= need) ? need : q.length <= 3 ? 1 : need;
  return all.filter((x) => x.hits >= enough).sort((a, b) => b.score - a.score || (b.doc.date ?? "").localeCompare(a.doc.date ?? "")).slice(0, o.k ?? 5);
}
