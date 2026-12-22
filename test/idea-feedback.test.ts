// Jarne's feedback on the idea lab (22 Dec), the pure parts: validation, "Jarne wil / wil niet" without a model, the text the
// generator and the critic get, his "nee" as held-out calibration items, the Telegram link under a pitch, dictation in the
// browser (free Web Speech API, hidden without it), and the Overleg routing a pitch only to agents it is relevant to.
import { describe, expect, it } from "vitest";
import {
  SEED_FEEDBACK, cleanSteer, fallbackSteer, feedbackCalibrationItems, feedbackLink, parseFeedback, steerBlock, steerStale,
} from "../src/lib/ideaFeedback.js";
import { PITCH_MAX, formatIdea, formatPitch } from "../src/lib/ideas.js";
import { type CouncilMember, isEmptyContribution, pitchRelevance, pitchReviewers } from "../src/lib/overleg.js";
// @ts-expect-error plain JS module without types
import { attachDictation, mergeTranscript, readResults } from "../src/dashboard/js/dictate.js";

const at = (d: string) => new Date(`2026-12-${d}T10:00:00Z`);
const row = (o: Partial<{ id: string; ideaId: string | null; ideaTitle: string; text: string; vote: string | null; source: string; createdAt: Date }>) =>
  ({ id: "f", ideaId: null, text: "", vote: null, source: "dashboard", createdAt: at("20"), ...o });

describe("parseFeedback", () => {
  it("keeps text, an allowed vote and the source; seed can never be posted", () => {
    expect(parseFeedback({ text: "  te   basic ", vote: "no", source: "voice" })).toEqual({ text: "te basic", vote: "no", source: "voice" });
    expect(parseFeedback({ text: "x", source: "seed" }).source).toBe("dashboard");
    expect(parseFeedback({ vote: "build" })).toEqual({ text: "", vote: "build", source: "dashboard" });
    expect(() => parseFeedback({ text: "x", vote: "maybe" })).toThrow(/build, later of no/);
    expect(() => parseFeedback({ text: "  " })).toThrow(/Schrijf of spreek/);
    expect(parseFeedback({ text: "a".repeat(5000) }).text).toHaveLength(1500);
  });
  it("seeds Jarne's no to Amazon (22 Dec)", () => {
    expect(SEED_FEEDBACK.map((s) => s.text)).toContain("Geen Amazon-verkoop of Amazon-merkcontent");
  });
});

describe("steering without a model", () => {
  const rows = [
    row({ id: "1", ideaId: "i1", ideaTitle: "Pet Clips", text: "te basic, voor particulieren", vote: "no", createdAt: at("20") }),
    row({ id: "2", ideaId: "i2", ideaTitle: "Claim Videos", text: "B2B voor verzekeraars, top", vote: "build", createdAt: at("21") }),
    row({ id: "3", text: "Geen Amazon-verkoop of Amazon-merkcontent", createdAt: at("22") }),
    row({ id: "4", text: "Meer diensten voor advocatenkantoren", createdAt: at("22") }),
    row({ id: "5", ideaId: "i3", ideaTitle: "X", text: "", vote: "later", createdAt: at("22") }),
  ] as (ReturnType<typeof row> & { ideaTitle?: string })[];
  it("puts a nee and a negated general line under 'wil niet', a bouwen and other general lines under 'wil'", () => {
    const s = fallbackSteer(rows, at("22"));
    expect(s.by).toBe("rules");
    expect(s.wantsNot).toEqual(expect.arrayContaining([expect.stringContaining("Amazon"), expect.stringContaining('te basic, voor particulieren (over "Pet Clips")')]));
    expect(s.wants).toEqual(expect.arrayContaining([expect.stringContaining("advocatenkantoren"), expect.stringContaining("verzekeraars")]));
    expect(s.basedOn).toBe(5);
    expect(s.lastFeedbackAt).toBe(at("22").toISOString());
  });
  it("is stale when feedback came in after it was built", () => {
    const s = fallbackSteer(rows, at("22"));
    expect(steerStale(s, rows)).toBe(false);
    expect(steerStale(null, rows)).toBe(true);
    expect(steerStale(s, [...rows, row({ createdAt: at("23") })])).toBe(true);
    expect(steerStale(null, [])).toBe(false);
  });
  it("cleans what the model returns (unique, at most 12)", () => {
    const s = cleanSteer({ wants: ["a b c d", "a b c d", ...Array.from({ length: 20 }, (_, i) => `line ${i}`)], wantsNot: ["x"] }, rows, at("22"));
    expect(s.wants).toHaveLength(12);
    expect(s.wantsNot).toEqual([]); // too short to mean anything
    expect(s.by).toBe("model");
  });
  it("is the high-weight block in the prompts, with his newest words verbatim", () => {
    const b = steerBlock(fallbackSteer(rows, at("22")), ["2026-12-22 algemeen: Geen Amazon"]);
    expect(b).toMatch(/HIGHEST WEIGHT after the hard rules/);
    expect(b).toMatch(/Jarne wil:\n- /);
    expect(b).toMatch(/Jarne wil niet:\n- .*Amazon/);
    expect(b).toMatch(/newest words \(verbatim\):\n- 2026-12-22 algemeen: Geen Amazon/);
    expect(steerBlock(null, [])).toBe("");
  });
});

describe("his 'nee' becomes a held-out calibration item", () => {
  it("one per idea, newest reason, must fail, never an anchor; without a lab concept the idea's own text", () => {
    const items = feedbackCalibrationItems([
      { feedback: row({ ideaId: "i1", text: "oud", vote: "no", createdAt: at("19") }), title: "Pet Clips", concept: null, summary: "Memorial videos", money: "$12", evidence: [] },
      { feedback: row({ ideaId: "i1", text: "te basic", vote: "no", createdAt: at("20") }), title: "Pet Clips", concept: null, summary: "Memorial videos", money: "$12", evidence: [] },
      { feedback: row({ ideaId: "i2", text: "top", vote: "build" }), title: "Y", concept: null, evidence: [] },
      { feedback: row({ ideaId: "i3", text: "", vote: "no" }), title: "Z", concept: null, evidence: [] },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ key: "jarne-no-i1", expect: "fail", anchor: false });
    expect(items[0].source).toContain('"te basic"');
    expect(items[0].concept).toMatchObject({ title: "Pet Clips", oneLiner: "Memorial videos", price: "$12", evidenceUrls: [] });
  });
});

describe("Telegram: the feedback link under every pitch", () => {
  const base = { title: "T", summary: "S", whyNow: "", money: "€1", cost: "€0", effort: "laag", firstStep: "", risks: "r", outsideBox: false };
  it("points at the Ideeën page of the dashboard and always fits within Telegram's limit", () => {
    const url = feedbackLink("https://ai-workflow-production-4c95.up.railway.app/", "abc");
    expect(url).toBe("https://ai-workflow-production-4c95.up.railway.app/dashboard/#ideas?idea=abc");
    const text = formatPitch({ ...base, body: "x".repeat(5000) }, { feedbackUrl: url });
    expect(text.length).toBeLessThanOrEqual(PITCH_MAX);
    expect(text.endsWith(url)).toBe(true);
    expect(text).toContain("Jouw mening stuurt het lab; zonder reactie beslist Claude op het bewijs");
    expect(formatIdea(base, { feedbackUrl: url })).toContain(url);
    expect(formatPitch({ ...base, body: "kort" })).toBe("kort");
  });
});

describe("dictation (browser, free Web Speech API)", () => {
  it("merges what was typed, the final pieces and what is still being heard", () => {
    expect(mergeTranscript("Te basic.", "want het is", "voor hobby")).toBe("Te basic. want het is voor hobby");
    expect(mergeTranscript("", " ja ", "")).toBe("ja");
    const ev = { resultIndex: 1, results: [[{ transcript: "oud" }], Object.assign([{ transcript: "geen apps" }], { isFinal: true }), [{ transcript: "voor con" }]] };
    expect(readResults(ev)).toEqual({ finals: "geen apps", interim: "voor con" });
  });
  it("hides the microphone when the browser cannot dictate", () => {
    const button = { hidden: false, addEventListener: () => {} };
    expect(attachDictation({ value: "" }, button, { win: {} })).toBeNull();
    expect(button.hidden).toBe(true);
  });
  it("writes into the box in nl-BE with interim results, and stops on a second tap", () => {
    let click: () => void = () => {};
    const made: Record<string, unknown>[] = [];
    class Rec { lang = ""; interimResults = false; continuous = false; onresult?: (e: unknown) => void; onend?: () => void; stopped = false;
      constructor() { made.push(this as unknown as Record<string, unknown>); } start() {} stop() { this.stopped = true; this.onend?.(); } }
    const button = { hidden: false, textContent: "", attrs: {} as Record<string, string>, setAttribute(k: string, v: string) { this.attrs[k] = v; }, addEventListener: (_: string, fn: () => void) => { click = fn; } };
    const box = { value: "Te basic." };
    const texts: string[] = [];
    attachDictation(box, button, { win: { webkitSpeechRecognition: Rec }, onText: (t: string) => texts.push(t) });
    expect(button.textContent).toBe("🎙️ Inspreken");
    click();
    const r = made[0] as unknown as Rec;
    expect(r).toMatchObject({ lang: "nl-BE", interimResults: true });
    expect(button.attrs["aria-pressed"]).toBe("true");
    r.onresult?.({ resultIndex: 0, results: [[{ transcript: "voor hobbyisten" }]] });
    expect(box.value).toBe("Te basic. voor hobbyisten");
    r.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: "voor hobbyisten" }], { isFinal: true })] });
    click();
    expect(r.stopped).toBe(true);
    expect(box.value).toBe("Te basic. voor hobbyisten");
    expect(button.attrs["aria-pressed"]).toBe("false");
    expect(texts.length).toBeGreaterThan(0);
  });
});

describe("Overleg: a pitch goes only to agents it is relevant to (22 Dec)", () => {
  const m = (id: string, roles: string[], businessId: string | null = null): CouncilMember => ({ id, name: id, roles, businessId });
  const team = [
    m("scout", ["ideas", "growth"]), m("ceo", []),
    m("crash", ["outreach", "sales"], "crash-explainer"),
    m("yt-whatif", ["youtube", "video"]), m("yt-sticks", ["youtube", "video"]),
    m("clips", ["video", "clips"]),
    m("mkt-a", ["marketing", "seo"]), m("mkt-b", ["marketing", "seo"]),
    m("trader", ["markets", "trading"]), m("debug", ["ops"]),
  ];
  const pitch = "Claim Walkthrough Videos: animated explainer videos for insurance agencies; the Brain e-mails agencies from public registers; $490 per video.";
  it("picks outreach and video, one of each kind, plus the CEO; never the trader or ops", () => {
    const r = pitchReviewers("scout", pitch, team);
    expect(r.at(-1)).toBe("ceo");
    expect(r).toContain("crash");
    expect(r.filter((x) => x.startsWith("yt-")).length).toBeLessThanOrEqual(1);
    expect(r).not.toContain("trader");
    expect(r).not.toContain("debug");
    expect(r.length).toBeLessThanOrEqual(5);
    expect(pitchRelevance(team[8], pitch)).toBe(0);
  });
  it("a pitch that names a business reaches that business's agent first", () => {
    expect(pitchRelevance(team[2], "Upsell for Crash Explainer clients")).toBeGreaterThanOrEqual(5);
  });
  it("nothing relevant: only the CEO agent", () => {
    expect(pitchReviewers("scout", "Something about gardening", team)).toEqual(["ceo"]);
  });
  it("without a text the old default stays (colleagues and marketing)", () => {
    expect(pitchReviewers("scout", undefined, team)).toEqual(expect.arrayContaining(["mkt-a", "ceo"]));
  });
  it("an empty 'geen data / buiten mijn domein' reply counts as silence; a real point does not", () => {
    expect(isEmptyContribution("Dit valt buiten mijn domein; ik heb geen data hierover. (twijfel)")).toBe(true);
    expect(isEmptyContribution("Outside my domain, no data on this.")).toBe(true);
    expect(isEmptyContribution("Goed punt", false)).toBe(true);
    expect(isEmptyContribution("In mijn cijfers openen advocaten 31% van de mails met een demo; start met 2 demo's.")).toBe(false);
  });
});

describe("the pitch text on the dashboard (22 Dec: the stored body was the reviser's English note, not the pitch)", async () => {
  const { pitchBody, looksLikePitch } = await import("../src/agents/ideaLab.js");
  const original = "💡 MoA Clip Factory\n\nHet idee\nKorte clips.\n\nWat we verkopen en aan wie (prijs)\n$2.400.";
  it("keeps a revised plan only when it is a whole pitch, else the original pitch", () => {
    expect(looksLikePitch(original)).toBe(true);
    expect(looksLikePitch("Revised pitch in Dutch keeping the strong parts (narrow niche) and fixing the critic's concern.")).toBe(false);
    expect(looksLikePitch("Herzien pitch in het Nederlands met dezelfde secties: idee, wat en aan wie, waarom niet zelf.")).toBe(false);
    expect(pitchBody("Revised pitch in Dutch keeping the strong parts.", original)).toBe(original);
    const revised = `${original}\n\nEerste stap: 1 sample en 10 gesprekken.`;
    expect(pitchBody(revised, original)).toBe(revised);
    expect(pitchBody("", original)).toBe(original);
  });
});
