import type { ReactNode } from "react";
import type { Person } from "@/domain/round";
import {
  Accordion,
  Drum,
  Flute,
  Guitar,
  INK,
  Maracas,
  Songbook,
  Trumpet,
  Violin,
} from "./instruments";

const CLOTHES = [
  { coat: "#1fa37c", hat: "#ffd338" },
  { coat: "#2d47cf", hat: "#ff8f7f" },
  { coat: "#d63a6a", hat: "#55c8ff" },
  { coat: "#7546cf", hat: "#ffb347" },
  { coat: "#c8321f", hat: "#ffe9a8" },
  { coat: "#00a3b8", hat: "#ff9a2e" },
  { coat: "#127a5b", hat: "#ff9ec9" },
] as const;

const SKIN = [
  { skin: "#ffdcc0", nose: "#f59f8b" },
  { skin: "#f0b88d", nose: "#dc8a63" },
  { skin: "#c5855a", nose: "#a8633c" },
  { skin: "#8f5a3a", nose: "#70412a" },
] as const;

const HAIR = ["#ffffff", "#6b3a1e", "#ffb13d", "#3a2433", "#e3e0ee"] as const;

const INSTRUMENTS = [
  { label: "Geige", Play: Violin, mouth: "smiling" },
  { label: "Gitarre", Play: Guitar, mouth: "smiling" },
  { label: "Flöte", Play: Flute, mouth: "covered" },
  { label: "Gesang", Play: Songbook, mouth: "singing" },
  { label: "Trommel", Play: Drum, mouth: "smiling" },
  { label: "Trompete", Play: Trumpet, mouth: "covered" },
  { label: "Ziehharmonika", Play: Accordion, mouth: "smiling" },
  { label: "Tanz", Play: Maracas, mouth: "smiling" },
] as const;

type Mouth = (typeof INSTRUMENTS)[number]["mouth"];

/** Starts again from the first entry after the last one. */
function pick<const List extends readonly [unknown, ...unknown[]]>(
  list: List,
  index: number,
): List[number] {
  return list[index % list.length];
}

export function instrumentLabel(person: Person): string {
  return pick(INSTRUMENTS, person.instrument).label;
}

const CONTOUR = "wichtel-contour";

/** Draws the dark line around every figure. Has to be on the page once. */
export function ContourFilter() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <filter id={CONTOUR} x="-10%" y="-10%" width="120%" height="120%">
        <feMorphology
          in="SourceAlpha"
          operator="dilate"
          radius="2"
          result="edge"
        />
        <feFlood floodColor="#0d1445" />
        <feComposite in2="edge" operator="in" />
        <feMerge>
          <feMergeNode />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </svg>
  );
}

interface WichtelProps {
  readonly person: Person;
  readonly className?: string;
  /** Position inside another drawing, such as the gift. */
  readonly frame?: { x: number; y: number; width: number; height: number };
}

export function Wichtel({ person, className, frame }: WichtelProps) {
  const { look } = person;
  // Different step sizes, so that neighbours differ in more than their clothes.
  const face = look + Math.floor(look / 8);
  const { coat, hat } = pick(CLOTHES, look);
  const { skin, nose } = pick(SKIN, look * 3);
  const hair = pick(HAIR, look * 2 + Math.floor(look / 4));
  const { Play, mouth } = pick(INSTRUMENTS, person.instrument);

  return (
    <svg
      viewBox="-13 2 146 156"
      aria-hidden="true"
      className={className}
      {...frame}
    >
      <g filter={`url(#${CONTOUR})`}>
        <ellipse cx="45" cy="151" rx="15" ry="6.5" fill={hat} />
        <ellipse cx="75" cy="151" rx="15" ry="6.5" fill={hat} />
        <path
          d="M22 148c0-38 14-56 38-56s38 18 38 56c-22 5-54 5-76 0z"
          fill={coat}
        />
        <ellipse cx="60" cy="90" rx="28" ry="22" fill={skin} />
        <Face kind={face % 4} hair={hair} mouth={mouth} />
        <circle cx="48" cy="87" r="3.4" fill={INK} />
        <circle cx="72" cy="87" r="3.4" fill={INK} />
        <circle cx="60" cy="94" r="7" fill={nose} />
        <Hat kind={(look + (face % 4)) % 3} color={hat} />
        <rect x="18" y="67" width="84" height="15" rx="7.5" fill="#fff" />
        <Play sleeve={`color-mix(in srgb, ${coat} 84%, #000)`} skin={skin} />
      </g>
    </svg>
  );
}

function Hat({ kind, color }: { kind: number; color: string }) {
  const [d, x, y] = pick(
    [
      ["M22 76C38 52 48 22 62 8c12 16 22 44 36 68z", 62, 10],
      [
        "M22 76C30 38 50 10 80 14c18 3 25 16 22 29-6-8-17-8-19 0 1 13 8 23 15 33z",
        102,
        45,
      ],
      [
        "M98 76C92 40 74 14 42 16 24 18 17 30 19 42c6-7 16-7 19 1-1 12-9 22-16 33z",
        19,
        44,
      ],
    ],
    kind,
  );
  return (
    <>
      <path d={d} fill={color} />
      <circle cx={x} cy={y} r="9" fill="#fff" />
    </>
  );
}

function Face({
  kind,
  hair,
  mouth,
}: {
  kind: number;
  hair: string;
  mouth: Mouth;
}): ReactNode {
  // Beards hide a smile, but not a singing mouth.
  const singing = mouth === "singing" && <MouthShape mouth={mouth} />;
  switch (kind) {
    case 0:
      return (
        <>
          <path
            d="M33 88c2 26 14 38 27 42 13-4 25-16 27-42-8 8-18 10-27 10s-19-2-27-10z"
            fill={hair}
          />
          {singing}
        </>
      );
    case 1:
      return (
        <>
          <g fill={hair}>
            <circle cx="29" cy="90" r="9" />
            <circle cx="26" cy="103" r="8" />
            <circle cx="25" cy="114" r="7" />
            <circle cx="91" cy="90" r="9" />
            <circle cx="94" cy="103" r="8" />
            <circle cx="95" cy="114" r="7" />
          </g>
          <MouthShape mouth={mouth} />
        </>
      );
    case 2:
      return (
        <>
          <path
            d="M60 97c-8-6-24-2-30 9 12 5 25 3 30-4 5 7 18 9 30 4-6-11-22-15-30-9z"
            fill={hair}
          />
          {singing && <g transform="translate(0 3)">{singing}</g>}
        </>
      );
    default:
      return (
        <>
          <path
            d="M36 88c-5-1-7 12-1 17M84 88c5-1 7 12 1 17"
            fill="none"
            stroke={hair}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <MouthShape mouth={mouth} />
        </>
      );
  }
}

function MouthShape({ mouth }: { mouth: Mouth }) {
  if (mouth === "covered") return null;
  if (mouth === "smiling")
    return (
      <path
        d="M51 103q9 8 18 0"
        fill="none"
        stroke={INK}
        strokeWidth="3"
        strokeLinecap="round"
      />
    );
  return (
    <>
      <ellipse cx="60" cy="106" rx="6" ry="6.5" fill={INK} />
      <path d="M55.5 109.5q4.5-3 9 0-4.5 5-9 0z" fill="#ff7a6a" />
    </>
  );
}
