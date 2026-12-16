import { useEffect, useEffectEvent, useState } from "react";
import { scaleStep } from "@/domain/scale";
import { useGame } from "@/game/GameProvider";
import { MixingGlockenspiel } from "./Glockenspiel";
import { ChapterStrip, ScreenTitle } from "./parts";
import { prefersReducedMotion, useBeats, useTimeline } from "./timeline";

const STILL_TIME = 1400;

/** The mallet runs over all bars and back again. */
export function malletPath(people: number): number[] {
  const up = Array.from({ length: people }, (_, i) => i);
  return [...up, ...up.slice(0, -1).reverse()];
}

/** A short moment of suspense. The lots are already drawn and saved. */
export function MixScreen() {
  const { state, dispatch, strike } = useGame();
  const [beats, beat] = useBeats();
  const [mallet, setMallet] = useState<number | null>(null);
  const { play, stop } = useTimeline();

  const start = useEffectEvent(() => {
    const finish = () => dispatch({ type: "mixed" });
    if (prefersReducedMotion()) {
      play([{ at: STILL_TIME, run: finish }]);
      return;
    }
    const path = malletPath(state.round.people.length);
    const pace = Math.min(220, 2400 / path.length);
    play([
      ...path.map((position, i) => ({
        at: 250 + i * pace,
        run: () => {
          setMallet(position);
          beat(position);
          strike({ midi: scaleStep(position).midi, volume: 0.16 });
        },
      })),
      { at: 900 + path.length * pace, run: finish },
    ]);
  });
  useEffect(() => {
    start();
    return stop;
  }, [stop]);

  return (
    <section className="screen">
      <ChapterStrip now="Vorbereiten" />
      <div className="mixing">
        <MixingGlockenspiel beats={beats} mallet={mallet} />
        <ScreenTitle>Die Lose werden gemischt</ScreenTitle>
      </div>
    </section>
  );
}
