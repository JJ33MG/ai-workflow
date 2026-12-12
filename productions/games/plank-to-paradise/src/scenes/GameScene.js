// The ocean slice: wires input, world pieces, rules (src/logic) and the HUD together.
import Phaser from "phaser";
import { fitZoom, toScreen } from "../view.js";
import { sfx, fade, toggleMute, MUSIC_LEVEL } from "../audio.js";
import { platform } from "../platform.js";
import { ITEMS, DEBRIS } from "../logic/items.js";
import { add, addAll, remove, move, craft as doCraft } from "../logic/inventory.js";
import { canPlaceTile, canPlaceObject, placeTile, placeObject, hasTile, key, parse } from "../logic/raft.js";
import { tick, consume } from "../logic/survival.js";
import { clockText, dayNumber, isNight, untilMorning } from "../logic/clock.js";
import { GOALS, current, advance } from "../logic/goals.js";
import { die, tickBundle, recover } from "../logic/death.js";
import { SAVE_KEY, serialize } from "../logic/save.js";
import { createHud } from "../ui/hud.js";
import { createPanels } from "../ui/panels.js";
import { createStick } from "../ui/touch.js";
import { Fx, TEXT } from "../world/fx.js";
import { Water } from "../world/water.js";
import { RaftView, T } from "../world/raftView.js";
import { Player } from "../world/player.js";
import { Debris } from "../world/debris.js";
import { Hook } from "../world/hook.js";
import { Shark } from "../world/shark.js";
import { Weather } from "../world/weather.js";
import { Fishing } from "../world/fishing.js";

const TOOLS = ["spear", "rod"], PLACE = ["tile", "grill", "catcher", "chest", "bed", "sail"], FOOD = ["cookedfish", "coconut", "bottle", "fish"];
const USE_RANGE = 96;

export class GameScene extends Phaser.Scene {
  constructor() { super("game"); }
  init(data) { this.st = data.state; }

  create() {
    const st = this.st;
    st.rain ??= { left: 0, next: 210 };
    const cam = this.cameras.main;
    cam.setZoom(fitZoom(this));
    const onResize = () => cam.setZoom(fitZoom(this));
    this.scale.on("resize", onResize);
    this.events.once("shutdown", () => this.scale.off("resize", onResize));

    this.fx = new Fx(this);
    this.water = new Water(this);
    this.raftView = new RaftView(this); this.raftView.sync(st.raft);
    this.debris = new Debris(this);
    this.player = new Player(this, st.character, st.player.x, st.player.y);
    this.hud = createHud({ onSlot: (id) => this.select(id), onAction: (a) => this.action(a), onMute: () => this.hud.mute(toggleMute()) });
    this.panels = createPanels({
      state: () => this.st, goalId: () => current(this.st)?.id, craft: (r) => this.craft(r), pickBag: (id) => this.useItem(id, true),
      move: (a, b, id, n) => { move(a, b, id, n); sfx("click"); this.changed(); }, sound: sfx,
      onOpen: () => { if (this.hook.mode === "charging") this.hook.cancel(); },
    });
    this.hook = new Hook(this, this.fx);
    this.shark = new Shark(this, this.fx);
    this.weather = new Weather(this);
    this.fishing = new Fishing(this, this.fx, this.hud);
    this.stick = createStick();
    this.ghost = this.add.image(0, 0, "ghostOk").setScale(0.5).setDepth(7.5).setVisible(false);
    this.arrow = this.add.image(0, 0, "backpack").setScale(0.3).setDepth(25).setVisible(false);
    this.sel = "hook"; this.player.setTool("hook");
    this.pointer = null;
    this.bundle = null;
    this.saveT = 15; this.hudT = 0; this.handT = 0;
    cam.startFollow(this.player.img, false, 0.08, 0.08);
    cam.centerOn(this.player.x, this.player.y);

    this.bindKeys();
    this.input.on("pointerdown", (p) => this.down(p));
    this.input.on("pointerup", () => this.up());
    this.input.on("pointermove", (p) => { this.pointer = p; });
    this.vis = () => { if (document.hidden) this.save(); };
    document.addEventListener("visibilitychange", this.vis);
    this.events.once("shutdown", () => document.removeEventListener("visibilitychange", this.vis));

    if (st.goal === 0) this.starter = this.debris.spawn("crate", -250, 90, { vx: 9, vy: 0, items: { plank: 3, leaf: 3, plastic: 1, coconut: 1 } });
    for (let i = 0; i < 8; i++) this.debris.spawn(["plank", "leaf", "plastic", "leaf", "plank", "bottle", "scrap", "plank"][i], -650 + i * 150, (Math.random() - 0.5) * 700);
    if (st.storm.phase === "active") this.startStormMusic();
    if (st.flags.ended) this.showIsland(false);
    this.hud.fade(true); this.time.delayedCall(60, () => this.hud.fade(false));
    platform.gameplayStart();
    this.updateHud();
    if (st.goal === 0) this.time.delayedCall(900, () => this.hud.banner("Day 1", "Grab what floats by", 2600));
    if (/[?&]debug/.test(location.search)) this.debugHook();
  }

  // ---------- input ----------
  bindKeys() {
    const kb = this.input.keyboard;
    this.keys = kb.addKeys("W,A,S,D,Z,Q,UP,DOWN,LEFT,RIGHT,SPACE");
    const on = (k, fn) => kb.on(`keydown-${k}`, (e) => { if (!e.repeat) fn(); });
    on("E", () => this.action("use")); on("C", () => this.action("craft")); on("B", () => this.action("bag")); on("I", () => this.action("bag"));
    on("TAB", () => this.action("bag")); kb.addCapture("TAB");
    on("M", () => this.hud.mute(toggleMute())); on("F", () => this.eatBest());
    ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX", "SEVEN", "EIGHT", "NINE"].forEach((k, i) => on(k, () => { const s = this.slots()[i]; if (s) this.select(s.id); }));
    on("SPACE", () => this.down(null));
    kb.on("keyup-SPACE", () => this.up());
  }

  aim() {
    const p = this.pointer ?? this.input.activePointer;
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    return { x: w.x, y: w.y, a: Math.atan2(w.y - this.player.y, w.x - this.player.x) };
  }

  down(p) {
    if (this.panels.open || this.dying || this.st.flags.ending) return;
    if (p) this.pointer = p;
    const a = this.aim();
    const sel = this.sel;
    if (sel === "hook" || !p) {
      if (sel !== "hook" && !p) { if (this.fishing.mode !== "idle") this.fish(a); return; }
      const r = this.hook.press(this.st.hookLevel);
      if (r === "charge") this.charging = true;
      return;
    }
    if (sel === "spear") return this.stab(a.a);
    if (sel === "rod") return this.fish(a);
    if (PLACE.includes(sel)) return this.place(Math.round(a.x / T), Math.round(a.y / T));
    if (FOOD.includes(sel)) return this.useItem(sel);
  }

  up() {
    if (this.hook.mode === "charging") {
      this.hook.release(this.player.hand(), this.aim().a);
      if (this.st.goal === 0) this.st.flags.threw = true;
    } else this.hook.release();
    this.charging = false;
  }

  slots() {
    const inv = this.st.inv;
    return [{ id: "hook", n: 1 }, ...[...TOOLS, ...PLACE, ...FOOD].filter((id) => inv[id] > 0).map((id) => ({ id, n: inv[id] }))];
  }

  select(id) {
    if (id === this.sel) { if (FOOD.includes(id)) this.useItem(id); return; }
    if (id !== "hook" && !(this.st.inv[id] > 0)) return;
    if (this.hook.mode === "charging") this.hook.cancel();
    if (id !== "rod") this.fishing.stop();
    this.sel = id; sfx("click", { volume: 0.6 });
    this.player.setTool(id, this.hook.out);
    this.updateHud();
  }

  action(a) {
    if (this.dying || this.st.flags.ending) return;
    if (a === "craft" || a === "bag") { sfx("click"); this.panels.toggle(a); return; }
    if (a === "use") {
      const t = this.useTarget();
      if (!t) { sfx("nope", { volume: 0.5 }); return; }
      this.use(t);
    }
  }

  // ---------- actions ----------
  craft(r) {
    if (!doCraft(this.st, r)) { sfx("nope"); return; }
    sfx("craft", { volume: 0.8 });
    this.fx.popup(this.player.x, this.player.y - 30, r.out === "hook" ? "hook" : r.out, r.out === "hook" ? `Hook ${r.n}` : "+1");
    if (r.out !== "hook" && ITEMS[r.out].kind !== "material" && !FOOD.includes(r.out)) this.select(r.out);
    this.changed();
  }

  useItem(id, fromBag) {
    const it = ITEMS[id];
    if (it?.kind === "food") {
      if (!remove(this.st.inv, id, 1)) return;
      consume(this.st.stats, it);
      sfx(it.drink > it.food || !it.food ? "drink" : "eat");
      this.fx.popup(this.player.x, this.player.y - 30, it.food > 0 ? "drumstick" : "droplet", `+${Math.max(it.food ?? 0, it.drink ?? 0)}`);
      if (!(this.st.inv[id] > 0) && this.sel === id) this.select("hook");
      this.changed();
    } else if (fromBag && (it?.kind === "tool" || it?.kind === "place")) { this.panels.close(); this.select(id); }
  }

  eatBest() {
    const s = this.st.stats;
    const order = s.thirst < s.hunger ? ["bottle", "coconut", "cookedfish", "fish"] : FOOD;
    const id = order.find((f) => this.st.inv[f] > 0);
    if (id) this.useItem(id); else sfx("nope", { volume: 0.5 });
  }

  place(x, y) {
    const st = this.st, id = this.sel;
    const ok = id === "tile" ? canPlaceTile(st.raft, x, y) : canPlaceObject(st.raft, x, y);
    if (!ok || !remove(st.inv, id, 1)) { sfx("nope"); return; }
    if (id === "tile") placeTile(st.raft, x, y); else placeObject(st.raft, x, y, id);
    if (id === "catcher" && !st.flags.firstRain) { st.flags.firstRain = true; st.rain.next = Math.min(st.rain.next, 22); }
    this.raftView.sync(st.raft);
    sfx("place", { volume: 0.9 }); this.fx.puff(x * T, y * T, 0.45, 8);
    if (!(st.inv[id] > 0)) this.select("hook");
    this.changed();
  }

  playerOn(x, y) { return Math.round(this.player.x / T) === x && Math.round(this.player.y / T) === y; }

  stab(aim) {
    this.player.jab = 1; this.player.want = aim;
    sfx("throw", { volume: 0.35, rate: 1.5 });
    if (!this.shark.canHit(this.player, aim)) return;
    const r = this.shark.hit(this.player);
    sfx("hit", { volume: 0.9 }); this.cameras.main.shake(120, 0.004);
    if (r === "fled") {
      this.st.flags.sharkDriven = true;
      this.hud.toast("The shark swims away!", "fin"); sfx("catch", { volume: 0.7 });
      this.changed();
    }
  }

  fish(a) {
    if (this.fishing.mode === "idle" && hasTile(this.st.raft, Math.round(a.x / T), Math.round(a.y / T))) { this.fishing.press(this.player.hand(), a.a); return; }
    const r = this.fishing.press(this.player.hand(), a.a);
    if (r === "fish") {
      const n = Math.random() < 0.25 ? 2 : 1;
      add(this.st.inv, "fish", n); this.st.flags.caughtFish = true;
      sfx("catch"); this.fx.popup(this.player.x, this.player.y - 30, "fish", `+${n}`);
      this.changed();
    } else if (r === "miss") { sfx("fail", { volume: 0.7 }); this.hud.toast("It got away…", "fish"); }
  }

  useTarget() {
    let best = null, bd = USE_RANGE;
    for (const [k, o] of Object.entries(this.st.raft.objects)) {
      const [x, y] = parse(k);
      const d = Math.hypot(x * T - this.player.x, y * T - this.player.y);
      if (d >= bd) continue;
      let ok = false;
      if (o.type === "grill") ok = (o.cook && o.cook.left <= 0) || (!o.cook && this.st.inv.fish > 0);
      else if (o.type === "catcher") ok = o.water >= 1;
      else if (o.type === "chest" || o.type === "bed") ok = true;
      if (ok) { best = { k, o }; bd = d; }
    }
    return best;
  }

  use({ k, o }) {
    const st = this.st;
    const [x, y] = parse(k);
    if (o.type === "grill") {
      if (o.cook && o.cook.left <= 0) { o.cook = null; add(st.inv, "cookedfish"); st.flags.cookedFish = true; sfx("pickup"); this.fx.popup(x * T, y * T - 20, "cookedfish", "+1"); }
      else if (remove(st.inv, "fish", 1)) { o.cook = { left: 7 }; sfx("place", { volume: 0.5 }); this.fx.puff(x * T, y * T - 10, 0.4, 8); }
    } else if (o.type === "catcher") {
      o.water -= 1; consume(st.stats, { drink: 30 }); sfx("drink"); this.fx.popup(this.player.x, this.player.y - 30, "droplet", "+30");
    } else if (o.type === "chest") { sfx("click"); this.panels.show("chest", k); }
    else if (o.type === "bed") this.sleep();
    this.changed();
  }

  sleep() {
    if (!isNight(this.st.t)) { this.hud.toast("Sleep when it's dark", "moon"); sfx("nope", { volume: 0.5 }); return; }
    this.dying = true; this.hud.fade(true); sfx("sleep", { volume: 0.7 });
    this.time.delayedCall(1100, () => {
      const skip = untilMorning(this.st.t);
      this.st.t += skip;
      for (let i = 0; i < skip; i += 1) tick(this.st.stats, 1, { sleeping: true });
      this.st.stats.hunger = Math.max(this.st.stats.hunger, 12); this.st.stats.thirst = Math.max(this.st.stats.thirst, 12); this.st.stats.health = Math.max(this.st.stats.health, 40);
      for (const o of Object.values(this.st.raft.objects)) if (o.type === "catcher") o.water = Math.min(4, o.water + 2);
      this.hud.fade(false); this.dying = false;
      this.hud.banner(`Day ${dayNumber(this.st.t)}`, "Good morning!", 2400);
      this.changed();
    });
  }

  // ---------- loop ----------
  update(_, delta) {
    const dt = Math.min(0.05, delta / 1000);
    const st = this.st, cam = this.cameras.main;
    this.water.update(dt, this.weather.storm);
    if (this.panels.open) { this.updateHud(); return; }
    if (!this.dying) st.t += dt;

    // movement
    const k = this.keys, mv = { x: this.stick.x, y: this.stick.y };
    if (k.A.isDown || k.Q.isDown || k.LEFT.isDown) mv.x -= 1;
    if (k.D.isDown || k.RIGHT.isDown) mv.x += 1;
    if (k.W.isDown || k.Z.isDown || k.UP.isDown) mv.y -= 1;
    if (k.S.isDown || k.DOWN.isDown) mv.y += 1;
    const aiming = this.hook.mode === "charging" || (this.sel !== "hook" && !PLACE.includes(this.sel) && this.input.activePointer.isDown);
    if (this.dying) { mv.x = mv.y = 0; }
    this.player.update(dt, mv, st.raft, aiming ? this.aim().a : null, this.weather.dark ?? 0);
    this.player.setTool(this.sel, this.hook.out);

    // survival
    if (!this.dying) tick(st.stats, dt);
    if (st.stats.health <= 0 && !this.dying) this.passOut();

    // world
    this.debris.update(dt, cam.worldView, st.raft, st.goal < 2 ? 1.1 : 1.6);
    if (this.starter && !this.starter.caught && this.starter.x > 420) { this.starter.x = -420; }
    const got = this.hook.update(dt, this.player.hand(), this.debris, this.bundle ? [this.bundle] : []);
    if (got) this.collect(got);
    const f = this.fishing.update(dt, this.player.hand());
    if (f === "escaped") { sfx("fail", { volume: 0.6 }); this.hud.toast("Too slow, it got away", "fish"); }
    this.raftView.update(dt, st.raft, this.weather.dark ?? 0);
    this.shark.update(dt, st, this.player, {
      arrived: () => { sfx("warn", { volume: 0.55 }); this.hud.toast("A shark is circling the raft!", "fin"); },
      shakeTile: (t) => this.raftView.shakeTile(t),
      tileLost: () => { this.raftView.sync(st.raft); this.hud.toast("The shark broke a raft tile!", "fin"); this.changed(); },
      bitePlayer: () => { st.stats.health -= 18; sfx("bite", { volume: 0.9 }); cam.shake(260, 0.01); this.fx.popup(this.player.x, this.player.y - 24, "heart", "-18", "#ffb3a7"); },
    });
    this.updateWeather(dt);
    this.updateObjects(dt);
    this.updateBundle(dt);
    this.updateGhost();

    // goals
    const done = advance(st);
    if (done.length) this.goalsDone(done);

    this.hudT -= dt; if (this.hudT <= 0) { this.hudT = 0.1; this.updateHud(); this.updateHints(); }
    this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 15; this.save(); }
  }

  collect(list) {
    const st = this.st;
    let i = 0;
    for (const d of list) {
      if (d === this.bundle) { const items = recover(st); this.dropBundle(); sfx("recover"); this.hud.toast("Backpack recovered!", "backpack"); this.fx.popup(this.player.x, this.player.y - 30, "backpack", `+${Object.values(items ?? {}).reduce((a, b) => a + b, 0)}`); continue; }
      const items = this.debris.give(d);
      if (d.kind === "crate" && this.starter === d) st.flags.hookedCrate = true;
      if (d.kind === "crate" || d.kind === "barrel") { this.fx.puff(this.player.x, this.player.y, 0.5, 12); sfx("craft", { volume: 0.4, rate: 1.4 }); }
      addAll(st.inv, items);
      for (const [id, n] of Object.entries(items)) {
        this.time.delayedCall(i++ * 160, () => this.fx.popup(this.player.x + 10, this.player.y - 26, id, `+${n}`));
      }
      this.debris.remove(d);
    }
    if (list.length) { sfx("pickup", { volume: 0.7 }); this.changed(); }
  }

  updateObjects(dt) {
    const raining = this.weather.rainAmt > 0.4;
    for (const o of Object.values(this.st.raft.objects)) {
      if (o.type === "catcher") o.water = Math.min(4, o.water + dt / (raining ? 5 : 45));
      if (o.type === "grill" && o.cook && o.cook.left > 0) {
        o.cook.left -= dt;
        if (o.cook.left <= 0) sfx("pickup", { volume: 0.5, rate: 0.8 });
      }
    }
  }

  // ---------- weather and storm ----------
  updateWeather(dt) {
    const st = this.st;
    let rain = 0, storm = 0;
    if (st.rain.left > 0) { st.rain.left -= dt; rain = 1; if (st.rain.left <= 0) st.rain.next = 160 + Math.random() * 90; }
    else if (st.flags.firstRain || st.t > 240) { st.rain.next -= dt; if (st.rain.next <= 0) { st.rain.left = 35; this.hud.toast("Rain! Your rain catcher fills up", "droplet"); } }
    const S = st.storm;
    if (S.phase === "warning") {
      S.left -= dt;
      this.hud.storm(`Storm in 0:${String(Math.max(0, Math.ceil(S.left))).padStart(2, "0")}`);
      storm = 0.25;
      if (S.left <= 0) { S.phase = "active"; S.left = 60; this.wave = 6; this.bolt = 3; this.startStormMusic(); sfx("thunder"); }
    } else if (S.phase === "active") {
      S.left -= dt; rain = 1; storm = 1;
      this.hud.storm(`Storm 0:${String(Math.max(0, Math.ceil(S.left))).padStart(2, "0")}`);
      this.bolt -= dt; if (this.bolt <= 0) { this.bolt = 5 + Math.random() * 5; this.weather.flash(); this.time.delayedCall(350, () => sfx("thunder", { volume: 0.8 })); }
      this.wave -= dt; if (this.wave <= 0) { this.wave = 7 + Math.random() * 3; this.waveHit(); }
      if (S.left <= 0) {
        S.phase = "done"; st.flags.stormSurvived = true; this.hud.storm(null);
        this.hud.banner("The storm has passed", null, 2600);
        fade("music_storm", 0, 3000); fade("music_ocean", MUSIC_LEVEL.music_ocean, 3000);
        this.changed();
      }
    } else this.hud.storm(null);
    this.weather.update(dt, st.t, rain, storm);
    this.water.setStorm(this.weather.storm);
    fade("rain", rain * (0.25 + 0.25 * storm), 400);
  }

  startStormMusic() { fade("music_storm", 0.32, 2500); fade("music_ocean", 0.08, 2500); }

  waveHit() {
    const st = this.st, cam = this.cameras.main;
    sfx("wave", { volume: 0.85 }); cam.shake(420, 0.007);
    const v = cam.worldView;
    this.fx.splash(v.x + 80, this.player.y + (Math.random() - 0.5) * 200, true, false);
    // A wave washes up to 3 of one loose stack out of the backpack; it floats off and can be hooked back.
    const loose = Object.keys(st.inv).filter((id) => ITEMS[id].kind === "material" || ITEMS[id].kind === "food");
    if (loose.length) {
      const id = loose[Math.floor(Math.random() * loose.length)];
      const n = Math.min(3, st.inv[id]);
      remove(st.inv, id, n);
      this.debris.spawn(DEBRIS[id] ? id : "crate", this.player.x + 70, this.player.y + 40, { vx: 40, vy: 10, items: { [id]: n } });
      this.hud.toast(`A wave washed away ${n} ${ITEMS[id].name.toLowerCase()}!`, id);
      if (this.sel === id && !(st.inv[id] > 0)) this.select("hook");
    }
    const [px, py] = [Math.round(this.player.x / T), Math.round(this.player.y / T)];
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !hasTile(st.raft, px + dx, py + dy))) {
      st.stats.health -= 8; this.fx.popup(this.player.x, this.player.y - 24, "heart", "-8", "#ffb3a7");
    }
    this.changed();
  }

  // ---------- death and the floating backpack ----------
  passOut() {
    this.dying = true;
    this.hook.cancel(); this.fishing.stop(); this.panels.close();
    sfx("death", { volume: 0.8 }); this.hud.fade(true);
    this.time.delayedCall(1400, () => {
      const spot = this.waterSpot(this.player.x, this.player.y);
      die(this.st, spot);
      this.player.teleport(0, 0);
      this.select("hook");
      this.dropBundle();
      this.hud.fade(false); this.dying = false;
      if (this.st.bundle) this.hud.banner("You passed out", "Hook your backpack before it sinks!", 3400);
      else this.hud.banner("You passed out", "You woke up on your raft", 3000);
      this.save();
    });
  }

  waterSpot(px, py) {
    let a = Math.atan2(py, px);
    if (Math.hypot(px, py) < 5) a = Math.random() * Math.PI * 2;
    let r = Math.hypot(px, py);
    while (hasTile(this.st.raft, Math.round(Math.cos(a) * r / T), Math.round(Math.sin(a) * r / T))) r += 16;
    r += 70;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }

  dropBundle() {
    if (this.bundle) { this.bundle.img.destroy(); this.bundle.label.destroy(); this.bundle = null; }
    if (!this.st.bundle) return;
    const b = this.st.bundle;
    this.bundle = { kind: "backpack", x: b.x, y: b.y, caught: false, img: this.add.image(b.x, b.y, "backpack").setScale(0.55).setDepth(4.5),
      label: this.add.text(b.x, b.y - 38, "", { ...TEXT, fontSize: "18px" }).setOrigin(0.5).setDepth(26).setResolution(3) };
  }

  updateBundle(dt) {
    const st = this.st;
    if (!st.bundle) { this.arrow.setVisible(false); return; }
    if (!this.bundle) this.dropBundle();
    const b = this.bundle;
    if (!b.caught) { st.bundle.x += 3 * dt; b.x = st.bundle.x; b.y = st.bundle.y; b.img.setPosition(b.x, b.y + Math.sin(this.time.now / 400) * 2); }
    else { st.bundle.x = b.x; st.bundle.y = b.y; }
    const left = Math.max(0, st.bundle.left);
    b.label.setText(`${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}`).setPosition(b.img.x, b.img.y - 40).setColor(left < 30 ? "#ffb3a7" : "#ffffff");
    if (tickBundle(st, dt) === "sank") { this.fx.splash(b.x, b.y); this.dropBundle(); this.hud.toast("Your backpack sank…", "backpack"); this.changed(); return; }
    const v = this.cameras.main.worldView;
    const inView = b.x > v.x && b.x < v.right && b.y > v.y && b.y < v.bottom;
    this.arrow.setVisible(!inView).setPosition(Phaser.Math.Clamp(b.x, v.x + 40, v.right - 40), Phaser.Math.Clamp(b.y, v.y + 90, v.bottom - 120));
  }

  // ---------- goals, hints, HUD ----------
  goalsDone(ids) {
    const st = this.st;
    ids.forEach((id, i) => this.time.delayedCall(i * 700, () => { sfx("goal", { volume: 0.7 }); this.hud.toast(GOALS.find((g) => g.id === id).text, "heart"); }));
    const now = current(st)?.id;
    if (now === "spear" && !st.shark.active) { st.shark.active = true; st.shark.calm = 8; }
    if (now === "chest" && st.storm.phase === "none") {
      st.storm.phase = "warning"; st.storm.left = 55;
      this.time.delayedCall(800, () => { sfx("warn", { volume: 0.6 }); this.hud.banner("Storm coming!", "Store your valuables in a chest", 3600); });
    }
    if (ids.includes("sail")) this.ending();
    if (ids.includes("hook")) this.time.delayedCall(1200, () => this.hud.toast(document.body.classList.contains("touch") ? "Walk with the stick" : "Walk with WASD, ZQSD or arrows", "hand"));
    this.save();
  }

  ending() {
    const st = this.st;
    st.flags.ending = true;
    platform.happytime();
    const cam = this.cameras.main;
    cam.stopFollow();
    this.tweens.add({ targets: cam, zoom: cam.zoom * 0.55, scrollX: cam.scrollX + 220, scrollY: cam.scrollY - 120, duration: 3500, ease: "Sine.inOut" });
    this.time.delayedCall(1400, () => this.showIsland(true));
    this.time.delayedCall(2200, () => { sfx("goal"); this.hud.banner("An island on the horizon…", "Your sail catches the wind", 4200); });
    this.time.delayedCall(6200, () => {
      st.flags.ended = true; st.flags.ending = false;
      this.save();
      this.endPanel();
    });
  }

  showIsland(anim) {
    const img = this.add.image(1150, -620, "island").setDepth(3.5).setScale(anim ? 0.2 : 0.7).setAlpha(anim ? 0 : 1);
    if (anim) this.tweens.add({ targets: img, alpha: 1, scale: 0.7, duration: 2600, ease: "Sine.out" });
  }

  endPanel() {
    const root = document.getElementById("panel");
    const h = (t, a, ...k) => { const e = document.createElement(t); Object.assign(e, a); e.append(...k); return e; };
    const keep = h("button", { className: "btn", id: "keep", onclick: () => { root.classList.remove("show"); root.replaceChildren(); const cam = this.cameras.main; this.tweens.add({ targets: cam, zoom: fitZoom(this), duration: 1200 }); cam.startFollow(this.player.img, false, 0.08, 0.08); } }, "Keep playing");
    root.replaceChildren(h("div", { className: "panel card", id: "end" }, h("h2", { style: "justify-content:center" }, "Ocean chapter complete!"),
      h("p", {}, "You turned one plank into a raft with a sail. The island is the next chapter."), keep));
    root.classList.add("show");
  }

  updateGhost() {
    if (!PLACE.includes(this.sel) || this.panels.open || this.dying) { this.ghost.setVisible(false); return; }
    const a = this.aim();
    const x = Math.round(a.x / T), y = Math.round(a.y / T);
    const ok = this.sel === "tile" ? canPlaceTile(this.st.raft, x, y) : canPlaceObject(this.st.raft, x, y);
    this.ghost.setVisible(true).setPosition(x * T, y * T).setTexture(ok ? "ghostOk" : "ghostBad");
  }

  // First free cell near the player for the current placeable (used by the hand hint).
  freeCell(id) {
    const px = Math.round(this.player.x / T), py = Math.round(this.player.y / T);
    for (let r = 1; r < 6; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
      const x = px + dx, y = py + dy;
      if (id === "tile" ? canPlaceTile(this.st.raft, x, y) : canPlaceObject(this.st.raft, x, y) && !this.playerOn(x, y)) return { x: x * T, y: y * T };
    }
    return null;
  }

  updateHints() {
    const st = this.st, cam = this.cameras.main, g = current(st)?.id;
    const scr = (p) => toScreen(cam, p.x, p.y);
    this.handT += 0.1;
    const blink = Math.floor(this.handT / 1.1) % 2 === 1;
    let hand = null, press = false, tip = null, pulse = null;
    const placeHint = (id) => {
      if (!(st.inv[id] > 0)) { pulse = "#craft"; return; }
      if (this.sel !== id) { pulse = `.slot[data-id="${id}"]`; return; }
      const c = this.freeCell(id);
      if (c) { hand = scr(c); press = blink; tip = "Tap to place"; }
    };
    if (this.panels.open || this.dying || st.flags.ending) { this.hud.hand(null); this.hud.pulse(this.panels.open === "chest" && g === "chest" ? "#storeall" : null); return; }
    if (g === "hook") {
      if (this.sel !== "hook") pulse = '.slot[data-id="hook"]';
      else if (this.hook.mode === "idle" && this.starter && !this.starter.caught) { hand = scr(this.starter); press = blink; tip = "Hold, aim, let go"; }
      else if (this.hook.mode === "water") { hand = scr({ x: this.hook.x, y: this.hook.y }); press = true; tip = "Hold to reel in"; }
      else if (this.hook.mode === "idle" && this.starter?.caught) { hand = scr(this.starter); press = true; tip = "Hold to reel in"; }
    } else if (g === "rope") pulse = "#craft";
    else if (g === "tiles") placeHint("tile");
    else if (g === "catcher") placeHint("catcher");
    else if (g === "fish") {
      if (!(st.inv.rod > 0)) pulse = "#craft";
      else if (this.sel !== "rod") pulse = '.slot[data-id="rod"]';
      else if (this.fishing.mode === "idle") { hand = scr({ x: this.player.x + 150, y: this.player.y + 40 }); press = blink; tip = "Tap the water to cast"; }
      else if (this.fishing.mode === "bite") tip = null;
    } else if (g === "cook") {
      const grills = Object.entries(st.raft.objects).filter(([, o]) => o.type === "grill");
      if (!grills.length) placeHint("grill");
      else if (!(st.inv.fish > 0) && !grills.some(([, o]) => o.cook)) { if (this.sel !== "rod") pulse = st.inv.rod ? '.slot[data-id="rod"]' : "#craft"; }
      else if (this.useTarget()) pulse = "#use";
      else { const [k] = grills[0]; const [x, y] = parse(k); hand = scr({ x: x * T, y: y * T }); tip = grills.some(([, o]) => o.cook?.left > 0) ? "Cooking…" : "Walk here, then Use"; }
    } else if (g === "spear") pulse = "#craft";
    else if (g === "shark") {
      if (this.sel !== "spear") pulse = st.inv.spear ? '.slot[data-id="spear"]' : "#craft";
      else if (this.shark.mode === "bite" || this.shark.mode === "approach") { hand = scr(this.shark); press = blink; tip = "Get close and tap to stab"; }
    } else if (g === "chest") {
      const chest = Object.keys(st.raft.objects).find((k) => st.raft.objects[k].type === "chest");
      if (!chest) placeHint("chest");
      else if (this.useTarget()?.o.type === "chest") pulse = "#use";
      else { const [x, y] = parse(chest); hand = scr({ x: x * T, y: y * T }); tip = "Walk here, then Use"; }
    } else if (g === "bed") placeHint("bed");
    else if (g === "sail") placeHint("sail");
    if (this.fishing.mode === "bite") { pulse = null; hand = null; }
    this.hud.hand(hand, press, tip);
    this.hud.pulse(pulse);
  }

  updateHud() {
    const st = this.st, g = current(st), next = GOALS[st.goal + 1];
    this.hud.goal(g, g?.progress?.(st), next);
    this.hud.stats(st.stats, dayNumber(st.t), clockText(st.t));
    this.hud.hotbar(this.slots(), this.sel);
    const t = this.useTarget();
    this.hud.use(!!t, t ? (t.o.type === "grill" ? (t.o.cook ? "cookedfish" : "fish") : t.o.type === "catcher" ? "droplet" : t.o.type === "bed" ? "moon" : t.o.type) : null);
  }

  changed() { this.updateHud(); this.panels.refresh(); }

  save() {
    if (this.dying) return;
    this.st.player = { x: this.player.x, y: this.player.y };
    platform.save(SAVE_KEY, serialize(this.st));
  }

  debugHook() {
    window.__ptp = {
      scene: this, get st() { return this.scene.st; },
      give: (items) => { addAll(this.st.inv, items); this.changed(); },
      skip: (sec) => { this.st.t += sec; },
      save: () => this.save(),
      spawn: (kind, x, y, opts) => this.debris.spawn(kind, x, y, opts),
      screen: (x, y) => toScreen(this.cameras.main, x, y),
      key, parse,
    };
  }
}
