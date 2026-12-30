// All sound is made live with Web Audio: engine, tyres on snow and ice, wind, knocks, countdown and medal jingle.
let ctx = null, master = null, noise = null, on = null, muted = false, portalMute = false;
const vol = () => (muted || portalMute ? 0 : 0.8);
const ramp = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);

export const audio = {
  get muted() { return muted; },
  setMuted(m) { muted = m; if (ctx) ramp(master.gain, vol(), 0.03); },
  setPortalMute(m) { portalMute = m; if (ctx) ramp(master.gain, vol(), 0.03); },
  pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); },
  start() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch { return; }
    master = ctx.createGain(); master.gain.value = vol(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; master.connect(lim).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type, f, q) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(master); s.start(0, Math.random()); return { b, g }; };
    const motor = (out) => { // three detuned pulses through a soft clipper and a throttle filter
      const sh = ctx.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.6); } sh.curve = c;
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 1.4; const g = ctx.createGain(); g.gain.value = 0; const o = [["sawtooth", 1, 0.42], ["square", 0.5, 0.34], ["sawtooth", 1.503, 0.16]].map(([t, k, v]) => { const q = ctx.createOscillator(), a = ctx.createGain(); q.type = t; a.gain.value = v; q.connect(a).connect(sh); q.start(); return { q, k }; });
      // uneven firing gives the burble of a rally engine
      const am = ctx.createGain(); am.gain.value = 0.8; const l = ctx.createOscillator(), la = ctx.createGain(); la.gain.value = 0.22; l.connect(la).connect(am.gain); l.start(); sh.connect(am).connect(lp).connect(g).connect(out); return { o, l, lp, g }; };
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); pan.connect(master);
    on = { me: motor(master), near: motor(pan), pan, snow: loop("bandpass", 900, 0.6), ice: loop("bandpass", 3100, 2.2), wind: loop("lowpass", 500, 0.4), breath: loop("bandpass", 420, 1.2), roar: loop("lowpass", 300, 0.6) };
  },
  /** Every frame: st = { rpm, gas, speed, slip, ice, air, live, near: { dist, pan, rpm } | null } */
  frame(st) {
    if (!on || ctx.state !== "running") return;
    const f = 46 + st.rpm * 148, m = on.me, live = st.live; for (const { q, k } of m.o) ramp(q.frequency, f * k, 0.02); ramp(m.l.frequency, f / 4, 0.02); ramp(m.lp.frequency, 240 + st.rpm * 900 + st.gas * 1300, 0.04); ramp(m.g.gain, live * (0.055 + 0.075 * st.gas + 0.03 * st.rpm), 0.04); ramp(on.breath.b.frequency, 260 + st.rpm * 700); ramp(on.breath.g.gain, live * st.gas * st.rpm * 0.10);
    const sl = Math.min(1, st.slip * 2.6) * Math.min(1, st.speed / 12) * (st.air ? 0 : 1), roll = Math.min(1, st.speed / 40) * (st.air ? 0 : 1);
    ramp(on.snow.g.gain, live * (roll * 0.055 + sl * 0.19) * (1 - st.ice * 0.65)); ramp(on.snow.b.frequency, 500 + st.speed * 16 + sl * 500); ramp(on.ice.g.gain, live * st.ice * (roll * 0.018 + sl * 0.085)); ramp(on.ice.b.frequency, 2300 + st.speed * 30 + sl * 700);
    ramp(on.wind.g.gain, live * Math.pow(Math.min(1, st.speed / 46), 2) * 0.17 + 0.012, 0.15); ramp(on.wind.b.frequency, 260 + st.speed * 17, 0.15);
    const n = st.near, v = n ? live * Math.max(0, 1 - n.dist / 38) ** 2 * 0.09 : 0; ramp(on.near.g.gain, v); if (n) { const q = 52 + n.rpm * 130; for (const { q: o, k } of on.near.o) ramp(o.frequency, q * k, 0.05); ramp(on.near.l.frequency, q / 4); ramp(on.near.lp.frequency, 900); if (on.pan.pan) ramp(on.pan.pan, Math.max(-0.8, Math.min(0.8, n.pan))); }
  },
  /** The big things on a course: water, an avalanche, wind over a gorge. */
  roar(v, f) { if (on) { ramp(on.roar.g.gain, v, 0.25); ramp(on.roar.b.frequency, f, 0.2); } },
  tone(f, dur = 0.16, v = 0.16, type = "triangle", at = 0, slide = 1) { if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * slide, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05); },
  hiss(f, dur, v, q = 0.8, type = "bandpass") { if (!ctx) return; const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * 0.4, t + dur); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(master); s.start(t, Math.random(), dur + 0.1); },
  beep(go) { this.tone(go ? 880 : 440, go ? 0.5 : 0.17, 0.2, "triangle"); if (go) this.tone(1320, 0.5, 0.08, "sine"); },
  bank(k) { this.hiss(700, 0.35, 0.35 * k, 0.5, "lowpass"); this.tone(90, 0.22, 0.3 * k, "sine", 0, 0.5); },
  crash(k) { this.hiss(1800, 0.2, 0.32 * k, 0.7); this.tone(150, 0.2, 0.34 * k, "square", 0, 0.4); },
  land(k) { this.tone(70, 0.26, 0.4 * k, "sine", 0, 0.55); this.hiss(900, 0.3, 0.2 * k, 0.5, "lowpass"); },
  shift() { this.hiss(2600, 0.09, 0.05, 1.5); },
  pass() { this.tone(660, 0.1, 0.07, "sine"); this.tone(990, 0.16, 0.07, "sine", 0.07); },
  finish(medal) { const n = medal === "gold" ? [523, 659, 784, 1047, 1319] : medal ? [523, 659, 784, 1047] : [392, 523, 659]; n.forEach((f, i) => { this.tone(f, 0.45, 0.13, "triangle", i * 0.11); this.tone(f * 2, 0.4, 0.04, "sine", i * 0.11); }); },
};
/** Sounds of the special places. */
let chugAt = 0;
export const boom = {
  splash() { audio.hiss(2600, 0.7, 0.5, 0.4); audio.hiss(700, 0.9, 0.4, 0.4, "lowpass"); },
  plank() { audio.tone(118 + Math.random() * 30, 0.07, 0.10, "triangle", 0, 0.7); },
  whistle() { for (const [f, v] of [[622, 0.07], [740, 0.06], [932, 0.05]]) { audio.tone(f, 0.45, v, "triangle", 0, 1.02); audio.tone(f, 1.0, v, "triangle", 0.6, 0.97); } },
  chug(v) { if (!ctx || v < 0.05 || ctx.currentTime < chugAt) return; chugAt = ctx.currentTime + 0.17; audio.hiss(520, 0.12, 0.22 * v, 0.8, "lowpass"); },
  boom(v) { if (v < 0.04) return; audio.tone(52, 0.7, 0.42 * v, "sine", 0, 0.5); audio.hiss(380, 0.8, 0.4 * v, 0.5, "lowpass"); },
};
