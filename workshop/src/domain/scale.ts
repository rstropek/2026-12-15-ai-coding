/** One colour and one tone per step of the C major scale, by list position. */
const STEPS = [
  { tone: "C", midi: 72, color: "var(--color-tone-c)" },
  { tone: "D", midi: 74, color: "var(--color-tone-d)" },
  { tone: "E", midi: 76, color: "var(--color-tone-e)" },
  { tone: "F", midi: 77, color: "var(--color-tone-f)" },
  { tone: "G", midi: 79, color: "var(--color-tone-g)" },
  { tone: "A", midi: 81, color: "var(--color-tone-a)" },
  { tone: "H", midi: 83, color: "var(--color-tone-h)" },
] as const;

export interface ScaleStep {
  readonly tone: string;
  readonly midi: number;
  readonly color: string;
}

/** After H the scale starts again with the same colours, one octave higher. */
export function scaleStep(position: number): ScaleStep {
  const step = STEPS[position % STEPS.length] ?? STEPS[0];
  const octave = Math.floor(position / STEPS.length);
  return { ...step, midi: step.midi + 12 * octave };
}

/** C E G C: the same for every reveal, so the sound gives nothing away. */
export const REVEAL_CHORD = [72, 76, 79, 84] as const;

/**
 * "Ihr Kinderlein, kommet" (J. A. P. Schulz, 1794), first two lines.
 * [scale position, length in eighths]
 */
export const CAROL: readonly (readonly [position: number, eighths: number])[] =
  [
    [4, 1],
    [4, 2],
    [2, 1],
    [4, 1],
    [4, 2],
    [2, 1],
    [4, 1],
    [3, 2],
    [1, 1],
    [3, 1],
    [2, 3],
    [4, 1],
    [4, 2],
    [2, 1],
    [4, 1],
    [4, 2],
    [2, 1],
    [4, 1],
    [3, 2],
    [1, 1],
    [3, 1],
    [2, 4],
  ];
