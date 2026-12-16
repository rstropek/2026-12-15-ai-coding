import type { Person } from "@/domain/round";
import { scaleStep } from "@/domain/scale";
import { useGame } from "@/game/GameProvider";
import { Icon } from "./Icon";
import { cssVars, Rails, Screw } from "./parts";
import { type Beats, beatClass } from "./timeline";
import { Wichtel } from "./Wichtel";

/** Above this number the names no longer fit on two lines. */
const MANY = 8;
/** Small groups still look like the beginning of a scale. */
const MIN_PLACES = 6;

function barStyle(position: number, people: number, taper: number) {
  const step = taper / (Math.max(people, MIN_PLACES) - 1);
  return cssVars({
    "--tone": scaleStep(position).color,
    "--length": `${100 - position * step}%`,
  });
}

function rowClass(people: number, size?: "large"): string {
  return ["bars", size, people > MANY && "many"].filter(Boolean).join(" ");
}

const PROGRESS = {
  now: "ist jetzt dran",
  done: "war schon dran",
  waiting: "kommt noch",
} as const;

/** Shows who had their turn, whose turn it is and who is still to come. */
export function RoundGlockenspiel() {
  const { round, screen } = useGame().state;
  const turn = screen.name === "pass" ? screen.turn : null;
  const progress = (person: Person): keyof typeof PROGRESS => {
    if (person.id === turn) return "now";
    return round.opened.includes(person.id) ? "done" : "waiting";
  };
  return (
    <div className={rowClass(round.people.length)}>
      <Rails direction="across" />
      <ol>
        {round.people.map((person, i) => {
          const status = progress(person);
          return (
            <li
              key={person.id}
              className={status}
              style={barStyle(i, round.people.length, 20)}
            >
              <div className="bar plate">
                <span className="bar-name">{person.name}</span>
                <span className="sr-only">{PROGRESS[status]}</span>
                {status === "done" && <Icon name="check" />}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function LargeBarFace({ name, position }: { name: string; position: number }) {
  return (
    <>
      <Screw angle={20 + position * 50} />
      <span className="bar-name">{name}</span>
      <Screw angle={-30 + position * 40} />
    </>
  );
}

interface MixingProps {
  readonly beats: Beats;
  /** Position of the bar under the mallet, or null before the first strike. */
  readonly mallet: number | null;
}

/** The large instrument while the lots are drawn. */
export function MixingGlockenspiel({ beats, mallet }: MixingProps) {
  const { people } = useGame().state.round;
  const strikes = Object.values(beats).reduce((sum, n) => sum + n, 0);
  return (
    <div className={rowClass(people.length, "large")}>
      <Rails direction="across" />
      <ol>
        {people.map((person, i) => (
          <li
            key={person.id}
            className={beatClass(beats[i])}
            style={barStyle(i, people.length, 34)}
          >
            <div className="bar plate">
              <LargeBarFace name={person.name} position={i} />
            </div>
          </li>
        ))}
      </ol>
      <svg
        className={`mallet ${beatClass(strikes)}`}
        viewBox="0 0 64 120"
        aria-hidden="true"
        style={cssVars({
          "--offset": `${(mallet ?? 0) - (people.length - 1) / 2}`,
          "--people": `${people.length}`,
        })}
      >
        <path
          d="M32 100V6"
          stroke="#e9b878"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <circle cx="32" cy="104" r="15" fill="#fff" />
        <circle cx="27" cy="99" r="4" fill="var(--color-mist)" />
      </svg>
    </div>
  );
}

interface PlayableProps {
  readonly beats: Beats;
  readonly onStrike: (position: number) => void;
}

/** The large instrument at the end, with everyone standing on their own bar. */
export function PlayableGlockenspiel({ beats, onStrike }: PlayableProps) {
  const { people } = useGame().state.round;
  const twoRows = people.length > 7;
  return (
    <div className={rowClass(people.length, "large")}>
      <Rails direction="across" />
      <ol>
        {people.map((person, i) => (
          <li
            key={person.id}
            className={beatClass(beats[i])}
            style={barStyle(i, people.length, 34)}
          >
            <Wichtel
              person={person}
              className={twoRows && i % 2 ? "player back" : "player"}
            />
            <button
              type="button"
              className="bar plate"
              aria-label={`${person.name}, Ton ${scaleStep(i).tone}`}
              onClick={() => onStrike(i)}
            >
              <LargeBarFace name={person.name} position={i} />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
