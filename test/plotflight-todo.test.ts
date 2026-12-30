import { describe, expect, it } from "vitest";
import { plotflightTodo } from "../src/lib/plotflightTodo.js";

// PlotFlight's steps for Jarne (24 Dec), derived from the real state: an item goes once the state proves it.
describe("PlotFlight to-do for Jarne", () => {
  const nothing = { domainLive: false, payLinks: {}, resendKey: false };
  it("starts with the three steps that block selling, each with a link, dringend, in plain words", () => {
    const t = plotflightTodo(nothing);
    expect(t.slice(0, 3).map((i) => i.id)).toEqual(["pf-domain", "pf-stripe", "pf-resend"]);
    for (const i of t.slice(0, 3)) { expect(i.priority).toBe("dringend"); expect(i.link).toMatch(/^https:\/\//); }
    expect(t.find((i) => i.id === "pf-stripe")!.detail).toMatch(/\$128/);   // the kit combination is named
    expect(t.find((i) => i.id === "pf-stripe")!.detail).toMatch(/\$149/);   // and the monthly plan
  });
  it("drops what the state proves and names only the missing Stripe links", () => {
    const all = { home: "x", home_kit: "x", land: "x", land_kit: "x", bundle10: "x", bundle25: "x", plan5: "x" };
    const t = plotflightTodo({ domainLive: true, payLinks: { ...all, plan5: undefined }, resendKey: true });
    expect(t.some((i) => i.id === "pf-domain" || i.id === "pf-resend")).toBe(false);
    const s = t.find((i) => i.id === "pf-stripe")!;
    expect(s.title).toMatch(/1 /);
    expect(s.detail).toMatch(/\$149/);
    expect(s.detail).not.toMatch(/\$128/);
    expect(plotflightTodo({ domainLive: true, payLinks: all, resendKey: true }).some((i) => i.id === "pf-stripe")).toBe(false);
  });
  it("keeps the later steps as manual items Jarne ticks", () => {
    const t = plotflightTodo(nothing);
    for (const id of ["pf-google-ads", "pf-fiverr", "pf-upwork", "pf-legal", "pf-testmail", "pf-tax-advice"]) expect(t.find((i) => i.id === id)?.manual, id).toBe(true);
  });
  // 25 Dec: hello@plotflight.com has no mailbox (no MX record), so a customer who answers a PlotFlight mail gets a bounce
  // and no outreach can start; and the proof order of 25 Dec went out, only Jarne can see whether its mails arrived.
  it("the mailbox is dringend and says why; checking the three test mails is a 1-minute dringend step without his address", () => {
    const t = plotflightTodo(nothing);
    const m = t.find((i) => i.id === "pf-mailbox")!;
    expect(m).toMatchObject({ priority: "dringend", impact: 3 });
    expect(m.title).toMatch(/40 min/);
    expect(m.detail).toMatch(/foutmelding/);
    const c = t.find((i) => i.id === "pf-testmail")!;
    expect(c).toMatchObject({ priority: "dringend", impact: 3 });
    expect(c.title).toMatch(/3 testmails/);
    expect(c.title).toMatch(/ook in spam/);
    expect(c.title).toMatch(/1 min/);
    expect(c.title + (c.detail ?? "")).toMatch(/het adres dat je voor de proefbestelling gaf/);
    expect(JSON.stringify(t)).not.toMatch(/[\w.+-]+@(?!plotflight\.com)[\w-]+\.[a-z]{2,}/i);   // no personal address in the repo
    // the 1-minute check comes first
    const urgent = plotflightTodo({ domainLive: true, payLinks: { home: "x", home_kit: "x", land: "x", land_kit: "x", bundle10: "x", bundle25: "x", plan5: "x" }, resendKey: true }).filter((i) => i.priority === "dringend").map((i) => i.id);
    expect(urgent).toEqual(["pf-testmail", "pf-mailbox", "pf-gsc"]);
  });
  it("the mailbox goes by itself once the login test passed, never by a tick; a failed login is named; then the address moves up", () => {
    const at = (mailbox?: { live: boolean; error: string | null }) => plotflightTodo({ ...nothing, mailbox });
    expect(at().find((i) => i.id === "pf-mailbox")!.manual).toBeFalsy();
    expect(at({ live: false, error: "Invalid login" }).find((i) => i.id === "pf-mailbox")!.detail).toMatch(/Invalid login/);
    const live = at({ live: true, error: null });
    expect(live.some((i) => i.id === "pf-mailbox")).toBe(false);
    expect(live.find((i) => i.id === "pf-legal")).toMatchObject({ priority: "deze-week", impact: 3 });
    expect(live.find((i) => i.id === "pf-legal")!.detail).toMatch(/CAN-SPAM/);
  });
  it("asks a bookkeeper about tax on US sales later, and does not list what he already did", () => {
    const x = plotflightTodo(nothing).find((i) => i.id === "pf-tax-advice")!;
    expect(x.priority).toBe("later");
    expect(x.title).toMatch(/boekhouder/);
    expect(x.title).toMatch(/btw|sales tax/);
    expect(x.detail).toMatch(/Stripe Tax/);
  });
  it("says concretely what to do for the mailbox: where, which address, the steps doc, and no password in the chat", () => {
    const m = plotflightTodo(nothing).find((i) => i.id === "pf-mailbox")!;
    expect(m.title).toMatch(/hello@plotflight\.com/);
    expect(m.title).toMatch(/Google Workspace Business Starter/);
    expect(m.link).toMatch(/^https:\/\/workspace\.google\.com\/business\/signup/);
    expect(m.doc).toBe("plotflight-mailbox");
    expect(m.detail).toMatch(/PLOTFLIGHT_MB1_PASS/);
    expect(m.detail).toMatch(/nooit in de chat/);
  });
});
