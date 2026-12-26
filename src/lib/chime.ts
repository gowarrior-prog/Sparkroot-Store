const LAST_RUNG_KEY = "sparkroot-last-chime";
const MIN_GAP_MS = 8_000;

// SparkRoot's own tone: a quick rising sparkle, then a bell that rings out.
// [start in seconds, frequency in Hz, length in seconds, volume]
const NOTES: Array<[number, number, number, number]> = [
  [0, 783.99, 0.18, 0.16],
  [0.09, 1046.5, 0.18, 0.18],
  [0.18, 1318.51, 0.2, 0.2],
  [0.27, 2093, 0.9, 0.22],
  [0.62, 1567.98, 0.5, 0.16],
  [0.76, 2093, 1.2, 0.2],
];

let audio: AudioContext | null = null;

/** Browsers only allow sound after a click or key press, so call it from one. */
export function unlockChime() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch {
    // No audio support
  }
}

/** The same news can arrive twice, or in several open tabs: ring only once. */
function rangRecently(): boolean {
  try {
    const now = Date.now();
    const last = Number(window.localStorage.getItem(LAST_RUNG_KEY));
    if (now - last < MIN_GAP_MS) return true;
    window.localStorage.setItem(LAST_RUNG_KEY, String(now));
  } catch {
    // Without storage access, ring anyway
  }
  return false;
}

export function playChime() {
  if (!audio || audio.state !== "running" || rangRecently()) return;
  const begin = audio.currentTime + 0.02;
  for (const [start, frequency, length, volume] of NOTES) {
    // A quiet upper partial gives the plain tone a bell-like shine
    for (const [ratio, level] of [
      [1, 1],
      [2.76, 0.18],
    ]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const at = begin + start;
      osc.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume * level, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + length + 0.05);
    }
  }
}
