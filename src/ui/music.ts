// Original chiptune loop made with the Web Audio API (no audio files, nothing to license).
export type Note = { beat: number; length: number; midi: number };

export const BPM = 110;
export const BARS = 16;
export const BEATS_PER_BAR = 4;
export const LOOP_BEATS = BARS * BEATS_PER_BAR;
export const VOLUME = 0.15;

// Minor-key progression, one chord per 2 bars (root MIDI note, minor third or major third).
const PROGRESSION: readonly { root: number; third: number }[] = [
  { root: 57, third: 3 }, // A minor
  { root: 53, third: 4 }, // F major
  { root: 48, third: 4 }, // C major
  { root: 55, third: 4 }, // G major
  { root: 57, third: 3 },
  { root: 53, third: 4 },
  { root: 52, third: 4 }, // E major
  { root: 57, third: 3 },
];

// Eight-step melody pattern over each chord: chord tones climbing and falling.
const PATTERN = [0, 2, 1, 2, 3, 2, 1, 2] as const;

function buildMelody(): Note[] {
  const notes: Note[] = [];
  PROGRESSION.forEach((c, i) => {
    const tones = [c.root + 12, c.root + 12 + c.third, c.root + 12 + 7, c.root + 24];
    for (let s = 0; s < 8; s++) {
      notes.push({ beat: i * 8 + s, length: 0.9, midi: tones[PATTERN[s]] });
    }
  });
  return notes;
}

function buildBass(): Note[] {
  const notes: Note[] = [];
  PROGRESSION.forEach((c, i) => {
    for (let s = 0; s < 4; s++) {
      notes.push({ beat: i * 8 + s * 2, length: 1.6, midi: s % 2 === 0 ? c.root - 12 : c.root - 12 + 7 });
    }
  });
  return notes;
}

export const MELODY: readonly Note[] = buildMelody();
export const BASS: readonly Note[] = buildBass();

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Plays the loop until `stop`. Needs a browser with Web Audio; `start` returns false when there is none. */
export type MusicPlayer = { start: () => boolean; stop: () => void; playing: () => boolean };

type AudioCtor = typeof AudioContext;

export function createMusicPlayer(): MusicPlayer {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let loopStart = 0;
  let scheduledUntil = 0; // loops scheduled so far (index of the next loop to schedule)

  const beat = 60 / BPM;

  const playNote = (c: AudioContext, out: AudioNode, n: Note, at: number, type: OscillatorType, level: number) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.value = midiToHz(n.midi);
    const t0 = at + n.beat * beat;
    const t1 = t0 + n.length * beat;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(level, t0 + 0.01);
    g.gain.linearRampToValueAtTime(0, t1);
    osc.connect(g);
    g.connect(out);
    osc.start(t0);
    osc.stop(t1 + 0.02);
  };

  const schedule = () => {
    if (!ctx || !master) return;
    // Keep one loop length scheduled ahead of the clock.
    while (loopStart + scheduledUntil * LOOP_BEATS * beat < ctx.currentTime + LOOP_BEATS * beat) {
      const at = loopStart + scheduledUntil * LOOP_BEATS * beat;
      for (const n of MELODY) playNote(ctx, master, n, at, 'square', 0.5);
      for (const n of BASS) playNote(ctx, master, n, at, 'triangle', 0.8);
      scheduledUntil++;
    }
  };

  return {
    start() {
      if (ctx) return true;
      const Ctor: AudioCtor | undefined = (window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }).AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return false;
      try {
        ctx = new Ctor();
      } catch {
        ctx = null;
        return false;
      }
      void ctx.resume?.();
      master = ctx.createGain();
      master.gain.value = VOLUME;
      master.connect(ctx.destination);
      loopStart = ctx.currentTime + 0.05;
      scheduledUntil = 0;
      schedule();
      timer = setInterval(schedule, 2000);
      return true;
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
      const c = ctx;
      ctx = null;
      master = null;
      void c?.close?.();
    },
    playing: () => ctx !== null,
  };
}
