import { describe, expect, it } from "vitest";
import { circle, FAMILY, idOf, roundOf } from "@/test/fixtures";
import {
  addPerson,
  addRule,
  changeInstrument,
  checkName,
  checkRule,
  discardLots,
  markOpened,
  nextPerson,
  personById,
  removePerson,
  removeRule,
  ruleKey,
} from "./round";

const names = (round: { people: readonly { name: string }[] }) =>
  round.people.map((p) => p.name);

describe("names", () => {
  it("tidies up spaces", () => {
    expect(names(roundOf(["  Onkel   Franz "]))).toEqual(["Onkel Franz"]);
  });

  it.each(["", "   "])("rejects the empty name %j", (name) => {
    const round = roundOf(FAMILY);
    expect(checkName(round, name)).toBe("empty");
    expect(addPerson(round, name)).toBe(round);
  });

  it.each(["Oma", "oma", " OMA "])(
    "rejects %j when Oma is already there",
    (name) => {
      const round = roundOf(FAMILY);
      expect(checkName(round, name)).toBe("duplicate");
      expect(addPerson(round, name)).toBe(round);
    },
  );

  it("recognises the same umlaut in both Unicode spellings", () => {
    expect(checkName(roundOf(["Jörg"]), "Jörg")).toBe("duplicate");
  });
});

describe("people", () => {
  it("get different figures, even after someone was removed", () => {
    const round = roundOf(FAMILY);
    const changed = addPerson(removePerson(round, idOf(round, "Mama")), "Opa");
    const looks = changed.people.map((p) => p.look);
    expect(new Set(looks).size).toBe(looks.length);
  });

  it("take their rules with them when they leave", () => {
    const round = roundOf(FAMILY, [
      ["Anna", "exclude", "Ben"],
      ["Mama", "fixed", "Anna"],
      ["Oma", "fixed", "Papa"],
    ]);
    const left = removePerson(round, idOf(round, "Anna"));
    expect(left.rules).toEqual([
      { type: "fixed", a: idOf(round, "Oma"), b: idOf(round, "Papa") },
    ]);
  });

  it("cannot be looked up once they are gone", () => {
    expect(() => personById(roundOf(FAMILY), "nobody")).toThrow("nobody");
  });
});

describe("rules", () => {
  const round = roundOf(FAMILY, [
    ["Anna", "exclude", "Ben"],
    ["Mama", "fixed", "Papa"],
  ]);
  const [anna, ben, mama, papa] = ["Anna", "Ben", "Mama", "Papa"].map((n) =>
    idOf(round, n),
  ) as [string, string, string, string];

  it("need two different people", () => {
    const rule = { type: "exclude", a: anna, b: anna } as const;
    expect(checkRule(round, rule)).toBe("samePerson");
    expect(addRule(round, rule)).toBe(round);
  });

  it("treat an exclusion as the same in both directions", () => {
    expect(checkRule(round, { type: "exclude", a: ben, b: anna })).toBe(
      "duplicate",
    );
  });

  it("treat a fixed combination as one way only", () => {
    expect(checkRule(round, { type: "fixed", a: mama, b: papa })).toBe(
      "duplicate",
    );
    expect(checkRule(round, { type: "fixed", a: papa, b: mama })).toBeNull();
  });

  it("can be removed one by one", () => {
    const key = ruleKey({ type: "exclude", a: ben, b: anna });
    expect(removeRule(round, key).rules).toEqual([
      { type: "fixed", a: mama, b: papa },
    ]);
  });
});

describe("lots", () => {
  const base = roundOf(FAMILY, [["Anna", "exclude", "Ben"]]);
  const oma = idOf(base, "Oma");
  const drawn = markOpened(circle(base), oma);

  it.each([
    ["adding a person", () => addPerson(drawn, "Opa")],
    ["removing a person", () => removePerson(drawn, oma)],
    [
      "adding a rule",
      () => addRule(drawn, { type: "fixed", a: oma, b: idOf(base, "Papa") }),
    ],
    [
      "removing a rule",
      () => removeRule(drawn, ruleKey(base.rules[0] as never)),
    ],
    ["discarding them", () => discardLots(drawn)],
  ])("become invalid by %s", (_, change) => {
    expect(change()).toMatchObject({ lots: null, opened: [] });
  });

  it("survive a change of instrument", () => {
    const changed = changeInstrument(drawn, oma);
    expect(changed.lots).toEqual(drawn.lots);
    expect(personById(changed, oma).instrument).toBe(1);
  });

  it("are opened in list order, each person once", () => {
    expect(nextPerson(base)?.name).toBe("Oma");
    expect(nextPerson(drawn)?.name).toBe("Mama");
    expect(markOpened(drawn, oma)).toBe(drawn);
    const all = base.people.reduce((r, p) => markOpened(r, p.id), drawn);
    expect(nextPerson(all)).toBeUndefined();
  });
});
