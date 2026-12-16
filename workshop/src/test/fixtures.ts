import type { Random } from "@/domain/random";
import {
  addPerson,
  addRule,
  EMPTY_ROUND,
  type Lots,
  type PersonId,
  type Round,
  type Rule,
} from "@/domain/round";

export const FAMILY = ["Oma", "Mama", "Papa", "Anna", "Ben"];

type NamedRule = readonly [giver: string, type: Rule["type"], other: string];

/** Builds a round from names, so that tests read like a family. */
export function roundOf(
  names: readonly string[],
  rules: readonly NamedRule[] = [],
): Round {
  const round = names.reduce(addPerson, EMPTY_ROUND);
  return rules.reduce(
    (r, [a, type, b]) =>
      addRule(r, { type, a: idOf(round, a), b: idOf(round, b) }),
    round,
  );
}

export function idOf(round: Round, name: string): PersonId {
  const person = round.people.find((p) => p.name === name);
  if (!person) throw new Error(`${name} is not in this round`);
  return person.id;
}

/** Everyone gives to the next person in the list, the last one to the first. */
export function circle(round: Round): Round {
  const ids = round.people.map((p) => p.id);
  const lots = Object.fromEntries(
    ids.map((id, i) => [id, ids[(i + 1) % ids.length] ?? id]),
  );
  return { ...round, lots };
}

/** Repeatable chance (mulberry32), so that a failing test fails again. */
export function seededRandom(seed: number): Random {
  let state = seed;
  return (limit) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * limit);
  };
}

/**
 * Every valid distribution, found by trying all permutations. Deliberately
 * written straight from the specification and without any production code.
 */
export function allLotsByBruteForce({ people, rules }: Round): Lots[] {
  const ids = people.map((p) => p.id);
  return permutations(ids)
    .map(
      (receivers): Lots =>
        Object.fromEntries(ids.map((id, i) => [id, receivers[i] ?? id])),
    )
    .filter(
      (lots) =>
        ids.every((id) => lots[id] !== id) &&
        rules.every(({ type, a, b }) =>
          type === "fixed" ? lots[a] === b : lots[a] !== b && lots[b] !== a,
        ),
    );
}

function permutations<T>(items: readonly T[]): T[][] {
  if (items.length === 0) return [[]];
  return items.flatMap((item, i) =>
    permutations(items.toSpliced(i, 1)).map((rest) => [item, ...rest]),
  );
}

/** Small rounds with random rules, many of them impossible. */
export function randomRound(random: Random): Round {
  const names = ["A", "B", "C", "D", "E", "F"].slice(0, 3 + random(4));
  const anyName = () => names[random(names.length)] ?? "A";
  const rules = Array.from(
    { length: random(6) },
    (): NamedRule => [anyName(), random(4) ? "exclude" : "fixed", anyName()],
  );
  return roundOf(names, rules);
}
