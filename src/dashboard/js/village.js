// Mijn dashboard (Jarne, 16 Dec): the village on the front page. This file is the page around it: the sky, the title,
// the three Vandaag numbers (Geld, Wacht op jou, Wat misging) one tap from their blocks below, the name tags that
// follow the buildings, the speech bubbles over agents that talk (Overleg) and the card a tap on a building opens.
// The picture itself is village3d.js (three.js, loaded on demand); without WebGL or with reduced motion the same model
// is laid out flat (no canvas, no animation). Everything shown comes from villageModel.js; server text goes in through
// h() only.
import { $, ago, api, eur, h, openSection, state } from "./core.js";
import { openBusiness } from "./businesses.js";
import { openChat } from "./chat.js";
import { LABEL } from "./menu.js";
import { declutterTags, placeBubbles, villageModel } from "./villageModel.js";

const MOOD = { busy: "Bezig", idle: "Rustig", asleep: "Slaapt (gepauzeerd)", alert: "Probleem" };
const PHASE = { night: "nacht", dawn: "zonsopgang", day: "dag", dusk: "zonsondergang" };

let root = null; // the DOM once built
let scene = null; // the 3D village, when it runs
let mode = null; // "3d" | "flat"
let loading3d = false;
let model = null;
let selected = null; // a building key, "hq" or "talk:<threadId>"
let tagKeys = "";
const tags = {};
const bubbles = {};
let moreChip = null; // "+N" at HQ when a phone cannot show every conversation there

// Overleg (agents talking to each other): GET /api/overleg/live. While that endpoint is missing or empty the agents
// simply work at their buildings; a failed fetch is tried again later, not every refresh.
let overleg = null, overlegAt = 0, overlegWait = 30_000, overlegBusy = false;
function loadOverleg() {
  if (overlegBusy || Date.now() - overlegAt < overlegWait || (!state.token && !window.AGENCY_PREVIEW)) return;
  overlegBusy = true;
  api("/api/overleg/live")
    .then((list) => { overleg = Array.isArray(list) ? list : (list?.threads ?? []); overlegWait = 30_000; })
    .catch(() => { overleg = null; overlegWait = 10 * 60_000; })
    .finally(() => { overlegBusy = false; overlegAt = Date.now(); if (root && state.data && overleg?.length) renderVillage(state.data); });
}
/** Opens the conversation: the Overleg page when it exists (it reads the thread from the address or this event). */
function openTalk(t) {
  if (!document.getElementById("section-overleg")) return select(`talk:${t.threadId}`);
  try { sessionStorage.setItem("agency-brain-overleg-thread", t.threadId); } catch { /* storage unavailable */ }
  openSection("overleg");
  window.dispatchEvent(new CustomEvent("overleg-thread", { detail: t.threadId }));
}

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const rgb = (c) => `rgb(${c.map((v) => Math.round(v)).join(" ")})`;
const mixRgb = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);

/** The sky behind the island, from the light of the hour (0 night … 1 day), with a warm band at sunrise and sunset. */
function paintSky(el, sky) {
  const L = sky.light, w = 4 * L * (1 - L);
  const t = mixRgb([9, 12, 34], [74, 170, 236], L), b = mixRgb([36, 44, 98], [196, 232, 250], L);
  el.style.setProperty("--sky-top", rgb(t));
  el.style.setProperty("--sky-mid", rgb(mixRgb(mixRgb(t, b, 0.55), [244, 140, 96], w * 0.8)));
  el.style.setProperty("--sky-bot", rgb(mixRgb(b, [255, 214, 160], w * 0.85)));
  el.style.setProperty("--night", Math.max(0, 1 - L * 1.4).toFixed(3));
  el.classList.toggle("is-dark", L < 0.55);
  el.dataset.phase = sky.phase;
  // the sun crosses by day, the moon by night
  const orb = el.querySelector(".vil-orb");
  const night = L < 0.08;
  const p = Math.min(1, Math.max(0, night ? ((sky.hour - sky.set + 24) % 24) / ((sky.rise - sky.set + 24) % 24 || 1) : (sky.hour - sky.rise) / Math.max(1, sky.set - sky.rise)));
  orb.className = `vil-orb ${night ? "moon" : "sun"}`;
  orb.style.left = `${66 + p * 27}%`;
  orb.style.top = `${17 - Math.sin(p * Math.PI) * 9}%`;
}

function build() {
  const sky = h("div", { class: "vil-sky", "aria-hidden": "true" }, h("div", { class: "vil-stars" }), h("div", { class: "vil-orb sun" }));
  const stage = h("div", { class: "vil-stage" });
  const tagBox = h("div", { class: "vil-tags" });
  const head = h("header", { class: "vil-head" }, h("h1", { class: "vil-title" }, "Mijn dashboard"), h("p", { class: "vil-when" }), h("p", { class: "vil-status" }));
  const chips = h("div", { class: "vil-chips" });
  const card = h("div", { class: "vil-card-slot" });
  const toasts = h("div", { class: "vil-toasts", "aria-live": "polite" });
  const el = h("div", { class: "vil" }, sky, stage, tagBox, head, toasts, chips, card);
  return { el, sky, stage, tagBox, head, chips, card, toasts };
}

function select(key) {
  selected = key && key === selected ? null : key;
  scene?.select(selected?.startsWith("talk:") ? null : selected);
  paintTags();
  paintCard();
}

function chip(label, value, sub, cls, target) {
  return h(
    "button",
    { type: "button", class: `vil-chip ${cls}`, onclick: () => document.getElementById(target)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }) },
    h("span", { class: "vil-chip-label" }, label),
    h("span", { class: "vil-chip-value" }, value),
    h("span", { class: "vil-chip-sub" }, sub),
  );
}

function paintHud() {
  const s = model.stats, now = new Date();
  root.head.querySelector(".vil-when").textContent = `${now.toLocaleDateString("nl-BE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Prague" })} · ${now.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Prague" })} · ${PHASE[model.sky.phase]}`;
  const st = root.head.querySelector(".vil-status");
  st.textContent = model.hq.headline;
  st.className = `vil-status s-${model.hq.status}`;
  st.hidden = !model.hq.headline;
  root.chips.replaceChildren(
    chip("Geld", eur(s.revenueToday), `vandaag · ${eur(s.revenueMonth, 0)} deze maand`, s.revenueToday > 0 ? "good" : "", "today-money-h"),
    chip("Wacht op jou", String(s.waiting), s.waiting ? (s.waiting === 1 ? "ding voor jou" : "dingen voor jou") : "niets, alles loopt", s.waiting ? "warn" : "good", "today-wait-h"),
    chip("Wat misging", String(s.wrong), s.wrong ? "in 24 uur" : "niets in 24 uur", s.wrong ? "bad" : "good", "today-wrong-h"),
  );
}

/** One name tag per building (and HQ) and one bubble per conversation: buttons, so the village works with a keyboard too. */
function paintTags() {
  const all = [model.hq, ...model.buildings];
  const keys = `${all.map((b) => b.key).join("|")}#${model.talks.map((t) => t.threadId).join("|")}`;
  if (keys !== tagKeys) {
    tagKeys = keys;
    for (const k of Object.keys(tags)) delete tags[k];
    for (const k of Object.keys(bubbles)) delete bubbles[k];
    root.tagBox.replaceChildren(
      ...all.map((b) => (tags[b.key] = h("button", { type: "button", class: "vil-tag", onclick: (e) => { e.stopPropagation(); select(b.key); } }, h("span", { class: "vil-glyph", "aria-hidden": "true" }), h("i", { "aria-hidden": "true" }), h("span", { class: "vil-tag-name" }), h("b", { class: "vil-tag-n" }), h("em", {})))),
      ...model.talks.map((t) => (bubbles[t.threadId] = h("button", { type: "button", class: "vil-bubble", onclick: (e) => { e.stopPropagation(); openTalk(model.talks.find((x) => x.threadId === t.threadId) ?? t); } }, h("b", {}), h("span", {})))),
      // the conversations at HQ that do not fit on a phone: a tap opens HQ's card, which lists them all
      (moreChip = h("button", { type: "button", class: "vil-more", hidden: true, onclick: (e) => { e.stopPropagation(); select("hq"); } }, h("b", {}), h("span", {}, "gesprekken"))),
    );
  }
  for (const b of all) {
    const t = tags[b.key], hqTag = b.key === "hq";
    const shut = b.district === "edge";
    t.className = `vil-tag light-${b.light} look-${hqTag ? "hq" : b.look} ${shut ? "closed" : ""} ${b.flag ? "has-flag" : ""} ${b.alert ? "has-alert" : ""} ${hqTag ? "is-hq" : ""}`;
    t.setAttribute("aria-pressed", String(selected === b.key));
    t.setAttribute("aria-label", `${b.name}: ${b.label}${b.flag ? `, ${b.flag} wacht op jou` : ""}`);
    // who is shown in full where tags would overlap: what needs Jarne, then what earns, then the rest; closed ones last
    t.dataset.pr = String(hqTag ? 50 : (b.flag ? 30 : 0) + (b.alert ? 25 : 0) + (b.tier ?? 1) * 3 + (shut ? -10 : 5));
    t.querySelector(".vil-tag-name").textContent = b.tag;
    const n = t.querySelector(".vil-tag-n");
    n.textContent = b.flag ? String(b.flag) : "";
    n.hidden = !b.flag;
    const em = t.querySelector("em");
    em.textContent = b.closed ?? "";
    em.hidden = !b.closed;
    t._w = null;
    if (mode === "flat") {
      // the flat map: the same places, seen from above
      t.style.left = `${50 + ((b.x ?? 0) / model.radius) * 43}%`;
      t.style.top = `${52 + ((b.z ?? 0) / model.radius) * 40}%`;
      t.style.transform = "";
      t.hidden = false;
    }
  }
  model.talks.forEach((t, i) => {
    const el = bubbles[t.threadId];
    el.className = `vil-bubble kind-${t.kind}`;
    el.setAttribute("aria-label", `${t.label}: ${t.topic}. Open het gesprek.`);
    el.querySelector("b").textContent = t.label;
    el.querySelector("span").textContent = t.topic;
    el._w = el._h = null;
    if (mode === "flat") {
      const at = t.spot === "hq" ? { x: 0, z: 0 } : (model.buildings.find((b) => b.key === t.spot) ?? { x: 0, z: 0 });
      el.style.left = `${50 + (at.x / model.radius) * 43}%`;
      el.style.top = `${52 + (at.z / model.radius) * 40 - 7 - i * 1.5}%`;
      el.style.transform = "";
      el.hidden = false;
    }
  });
  if (mode === "flat") requestAnimationFrame(layoutFlat);
}

/**
 * The flat map (reduced motion, no WebGL), laid out once its tags have a size: name tags that would overlap move a
 * little or hide (HQ and what needs Jarne always stay), and the bubbles fan out around HQ like in 3D.
 */
function layoutFlat() {
  if (mode !== "flat" || !root) return;
  const W = root.tagBox.clientWidth, H = root.tagBox.clientHeight;
  if (!W || !H) return;
  const all = [model.hq, ...model.buildings];
  const pos = (el) => [(parseFloat(el.style.left) / 100) * W, (parseFloat(el.style.top) / 100) * H];
  const list = all.map((b) => {
    const el = tags[b.key];
    if (!el) return null;
    el.hidden = false;
    const [x, y] = pos(el);
    return { id: b.key, el, x, y, w: el.offsetWidth, h: el.offsetHeight, pr: Number(el.dataset.pr ?? 0) + (selected === b.key ? 100 : 0), keep: b.key === "hq" || Boolean(b.flag) || Boolean(b.alert) || selected === b.key };
  }).filter(Boolean);
  const kept = [];
  declutterTags(list, { H }).forEach((r, i) => {
    const t = list[i];
    t.el.hidden = r.hidden;
    t.el.style.top = `${t.y + r.dy}px`;
    if (!r.hidden && t.keep) kept.push([t.x - t.w / 2, t.y + r.dy - t.h / 2, t.x + t.w / 2, t.y + r.dy + t.h / 2]);
  });
  const hq = list.find((t) => t.id === "hq");
  const tower = hq ? { x0: hq.x - hq.w / 2, y0: hq.y - hq.h / 2, x1: hq.x + hq.w / 2, y1: hq.y + hq.h / 2 } : null;
  const bl = model.talks.map((t) => {
    const el = bubbles[t.threadId];
    el.hidden = false;
    el.classList.remove("is-small");
    const [x, y] = pos(el);
    return { id: t.threadId, el, x, y: y + el.offsetHeight / 2, w: el.offsetWidth, h: el.offsetHeight, hq: t.spot === "hq" };
  });
  const lay = placeBubbles(bl, { W, H, top: 0, tower, phone: W < 560, below: true, avoid: kept.filter((k) => !tower || k[0] !== tower.x0) });
  lay.placed.forEach((p, i) => {
    const b = bl[i];
    b.el.hidden = p.hidden;
    b.el.style.left = `${p.x}px`;
    b.el.style.top = `${p.y - b.h / 2}px`;
  });
  const covers = lay.placed.filter((p) => !p.hidden).map((p, i) => [p.x - bl[i].w / 2, p.y - bl[i].h, p.x + bl[i].w / 2, p.y]);
  if (moreChip) {
    moreChip.hidden = !lay.more;
    if (lay.more) {
      moreChip.querySelector("b").textContent = `+${lay.more.count}`;
      moreChip.querySelector("span").textContent = lay.more.count === 1 ? "gesprek" : "gesprekken";
      moreChip.setAttribute("aria-label", `Nog ${lay.more.count} gesprek${lay.more.count === 1 ? "" : "ken"} bij het hoofdkwartier`);
      moreChip.style.left = `${lay.more.x}px`;
      moreChip.style.top = `${lay.more.y}px`;
      moreChip.style.transform = "translate(-50%, -50%)";
      covers.push([lay.more.x - 32, lay.more.y - 13, lay.more.x + 32, lay.more.y + 13]);
    }
  }
  // a lower tag half under a bubble reads as clutter: hide it (HQ and what needs Jarne stay)
  for (const t of list) {
    if (t.keep || t.el.hidden) continue;
    const y = parseFloat(t.el.style.top);
    const b = [t.x - t.w / 2, y - t.h / 2, t.x + t.w / 2, y + t.h / 2];
    if (covers.some((c) => b[0] < c[2] && c[0] < b[2] && b[1] < c[3] && c[1] < b[3])) t.el.hidden = true;
  }
}

const fact = (k, v) => [h("dt", {}, k), h("dd", {}, v)];
const nameOf = (id) => state.data?.agents?.find((a) => a.id === id)?.name ?? id;

/** The card of a conversation (until the Overleg page exists in this build: then a bubble opens that page). */
function talkCard(t) {
  return h(
    "aside",
    { class: "vil-card", "aria-live": "polite", "aria-label": t.topic },
    h("button", { type: "button", class: "vil-card-close", "aria-label": "Sluiten", onclick: () => select(null) }, "✕"),
    h("div", { class: "vil-card-kind" }, `Overleg · ${t.label}`),
    h("h2", { class: "vil-card-name" }, t.topic),
    t.text && h("p", { class: "vil-card-quote" }, h("strong", {}, `${nameOf(t.speaker)}: `), t.text, h("span", { class: "muted" }, ` · ${ago(t.at)}`)),
    h("ul", { class: "vil-card-team" }, t.members.map((id) => h("li", {}, h("button", { type: "button", class: "link-btn", onclick: () => openChat(id) }, nameOf(id)), id === t.speaker ? h("span", { class: "vil-mood" }, "aan het woord") : null))),
  );
}

function paintCard() {
  const slot = root.card;
  const talk = selected?.startsWith("talk:") ? model.talks.find((t) => `talk:${t.threadId}` === selected) : null;
  const b = selected === "hq" ? model.hq : model.buildings.find((x) => x.key === selected);
  root.el.classList.toggle("has-card", Boolean(b || talk));
  if (talk) return slot.replaceChildren(talkCard(talk));
  if (!b) return slot.replaceChildren();
  const isHq = b.key === "hq";
  const team = isHq ? b.crew : b.agents;
  const pageLabel = !isHq && b.page.section ? LABEL[b.page.section] ?? b.page.section : null;
  const here = model.talks.filter((t) => t.spot === b.key);
  const buttons = isHq
    ? [["Beslissingen", () => openSection("decisions"), true], ["Mijn to-do", () => openSection("todo")], ["Agents", () => openSection("agents")], ["Het brein", () => openSection("map")]]
    : [
        b.page.section ? [`Open ${pageLabel}`, () => openSection(b.page.section), true] : ["Bekijk bedrijf", () => openBusiness(b.key), true],
        b.page.section ? ["Bekijk bedrijf", () => openBusiness(b.key)] : null,
        b.flag ? ["Wat wacht op mij", () => openSection("todo")] : null,
        b.pulse ? ["Problemen", () => openSection("problems")] : null,
      ].filter(Boolean);
  slot.replaceChildren(
    h(
      "aside",
      { class: `vil-card light-${b.light}`, "aria-live": "polite", "aria-label": b.name },
      h("button", { type: "button", class: "vil-card-close", "aria-label": "Sluiten", onclick: () => select(null) }, "✕"),
      h("div", { class: "vil-card-kind" }, isHq ? "Het brein" : b.kind),
      h("h2", { class: "vil-card-name" }, b.name),
      h("div", { class: "vil-card-state" }, h("i", { "aria-hidden": "true" }), h("strong", {}, isHq ? b.headline || b.label : b.label), !isHq && b.detail ? h("span", {}, b.detail) : null),
      !isHq &&
        h(
          "dl",
          { class: "vil-card-facts" },
          fact("Vandaag binnen", eur(b.revenueToday)),
          fact("Deze maand", eur(b.revenueMonth)),
          fact("Kosten deze maand", eur(b.costsMonth)),
          b.salesMonth ? fact("Verkopen deze maand", String(b.salesMonth)) : null,
        ),
      b.flag > 0 && h("p", { class: "vil-card-flag" }, `${b.flag} ${b.flag === 1 ? "ding wacht" : "dingen wachten"} hier op jou.`),
      here.map((t) => h("button", { type: "button", class: "vil-card-talk", onclick: () => openTalk(t) }, h("b", {}, t.label), t.topic)),
      !isHq && b.facts?.length > 0 && h("ul", { class: "vil-card-list" }, b.facts.slice(0, 3).map((f) => h("li", {}, f))),
      team.length > 0 &&
        h(
          "ul",
          { class: "vil-card-team" },
          team.slice(0, 6).map((a) =>
            h("li", { class: `mood-${a.mood}` }, h("button", { type: "button", class: "link-btn", onclick: () => openChat(a.id) }, a.name), h("span", { class: "vil-mood" }, MOOD[a.mood]), a.mood === "alert" && a.reason ? h("span", { class: "vil-why" }, a.reason) : null),
          ),
          team.length > 6 ? h("li", { class: "muted" }, `en nog ${team.length - 6}`) : null,
        ),
      !isHq && team.length === 0 && h("p", { class: "muted vil-card-none" }, b.district === "edge" ? "Niemand werkt hier nog." : "Nog geen agent aan het werk."),
      h("div", { class: "vil-card-actions" }, buttons.map(([label, f, primary]) => h("button", { type: "button", class: `btn btn-sm ${primary ? "btn-primary" : ""}`, onclick: f }, label))),
    ),
  );
}

function saleToast(b, cents) {
  const t = h("div", { class: "vil-toast" }, `+${eur(cents)} `, h("span", {}, b.tag));
  root.toasts.append(t);
  setTimeout(() => t.remove(), 4200);
}

/** Starts the 3D village; falls back to the flat map when it cannot run. */
async function start3d() {
  if (loading3d || scene) return;
  loading3d = true;
  try {
    const [T, V] = await Promise.all([import("../vendor/three.min.js"), import("./village3d.js")]);
    if (!V.canWebGL()) throw new Error("no webgl");
    scene = V.createVillage(T, root.stage, { onPick: (k) => (k ? select(k) : selected && select(null)), onSale: saleToast });
    mode = "3d";
    root.el.dataset.mode = "3d";
    scene.canvas.setAttribute("aria-label", "Het dorp: jouw hoofdkwartier in het midden, elk bedrijf een gebouw.");
    window.__village = scene; // for measuring (draw calls) from the console
    paintTags();
    scene.update(model, tags, bubbles, moreChip);
    scene.select(selected?.startsWith("talk:") ? null : selected);
  } catch (err) {
    console.warn("Het dorp in 3D start niet, de platte kaart neemt over:", err);
    scene?.dispose?.();
    scene = null;
    flat();
  } finally {
    loading3d = false;
  }
}
function flat() {
  mode = "flat";
  root.el.dataset.mode = "flat";
  paintTags();
}

function refresh(d) {
  model = villageModel(d, { overleg });
  if (selected && selected !== "hq" && !selected.startsWith("talk:") && !model.buildings.some((b) => b.key === selected)) selected = null;
  if (selected?.startsWith("talk:") && !model.talks.some((t) => `talk:${t.threadId}` === selected)) selected = null;
  paintSky(root.el, model.sky);
  paintHud();
  paintTags();
  paintCard();
  scene?.update(model, tags, bubbles, moreChip);
}

export function renderVillage(d) {
  const host = $("village");
  if (!host || !d) return;
  loadOverleg();
  if (!root) {
    root = build();
    host.replaceChildren(root.el);
    root.el.addEventListener("keydown", (e) => e.key === "Escape" && selected && select(null));
    window.addEventListener("resize", () => mode === "flat" && requestAnimationFrame(layoutFlat));
    model = villageModel(d, { overleg });
    if (reducedMotion() || window.AGENCY_VILLAGE === "flat") flat();
    else start3d();
  }
  refresh(d);
}

// the clock moves the sun without waiting for new data
setInterval(() => root && state.data && document.visibilityState === "visible" && refresh(state.data), 60_000);
