// Music and effects. Levels (Jarne's rule): music clearly under effects, nothing harsh.
export const SFX = ["throw", "splash", "splashBig", "reel", "pickup", "craft", "place", "eat", "drink", "bite", "hit", "fishbite",
  "catch", "fail", "goal", "thunder", "wave", "warn", "death", "sleep", "click", "nope", "recover"];
const LOOPS = { ocean: 0.32, rain: 0.0 };
const MUSIC = { music_ocean: 0.42, music_storm: 0 };

export function preloadAudio(scene) {
  for (const k of SFX) scene.load.audio(k, `audio/${k}.mp3`);
  scene.load.audio("ocean", "audio/ocean.mp3");
  scene.load.audio("rain", "audio/rain.mp3");
  scene.load.audio("music_ocean", "audio/music_ocean.mp3");
  scene.load.audio("music_storm", "audio/music_storm.mp3");
}

let game = null, muted = false;
const loops = {};
try { muted = localStorage.getItem("ptp.muted") === "1"; } catch { /* private mode */ }

export function initAudio(g) {
  game = g;
  game.sound.mute = muted;
  const start = () => {
    for (const [k, v] of Object.entries({ ...LOOPS, ...MUSIC })) {
      if (loops[k] || !game.cache.audio.exists(k)) continue;
      loops[k] = game.sound.add(k, { loop: true, volume: v });
      loops[k].play();
    }
  };
  if (game.sound.locked) game.sound.once("unlocked", start); else start();
}

export function sfx(name, { volume = 0.8, rate = 1, jitter = 0.04 } = {}) {
  if (!game || !game.cache.audio.exists(name)) return;
  game.sound.play(name, { volume, rate: rate * (1 + (Math.random() * 2 - 1) * jitter) });
}

// Fades a loop or music track to a volume over `ms`.
const targets = {};
export function fade(name, volume, ms = 1500) {
  const s = loops[name];
  if (!s || Math.abs((targets[name] ?? -1) - volume) < 0.005) return;
  targets[name] = volume;
  const scene = game.scene.getScenes(true)[0];
  if (scene) { scene.tweens.killTweensOf(s); scene.tweens.add({ targets: s, volume, duration: ms }); }
  else s.setVolume(volume);
}
export const MUSIC_LEVEL = MUSIC;
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  if (game) game.sound.mute = muted;
  try { localStorage.setItem("ptp.muted", muted ? "1" : "0"); } catch { /* ignore */ }
  return muted;
}
