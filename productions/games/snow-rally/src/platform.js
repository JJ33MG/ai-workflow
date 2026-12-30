// Portal layer (CrazyGames SDK v3). Every call is a no-op unless window.CrazyGames.SDK exists: our own site's build/
// has no SDK script, the CrazyGames zip (node build.mjs --zip) adds <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js">.
// Saves go to the SDK's data module when it works (guests: the SDK keeps them in localStorage itself; logged in: synced),
// else localStorage. Nothing here may throw.
const sdk = () => window.CrazyGames?.SDK;
const safe = (fn) => { try { return fn(); } catch { return undefined; } };
let ready = false, dataOk = false, playing = false, adOn = false;
const muteFns = new Set();
let sdkMuted = false;
const emitMute = () => { for (const f of muteFns) safe(() => f(sdkMuted || adOn)); };

export const platform = {
  /** Initialise the SDK (at most `ms` milliseconds, so a blocked script never stalls the game). */
  async init(ms = 4000) {
    const s = sdk();
    if (!s?.init) return;
    try {
      await Promise.race([s.init(), new Promise((_, no) => setTimeout(() => no(new Error("sdk init timeout")), ms))]);
      ready = true;
    } catch { return; }
    // the data module throws dataModuleDisabled unless "Progress Save: Data Module" was picked in the submission form
    dataOk = !!safe(() => { s.data.getItem("rally.probe"); return true; });
    sdkMuted = !!safe(() => s.game.settings?.muteAudio);
    safe(() => s.game.addSettingsChangeListener((st) => { sdkMuted = !!st?.muteAudio; emitMute(); }));
    emitMute();
  },
  get active() { return ready; },
  get playing() { return playing; },
  /** True while an ad really plays: the game stands still. */
  get adPlaying() { return adOn; },
  /** The player's language from the portal (systemInfo.locale), e.g. "nl-BE"; null when there is no SDK. */
  locale: () => (ready ? safe(() => sdk().user.systemInfo?.locale) ?? null : null),
  loadingStart: () => ready && safe(() => sdk().game.loadingStart()),
  loadingStop: () => ready && safe(() => sdk().game.loadingStop()),
  /** Called with the game's running state every frame; only changes reach the SDK. */
  gameplay(on) {
    if (on === playing) return;
    playing = on;
    if (ready) safe(() => (on ? sdk().game.gameplayStart() : sdk().game.gameplayStop()));
  },
  happytime: () => ready && safe(() => sdk().game.happytime()),
  progress: (pct) => ready && safe(() => sdk().game.reportGameCompletedPercentage?.(pct)),
  /** fn(muted) runs whenever the portal's mute setting or an ad changes whether the game may make sound. */
  onMute(fn) { muteFns.add(fn); safe(() => fn(sdkMuted || adOn)); },
  /**
   * A midgame ad at a natural break (the result card). Without an SDK `then` runs right away (same call stack, so a
   * click can still lock the pointer). With the SDK the game is muted only once the ad really plays, and `then` runs
   * after it finished or failed (unfilled, adblock, cooldown, Basic Launch: ads disabled).
   */
  midgameAd(then) {
    const s = sdk();
    if (!ready || !s?.ad?.requestAd) { then(); return; }
    // no answer within 8 s (a blocked or broken ad): the game goes on
    let done = false; const wait = setTimeout(() => { if (!adOn) end(); }, 8000);
    const end = () => { clearTimeout(wait); if (adOn) { adOn = false; emitMute(); } if (done) return; done = true; then(); };
    try {
      s.ad.requestAd("midgame", { adStarted: () => { adOn = true; emitMute(); }, adFinished: end, adError: end });
    } catch { end(); }
  },
  save(key, value) {
    if (dataOk && safe(() => { sdk().data.setItem(key, value); return true; })) return;
    if (dataOk) safe(() => sdk().data.removeItem(key)); // e.g. over the 1 MB limit: never load an older copy from there
    safe(() => localStorage.setItem(key, value));
  },
  load(key) {
    if (dataOk) { const v = safe(() => sdk().data.getItem(key)); if (v != null) return v; }
    return safe(() => localStorage.getItem(key)) ?? null;
  },
  clear(key) {
    if (dataOk) safe(() => sdk().data.removeItem(key));
    safe(() => localStorage.removeItem(key));
  },
};
