// The house film "outside and inside" (29 Dec): what an order needs, the private upload link, when photos go, the mails,
// the to-do for Jarne. No database (plotflight-house-db.test.ts does the routes).
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Customer, customerList } from "../src/lib/customers.js";
import { BASE_PRICE, PAY_LINK_KEYS, confirmEmail, deliveryEmail, payLinkFor, priceCentsOf, priceOf, validateOrder } from "../src/lib/plotflight.js";
import { HOUSE, type HouseFile, type HouseOrder, LIMITS, full, mailWaits, missingOf, newHouse, perRoom, photosIn, purgeWhy, roomName, sendLink, tokenOk, uploadOpen, uploadToken } from "../src/lib/plotHouse.js";
import { houseReceivedEmail, photosInEmail } from "../src/lib/plotHouseMail.js";
import { sniff } from "../src/lib/plotPhotos.js";
import { plotflightTodo } from "../src/lib/plotflightTodo.js";
import { PHOTO_PATH } from "../src/plotflightHost.js";
import { houseLine, photoGroups } from "../src/dashboard/js/plotflightHouse.js";

const NOW = Date.parse("2026-12-30T12:00:00Z"), H = 3_600_000, DAY = 24 * H, ago = (ms: number) => new Date(NOW - ms).toISOString();
const file = (kind: HouseFile["kind"], room = "", at = ago(H), bytes = 1000): HouseFile => ({ id: `f_${randomBytes(8).toString("hex")}`, kind, ...(room ? { room } : {}), type: "jpg", bytes, w: 3000, h: 2000, at });
const order = (o: Partial<HouseOrder> & Record<string, unknown> = {}) => ({ id: "pf_abc1234", at: ago(2 * H), status: "new", package: "home_inside" as const, name: "Ann Lee", email: "ann@land.test", role: "agent", country: "United States", address: "A quiet street", photoRights: true as const, house: newHouse(), ...o }) as HouseOrder & Parameters<typeof houseReceivedEmail>[0];
it("takes no parcel in North Carolina (30 Dec: that state asks a surveyor's licence for measured maps)", () => {
  const f = { name: "Ann", email: "ann@land.test", role: "agent", country: "United States", package: "land", consent: true };
  for (const x of [{ address: "12 Ridge Rd, Boone, NC 28607" }, { address: "12 Ridge Rd, Boone NC" }, { address: "parcel 2905", county: "Watauga County, North Carolina" }, { address: "Lot 4, north carolina" }]) expect(validateOrder({ ...f, ...x })).toMatchObject({ ok: false, error: expect.stringContaining("North Carolina") });
  for (const x of [{ address: "9 North Carolina Ave, Austin, TX 78701" }, { address: "NC Smith Rd 4, Blanco, TX" }, { address: "1 Test Rd", county: "Hale County" }]) expect(validateOrder({ ...f, ...x }).ok).toBe(true);
  expect(validateOrder({ ...f, country: "Netherlands", address: "Kavel NC 12" }).ok).toBe(true);
});
const form = { name: "Ann", email: "ann@land.test", role: "agent", country: "United States", address: "1 Test Rd", package: "home_inside", consent: true, photoRights: true };
const both = [file("room", "Kitchen"), file("room", "Kitchen"), file("room"), file("outside")];

describe("house film: the order", () => {
  it("cannot be ordered while the switch is off, whatever the form says", () => {
    expect(validateOrder(form, false)).toMatchObject({ ok: false, error: "Please choose a package." });
    expect(validateOrder(form, true)).toMatchObject({ ok: true, order: { package: "home_inside", photoRights: true } });
    if (!HOUSE.live) expect(validateOrder(form).ok).toBe(false);
  });
  it("needs the tick about the photos and the seller, in the language of the form", () => {
    expect(validateOrder({ ...form, photoRights: false }, true)).toMatchObject({ ok: false, error: expect.stringMatching(/seller agrees/) });
    expect(validateOrder({ ...form, photoRights: undefined, site: "nl" }, true)).toMatchObject({ ok: false, error: expect.stringMatching(/verkoper akkoord/) });
    expect(validateOrder({ ...form, package: "land", photoRights: undefined }, true)).toMatchObject({ ok: true });
  });
  it("has one price and no listing kit, and never gets another package's payment link", () => {
    const o = order(), others = Object.fromEntries(PAY_LINK_KEYS.filter((k) => k !== "home_inside").map((k) => [k, `https://buy.stripe.com/${k}`]));
    expect(BASE_PRICE.home_inside).toBe(HOUSE.price);
    expect([priceOf(o), priceCentsOf({ ...o, kit: true })]).toEqual([`$${HOUSE.price}`, HOUSE.price * 100]);
    expect(validateOrder({ ...form, kit: true }, true)).toMatchObject({ order: expect.not.objectContaining({ kit: true }) });
    expect(payLinkFor(others, o)).toBeNull();
    expect(payLinkFor({ ...others, home_inside: "https://buy.stripe.com/house" }, o)).toBe("https://buy.stripe.com/house?client_reference_id=pf_abc1234&prefilled_email=ann%40land.test");
  });
  it("asks for rooms and the outside, or a link; a floor plan is never required", () => {
    expect(missingOf(order())).toEqual(["rooms", "outside"]);
    expect(missingOf(order({ house: { nonce: "x", files: [file("room", "Kitchen"), file("plan")] } }))).toEqual(["outside"]);
    expect(missingOf(order({ house: { nonce: "x", files: both } }))).toEqual([]);
    expect(missingOf(order({ listing: "https://listing.test/1" }))).toEqual([]);
    expect(photosIn(order({ house: { nonce: "x", files: both } }))).toBe(false);
    expect(perRoom(both)).toEqual([["Kitchen", 2], ["", 1]]);
  });
  it("keeps a room's name short and plain", () => {
    expect(roomName("  Living\n room <img src=x> ")).toBe("Living room img src x");
    expect(roomName("x".repeat(90))).toHaveLength(40);
    expect(roomName({ a: 1 })).toBe("");
  });
});

describe("house film: the private link", () => {
  const key = randomBytes(32);
  it("opens one order only, and only with the server's key", () => {
    const a = order(), b = order({ id: "pf_other99" }), t = uploadToken(a, key);
    expect(tokenOk(a, key, t)).toBe(true);
    expect([tokenOk(b, key, t), tokenOk(a, randomBytes(32), t), tokenOk(a, null, t), tokenOk(a, key, ""), tokenOk(a, key, undefined), tokenOk(a, key, `${t}x`), tokenOk(undefined, key, t), tokenOk({ ...a, house: undefined }, key, t)]).toEqual(Array(8).fill(false));
    expect(JSON.stringify(a)).not.toContain(t);
    // After the # the secret never reaches a server log or another site.
    expect(sendLink(a, key)).toBe(`https://plotflight.com/send-photos#pf_abc1234.${t}`);
    expect(sendLink({ ...a, lang: "nl" }, key)).toContain("/nl/fotos-sturen#");
  });
  it("closes after 30 days and once the film is delivered or refused", () => {
    expect(uploadOpen(order(), NOW)).toBe(true);
    expect([order({ at: ago(31 * DAY) }), order({ status: "delivered" }), order({ status: "refused" }), order({ package: "land" })].map((o) => uploadOpen(o, NOW))).toEqual([false, false, false, false]);
  });
  it("only the customer's own routes pass on plotflight.com, never the one that shows photos", () => {
    const ok = ["/photos", "/photos/done", "/photos/f_0123456789abcdef"], bad = ["/photo-files/f_0123456789abcdef", "/photos/../confirm", "/photos/f_1", "/confirm", "/photos/done/x"];
    expect(ok.map((p) => PHOTO_PATH.test(`/api/plotflight/orders/pf_abc1234${p}`))).toEqual([true, true, true]);
    expect(bad.map((p) => PHOTO_PATH.test(`/api/plotflight/orders/pf_abc1234${p}`))).toEqual([false, false, false, false, false]);
  });
});

describe("house film: limits and deleting", () => {
  it("stops at the files, the size of one order and the size of a day", () => {
    const many = order({ house: { nonce: "x", files: Array.from({ length: LIMITS.orderFiles }, () => file("room")) } });
    expect(full(many, 1, [], NOW)).toBe("files");
    const big = order({ house: { nonce: "x", files: [file("room", "", ago(H), LIMITS.orderBytes - 10)] } });
    expect([full(big, 10, [big], NOW), full(big, 11, [big], NOW)]).toEqual([null, "order"]);
    const crowd = Array.from({ length: 9 }, (_, i) => order({ id: `pf_crowd${i}`, house: { nonce: "x", files: [file("room", "", ago(H), LIMITS.orderBytes)] } }));
    expect(full(order(), 1, crowd, NOW)).toBe("day");
    expect(full(order(), 1, crowd.map((o) => ({ ...o, house: { nonce: "x", files: o.house!.files.map((f) => ({ ...f, at: ago(25 * H) })) } })), NOW)).toBeNull();
  });
  it("deletes unfinished uploads after 48 hours and everything 60 days after delivery, never during the work", () => {
    const at = (kind: Partial<HouseOrder>, old: number, files = [file("room", "", ago(old))]) => purgeWhy(order({ at: ago(old), ...kind, house: { nonce: "x", files, ...(kind.house ?? {}) } }), NOW);
    expect([at({}, 47 * H), at({}, 49 * H)]).toEqual([null, "unfinished"]);
    const all = (old: number) => ({ nonce: "x", files: both.map((f) => ({ ...f, at: ago(old) })), doneAt: ago(old) });
    expect(purgeWhy(order({ house: all(10 * DAY) }), NOW)).toBeNull();
    expect(purgeWhy(order({ house: all(61 * DAY) }), NOW)).toBe("closed");
    expect([at({ status: "checked" }, 10 * DAY), at({ status: "paid" }, 90 * DAY)]).toEqual([null, null]);
    expect([59, 61].map((d) => purgeWhy(order({ status: "delivered", deliveredAt: ago(d * DAY), house: all(80 * DAY) }), NOW))).toEqual([null, "delivered"]);
    expect(purgeWhy(order(), NOW)).toBeNull();
  });
  it("confirms by itself 20 minutes after the last photo, once", () => {
    expect(mailWaits(order({ at: ago(10 * 60_000) }), NOW)).toBe(false);
    expect(mailWaits(order(), NOW)).toBe(true);
    expect(mailWaits(order({ house: { nonce: "x", files: [file("room", "", ago(60_000))] } }), NOW)).toBe(false);
    expect([mailWaits(order({ house: { ...newHouse(), mails: 1 } }), NOW), mailWaits(order({ email: "a@example.com" }), NOW), mailWaits(order({ mailHeld: true }), NOW)]).toEqual([false, false, false]);
  });
  it("knows a file by its bytes, not by its name", () => {
    const b = (s: string) => Buffer.from(s.padEnd(20, " "), "latin1");
    expect([b("\xff\xd8\xff\xe0"), b("%PDF-1.7"), b("RIFFxxxxWEBPVP8 "), b("xxxxftypheic"), b("<svg xmlns="), b("GIF89a"), b("MZ"), Buffer.from("x")].map(sniff)).toEqual(["jpg", "pdf", "webp", "heic", null, null, null, null]);
  });
});

describe("house film: the mails", () => {
  const link = "https://plotflight.com/send-photos#pf_abc1234.TOKEN";
  it("says what we have, what is missing and where to send it, before any payment", () => {
    const m = houseReceivedEmail(order({ house: { nonce: "x", files: both.slice(0, 3) } }), link);
    expect(m.text).toContain("3 photos of the inside (Kitchen 2, no room name 1)");
    expect(m.text).toContain("Still missing: photos of the house outside");
    expect(m.text).toContain(link);
    expect(m.text).toMatch(/only pay once we confirm/);
    expect(m.text).toContain(`Within ${HOUSE.hours} hours of your payment`);
    expect(m.text).toMatch(/delete them 60 days after delivery/);
    expect(m.text).not.toContain("buy.stripe.com");
    expect(m.subject).toContain("we still need photos");
  });
  it("asks for nothing when all is in, and names the floor plan as a choice", () => {
    const m = houseReceivedEmail(order({ house: { nonce: "x", files: both } }), link);
    expect(m.text).not.toContain("Still missing");
    expect(m.text).toMatch(/also works without one; we then show no sizes/);
    expect(houseReceivedEmail(order({ house: { nonce: "x", files: [...both, file("plan")] } }), link).text).not.toMatch(/Do you have a floor plan/);
    expect(houseReceivedEmail(order(), null).text).toMatch(/Reply to this email with the photos/);
  });
  it("repeats nothing a stranger could misuse, and is Dutch for a Dutch order", () => {
    const evil = houseReceivedEmail(order({ name: "Ann http://evil.test/x", address: "x\n\nBuy at www.evil.test <b>", house: { nonce: "x", files: [file("room", "https://evil.test/a")] } }), link);
    expect(evil.text + evil.html).not.toMatch(/evil\.test/);
    expect(evil.html).not.toContain("<b>");
    const nl = houseReceivedEmail(order({ lang: "nl", country: "Belgium", house: { nonce: "x", files: both } }), link);
    expect(nl.text).toContain("3 foto's van binnen (Kitchen 2, zonder naam 1)");
    expect(nl.text.replace(/https:\S+/g, "")).not.toMatch(/\b(the|your|photos|order)\b/i);
    expect(photosInEmail(order({ lang: "nl", house: { nonce: "x", files: both } })).subject).toContain("alles is binnen");
    expect(photosInEmail(order({ house: { nonce: "x", files: both } })).text).toContain("1 photo of the outside");
  });
  it("confirms and delivers in its own words: 48 hours, and what the rooms are", () => {
    for (const lang of [undefined, "nl"] as const) {
      const c = confirmEmail(order({ lang }), "https://buy.stripe.com/x", `$${HOUSE.price}`), d = deliveryEmail(order({ lang }), [{ label: "Film", url: "https://x.test/a.mp4" }]);
      expect(c.text).toContain("48"); expect(c.text).not.toMatch(/\b24\b/);
      expect(d.text).toMatch(/60 (days|dagen)/); expect(c.text).toMatch(/without our name|zonder onze naam/); expect(d.text).toMatch(/simplified furniture|vereenvoudigde meubels/);
      expect(c.text + d.text).not.toMatch(/undefined|NaN/);
    }
  });
});

describe("house film: Jarne's side", () => {
  const base = { domainLive: true, payLinks: {}, resendKey: true };
  it("asks for the payment link and the key only while they are missing", () => {
    const ids = (house: { live: boolean; filesKey: boolean }, payLinks = {}) => plotflightTodo({ ...base, payLinks, house }).filter((i) => ["pf-stripe-house", "pf-files-key"].includes(i.id)).map((i) => [i.id, i.priority]);
    expect(ids({ live: false, filesKey: false })).toEqual([["pf-stripe-house", "deze-week"], ["pf-files-key", "deze-week"]]);
    expect(ids({ live: true, filesKey: true })).toEqual([["pf-stripe-house", "dringend"]]);
    expect(ids({ live: true, filesKey: true }, { home_inside: "https://buy.stripe.com/x" })).toEqual([]);
    const t = plotflightTodo({ ...base, house: { live: false, filesKey: true } }).find((i) => i.id === "pf-stripe-house")!;
    expect(t.title).toContain(`$${HOUSE.price}`); expect(t.title).toMatch(/\d+ min/);
  });
  it("follows the photos and the 48 hours in the customer list", () => {
    const row = (o: object) => customerList({ payments: [], crash: [], plot: [{ ...order(), email: "ann@land.test", ...o }] }, new Date(NOW))[0] as Customer;
    const step = (c: Customer, re: RegExp) => c.steps.find((s) => re.test(s.label));
    expect(step(row({}), /Foto's/)?.state).toBe("wacht");
    expect(step(row({ house: { nonce: "x", files: both, doneAt: ago(H) } }), /Foto's/)?.state).toBe("goed");
    expect(step(row({}), /48 uur/)).toBeTruthy();
    const pay = (h: number) => customerList({ payments: [{ id: "cs", at: ago(h * H), amountCents: HOUSE.price * 100, currency: "USD", refundedCents: 0, kind: null, ref: "pf_abc1234", internal: false, recorded: true, granted: true, mailedAt: null }], crash: [], plot: [{ ...order(), email: "ann@land.test", status: "checked", priceCents: HOUSE.price * 100 }] }, new Date(NOW))[0];
    expect([30, 49].map((h) => step(pay(h), /48 uur/)?.state)).toEqual(["wacht", "fout"]);
  });
  it("shows the photos per room on the dashboard", () => {
    expect(photoGroups([...both, file("plan")]).map(([n, l]) => [n, l.length])).toEqual([["Buitenkant", 1], ["Kitchen", 2], ["Kamer zonder naam", 1], ["Plattegrond", 1]]);
    expect(houseLine({ house: { files: both.slice(0, 1) }, missing: ["outside"] })).toMatch(/^1 foto, geen plattegrond.*Ontbreekt nog: foto's van de buitenkant/);
    expect(houseLine({ house: { files: both, doneAt: ago(H) }, missing: [] })).toMatch(/nakijken en de betaallink mailen/);
    expect(readFileSync("src/dashboard/js/plotflightHouse.js", "utf8")).not.toContain("innerHTML");
  });
});
