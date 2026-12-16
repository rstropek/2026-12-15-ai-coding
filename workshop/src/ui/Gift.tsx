import type { CSSProperties } from "react";
import type { Person } from "@/domain/round";
import { scaleStep } from "@/domain/scale";
import { INK } from "./instruments";
import { Wichtel } from "./Wichtel";

const PAPER_NOTES = [
  [58, 188],
  [84, 226],
  [62, 248],
  [160, 190],
  [186, 222],
  [156, 246],
] as const;

const FLYING_NOTES = [
  { x: 14, y: 64, angle: -20 },
  { x: 226, y: 52, angle: 16 },
  { x: 4, y: 138, angle: 12 },
  { x: 236, y: 130, angle: -14 },
  { x: 48, y: 12, angle: 10 },
  { x: 194, y: 6, angle: -10 },
] as const;

export function Note() {
  return (
    <g transform="translate(-7 -12)">
      <ellipse cx="5" cy="20" rx="6" ry="4.5" transform="rotate(-20 5 20)" />
      <path d="M9 20V0c2 5 9 6 8 13-1-4-4-5-5.5-5v12z" />
    </g>
  );
}

interface GiftProps {
  /** Position of the person who unwraps. Paper and ribbon depend only on this. */
  readonly opener: number;
  /** Whoever jumps out. Without a receiver the gift stays closed. */
  readonly receiver?: Person;
}

export function Gift({ opener, receiver }: GiftProps) {
  const paper = scaleStep(opener + 4).color;
  const ribbon = scaleStep(opener + 2).color;
  return (
    <svg viewBox="0 0 240 270" aria-hidden="true">
      {receiver &&
        FLYING_NOTES.map(({ x, y, angle }, i) => (
          <g
            key={`${x}-${y}`}
            className="note"
            fill={i % 2 ? INK : "#fff"}
            style={
              {
                "--x": `${x}px`,
                "--y": `${y}px`,
                "--angle": `${angle}deg`,
              } as CSSProperties
            }
          >
            <Note />
          </g>
        ))}
      <g className="parcel">
        {receiver && (
          <g className="jumper">
            <Wichtel
              person={receiver}
              frame={{ x: 74, y: 166, width: 92, height: 98 }}
            />
          </g>
        )}
        <rect x="36" y="156" width="168" height="110" rx="10" fill={paper} />
        <g fill="#fff" opacity=".8">
          {PAPER_NOTES.map(([x, y]) => (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <Note />
            </g>
          ))}
        </g>
        <path d="M36 166h168v8H36z" fill={INK} opacity=".18" />
        <rect x="105" y="156" width="30" height="110" fill={ribbon} />
        <g className="lid">
          <rect x="24" y="124" width="192" height="42" rx="10" fill={paper} />
          <rect
            x="24"
            y="124"
            width="192"
            height="6"
            rx="3"
            fill="#fff"
            opacity=".4"
          />
          <rect x="105" y="124" width="30" height="42" fill={ribbon} />
        </g>
        <g className="bow">
          <path
            d="M120 124C96 78 46 70 44 98c-2 24 46 30 76 26zM120 124c24-46 74-54 76-26 2 24-46 30-76 26z"
            fill={ribbon}
          />
          <path
            d="M114 118c-16-22-44-30-46-18-1 12 26 18 46 18zM126 118c16-22 44-30 46-18 1 12-26 18-46 18z"
            fill={INK}
            opacity=".22"
          />
          <rect x="104" y="104" width="32" height="28" rx="10" fill={ribbon} />
        </g>
      </g>
    </svg>
  );
}
