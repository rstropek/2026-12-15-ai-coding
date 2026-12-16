import { useEffect, useEffectEvent, useState } from "react";
import { CAROL, scaleStep } from "@/domain/scale";
import { useGame } from "@/game/GameProvider";
import { Note } from "./Gift";
import { PlayableGlockenspiel } from "./Glockenspiel";
import { ChapterStrip, cssVars, OrganisationLink, ScreenTitle } from "./parts";
import { type TimelineStep, useBeats, useTimeline } from "./timeline";

const EIGHTH = 250;

/** Chapter three: the family's bars play a carol together. */
export function DoneScreen({ celebrate }: { celebrate: boolean }) {
  const { state, strike } = useGame();
  const people = state.round.people.length;
  const [beats, beat] = useBeats();
  const [playing, setPlaying] = useState(false);
  const { play, stop } = useTimeline();

  const playCarol = () => {
    let eighths = 0;
    const steps: TimelineStep[] = [];
    for (const [position, length] of CAROL) {
      steps.push({
        at: eighths * EIGHTH,
        run: () => {
          // Small families have no bar for every tone, but it still sounds.
          beat(position);
          strike({ midi: scaleStep(position).midi });
        },
      });
      eighths += length;
    }
    setPlaying(true);
    play([...steps, { at: eighths * EIGHTH, run: () => setPlaying(false) }]);
  };

  const begin = useEffectEvent(() => {
    if (celebrate) playCarol();
  });
  useEffect(() => {
    begin();
    return stop;
  }, [stop]);

  return (
    <section className="screen">
      <ChapterStrip now="Feiern" />
      <div
        className={playing ? "party playing" : "party"}
        style={cssVars({
          "--people": `${people}`,
          "--overlap": people > 7 ? "1.75" : "1.25",
        })}
      >
        <div className="round-head">
          <OrganisationLink />
        </div>
        <ScreenTitle>Alle Lose sind verteilt!</ScreenTitle>
        <p className="lead">Und jetzt: niemandem etwas verraten.</p>
        <Confetti />
        <PlayableGlockenspiel
          beats={beats}
          onStrike={(position) => {
            beat(position);
            strike({ midi: scaleStep(position).midi });
          }}
        />
        <p className="hint">
          Tippt auf die Platten und spielt selbst, oder hört „Ihr Kinderlein,
          kommet“.
        </p>
      </div>
      <footer className="foot">
        <button type="button" className="button-primary" onClick={playCarol}>
          Lied spielen
        </button>
      </footer>
    </section>
  );
}

/** Spread by fixed steps instead of chance, so that it looks even every time. */
const CONFETTI = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  size: 12 + (i % 4) * 4,
  style: {
    left: `${(i * 29) % 100}%`,
    animationDuration: `${4 + ((i * 7) % 10) / 3}s`,
    animationDelay: `-${(i * 1.3) % 7}s`,
    fill: scaleStep(i % 7).color,
  },
}));

function Confetti() {
  return (
    <div className="sky" aria-hidden="true">
      {CONFETTI.map(({ id, size, style }) => (
        <svg
          key={id}
          className="confetti"
          viewBox="0 0 20 26"
          width={size}
          style={style}
          aria-hidden="true"
        >
          {id % 3 ? (
            <rect
              x="3"
              y="5"
              width={10 + (id % 2) * 4}
              height={8 + (id % 4) * 2}
              rx="2"
            />
          ) : (
            <g transform="translate(9 14)">
              <Note />
            </g>
          )}
        </svg>
      ))}
    </div>
  );
}
