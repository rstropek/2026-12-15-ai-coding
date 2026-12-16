import { describe, expect, it } from "vitest";
import {
  allLotsByBruteForce,
  FAMILY,
  randomRound,
  roundOf,
  seededRandom,
} from "@/test/fixtures";
import { drawLots, listLots } from "./lots";
import { candidatesFor } from "./matching";
import type { Lots, Round } from "./round";

/** Compares distributions regardless of the order of their keys. */
const keyOf = (lots: Lots) => JSON.stringify(Object.entries(lots).sort());

function countDraws(round: Round, draws: number, attempts?: number) {
  const random = seededRandom(2026);
  const counts = new Map(allLotsByBruteForce(round).map((l) => [keyOf(l), 0]));
  for (let i = 0; i < draws; i++) {
    const key = keyOf(drawLots(round.people, round.rules, random, attempts));
    expect(counts.has(key)).toBe(true);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.values()];
}

/** Far beyond what chance explains: p is below 0.0001 for a fair draw. */
function expectEvenlySpread(counts: readonly number[]) {
  const total = counts.reduce((sum, n) => sum + n, 0);
  const expected = total / counts.length;
  const chiSquare = counts.reduce(
    (sum, n) => sum + (n - expected) ** 2 / expected,
    0,
  );
  const freedom = counts.length - 1;
  expect(chiSquare).toBeLessThan(freedom + 5 * Math.sqrt(2 * freedom));
}

describe("drawLots", () => {
  it("only ever draws what the specification allows", () => {
    const random = seededRandom(1);
    let possible = 0;
    for (let i = 0; i < 500; i++) {
      const round = randomRound(random);
      const allowed = new Set(allLotsByBruteForce(round).map(keyOf));
      if (!allowed.size) continue;
      possible++;
      expect(allowed).toContain(
        keyOf(drawLots(round.people, round.rules, random)),
      );
    }
    expect(possible).toBeGreaterThan(100);
  });

  it("gives every distribution the same chance without rules", () => {
    const counts = countDraws(roundOf(["A", "B", "C", "D"]), 9_000);
    expect(counts).toHaveLength(9);
    expectEvenlySpread(counts);
  });

  it("gives every distribution the same chance with rules", () => {
    const round = roundOf(FAMILY, [
      ["Anna", "exclude", "Ben"],
      ["Mama", "fixed", "Papa"],
    ]);
    const counts = countDraws(round, 8_000);
    expect(counts.length).toBeGreaterThan(3);
    expectEvenlySpread(counts);
  });

  it("stays fair when it has to list the distributions instead", () => {
    const round = roundOf(FAMILY, [["Anna", "exclude", "Ben"]]);
    expectEvenlySpread(countDraws(round, 8_000, 0));
  });

  it("copes with a large family", () => {
    const names = Array.from({ length: 40 }, (_, i) => `Person ${i}`);
    const { people } = roundOf(names);
    const lots = drawLots(people, []);
    expect(new Set(Object.values(lots)).size).toBe(40);
    expect(people.every((p) => lots[p.id] !== p.id)).toBe(true);
  });

  it("refuses rules that cannot be satisfied", () => {
    const { people, rules } = roundOf(["A", "B", "C"], [["A", "exclude", "B"]]);
    expect(() => drawLots(people, rules, seededRandom(1), 10)).toThrow(
      "no valid distribution",
    );
  });
});

describe("listLots", () => {
  it("finds exactly the valid distributions", () => {
    const random = seededRandom(7);
    for (let i = 0; i < 300; i++) {
      const round = randomRound(random);
      const listed = listLots(candidatesFor(round.people, round.rules), 1_000);
      expect(listed.map(keyOf).sort()).toEqual(
        allLotsByBruteForce(round).map(keyOf).sort(),
      );
    }
  });

  it("stops at the maximum", () => {
    const { people } = roundOf(FAMILY);
    expect(listLots(candidatesFor(people, []), 5)).toHaveLength(5);
  });
});
