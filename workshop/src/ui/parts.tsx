import type { CSSProperties, ReactNode } from "react";
import { type PersonId, personById, positionOf } from "@/domain/round";
import { scaleStep } from "@/domain/scale";
import { useGame } from "@/game/GameProvider";
import { Icon } from "./Icon";

/** Custom properties that React's style type does not know. */
export function cssVars(vars: Record<`--${string}`, string>): CSSProperties {
  return vars as CSSProperties;
}

/** Sets the colour of a bar, plate or chip. */
export function toneStyle(position: number): CSSProperties {
  return cssVars({ "--tone": scaleStep(position).color });
}

export function Screw({ angle }: { angle: number }) {
  return (
    <span
      className="screw"
      aria-hidden="true"
      style={cssVars({ "--angle": `${angle}deg` })}
    />
  );
}

/** The two rails behind the bars, narrowing towards the high notes. */
export function Rails({ direction }: { direction: "down" | "across" }) {
  const down = direction === "down";
  return (
    <svg
      className="rails"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d={down ? "M7 0L15 100M93 0L85 100" : "M0 14L100 26M0 86L100 74"}
        stroke="var(--color-rail)"
        strokeWidth={down ? 12 : 10}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function NameChip({ person }: { person: PersonId }) {
  const { round } = useGame().state;
  return (
    <span className="chip" style={toneStyle(positionOf(round, person))}>
      {personById(round, person).name}
    </span>
  );
}

const CHAPTERS = ["Vorbereiten", "Herumreichen", "Feiern"] as const;

export function ChapterStrip({ now }: { now: (typeof CHAPTERS)[number] }) {
  const current = CHAPTERS.indexOf(now);
  return (
    <header className="top">
      <ol className="chapters" aria-label="Ablauf">
        {CHAPTERS.map((title, i) => (
          <li
            key={title}
            className={i < current ? "past" : undefined}
            aria-current={i === current ? "step" : undefined}
          >
            <span className="stop">{i < current && <Icon name="check" />}</span>
            {i < current && <span className="sr-only">Erledigt: </span>}
            {title}
          </li>
        ))}
      </ol>
      <SoundSwitch />
    </header>
  );
}

function SoundSwitch() {
  const { state, dispatch } = useGame();
  return (
    <button
      type="button"
      className="icon-button"
      aria-label="Ton"
      aria-pressed={state.sound}
      onClick={() => dispatch({ type: "toggleSound" })}
    >
      <Icon name={state.sound ? "soundOn" : "soundOff"} />
    </button>
  );
}

/** The heading of a screen. It receives the focus when the screen changes. */
export function ScreenTitle({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <h1 tabIndex={-1} className={className}>
      {children}
    </h1>
  );
}

export function OrganisationLink() {
  const { dispatch } = useGame();
  return (
    <button
      type="button"
      className="link"
      onClick={() => dispatch({ type: "openOrganisation" })}
    >
      Organisation
    </button>
  );
}
