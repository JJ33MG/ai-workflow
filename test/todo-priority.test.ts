// To-do priority (Jarne, 22 Dec: "zet op elke to-do-lijst ... altijd de prioriteit van hoogst naar laag, zodat ik zie wat
// dringend is en wat minder"): one ranking for every list, every open step with a level, and "done" only on live proof
// (DNS of the Resend domain, the legal pages, the IndexNow key, YouTube thumbnails), all with fake fetch and logs.
import { describe, expect, it } from "vitest";
import { JARNE_PRIORITY, LAUNCH, launchView } from "../src/routifyLaunch.js";
import { PRIORITY_LABEL, countsLine, priorityCounts, priorityOf, rankTodos } from "../src/dashboard/js/todoPriority.js";
import { checkIndexNow, checkLegalFilled, checkLegalIco, checkResendDns, mergeLive, runTodoLiveChecks, type TodoLive } from "../src/lib/todoLive.js";
import { thumbnailBlocks, verifyTodo } from "../src/lib/youtubeVerify.js";
import { clippingTodo } from "../src/lib/clipping.js";
import { gamesTodo } from "../src/lib/games.js";
import { jarneTodoGroups } from "../src/lib/jarneTodo.js";
// @ts-expect-error plain JS module without types
import { waitingFor } from "../src/dashboard/js/todayModel.js";

describe("rankTodos: highest priority first", () => {
  it("orders by level, then revenue impact, then the given order; unknown counts as later", () => {
    const items = [
      { id: "a", priority: "later", impact: 3 },
      { id: "b" },
      { id: "c", priority: "deze-week", impact: 1 },
      { id: "d", priority: "dringend", impact: 1 },
      { id: "e", priority: "dringend", impact: 3 },
      { id: "f", priority: "deze-week", impact: 1 },
      { id: "g", priority: "nonsense" },
    ];
    expect(rankTodos(items).map((i) => i.id)).toEqual(["e", "d", "c", "f", "a", "b", "g"]);
    expect(items[0].id).toBe("a"); // not sorted in place
    expect(priorityOf({ priority: "x" })).toBe("later");
    expect(rankTodos(null)).toEqual([]);
  });
  it("counts per level and says it in one line", () => {
    const items = [{ priority: "dringend" }, { priority: "dringend" }, { priority: "later" }];
    expect(priorityCounts(items)).toEqual({ dringend: 2, "deze-week": 0, later: 1 });
    expect(countsLine(items)).toBe("🔴 2 dringend · ⚪ 1 later");
    expect(countsLine([])).toBe("");
    expect(PRIORITY_LABEL).toEqual({ dringend: "🔴 Dringend", "deze-week": "🟠 Deze week", later: "⚪ Later" });
  });
});

// A fake fetch: url -> [status, body].
function fakeFetch(routes: Record<string, [number, string] | Error>): typeof fetch {
  return (async (url: string | URL) => {
    const u = String(url);
    const hit = Object.entries(routes).find(([k]) => u.startsWith(k));
    if (!hit) return new Response("not found", { status: 404 });
    if (hit[1] instanceof Error) throw hit[1];
    return new Response(hit[1][1], { status: hit[1][0] });
  }) as typeof fetch;
}
const DNS = "https://dns.google/resolve?name=send.roamgem.com&type=";
const noAnswer = JSON.stringify({ Status: 0, Authority: [{ name: "roamgem.com.", type: 6 }] });

describe("live proof: the Resend domain", () => {
  it("is open while send.roamgem.com has no MX and SPF record (22 Dec)", async () => {
    expect(await checkResendDns(fakeFetch({ [`${DNS}MX`]: [200, noAnswer], [`${DNS}TXT`]: [200, noAnswer] }))).toBe(false);
    const mxOnly = { [`${DNS}MX`]: [200, JSON.stringify({ Answer: [{ type: 15, data: "10 feedback-smtp.eu-west-1.amazonses.com." }] })] as [number, string], [`${DNS}TXT`]: [200, noAnswer] as [number, string] };
    expect(await checkResendDns(fakeFetch(mxOnly))).toBe(false);
  });
  it("is done when send.roamgem.com is a CNAME to Resend Forge (rmta.net), Resend's setup since Dec 2026", async () => {
    const forge = fakeFetch({
      [`${DNS}CNAME`]: [200, JSON.stringify({ Answer: [{ type: 5, data: "send.forge.rmta.net." }] })],
      [`${DNS}MX`]: [200, noAnswer], [`${DNS}TXT`]: [200, noAnswer],
    });
    expect(await checkResendDns(forge)).toBe(true);
  });
  it("is done with both records, unknown when DNS cannot be asked", async () => {
    const ok = fakeFetch({
      [`${DNS}MX`]: [200, JSON.stringify({ Answer: [{ type: 15, data: "10 feedback-smtp.eu-west-1.amazonses.com." }] })],
      [`${DNS}TXT`]: [200, JSON.stringify({ Answer: [{ type: 16, data: "\"v=spf1 include:amazonses.com ~all\"" }] })],
    });
    expect(await checkResendDns(ok)).toBe(true);
    expect(await checkResendDns(fakeFetch({ "https://dns.google": new Error("offline") }))).toBeNull();
    expect(await checkResendDns(fakeFetch({ "https://dns.google": [503, ""] }))).toBeNull();
  });
});

describe("live proof: the legal pages", () => {
  const shell = '<html><head><script type="module" crossorigin src="/assets/index-ABC.js"></script></head></html>';
  const main = 'const a=()=>import("./LegalLayout-X1.js");const b="assets/TermsPage-T1.js";';
  it("is open while a legal chunk still holds [Company name] (the SPA keeps it in a lazy chunk)", async () => {
    const f = fakeFetch({
      "https://roamgem.com/terms": [200, shell], "https://roamgem.com/assets/index-ABC.js": [200, `${main} x="assets/LegalLayout-X1.js"`],
      "https://roamgem.com/assets/LegalLayout-X1.js": [200, 'name:"[Company name]",address:"[Registered address]"'], "https://roamgem.com/assets/TermsPage-T1.js": [200, "Terms of use"],
    });
    expect(await checkLegalFilled(f)).toBe(false);
  });
  it("is done once the chunks hold real details; unknown without the bundle", async () => {
    const f = fakeFetch({
      "https://roamgem.com/terms": [200, shell], "https://roamgem.com/assets/index-ABC.js": [200, `${main} x="assets/LegalLayout-X1.js"`],
      "https://roamgem.com/assets/LegalLayout-X1.js": [200, 'name:"Jan Example",address:"Praha"'], "https://roamgem.com/assets/TermsPage-T1.js": [200, "Terms of use"],
    });
    expect(await checkLegalFilled(f)).toBe(true);
    expect(await checkLegalFilled(fakeFetch({ "https://roamgem.com/terms": [200, "<html></html>"] }))).toBeNull();
    expect(await checkLegalFilled(fakeFetch({ "https://roamgem.com/terms": [500, ""] }))).toBeNull();
  });
});

describe("live proof: the street address and IČO on the legal pages (25 Dec)", () => {
  const shell = '<html><head><script type="module" crossorigin src="/assets/index-ABC.js"></script></head></html>';
  const pages = (legal: string) => fakeFetch({
    "https://roamgem.com/terms": [200, shell], "https://roamgem.com/assets/index-ABC.js": [200, 'x="assets/LegalLayout-X1.js"'],
    "https://roamgem.com/assets/LegalLayout-X1.js": [200, legal],
  });
  it("is open while the pages give only the city, done once an IČO of 8 digits stands there, unknown without the bundle", async () => {
    expect(await checkLegalIco(pages('name:"Mignon",address:"Prague, Czech Republic"'))).toBe(false);
    expect(await checkLegalIco(pages('name:"Mignon",address:"Example 1, 110 00 Praha 1",ico:"IČO: 12345678"'))).toBe(true);
    expect(await checkLegalIco(pages('IČO 123 45 678'))).toBe(true);
    expect(await checkLegalIco(fakeFetch({ "https://roamgem.com/terms": [500, ""] }))).toBeNull();
  });
});

describe("live proof: the IndexNow key", () => {
  it("is done when the key file answers 200 with the key (true since 22 Dec), open on 404", async () => {
    const url = "https://roamgem.com/1b14c814ddd288512dff0b75892c0899.txt";
    expect(await checkIndexNow(fakeFetch({ [url]: [200, "1b14c814ddd288512dff0b75892c0899\n"] }))).toBe(true);
    expect(await checkIndexNow(fakeFetch({}))).toBe(false);
    expect(await checkIndexNow(fakeFetch({ [url]: [200, "<html>app shell</html>"] }))).toBe(false);
    expect(await checkIndexNow(fakeFetch({ [url]: new Error("offline") }))).toBeNull();
  });
  it("runs all three; a check that could not run keeps its last answer", async () => {
    const r = await runTodoLiveChecks(fakeFetch({}), new Date("2026-12-22T12:00:00Z"));
    expect(r).toMatchObject({ resendDns: null, legalFilled: null, indexNow: false, checkedAt: "2026-12-22T12:00:00.000Z" });
    const prev: TodoLive = { resendDns: true, legalFilled: false, legalIco: false, indexNow: true, metaPixel: false, checkedAt: "x" };
    expect(mergeLive(prev, r)).toEqual({ resendDns: true, legalFilled: false, legalIco: false, indexNow: false, metaPixel: false, checkedAt: "2026-12-22T12:00:00.000Z" });
  });
});

describe("RoamGem launch list: priority on every step and live-proven steps", () => {
  const live = (o: Partial<TodoLive>): TodoLive => ({ resendDns: null, legalFilled: null, legalIco: null, indexNow: null, metaPixel: null, checkedAt: "2026-12-22T11:00:00.000Z", ...o });
  it("every open step of Jarne has a level", () => {
    const missing = LAUNCH.filter((i) => i.owner === "jarne" && i.status !== "done" && !i.doneWhen).filter((i) => !JARNE_PRIORITY[i.id]).map((i) => i.id);
    expect(missing).toEqual([]);
    for (const [id, p] of Object.entries(JARNE_PRIORITY)) {
      expect(LAUNCH.some((i) => i.id === id), id).toBe(true);
      expect(["dringend", "deze-week", "later"]).toContain(p.priority);
    }
  });
  it("Resend, legal and IndexNow are done only on live proof; a failed proof reopens a tick", () => {
    const find = (v: ReturnType<typeof launchView>, id: string) => v.items.find((i) => i.id === id)!;
    const open = launchView(null, { "j-w-resend": "done", "j-legal": "done" }, live({ resendDns: false, legalFilled: false, indexNow: true }));
    expect(find(open, "j-w-resend")).toMatchObject({ status: "todo", liveCheck: "resendDns", auto: false });
    expect(find(open, "j-w-resend").liveNote).toMatch(/Verdwijnt vanzelf zodra de DNS van send\.roamgem\.com/);
    expect(find(open, "j-legal")).toMatchObject({ status: "todo", priority: "dringend" });
    expect(find(open, "j-w-indexnow")).toMatchObject({ status: "done", auto: true });
    const ok = launchView(null, {}, live({ resendDns: true, legalFilled: true }));
    expect(find(ok, "j-w-resend")).toMatchObject({ status: "done", auto: true });
    expect(find(ok, "j-legal").status).toBe("done");
    // unknown: the manual state stays (and the stored tick counts)
    expect(find(launchView(null, { "j-w-resend": "done" }, null), "j-w-resend").status).toBe("done");
  });
  // 25 Dec, the full check of the list ("zorg dat mijn to-do-list gans up-to-date is voor alles").
  it("stale steps of 25 Dec are gone: old Telegram cards, the November marketing plan, the February plan, 'feedback'", () => {
    for (const id of ["j-old-scripts", "j-marketing-plan", "j-marketing", "j-feedback"]) expect(LAUNCH.some((i) => i.id === id), id).toBe(false);
  });
  it("the trade licence is due now that ads run: dringend, with where, how long and the link in the title", () => {
    const v = launchView(null, {}, null);
    const tax = v.items.find((i) => i.id === "j-tax")!;
    expect(tax).toMatchObject({ priority: "dringend", status: "todo", link: "https://rzp.gov.cz" });
    expect(tax.title).toMatch(/živnost/);
    expect(tax.title).toMatch(/rzp\.gov\.cz/);
    expect(tax.title).toMatch(/\d+ min/);
    expect(tax.title).not.toMatch(/zodra je reclame maakt/);
    const pay = v.items.find((i) => i.id === "j-payouts")!;
    expect(pay.title).toMatch(/\d+ min/);
    expect(pay.detail).not.toMatch(/Deze week 101 kliks/);
  });
  it("the legal pages: 'no placeholders' is not the whole job; street address and IČO stay open (later) until the live pages show an IČO", () => {
    const find = (v: ReturnType<typeof launchView>, id: string) => v.items.find((i) => i.id === id)!;
    const open = launchView(null, { "j-legal-address": "done" }, live({ legalFilled: true, legalIco: false }));
    expect(find(open, "j-legal").status).toBe("done");
    expect(find(open, "j-legal-address")).toMatchObject({ status: "todo", priority: "later", liveCheck: "legalIco", owner: "jarne" });
    expect(find(open, "j-legal-address").title).toMatch(/straatadres/);
    expect(find(open, "j-legal-address").title).toMatch(/IČO/);
    expect(find(launchView(null, {}, live({ legalIco: true })), "j-legal-address")).toMatchObject({ status: "done", auto: true });
  });
  it("every open step of Jarne says how long it takes or what it waits for, and has a link when it has no steps document", () => {
    // the steps still open on the live list of 25 Dec (the others were ticked or proven long ago)
    const ids = ["j-tax", "j-payouts", "j-tiktok", "j-x", "j-ai-keys", "j-legal-address"];
    const open = launchView(null, {}, null).items.filter((i) => ids.includes(i.id));
    expect(open.length).toBe(ids.length);
    for (const i of open) {
      expect(i.title, i.id).toMatch(/\d+ min/);
      expect(Boolean(i.link || i.doc), i.id).toBe(true);
    }
  });
  it("stale steps are gone: real-money copy-trade and the accounts that already post", () => {
    expect(LAUNCH.some((i) => i.id === "j-copytrade-fund")).toBe(false);
    for (const id of ["j-meta-roamgem", "j-yt-roamgem", "j-clip-cr", "j-clip-yt"]) expect(LAUNCH.find((i) => i.id === id)!.status, id).toBe("done");
  });
});

describe("YouTube: verify the channel when thumbnails come back 403", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  const ago = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
  const up = (ch: string, extra: string) => `Op YouTube (${ch}): Title → https://www.youtube.com/watch?v=x${extra}.`;
  const no = " (thumbnail lukte niet: Thumbnail weigerde (HTTP 403): forbidden; zet hem met de hand in Studio)";
  it("opens one item per channel with a 403 in the last 48 hours", () => {
    const logs = [
      { message: up("RoamGem", no), at: ago(5) },
      { message: up("What If", no), at: ago(30) },
      { message: up("What If", no), at: ago(60) },
      { message: up("The Sticks", ", met thumbnail"), at: ago(2) },
      { message: "something else", at: ago(1) },
    ];
    const blocks = thumbnailBlocks(logs, now);
    expect(blocks.map((b) => b.business).sort()).toEqual(["roadgem", "whatif"]);
    expect(blocks.find((b) => b.business === "whatif")!.count).toBe(2);
    const [item] = verifyTodo(blocks, "roadgem", true);
    expect(item).toMatchObject({ id: "yt-verify-roadgem", priority: "deze-week", link: "https://www.youtube.com/verify", section: "videos" });
    expect(verifyTodo(blocks, "black-box-files", true)).toEqual([]);
  });
  it("asks nothing while his phone number is at YouTube's maximum of two channels (Jarne, 30 Dec)", () => {
    const blocks = thumbnailBlocks([{ message: up("RoamGem", no), at: ago(5) }], now);
    expect(blocks).toHaveLength(1);
    expect(verifyTodo(blocks, "roadgem")).toEqual([]);
  });
  it("closes after a later upload set its thumbnail, or a week without a 403", () => {
    expect(thumbnailBlocks([{ message: up("RoamGem", no), at: ago(10) }, { message: up("RoamGem", ", met thumbnail"), at: ago(3) }], now)).toEqual([]);
    expect(thumbnailBlocks([{ message: up("RoamGem", no), at: ago(49) }], now)).toHaveLength(1);
    expect(thumbnailBlocks([{ message: up("RoamGem", no), at: ago(8 * 24) }], now)).toEqual([]);
    expect(verifyTodo(thumbnailBlocks([{ message: up("What If", no), at: ago(30) }], now), "whatif", true)[0]).toMatchObject({ priority: "dringend" });
  });
});

describe("clipzss and games: derived steps", () => {
  const now = new Date("2026-12-22T12:00:00Z");
  it("clipzss asks for new campaigns while nothing is active or no clip came for 48 hours", () => {
    const active = [{ active: true, name: "A", until: "2026-12-31" }];
    expect(clippingTodo(active, [{ at: "2026-12-22T08:00:00Z" }], now)).toEqual([]);
    expect(clippingTodo(active, [{ at: "2026-12-19T08:00:00Z" }], now)[0]).toMatchObject({ id: "clip-new-campaigns", priority: "deze-week", section: "clips" });
    expect(clippingTodo([{ active: true, name: "A", until: "2026-12-20" }], [{ at: "2026-12-22T08:00:00Z" }], now)).toHaveLength(1);
    expect(clippingTodo([], [], now)[0].link).toBe("https://contentrewards.com/c/discover");
  });
  it("games: one step for the games ready to submit, gone when none is ready", () => {
    const g = [{ name: "Dewlines", status: "ready", added: "2026-12-10" }, { name: "Chirpy Swings", status: "ready", added: "2026-12-10" }, { name: "Gravity Toss", status: "rejected", added: "2026-12-09" }];
    const [item] = gamesTodo(g);
    expect(item.title).toMatch(/^Dewlines, Chirpy Swings indienen op CrazyGames/);
    expect(item).toMatchObject({ priority: "deze-week", link: "https://developer.crazygames.com/", section: "games" });
    expect(gamesTodo([{ name: "x", status: "submitted", added: "" }])).toEqual([]);
  });
});

describe("Mijn to-do groups: ranked, manual steps disappear after Klaar", () => {
  it("ranks each group and drops a ticked manual step", async () => {
    const providers = [{ module: "apifyStore", business: "apify-store", jarneTodo: async () => [
      { id: "t", title: "title", priority: "later" as const },
      { id: "kyc", title: "kyc", priority: "later" as const, impact: 1, manual: true },
      { id: "pub", title: "publish", priority: "deze-week" as const },
      { id: "logo", title: "logo", manual: true },
    ] }];
    const [g] = await jarneTodoGroups(providers, { logo: "done" });
    expect(g.items.map((i) => i.id)).toEqual(["pub", "kyc", "t"]);
    expect(g.items.every((i) => ["dringend", "deze-week", "later"].includes(i.priority))).toBe(true);
  });
});

describe("Vandaag: what waits on Jarne, highest priority first", () => {
  it("puts dringend to-dos before the others, whatever business they are from", () => {
    const d = {
      businesses: [{ id: "crash-explainer", status: "active" }, { id: "roadgem", status: "active" }],
      approvals: [],
      jarneTodo: [{ business: "crash-explainer", name: "Crash Explainer", stopped: null, items: [{ title: "later step", priority: "later" }, { title: "week step", priority: "deze-week" }] }],
      routify: { items: [{ id: "j-w-resend", owner: "jarne", status: "todo", title: "Resend", priority: "dringend", impact: 3 }] },
    };
    expect(waitingFor(d).map((w: { title: string }) => w.title)).toEqual(["Resend", "week step", "later step"]);
    expect(waitingFor(d)[0]).toMatchObject({ priority: "dringend", business: "RoamGem" });
  });
});
