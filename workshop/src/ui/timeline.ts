import { useCallback, useEffect, useRef, useState } from "react";

export interface TimelineStep {
  /** Milliseconds after the start. */
  readonly at: number;
  readonly run: () => void;
}

/** Runs steps one after the other. Starting again or leaving stops the rest. */
export function useTimeline() {
  const timers = useRef<number[]>([]);

  const stop = useCallback(() => {
    for (const timer of timers.current) window.clearTimeout(timer);
    timers.current = [];
  }, []);

  const play = useCallback(
    (steps: readonly TimelineStep[]) => {
      stop();
      timers.current = steps.map(({ at, run }) => window.setTimeout(run, at));
    },
    [stop],
  );

  useEffect(() => stop, [stop]);
  return { play, stop };
}

/** How often each bar has been struck, by list position. */
export type Beats = Readonly<Record<number, number>>;

export function useBeats() {
  const [beats, setBeats] = useState<Beats>({});
  const beat = useCallback((position: number) => {
    setBeats((now) => ({ ...now, [position]: (now[position] ?? 0) + 1 }));
  }, []);
  return [beats, beat] as const;
}

/** Alternates between two identical animations, because only a change restarts one. */
export function beatClass(count: number | undefined): string {
  if (!count) return "";
  return count % 2 ? "beat-odd" : "beat-even";
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
