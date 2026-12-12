// CrazyGames SDK v3 hooks, stubbed: every call is a no-op unless window.CrazyGames.SDK exists (milestone 3 loads it).
// Saves go to the SDK's data module when present, else localStorage. Nothing here may throw.
const sdk = () => window.CrazyGames?.SDK;
const safe = (fn) => { try { return fn(); } catch { return undefined; } };

export const platform = {
  async init() { try { await sdk()?.init?.(); } catch { /* offline or not on CrazyGames */ } },
  loadingStart: () => safe(() => sdk()?.game?.loadingStart()),
  loadingStop: () => safe(() => sdk()?.game?.loadingStop()),
  gameplayStart: () => safe(() => sdk()?.game?.gameplayStart()),
  gameplayStop: () => safe(() => sdk()?.game?.gameplayStop()),
  happytime: () => safe(() => sdk()?.game?.happytime()),
  save(key, value) { safe(() => (sdk()?.data ?? localStorage).setItem(key, value)); },
  load(key) { return safe(() => (sdk()?.data ?? localStorage).getItem(key)) ?? null; },
  clear(key) { safe(() => (sdk()?.data ?? localStorage).removeItem(key)); },
};
