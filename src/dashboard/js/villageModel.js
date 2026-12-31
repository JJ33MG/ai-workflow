// Mijn dashboard (Jarne, 16 Dec: "my dashboard, with the visible village, but much cooler"): what the village on the
// front page shows, derived from /api/dashboard. Pure (no DOM, no three.js), so the tests run it on plain data.
// Brain always current: every business in the data is a building; its look comes from the server's derived status
// (b.live, lib/liveStatus.ts), its size from what it earned, its smoke from work done today, its flag from what waits
// on Jarne, its pulse from what failed. A business added later gets a building and a place without edits here.
import { archived } from "./archive.js";
import { waitingFor, wentWrong } from "./todayModel.js";

/** Derived state (liveStatus.ts LiveState) → how the building is drawn. */
export const LOOK = {
  stopped: "ruin",
  parked: "closed",
  paused: "closed",
  problem: "problem",
  earning: "earning",
  live: "open",
  running: "open",
  review: "quiet",
  quiet: "quiet",
  building: "scaffold",
  planned: "plot",
};
const LIGHT = { live: "warm", manual: "warm", test: "blue", warn: "amber", error: "red" };
const lightOf = (tone) => LIGHT[tone] ?? "off";

/** "The Sticks (YouTube)" → "The Sticks". */
export const shortName = (name) => String(name ?? "").replace(/\s*\([^)]*\)\s*$/, "").trim() || String(name ?? "");

// Businesses with a page of their own in the menu; any other opens its page under Alle bedrijven.
const PAGE = {
  roadgem: "routify", "crash-explainer": "crash", "apify-store": "apify", plotflight: "plotflight", "copy-trade": "copytrade", beleggen: "invest", games: "games",
  clipping: "clips", "cartoon-content": "videos", "black-box-files": "videos", whatif: "videos",
};
/** Where the button on a building's card goes: { section } or { business }. */
export const pageOf = (bizId) => (PAGE[bizId] ? { section: PAGE[bizId] } : { business: bizId });

// The launch list names a few businesses in its own words (routifyLaunch.ts businessOf).
const TODO_ALIAS = { roamgem: "roadgem", etsy: "etsy-pod", sticks: "cartoon-content", copytrade: "copy-trade" };

const HOUR = 3600_000;
const BUSY_MS = HOUR; // an agent that ran in the last hour is at work

/** How a character behaves: busy (walking, working), idle (standing), asleep (paused) or alert (something is wrong). */
export function moodOf(agent, now = Date.now()) {
  const h = agent?.health;
  if (h === "paused") return "asleep";
  if (h === "failing" || h === "blocked" || h === "retrying" || h === "stale") return "alert";
  if (h === "running") return "busy";
  if (h === "ok" && agent.lastRunAt && now - Date.parse(agent.lastRunAt) <= BUSY_MS) return "busy";
  return "idle";
}

// ---- Day and night by Prague time ----
// Sunrise and sunset in Prague, local clock hours, mid-month. Good to a quarter of an hour, which is all a sky needs.
const SUN = [[7.9, 16.4], [7.2, 17.2], [6.2, 18.1], [6.1, 19.8], [5.2, 20.6], [4.9, 21.2], [5.1, 21.1], [5.8, 20.3], [6.6, 19.2], [7.4, 18.1], [7.1, 16.3], [7.9, 16.0]];
const TWILIGHT = 0.75; // hours on either side of sunrise and sunset
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** The sky at a moment: { hour, phase: night | dawn | day | dusk, light: 0 (night) … 1 (day), rise, set }. */
export function skyAt(now = new Date(), timeZone = "Europe/Prague") {
  const date = new Date(now);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", month: "numeric", hourCycle: "h23" }).formatToParts(date).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) + Number(parts.minute) / 60;
  const [rise, set] = SUN[Number(parts.month) - 1] ?? SUN[0];
  const up = smooth((hour - (rise - TWILIGHT)) / (2 * TWILIGHT));
  const down = 1 - smooth((hour - (set - TWILIGHT)) / (2 * TWILIGHT));
  const light = Math.min(up, down);
  const phase = light <= 0 ? "night" : light >= 1 ? "day" : hour < 12 ? "dawn" : "dusk";
  return { hour, phase, light, rise, set };
}

/** Same calendar day in Prague? */
function sameDay(a, b, timeZone = "Europe/Prague") {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  return f.format(new Date(a)) === f.format(new Date(b));
}

// ---- Where everything stands ----
// Rings around HQ (0,0). x to the right, z towards the viewer. Open businesses take the places nearest HQ, front first;
// closed ones (stopped, parked, paused) the back of the outer rings: quiet ruins on the edge.
const RING_0 = 1.45, RING_GAP = 1.15, SPACING = 1.1;
const ringRadius = (k) => RING_0 + k * RING_GAP;
const ringSlots = (k) => Math.floor(Math.PI / Math.asin(SPACING / (2 * ringRadius(k))));
const FRONT = Math.PI / 2;
const turn = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };

/**
 * Places for the buildings: { at: { key: { x, z, ring } }, radius } (radius of the island that holds them all).
 * Deterministic: the same set of businesses always gets the same places.
 */
export function layoutVillage(buildings) {
  const rings = []; // per ring: the free slot angles
  const ring = (k) => {
    while (rings.length <= k) {
      const i = rings.length, n = ringSlots(i);
      // the first ring leaves the path to HQ's door free (half a slot off the front)
      rings.push(Array.from({ length: n }, (_, s) => FRONT + ((s + (i === 0 ? 0.5 : 0)) * 2 * Math.PI) / n));
    }
    return rings[k];
  };
  const at = {};
  let outer = 0;
  const take = (key, from, towards) => {
    let k = from;
    while (ring(k).length === 0) k++;
    const free = ring(k);
    let best = 0;
    for (let i = 1; i < free.length; i++) if (turn(free[i], towards) < turn(free[best], towards) - 1e-9) best = i;
    const [a] = free.splice(best, 1);
    const r = ringRadius(k);
    at[key] = { x: Math.round(Math.cos(a) * r * 1000) / 1000, z: Math.round(Math.sin(a) * r * 1000) / 1000, ring: k };
    outer = Math.max(outer, k);
  };
  const town = buildings.map((b, i) => ({ b, i })).filter((x) => x.b.district !== "edge");
  // the earners and the bigger teams nearest HQ; then the order of the data
  town.sort((p, q) => (q.b.revenueMonth ?? 0) - (p.b.revenueMonth ?? 0) || (q.b.agents?.length ?? 0) - (p.b.agents?.length ?? 0) || p.i - q.i);
  for (const { b } of town) take(b.key, 0, FRONT);
  // closed ones never in the first ring: from the back of the town's outer ring, further out when that is full
  const edgeFrom = Math.max(1, outer);
  for (const b of buildings) if (b.district === "edge") take(b.key, edgeFrom, -FRONT);
  return { at, radius: ringRadius(outer) + 0.8 };
}

/** How near HQ's centre a road ends (its doorstep). */
export const HQ_DOOR = 0.8;
const polar = (r, a) => [Math.round(Math.cos(a) * r * 1000) / 1000, Math.round(Math.sin(a) * r * 1000) / 1000];

/**
 * The road from a place to HQ as points [[x, z], …]: straight in from the first ring; from further out, in to the lane
 * between two rings, along it to the nearest gap between that ring's plots, and in again. Never across a plot.
 */
export function roadOf(place) {
  const pts = [[place.x, place.z]];
  let a = Math.atan2(place.z, place.x);
  for (let j = (place.ring ?? 0) - 1; j >= 0; j--) {
    const lane = ringRadius(j) + RING_GAP / 2, n = ringSlots(j);
    pts.push(polar(lane, a));
    // gaps sit half a slot from the ring's plots
    let gap = a;
    for (let s = 0, best = Infinity; s < n; s++) {
      const g = FRONT + ((s + (j === 0 ? 0 : 0.5)) * 2 * Math.PI) / n;
      if (turn(g, a) < best) { best = turn(g, a); gap = g; }
    }
    let delta = ((gap - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const steps = Math.max(1, Math.ceil(Math.abs(delta) / 0.14));
    for (let i = 1; i <= steps; i++) pts.push(polar(lane, a + (delta * i) / steps));
    a += delta;
  }
  pts.push(polar(HQ_DOOR, a));
  return pts;
}

// ---- Overleg: agents that talk to each other (GET /api/overleg/live) ----
const TALK = { decision: "CEO beslist", pitch: "Pitch", debate: "Discussie", question: "Vraag", share: "Deelt" };
const TALK_RANK = ["decision", "pitch", "debate", "question", "share"];
const TALK_FRESH_MS = 6 * HOUR, MAX_TALKS = 4, TOPIC_MAX = 42;
const clip = (s, n) => { const t = String(s ?? "").replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

/**
 * The conversations to stage: [{ threadId, kind, label, topic, spot, speaker, members, text, at }]. A decision or a
 * pitch gathers at HQ ("hq"); any other talk happens at the building of who started it (company-wide agents: HQ).
 * An agent stands in one conversation at a time (decisions first, then the newest); sleeping agents stay out.
 */
export function talksOf(overleg, agents, now = Date.now()) {
  if (!Array.isArray(overleg)) return [];
  const byId = new Map((agents ?? []).map((a) => [a.id, a]));
  const rank = (k) => { const i = TALK_RANK.indexOf(k); return i < 0 ? TALK_RANK.length : i; };
  const when = (t) => Date.parse(t?.lastMessage?.at ?? t?.at ?? "") || 0;
  const list = overleg
    .filter((t) => t && t.threadId != null && Array.isArray(t.participants) && now - when(t) <= TALK_FRESH_MS)
    .sort((a, b) => (rank(a.kind) === 0 ? 0 : 1) - (rank(b.kind) === 0 ? 0 : 1) || when(b) - when(a));
  const busy = new Set(), out = [];
  for (const t of list) {
    if (out.length >= MAX_TALKS) break;
    const members = [...new Set(t.participants)].filter((id) => byId.has(id) && !busy.has(id) && moodOf(byId.get(id), now) !== "asleep").slice(0, 7);
    if (members.length < 2) continue;
    for (const id of members) busy.add(id);
    const kind = TALK[t.kind] ? t.kind : "share";
    const author = t.lastMessage?.author;
    out.push({
      threadId: String(t.threadId),
      kind,
      label: TALK[kind],
      topic: clip(t.topic, TOPIC_MAX),
      spot: kind === "decision" || kind === "pitch" ? "hq" : (byId.get(members[0]).businessId ?? "hq"),
      speaker: members.includes(author) ? author : members[0],
      members,
      text: clip(t.lastMessage?.text, 160),
      at: new Date(when(t)).toISOString(),
    });
  }
  return out;
}

const count = (n, max) => Math.min(max, Math.max(0, n));

/** The village: { sky, hq, buildings, talks, stats, radius, signature }. */
export function villageModel(d, { now = Date.now(), overleg = null } = {}) {
  const t = now instanceof Date ? now.getTime() : Number(now);
  const agents = d?.agents ?? [];
  const agentBiz = new Map(agents.map((a) => [a.id, a.businessId ?? null]));

  // what waits on Jarne, per business id
  const waits = {};
  const add = (id, n = 1) => { if (id) waits[id] = (waits[id] ?? 0) + n; };
  let hqFlag = 0;
  for (const a of d?.approvals ?? []) {
    const id = a.businessId ?? agentBiz.get(a.agentId) ?? null;
    if (id) add(id); else hqFlag++;
  }
  for (const g of d?.jarneTodo ?? []) if (!g.stopped) add(g.business, g.items?.length ?? 0);
  for (const i of d?.routify?.items ?? []) {
    if (i.owner !== "jarne" || i.stopped || i.status === "done" || i.status === "waiting") continue;
    if (i.business === "general") hqFlag++; else add(TODO_ALIAS[i.business] ?? i.business);
  }
  // what failed in the last 24 hours, per business id
  const failed = {};
  for (const p of d?.problems ?? []) {
    if (t - Date.parse(p.updatedAt) > 24 * HOUR) continue;
    const id = agentBiz.get(p.agentId);
    if (id) failed[id] = (failed[id] ?? 0) + 1;
  }
  const person = (a) => ({ id: a.id, name: a.name ?? a.id, mood: moodOf(a, t), health: a.health, reason: a.reason ?? "" });

  const buildings = (d?.businesses ?? []).filter((b) => !archived(b)).map((b) => {
    const lv = b.live ?? null;
    const look = lv ? (LOOK[lv.state] ?? "open") : "plot";
    const shut = look === "ruin" || look === "closed";
    const team = agents.filter((a) => a.businessId === b.id).map(person);
    const revenueToday = b.revenueToday ?? 0, revenueMonth = b.revenueMonth ?? 0;
    const alert = !shut && (lv?.state === "problem" || (b.openProblems ?? 0) > 0 || team.some((a) => a.health === "failing" || a.health === "blocked"));
    return {
      key: b.id,
      name: b.name ?? b.id,
      tag: shortName(b.name ?? b.id),
      kind: b.kind ?? "Bedrijf",
      look,
      district: shut ? "edge" : "town",
      state: lv?.state ?? null,
      tone: lv?.tone ?? "off",
      light: shut ? "off" : lightOf(lv?.tone),
      label: lv?.label ?? "Onbekend",
      detail: lv?.detail ?? "",
      facts: lv?.facts ?? [],
      closed: lv?.closed ?? null,
      // 1 = nothing earned yet, 2 = earns, 3 = earns well (from €100 this month)
      tier: shut ? 1 : revenueMonth >= 10000 ? 3 : revenueMonth > 0 ? 2 : 1,
      // carts with money on the road to HQ: one per sale-sized step of today's revenue, at most three
      carts: shut || revenueToday <= 0 ? 0 : count(1 + Math.floor(revenueToday / 10000), 3),
      smoke: !shut && look !== "plot" && (team.some((a) => a.mood === "busy") || revenueToday > 0 || Boolean(lv?.lastActivityAt && sameDay(lv.lastActivityAt, t))),
      flag: shut ? 0 : (waits[b.id] ?? 0),
      alert,
      pulse: !shut && (alert || (failed[b.id] ?? 0) > 0),
      revenueToday,
      revenueMonth,
      costsMonth: b.costsMonth ?? 0,
      salesMonth: b.salesMonth ?? 0,
      agents: team,
      page: pageOf(b.id),
    };
  });
  const layout = layoutVillage(buildings);
  for (const b of buildings) { Object.assign(b, layout.at[b.key]); b.road = roadOf(b); }

  const brain = d?.brain?.nodes?.find((n) => n.id === "brain")?.status;
  const hq = {
    key: "hq",
    name: "Hoofdkwartier",
    tag: "Jarne HQ",
    label: brain?.label ?? d?.overall?.headline ?? "Onbekend",
    detail: brain?.detail ?? "",
    tone: brain?.state ?? "off",
    light: lightOf(brain?.state),
    status: d?.overall?.status ?? "off",
    headline: d?.overall?.headline ?? "",
    flag: hqFlag,
    crew: agents.filter((a) => (a.businessId ?? null) === null).map(person),
  };
  const m = d?.money ?? {};
  const stats = {
    revenueToday: m.revenueToday ?? 0,
    revenueMonth: m.revenueMonth ?? 0,
    costsMonth: m.costsMonth ?? 0,
    netMonth: m.netMonth ?? (m.revenueMonth ?? 0) - (m.costsMonth ?? 0),
    waiting: d ? waitingFor(d, 999).length : 0,
    wrong: d ? wentWrong(d, t, 999).total : 0,
  };
  // What the static scene is built from: when this text changes, the buildings are rebuilt; otherwise only the moving
  // parts (characters, carts, smoke) follow the data.
  const signature = JSON.stringify([buildings.map((b) => [b.key, b.look, b.light, b.tier, b.x, b.z, b.flag > 0, b.pulse, b.smoke]), hq.light, hq.flag > 0]);
  // a talk at a closed building moves to HQ's square
  const open = new Set(buildings.filter((b) => b.district === "town").map((b) => b.key));
  const talks = talksOf(overleg, agents, t).map((k) => (k.spot !== "hq" && !open.has(k.spot) ? { ...k, spot: "hq" } : k));
  return { sky: skyAt(new Date(t)), hq, buildings, talks, stats, radius: layout.radius, signature };
}

// ---- Screen layout (pure, in pixels): speech bubbles and the flat map's name tags ----
const GAP = 8;
const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/**
 * Where the speech bubbles go (Jarne, 16 Dec: with several conversations at HQ they covered the tower). In: bubbles
 * [{ id, x, y, w, h, hq }] with (x, y) the bottom centre over the talk; the screen W x H, the title strip `top`, HQ's
 * tower { x0, y0, x1, y1 } on screen (or null) and whether it is a phone. HQ's bubbles fan out beside the tower, left and
 * right in turns (no room: above it, or with `below` also under it), never over it (nor over `avoid`, [x0, y0, x1, y1] boxes such as name tags that must stay); on a phone at most 2 at HQ, the rest becomes a count chip (more: { count, ids, x, y },
 * its centre). Then every bubble moves up (or down) until it overlaps no other bubble, the tower or the chip.
 * Out: { placed: [{ id, x, y, hidden }] (same order), more }.
 */
export function placeBubbles(list, { W, H, top = 0, tower = null, phone = false, avoid = [], below = false }) {
  const out = list.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, hq: Boolean(b.hq), hidden: false }));
  const hq = out.filter((b) => b.hq);
  let more = null;
  if (phone && hq.length > 2) {
    for (const b of hq.slice(2)) b.hidden = true;
    more = { count: hq.length - 2, ids: hq.slice(2).map((b) => b.id), x: 0, y: 0 };
  }
  const clampX = (b) => { b.x = Math.min(W - b.w / 2 - 4, Math.max(b.w / 2 + 4, b.x)); };
  const box = (b) => [b.x - b.w / 2, b.y - b.h, b.x + b.w / 2, b.y];
  const fixed = avoid.map((r) => [...r]);
  if (tower) fixed.push([tower.x0 - 2, tower.y0 - 2, tower.x1 + 2, tower.y1]);
  const placed = [];
  const free = (b) => !placed.some((o) => overlaps(box(b), box(o))) && !fixed.some((r) => overlaps(box(b), r));
  /** Moves b in steps (up: dir -1, down: +1) until it is free; false when it leaves the screen. */
  const slide = (b, dir) => {
    for (let n = 0; n < 14; n++) {
      if (b.y - b.h < top || b.y > H) return false;
      const o = [...placed.map(box), ...fixed].find((r) => overlaps(box(b), r));
      if (!o) return true;
      b.y = dir < 0 ? o[1] - GAP : o[3] + GAP + b.h;
    }
    return free(b) && b.y - b.h >= top && b.y <= H;
  };
  if (tower) {
    const rows = { left: 0, right: 0, above: 0, below: 0 };
    hq.filter((b) => !b.hidden).forEach((b, i) => {
      const roomL = tower.x0 - GAP - b.w - 4 >= 0, roomR = tower.x1 + GAP + b.w + 4 <= W;
      let side = i % 2 ? "right" : "left";
      if (side === "left" && !roomL) side = roomR ? "right" : "above";
      else if (side === "right" && !roomR) side = roomL ? "left" : below ? "below" : "above";
      if (side === "above" || side === "below") {
        b.x = (tower.x0 + tower.x1) / 2;
        b.y = side === "above" ? tower.y0 - GAP - rows.above * (b.h + GAP) : tower.y1 + GAP + b.h + rows.below * (b.h + GAP);
      } else {
        b.x = side === "left" ? tower.x0 - GAP - b.w / 2 : tower.x1 + GAP + b.w / 2;
        b.y = Math.max(top + b.h, tower.y0 + b.h * 0.6) + rows[side] * (b.h + GAP);
      }
      rows[side]++;
      clampX(b);
      const y0 = b.y;
      if (!slide(b, side === "below" ? 1 : -1)) { b.y = y0; if (!slide(b, side === "below" ? -1 : 1)) b.y = y0; }
      placed.push(b);
    });
    if (more) {
      // the chip under the right-hand bubble (or the left one), beside the tower
      const right = placed.find((b) => b.x > tower.x1) ?? placed[0];
      const onRight = right ? right.x > tower.x1 : true;
      more.x = onRight ? tower.x1 + GAP + 30 : tower.x0 - GAP - 30;
      more.y = (right ? right.y : tower.y0) + GAP + 13;
      more.x = Math.min(W - 32, Math.max(32, more.x));
      fixed.push([more.x - 30, more.y - 13, more.x + 30, more.y + 13]);
    }
  }
  // the rest, front (lowest on screen) first: up until free, else down
  const rest = out.filter((b) => !b.hidden && !placed.includes(b)).sort((p, q) => q.y - p.y);
  for (const b of rest) {
    clampX(b);
    const start = b.y;
    if (!slide(b, -1)) {
      b.y = Math.max(start, top + b.h);
      if (!slide(b, 1)) b.hidden = true;
    }
    if (!b.hidden) placed.push(b);
  }
  return { placed: out.map((b) => ({ id: b.id, x: b.x, y: b.y, hidden: b.hidden })), more };
}

/**
 * The flat map's name tags on a phone crowd the centre. In: [{ id, x, y, w, h, pr, keep }] with (x, y) the centre and
 * keep for HQ and what needs Jarne (a flag or a problem). Highest first; a tag that overlaps one already shown moves up
 * or down by a tag's height (a few steps), else it is hidden; a kept tag is never hidden. Out: [{ id, dy, hidden }].
 */
export function declutterTags(tags, { H = Infinity } = {}) {
  const order = [...tags].sort((p, q) => Number(Boolean(q.keep)) - Number(Boolean(p.keep)) || (q.pr ?? 0) - (p.pr ?? 0));
  const shown = [], res = new Map();
  for (const t of order) {
    const step = t.h + 2, tries = t.keep ? 8 : 3;
    const offsets = [0];
    for (let k = 1; k <= tries; k++) offsets.push(-k * step, k * step);
    const boxAt = (dy) => [t.x - t.w / 2, t.y + dy - t.h / 2, t.x + t.w / 2, t.y + dy + t.h / 2];
    const fits = (dy) => { const b = boxAt(dy); return b[1] >= 0 && b[3] <= H && !shown.some((o) => overlaps(b, o)); };
    const dy = offsets.find(fits);
    if (dy === undefined && !t.keep) { res.set(t.id, { id: t.id, dy: 0, hidden: true }); continue; }
    const use = dy ?? 0;
    shown.push(boxAt(use));
    res.set(t.id, { id: t.id, dy: use, hidden: false });
  }
  return tags.map((t) => res.get(t.id));
}
