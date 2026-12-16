export interface Strike {
  readonly midi: number;
  /** Seconds from now. */
  readonly delay?: number;
  readonly volume?: number;
}

/** Plays glockenspiel tones. */
export interface Chime {
  strike(strike: Strike): void;
}

/** Frequency ratio, volume and duration of each partial of a metal bar. */
const PARTIALS = [
  [1, 1, 1.5],
  [2.76, 0.35, 0.5],
  [5.4, 0.14, 0.2],
] as const;

/**
 * Creates the audio context with the first strike, because browsers only allow
 * sound after the user has touched the page. Stays silent without Web Audio.
 */
export function createChime(): Chime {
  let context: AudioContext | undefined;
  return {
    strike({ midi, delay = 0, volume = 0.22 }) {
      if (typeof AudioContext === "undefined") return;
      context ??= new AudioContext();
      if (context.state !== "running") void context.resume();
      const start = context.currentTime + delay;
      const frequency = 440 * 2 ** ((midi - 69) / 12);
      for (const [ratio, level, seconds] of PARTIALS) {
        const tone = context.createOscillator();
        const envelope = context.createGain();
        tone.frequency.value = frequency * ratio;
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(volume * level, start + 0.004);
        envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
        tone.connect(envelope).connect(context.destination);
        tone.start(start);
        tone.stop(start + seconds);
      }
    },
  };
}
