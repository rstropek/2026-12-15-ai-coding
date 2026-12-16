import { describe, expect, it } from "vitest";
import {
  allLotsByBruteForce,
  FAMILY,
  randomRound,
  roundOf,
  seededRandom,
} from "@/test/fixtures";
import { describeConflict } from "@/ui/messages";
import { assessRules } from "./assess";
import { personById, type Round } from "./round";

const assess = (round: Round) => assessRules(round.people, round.rules);

/** The message people read, and the rules marked with it. */
function explain(round: Round) {
  const assessment = assess(round);
  if (assessment.status !== "impossible") return assessment.status;
  const name = (id: string) => personById(round, id).name;
  return {
    message: describeConflict(assessment.conflict, name),
    marked: assessment.conflict.rules.map((r) => `${name(r.a)}-${name(r.b)}`),
  };
}

describe("assessRules", () => {
  it("agrees with trying out every distribution", () => {
    const random = seededRandom(3);
    const seen = new Set<string>();
    for (let i = 0; i < 1_500; i++) {
      const round = randomRound(random);
      const possible = allLotsByBruteForce(round).length;
      const expected =
        possible === 0 ? "impossible" : possible === 1 ? "predictable" : "ok";
      expect(assess(round).status).toBe(expected);
      seen.add(expected);
    }
    expect(seen.size).toBe(3);
  });

  it("always marks rules whose removal could help", () => {
    const random = seededRandom(5);
    for (let i = 0; i < 1_500; i++) {
      const round = randomRound(random);
      const assessment = assess(round);
      if (assessment.status !== "impossible") continue;
      const { rules } = assessment.conflict;
      expect(rules.length).toBeGreaterThan(0);
      // The marked rules alone are already enough for a contradiction.
      expect(allLotsByBruteForce({ ...round, rules })).toEqual([]);
    }
  });

  it("accepts a family without rules", () => {
    expect(explain(roundOf(FAMILY))).toBe("ok");
  });

  it("warns when a fixed combination leaves only one distribution", () => {
    const round = roundOf(
      ["Mama", "Papa", "Kind"],
      [["Mama", "fixed", "Papa"]],
    );
    expect(explain(round)).toBe("predictable");
  });

  it("stays fast for a large family with many rules", () => {
    const names = Array.from({ length: 30 }, (_, i) => `P${i}`);
    const couples = names.flatMap((name, i) =>
      i % 2 ? [] : [[name, "exclude", `P${i + 1}`] as const],
    );
    const start = performance.now();
    expect(assess(roundOf(names, couples)).status).toBe("ok");
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe("the explanation", () => {
  it("names two people who are to give to the same person", () => {
    const round = roundOf(FAMILY, [
      ["Anna", "exclude", "Ben"],
      ["Mama", "fixed", "Papa"],
      ["Oma", "fixed", "Papa"],
    ]);
    expect(explain(round)).toEqual({
      message:
        "Mama und Oma sollen beide fix Papa beschenken. Entferne eine der beiden Regeln.",
      marked: ["Mama-Papa", "Oma-Papa"],
    });
  });

  it("names a person who is to give twice", () => {
    const round = roundOf(FAMILY, [
      ["Mama", "fixed", "Papa"],
      ["Mama", "fixed", "Oma"],
    ]);
    expect(explain(round)).toEqual({
      message:
        "Mama soll zwei Personen fix beschenken: Papa und Oma. Entferne eine der beiden Regeln.",
      marked: ["Mama-Papa", "Mama-Oma"],
    });
  });

  it("names a fixed combination that is excluded as well", () => {
    const round = roundOf(FAMILY, [
      ["Papa", "exclude", "Mama"],
      ["Mama", "fixed", "Papa"],
    ]);
    expect(explain(round)).toEqual({
      message:
        "Mama soll Papa fix beschenken, aber die beiden dürfen einander nicht ziehen. Entferne eine der beiden Regeln.",
      marked: ["Mama-Papa", "Papa-Mama"],
    });
  });

  it("names a person who has nobody left", () => {
    const round = roundOf(
      ["Anna", "Ben", "Kind", "Oma"],
      [
        ["Anna", "exclude", "Ben"],
        ["Anna", "exclude", "Kind"],
        ["Anna", "exclude", "Oma"],
      ],
    );
    expect(explain(round)).toEqual({
      message:
        "Für Anna bleibt niemand zum Beschenken übrig. Entferne eine Regel.",
      marked: ["Anna-Ben", "Anna-Kind", "Anna-Oma"],
    });
  });

  it("names a person nobody could give to", () => {
    const round = roundOf(
      ["Anna", "Ben", "Kind", "Oma"],
      [
        ["Kind", "exclude", "Ben"],
        ["Kind", "exclude", "Oma"],
        ["Anna", "fixed", "Ben"],
      ],
    );
    expect(explain(round)).toEqual({
      message: "Kind würde kein Geschenk bekommen. Entferne eine Regel.",
      marked: ["Kind-Ben", "Kind-Oma", "Anna-Ben"],
    });
  });

  it("names a group with too few people left", () => {
    const round = roundOf(
      ["Anna", "Ben", "Kind"],
      [["Anna", "exclude", "Ben"]],
    );
    expect(explain(round)).toEqual({
      message:
        "Für Anna und Ben bleibt zusammen nur Kind zum Beschenken übrig. Entferne eine Regel.",
      marked: ["Anna-Ben"],
    });
  });

  it("uses the plural for several people left", () => {
    const people = ["Anna", "Ben", "Kind", "Mama", "Oma"];
    const round = roundOf(people, [
      ["Anna", "exclude", "Ben"],
      ["Ben", "exclude", "Kind"],
      ["Anna", "exclude", "Kind"],
    ]);
    expect(explain(round)).toMatchObject({
      message:
        "Für Anna, Ben und Kind bleiben zusammen nur Mama und Oma zum Beschenken übrig. Entferne eine Regel.",
    });
  });
});
