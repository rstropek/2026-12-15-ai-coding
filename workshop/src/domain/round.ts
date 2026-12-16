/** A round of Wichteln: who takes part, which rules apply, and who drew whom. */

export type PersonId = string;

export interface Person {
  readonly id: PersonId;
  readonly name: string;
  /** Seeds clothes, hat, face, hair and skin. Unique within a round. */
  readonly look: number;
  /** Index into INSTRUMENTS, wraps around. */
  readonly instrument: number;
}

/** "exclude": a and b do not draw each other. "fixed": a gives to b, one way only. */
export interface Rule {
  readonly type: "exclude" | "fixed";
  readonly a: PersonId;
  readonly b: PersonId;
}

/** Giver to receiver. */
export type Lots = Readonly<Record<PersonId, PersonId>>;

export interface Round {
  readonly people: readonly Person[];
  readonly rules: readonly Rule[];
  readonly lots: Lots | null;
  /** Who has already unwrapped and hidden their gift again. */
  readonly opened: readonly PersonId[];
}

export const MIN_PEOPLE = 3;
export const MAX_NAME_LENGTH = 20;

export const EMPTY_ROUND: Round = {
  people: [],
  rules: [],
  lots: null,
  opened: [],
};

export type NameProblem = "empty" | "duplicate";
export type RuleProblem = "samePerson" | "duplicate";

export function cleanName(raw: string): string {
  return raw.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function checkName(round: Round, raw: string): NameProblem | null {
  const name = cleanName(raw);
  if (!name) return "empty";
  const key = name.toLocaleLowerCase("de");
  return round.people.some((p) => p.name.toLocaleLowerCase("de") === key)
    ? "duplicate"
    : null;
}

/** Anything that changes people or rules makes the existing lots invalid. */
function edited(
  round: Round,
  change: Partial<Pick<Round, "people" | "rules">>,
): Round {
  return { ...round, ...change, lots: null, opened: [] };
}

export function addPerson(round: Round, raw: string): Round {
  if (checkName(round, raw)) return round;
  const look = Math.max(-1, ...round.people.map((p) => p.look)) + 1;
  const person = {
    id: `p${look}`,
    name: cleanName(raw),
    look,
    instrument: look,
  };
  return edited(round, { people: [...round.people, person] });
}

export function removePerson(round: Round, id: PersonId): Round {
  return edited(round, {
    people: round.people.filter((p) => p.id !== id),
    rules: round.rules.filter((r) => r.a !== id && r.b !== id),
  });
}

/** Only changes the picture, so the lots stay valid. */
export function changeInstrument(round: Round, id: PersonId): Round {
  return {
    ...round,
    people: round.people.map((p) =>
      p.id === id ? { ...p, instrument: p.instrument + 1 } : p,
    ),
  };
}

/** Identifies a rule by its meaning: an exclusion is the same in both directions. */
export function ruleKey({ type, a, b }: Rule): string {
  return [type, ...(type === "exclude" ? [a, b].sort() : [a, b])].join(":");
}

export function checkRule(round: Round, rule: Rule): RuleProblem | null {
  if (rule.a === rule.b) return "samePerson";
  return round.rules.some((r) => ruleKey(r) === ruleKey(rule))
    ? "duplicate"
    : null;
}

export function addRule(round: Round, rule: Rule): Round {
  if (checkRule(round, rule)) return round;
  return edited(round, { rules: [...round.rules, rule] });
}

export function removeRule(round: Round, key: string): Round {
  return edited(round, {
    rules: round.rules.filter((r) => ruleKey(r) !== key),
  });
}

export function discardLots(round: Round): Round {
  return edited(round, {});
}

export function markOpened(round: Round, id: PersonId): Round {
  return round.opened.includes(id)
    ? round
    : { ...round, opened: [...round.opened, id] };
}

/** The first person in list order who has not had their turn yet. */
export function nextPerson(round: Round): Person | undefined {
  return round.people.find((p) => !round.opened.includes(p.id));
}

export function personById(round: Round, id: PersonId): Person {
  const person = round.people.find((p) => p.id === id);
  if (!person) throw new Error(`Unknown person: ${id}`);
  return person;
}

export function positionOf(round: Round, id: PersonId): number {
  return round.people.findIndex((p) => p.id === id);
}
