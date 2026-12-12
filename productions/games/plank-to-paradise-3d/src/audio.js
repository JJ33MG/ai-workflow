// Soft synthesized effects (filtered noise, no pure beeps) + the calm Mixkit ocean track + a gentle wave bed.
let ctx = null, master = null, noiseBuf = null, music = null;

export function startAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 2.5; }
  waveBed();
  music = new Audio("audio/music_ocean.mp3");
  music.loop = true;
  music.volume = 0.32;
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

function env(g, t, a, peak, dec) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
}

export const sfx = {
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
};
