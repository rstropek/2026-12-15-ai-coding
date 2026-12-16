/**
 * What the eight Wichtel play. Every drawing brings its own sleeves and hands,
 * so that the posture fits. Coordinates belong to the viewBox in Wichtel.tsx.
 */
export const INK = "var(--color-ink)";
const WOOD = "#a4501f";
const DARK = "#4a2412";
const BRASS = "#f5b51b";

interface PlayProps {
  readonly sleeve: string;
  readonly skin: string;
}

function Arm({ color, d }: { color: string; d: string }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth="13"
      strokeLinecap="round"
    />
  );
}

function Hand({ color, x, y }: { color: string; x: number; y: number }) {
  return <circle cx={x} cy={y} r="7.5" fill={color} />;
}

function Strings({ from, to }: { from: number; to: number }) {
  return (
    <g stroke="#fff" strokeWidth=".9" opacity=".85">
      {[-1.6, 0, 1.6].map((x) => (
        <path key={x} d={`M${x} ${from}V${to}`} />
      ))}
    </g>
  );
}

export function Violin({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M88 116Q106 124 92 108" />
      <g transform="translate(54 128) rotate(58)">
        <path
          d="M0-17c8 0 11 5 10 10-1 4-3 5-3 7s6 4 6 10c0 7-6 10-13 10s-13-3-13-10c0-6 6-8 6-10s-2-3-3-7c-1-5 2-10 10-10z"
          fill={WOOD}
        />
        <path
          d="M-5-3v7M5-3v7"
          stroke={DARK}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path d="M-2.6 2h5.2v-46h-5.2z" fill={DARK} />
        <circle cy="-46" r="4.5" fill={DARK} />
        <Strings from={14} to={-42} />
      </g>
      <Arm color={sleeve} d="M32 116Q12 128 26 138" />
      <path
        d="M20 143L74 102"
        stroke={DARK}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M23 146L76 105" stroke="#fff" strokeWidth="1.6" />
      <Hand color={skin} x={26} y={138} />
      <Hand color={skin} x={91} y={107} />
    </>
  );
}

export function Guitar({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M88 116Q112 122 100 106" />
      <g transform="translate(50 130) rotate(64)">
        <path
          d="M0-22c10 0 14 6 13 13-1 5-3 6-3 9s9 6 9 14c0 9-8 13-19 13s-19-4-19-13c0-8 9-11 9-14s-2-4-3-9c-1-7 3-13 13-13z"
          fill="#e08a3a"
        />
        <circle r="6" cy="1" fill={DARK} />
        <path
          d="M-8 16h16"
          stroke={DARK}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path d="M-3-4h6v-58h-6z" fill={DARK} />
        <rect x="-5" y="-72" width="10" height="13" rx="3" fill={DARK} />
        <Strings from={16} to={-60} />
      </g>
      <Arm color={sleeve} d="M32 114Q16 122 46 130" />
      <Hand color={skin} x={48} y={130} />
      <Hand color={skin} x={100} y={105} />
    </>
  );
}

export function Flute({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M34 116Q34 130 74 113" />
      <Arm color={sleeve} d="M88 118Q112 128 100 115" />
      <g transform="rotate(8 58 103)">
        <rect x="50" y="99" width="72" height="8" rx="4" fill="#f4f7ff" />
        <path d="M62 99v8M108 99v8" stroke="#9aa7de" strokeWidth="2.5" />
        <g fill={INK}>
          <circle cx="73" cy="103" r="1.8" />
          <circle cx="81" cy="103" r="1.8" />
          <circle cx="89" cy="103" r="1.8" />
          <circle cx="97" cy="103" r="1.8" />
        </g>
      </g>
      <Hand color={skin} x={76} y={112} />
      <Hand color={skin} x={100} y={115} />
    </>
  );
}

export function Drum({ sleeve, skin }: PlayProps) {
  return (
    <>
      <path d="M30 124v20c0 8 14 12 30 12s30-4 30-12v-20z" fill="#e23b2c" />
      <path
        d="M30 128l10 24 10-20 10 23 10-23 10 20 10-24"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <ellipse cx="60" cy="124" rx="30" ry="9" fill="#fff" />
      <ellipse
        cx="60"
        cy="124"
        rx="30"
        ry="9"
        fill="none"
        stroke={BRASS}
        strokeWidth="3"
      />
      <Arm color={sleeve} d="M32 112Q8 112 16 104" />
      <Arm color={sleeve} d="M88 112Q112 112 104 104" />
      <path
        d="M14 100L48 122M106 100L72 122"
        stroke={DARK}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="48" cy="122" r="3.6" fill={DARK} />
      <circle cx="72" cy="122" r="3.6" fill={DARK} />
      <Hand color={skin} x={16} y={102} />
      <Hand color={skin} x={104} y={102} />
    </>
  );
}

export function Trumpet({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M34 116Q38 132 74 112" />
      <Arm color={sleeve} d="M88 118Q102 128 88 116" />
      <g transform="rotate(6 60 103)">
        <path
          d="M58 103h44"
          stroke={BRASS}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M72 103v9q0 5 5 5h14q5 0 5-5v-9"
          fill="none"
          stroke={BRASS}
          strokeWidth="4"
        />
        <path d="M98 100c10 0 16-4 21-11v28c-5-7-11-11-21-11z" fill={BRASS} />
        <ellipse cx="119" cy="103" rx="4" ry="14" fill="#b97a06" />
        <path
          d="M78 102v-8M84 102v-8M90 102v-8"
          stroke="#b97a06"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>
      <Hand color={skin} x={74} y={112} />
      <Hand color={skin} x={90} y={115} />
    </>
  );
}

export function Accordion({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M30 114Q6 118 14 132" />
      <Arm color={sleeve} d="M90 114Q114 118 106 132" />
      <path d="M32 116h56v34H32z" fill="#fff" />
      <g fill="#e23b2c">
        <path d="M36 116h6v34h-6zM48 116h6v34h-6zM60 116h6v34h-6zM72 116h6v34h-6z" />
      </g>
      <rect x="16" y="112" width="18" height="42" rx="4" fill={INK} />
      <rect x="86" y="112" width="18" height="42" rx="4" fill={INK} />
      <path
        d="M98 116v34"
        stroke="#fff"
        strokeWidth="6"
        strokeDasharray="4.6 1.4"
      />
      <g fill={BRASS}>
        <circle cx="25" cy="121" r="2.2" />
        <circle cx="25" cy="129" r="2.2" />
        <circle cx="25" cy="137" r="2.2" />
        <circle cx="25" cy="145" r="2.2" />
      </g>
      <Hand color={skin} x={13} y={133} />
      <Hand color={skin} x={108} y={133} />
    </>
  );
}

export function Songbook({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M32 116Q12 132 30 138" />
      <Arm color={sleeve} d="M88 116Q108 132 90 138" />
      <path
        d="M60 126c-8-6-20-7-30-5v26c10-2 22-1 30 5 8-6 20-7 30-5v-26c-10-2-22-1-30 5z"
        fill="#fff"
      />
      <path d="M60 126v26" stroke="#9aa7de" strokeWidth="2" />
      <g stroke={INK} strokeWidth="1.6" strokeLinecap="round" fill="none">
        <path d="M36 128c6-.6 12 0 18 3M36 134c6-.6 12 0 18 3M36 140c6-.6 12 0 18 3M84 128c-6-.6-12 0-18 3M84 134c-6-.6-12 0-18 3M84 140c-6-.6-12 0-18 3" />
      </g>
      <Hand color={skin} x={28} y={138} />
      <Hand color={skin} x={92} y={138} />
    </>
  );
}

export function Maracas({ sleeve, skin }: PlayProps) {
  return (
    <>
      <Arm color={sleeve} d="M32 118Q6 114 4 90" />
      <Arm color={sleeve} d="M88 118Q114 114 116 90" />
      <g>
        <path
          d="M4 88L0 74M116 88l4-14"
          stroke={DARK}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse
          cx="-2"
          cy="64"
          rx="9"
          ry="12"
          fill="#e23b2c"
          transform="rotate(-14 -2 64)"
        />
        <ellipse
          cx="122"
          cy="64"
          rx="9"
          ry="12"
          fill={BRASS}
          transform="rotate(14 122 64)"
        />
        <path d="M-10 66l16-4M114 62l16 4" stroke="#fff" strokeWidth="3" />
      </g>
      <Hand color={skin} x={4} y={87} />
      <Hand color={skin} x={116} y={87} />
    </>
  );
}
