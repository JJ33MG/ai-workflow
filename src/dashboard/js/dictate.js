// Dictation (Jarne, 22 Dec: "iets waar ik kan inspreken"): the browser's own free speech recognition (Web Speech API)
// writes into a text box, in Flemish Dutch, with what is still being heard shown as it comes. No audio is uploaded and
// no paid transcription is used; where the browser has no speech recognition, the microphone button is hidden.

/** The browser's speech recognition class, or null. */
export const speechClass = (win = globalThis) => win?.SpeechRecognition ?? win?.webkitSpeechRecognition ?? null;

/**
 * The text box's value while dictating: what was there before, then every final piece, then what is still being
 * heard (interim). One space between parts; never a double space.
 */
export function mergeTranscript(base, finals, interim = "") {
  return [base, finals, interim].map((x) => String(x ?? "").trim()).filter(Boolean).join(" ");
}

/** The final and interim text of one recognition result event (from `resultIndex` on). */
export function readResults(event) {
  let finals = "";
  let interim = "";
  const list = event?.results ?? [];
  for (let i = event?.resultIndex ?? 0; i < list.length; i++) {
    const r = list[i];
    const t = r?.[0]?.transcript ?? "";
    if (r?.isFinal) finals = mergeTranscript(finals, t);
    else interim = mergeTranscript(interim, t);
  }
  return { finals, interim };
}

/**
 * Wires a microphone button to a textarea. Tap to start, tap again (or silence) to stop. Returns null (and hides the
 * button) when the browser cannot dictate. `onState` hears "listening" | "idle" | "error:<code>".
 */
export function attachDictation(textarea, button, o = {}) {
  const Rec = speechClass(o.win ?? globalThis);
  if (!Rec) {
    button.hidden = true;
    return null;
  }
  let rec = null;
  let base = "";
  let finals = "";
  const set = (s) => {
    button.setAttribute("aria-pressed", String(s === "listening"));
    button.classList?.toggle("listening", s === "listening");
    button.textContent = s === "listening" ? "⏹ Stop" : "🎙️ Inspreken";
    o.onState?.(s);
  };
  const stop = () => { try { rec?.stop(); } catch { /* already stopped */ } };
  button.addEventListener("click", () => {
    if (rec) { stop(); return; }
    rec = new Rec();
    rec.lang = o.lang ?? "nl-BE";
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;
    base = textarea.value;
    finals = "";
    rec.onresult = (e) => {
      const r = readResults(e);
      finals = mergeTranscript(finals, r.finals);
      textarea.value = mergeTranscript(base, finals, r.interim);
      o.onText?.(textarea.value);
    };
    rec.onerror = (e) => set(`error:${e?.error ?? "onbekend"}`);
    rec.onend = () => {
      textarea.value = mergeTranscript(base, finals);
      o.onText?.(textarea.value);
      rec = null;
      set("idle");
    };
    try {
      rec.start();
      set("listening");
    } catch {
      rec = null;
      set("error:start");
    }
  });
  set("idle");
  return { stop };
}
