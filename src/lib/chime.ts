const LAST_RUNG_KEY = "sparkroot-last-chime";
const MIN_GAP_MS = 8_000;

// SparkRoot's own tone, about two seconds long. Four quick rising notes of a
// major chord lift the ear, then a two-note "hello" answers and rings out.
// [start in seconds, frequency in Hz, length in seconds, volume]
const NOTES: Array<[number, number, number, number]> = [
  [0, 659.25, 0.5, 0.2],
  [0.1, 830.61, 0.5, 0.21],
  [0.2, 987.77, 0.55, 0.22],
  [0.3, 1318.51, 0.9, 0.26],
  [0.62, 1661.22, 0.6, 0.2],
  [0.78, 1318.51, 1.3, 0.24],
];
// Overtones of a wooden bar with a soft bell: [ratio, volume, length]
const PARTIALS: Array<[number, number, number]> = [
  [1, 1, 1],
  [2, 0.22, 0.6],
  [3.93, 0.16, 0.25],
];

export const CHIME_SECONDS = 2.8;

/** Separate from playChime so the tone can also be rendered to a file. */
export function scheduleChime(ctx: BaseAudioContext, begin: number) {
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);

  // A quiet echo gives the short notes some space
  const echo = ctx.createDelay(1);
  const echoLevel = ctx.createGain();
  echo.delayTime.value = 0.21;
  echoLevel.gain.value = 0.24;
  echo.connect(echoLevel);
  echoLevel.connect(echo);
  echoLevel.connect(out);

  const play = (at: number, hz: number, length: number, volume: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain);
    gain.connect(out);
    gain.connect(echo);
    osc.start(at);
    osc.stop(at + length + 0.05);
  };

  for (const [start, hz, length, volume] of NOTES) {
    for (const [ratio, level, stretch] of PARTIALS) {
      play(begin + start, hz * ratio, length * stretch, volume * level);
    }
  }
}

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

/** Returns true when the tone is heard, so the device's own sound can stay off. */
export function playChime(): boolean {
  if (!audio || audio.state !== "running") return false;
  if (!rangRecently()) scheduleChime(audio, audio.currentTime + 0.02);
  return true;
}
