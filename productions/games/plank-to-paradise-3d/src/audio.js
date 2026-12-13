// Soft synthesized effects (filtered noise, no pure beeps) + the calm Mixkit ocean track + a gentle wave bed.
let ctx = null, master = null, noiseBuf = null, music = null, rainGain = null, windGain = null, windBp = null, musicVol = 0.32, muted = false;

export function startAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 2.5; }
  waveBed();
  rainBed();
  windBed();
  music = new Audio("audio/music_ocean.mp3");
  music.loop = true;
  music.volume = musicVol;
  music.muted = muted;
  music.play().catch(() => {});
}

function noise(dur) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  s.loopStart = Math.random();
  s.start(ctx.currentTime, Math.random(), dur + 0.1);
  return s;
}

// Slow surf: lowpassed noise whose level swells every ~6 s.
function waveBed() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.16;
  const lg = ctx.createGain(); lg.gain.value = 0.035;
  lfo.connect(lg).connect(g.gain);
  s.connect(lp).connect(g).connect(master);
  s.start(); lfo.start();
}

// Rain: bright hiss whose level follows the shower (setRain).
function rainBed() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 6000;
  rainGain = ctx.createGain(); rainGain.gain.value = 0;
  s.connect(hp).connect(lp).connect(rainGain).connect(master);
  s.start();
}
// Wind: a soft band of noise that rises with the wind strength (sailing, the storm).
function windBed() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  windBp = ctx.createBiquadFilter(); windBp.type = "bandpass"; windBp.frequency.value = 500; windBp.Q.value = 0.7;
  windGain = ctx.createGain(); windGain.gain.value = 0;
  s.connect(windBp).connect(windGain).connect(master);
  s.start();
}
export function setWind(k) {
  if (!windGain) return;
  windGain.gain.setTargetAtTime(0.045 * k, ctx.currentTime, 0.5);
  windBp.frequency.setTargetAtTime(380 + 420 * Math.min(2, k), ctx.currentTime, 0.6);
}
export function setRain(k) { if (rainGain) rainGain.gain.setTargetAtTime(0.07 * k, ctx.currentTime, 0.4); }
export function setMusic(k) { musicVol = 0.32 * k; if (music) music.volume = musicVol; }
export const audioReady = () => !!ctx;
// The portal's mute setting and video ads (platform.onMute): silences effects and music, wins over everything else.
export const isMuted = () => muted;
export function setMuted(on) {
  muted = !!on;
  if (master) master.gain.setValueAtTime(muted ? 0 : 0.9, ctx.currentTime);
  if (music) music.muted = muted;
}

// soft pitched tone through a lowpass (used for the shark pulse, the radio and the jingle; never a bare beep)
function tone(f, t, dur, peak, type = "triangle", cut = 900) {
  const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = cut;
  o.type = type; o.frequency.setValueAtTime(f, t);
  env(g, t, 0.02, peak, dur);
  o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + dur + 0.1);
  return o;
}
function burst(t, dur, peak, type, f, q = 1) {
  const s = noise(dur), fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.004, peak, dur);
  s.connect(fl).connect(g).connect(master);
  return fl;
}

function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

function glide(t, f0, f1, f2, dur, peak, type = "triangle", cut = 1800) { // a pitch curve through a lowpass (animal voices)
  const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = cut; lp.Q.value = 2;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f2, t + dur);
  env(g, t, 0.03, peak, dur);
  o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + dur + 0.1);
}
export const sfx = {
  // chapter 3
  chop() { // an axe biting into wood
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 0.12, 0.3, "bandpass", 1100, 2.5); burst(t + 0.01, 0.2, 0.15, "lowpass", 380);
  },
  mine() { // stone on stone
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 0.08, 0.28, "highpass", 2600, 1.2); tone(1350 + Math.random() * 200, t, 0.08, 0.05, "triangle", 3000);
  },
  dig() { if (!ctx) return; const t = ctx.currentTime; burst(t, 0.22, 0.2, "lowpass", 650, 1); burst(t + 0.05, 0.12, 0.08, "bandpass", 1600, 1); },
  rustle() { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 3; i++) burst(t + i * 0.05, 0.12, 0.09, "bandpass", 2600 + i * 400, 0.8); },
  fall() { // a palm crashing down
    if (!ctx) return;
    const t = ctx.currentTime;
    this.creak(); burst(t + 0.5, 0.9, 0.3, "lowpass", 220); burst(t + 0.5, 0.5, 0.18, "bandpass", 1800, 0.7);
  },
  bowDraw() { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(90, t); o.frequency.linearRampToValueAtTime(140, t + 0.5); const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1200; bp.Q.value = 5; env(g, t, 0.05, 0.035, 0.5); o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + 0.6); },
  bowShot() { if (!ctx) return; const t = ctx.currentTime; glide(t, 180, 120, 90, 0.12, 0.12, "triangle", 900); this.whoosh(0.7); },
  thud() { if (!ctx) return; const t = ctx.currentTime; burst(t, 0.08, 0.22, "bandpass", 500, 2); tone(140, t, 0.08, 0.08, "sine", 600); },
  grunt() { // a boar
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) { glide(t + i * 0.18, 140, 170, 95, 0.16, 0.14, "sawtooth", 700); burst(t + i * 0.18, 0.12, 0.08, "lowpass", 500); }
  },
  squeal() { if (!ctx) return; glide(ctx.currentTime, 700, 1200, 500, 0.45, 0.1, "sawtooth", 2200); },
  pinch() { if (!ctx) return; const t = ctx.currentTime; burst(t, 0.04, 0.2, "highpass", 3500, 1); burst(t + 0.07, 0.04, 0.16, "highpass", 3800, 1); },
  gull() { // "kee-ow"
    if (!ctx) return;
    const t = ctx.currentTime;
    glide(t, 1300, 1700, 1100, 0.22, 0.035, "sawtooth", 2600); glide(t + 0.26, 1500, 1250, 900, 0.32, 0.03, "sawtooth", 2400);
  },
  growl() { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; o.type = "sawtooth"; o.frequency.setValueAtTime(85, t); o.frequency.linearRampToValueAtTime(110, t + 0.7); env(g, t, 0.08, 0.12, 0.8); o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + 1); },
  snore() { if (!ctx) return; const t = ctx.currentTime; burst(t, 0.6, 0.03, "lowpass", 300, 1); },
  bark(n = 2) { // a small dog: short "wuf" bursts (pitched saw through a lowpass + a puff of noise)
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.26 + Math.random() * 0.04;
      glide(tt, 420, 560, 300, 0.13, 0.16, "sawtooth", 1300);
      const b = burst(tt, 0.1, 0.08, "bandpass", 900, 1.5); b.frequency.setValueAtTime(700, tt);
    }
  },
  meow() {
    if (!ctx) return;
    const t = ctx.currentTime;
    glide(t, 520, 820, 480, 0.55, 0.09, "triangle", 2400);
    glide(t, 1040, 1640, 960, 0.55, 0.025, "sine", 3000);
  },
  hiss() { if (!ctx) return; burst(ctx.currentTime, 0.5, 0.08, "highpass", 3000, 0.7); },
  whine() { if (!ctx) return; glide(ctx.currentTime, 700, 900, 560, 0.6, 0.05, "sine", 1600); },
  purr() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 6; i++) burst(t + i * 0.09, 0.07, 0.05, "lowpass", 160, 1);
  },
  happy(cat) { if (!ctx) return; if (cat) this.purr(); else { const t = ctx.currentTime; glide(t, 600, 900, 820, 0.2, 0.08, "triangle", 2000); glide(t + 0.22, 650, 950, 880, 0.2, 0.07, "triangle", 2000); } },
  thunder(dist = 1) { // a crack and a long rolling rumble
    if (!ctx) return;
    const t = ctx.currentTime + dist * 0.3;
    if (dist < 0.6) burst(t, 0.25, 0.25, "bandpass", 1200, 0.8);
    burst(t + 0.05, 2.6, 0.32, "lowpass", 160);
    burst(t + 0.4, 1.8, 0.18, "lowpass", 90);
  },
  flap() { // the sail fills or is let down
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) burst(t + i * 0.07, 0.08, 0.12, "bandpass", 500 + i * 120, 1.2);
  },
  creak() { // wood and rope under load (the rudder)
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 6;
    o.type = "sawtooth"; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(95, t + 0.35);
    env(g, t, 0.05, 0.06, 0.35); o.connect(bp).connect(g).connect(master); o.start(t); o.stop(t + 0.5);
  },
  scrape() { if (!ctx) return; const f = burst(ctx.currentTime, 0.5, 0.12, "bandpass", 700, 2); f.frequency.linearRampToValueAtTime(300, ctx.currentTime + 0.5); },
  bump() { // the raft runs onto sand
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 0.4, 0.25, "lowpass", 300);
    this.knock();
  },
  whoosh(power = 1) {
    if (!ctx) return;
    const t = ctx.currentTime, s = noise(0.45);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(1600 + 800 * power, t + 0.25);
    const g = ctx.createGain(); env(g, t, 0.06, 0.16 * (0.6 + power * 0.4), 0.35);
    s.connect(bp).connect(g).connect(master);
  },
  splash(size = 1) {
    if (!ctx) return;
    const t = ctx.currentTime, s = noise(0.7);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass";
    lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(300, t + 0.6);
    const g = ctx.createGain(); env(g, t, 0.01, 0.22 * size, 0.6);
    s.connect(lp).connect(g).connect(master);
    // a couple of small bubbles (short soft sine drops)
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(), og = ctx.createGain(), tt = t + 0.08 + i * 0.07 + Math.random() * 0.05;
      o.type = "sine"; o.frequency.setValueAtTime(500 + Math.random() * 300, tt); o.frequency.exponentialRampToValueAtTime(900, tt + 0.06);
      env(og, tt, 0.005, 0.025 * size, 0.06);
      o.connect(og).connect(master); o.start(tt); o.stop(tt + 0.12);
    }
  },
  pop() {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1400;
    o.type = "triangle"; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.09);
    env(g, t, 0.005, 0.12, 0.12);
    o.connect(lp).connect(g).connect(master); o.start(t); o.stop(t + 0.2);
  },
  knock() { // wooden block placed/removed
    if (!ctx) return;
    const t = ctx.currentTime, s = noise(0.15);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 3;
    const g = ctx.createGain(); env(g, t, 0.003, 0.3, 0.1);
    s.connect(bp).connect(g).connect(master);
    const o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.1);
    env(og, t, 0.003, 0.14, 0.12); o.connect(og).connect(master); o.start(t); o.stop(t + 0.2);
  },
  reel() { // soft rope rub while reeling
    if (!ctx) return;
    const t = ctx.currentTime, s = noise(0.12);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2200; bp.Q.value = 2;
    const g = ctx.createGain(); env(g, t, 0.02, 0.035, 0.09);
    s.connect(bp).connect(g).connect(master);
  },
  step() {
    if (!ctx) return;
    const t = ctx.currentTime, s = noise(0.1);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 420 + Math.random() * 120; bp.Q.value = 2.5;
    const g = ctx.createGain(); env(g, t, 0.004, 0.07, 0.07);
    s.connect(bp).connect(g).connect(master);
  },
  // the shark is coming: two low, soft pulses (lowpassed, not a beep)
  sharkPulse(n = 2) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < n; i++) { tone(55, t + i * 0.42, 0.34, 0.22, "sawtooth", 180); tone(58, t + i * 0.42 + 0.21, 0.3, 0.17, "sawtooth", 160); }
  },
  chomp() { // jaws on wood: a crunch and a dull thump
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 0.18, 0.32, "bandpass", 1100, 1.5);
    burst(t + 0.05, 0.12, 0.18, "bandpass", 2400, 3);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.2);
    env(g, t, 0.004, 0.25, 0.22); o.connect(g).connect(master); o.start(t); o.stop(t + 0.3);
  },
  crack() { // wood splitting: a few quick dry clicks
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 4; i++) burst(t + i * 0.035 + Math.random() * 0.02, 0.05, 0.22, "bandpass", 1800 + Math.random() * 1500, 4);
    burst(t, 0.35, 0.12, "lowpass", 600);
  },
  hurt() {
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 0.25, 0.3, "lowpass", 500);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
    env(g, t, 0.004, 0.3, 0.28); o.connect(g).connect(master); o.start(t); o.stop(t + 0.35);
  },
  heartbeat() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const d of [0, 0.22]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(62, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + 0.12); env(g, t + d, 0.01, d ? 0.12 : 0.18, 0.13); o.connect(g).connect(master); o.start(t + d); o.stop(t + d + 0.2); }
  },
  eat() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) burst(t + i * 0.16, 0.08, 0.14, "bandpass", 1500 + Math.random() * 600, 2);
  },
  drink() {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), tt = t + i * 0.22;
      o.type = "sine"; o.frequency.setValueAtTime(260, tt); o.frequency.exponentialRampToValueAtTime(420, tt + 0.08);
      env(g, tt, 0.01, 0.09, 0.1); o.connect(g).connect(master); o.start(tt); o.stop(tt + 0.16);
    }
  },
  craft() {
    if (!ctx) return;
    this.knock(); setTimeout(() => this.knock(), 140);
    const t = ctx.currentTime + 0.3; tone(523, t, 0.25, 0.06); tone(784, t + 0.09, 0.3, 0.05);
  },
  stab() {
    if (!ctx) return;
    const t = ctx.currentTime, f = burst(t, 0.18, 0.14, "bandpass", 900, 1.4);
    f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.15);
  },
  sharkHit() {
    if (!ctx) return;
    this.splash(1.4);
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.25);
    env(g, t, 0.004, 0.3, 0.3); o.connect(g).connect(master); o.start(t); o.stop(t + 0.4);
  },
  crackle() { // one fire crackle
    if (!ctx) return;
    burst(ctx.currentTime, 0.03, 0.05 + Math.random() * 0.05, "highpass", 2500 + Math.random() * 2000, 1);
  },
  sizzle() {
    if (!ctx) return;
    burst(ctx.currentTime, 0.6, 0.05, "highpass", 4000, 0.8);
  },
  radio() { // a burst of radio static
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 0.5, 0.09, "bandpass", 1800, 0.9);
    burst(t + 0.55, 0.25, 0.06, "bandpass", 2600, 1.2);
  },
  rumble() { // the crash in the intro
    if (!ctx) return;
    const t = ctx.currentTime;
    burst(t, 2.2, 0.35, "lowpass", 220);
    burst(t + 0.15, 1.0, 0.2, "lowpass", 900);
    setTimeout(() => this.splash(2), 1600);
  },
  jingle() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [392, 494, 587, 784].forEach((f, i) => tone(f, t + i * 0.13, 0.5, 0.08, "triangle", 2200));
    tone(392, t + 0.55, 1.2, 0.05, "triangle", 1200); tone(587, t + 0.55, 1.2, 0.04, "triangle", 1400);
  },
  goal() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(659, t, 0.3, 0.07, "triangle", 2000); tone(988, t + 0.1, 0.4, 0.06, "triangle", 2200);
  },
  denied() {
    if (!ctx) return;
    burst(ctx.currentTime, 0.1, 0.1, "bandpass", 300, 2);
  },
};
