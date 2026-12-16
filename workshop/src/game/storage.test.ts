import { afterEach, describe, expect, it, vi } from "vitest";
import { circle, FAMILY, roundOf } from "@/test/fixtures";
import {
  browserStorage,
  NEW_GAME,
  parseGame,
  STORAGE_KEY,
  serialiseGame,
} from "./storage";

const round = {
  ...circle(roundOf(FAMILY, [["Anna", "exclude", "Ben"]])),
  opened: ["p0"],
};
const saved = JSON.parse(serialiseGame({ round, sound: false }));
const parse = (changes: object) =>
  parseGame(JSON.stringify({ ...saved, ...changes }));

describe("the saved format", () => {
  it("restores everything", () => {
    expect(parse({})).toEqual({ round, sound: false });
  });

  // Phones keep this format for weeks. If this test fails, raise VERSION.
  it("stays readable for rounds that are already saved", () => {
    expect(
      parseGame(
        `{"version":1,"sound":true,
          "people":[{"id":"p0","name":"Oma","look":0,"instrument":3},
                    {"id":"p1","name":"Papa","look":1,"instrument":1},
                    {"id":"p2","name":"Anna","look":2,"instrument":2}],
          "rules":[{"type":"fixed","a":"p0","b":"p1"}],
          "lots":{"p0":"p1","p1":"p2","p2":"p0"},
          "opened":["p0"]}`,
      ).round,
    ).toMatchObject({
      people: [{ name: "Oma" }, { name: "Papa" }, { name: "Anna" }],
      lots: { p0: "p1", p1: "p2", p2: "p0" },
      opened: ["p0"],
    });
  });

  it.each([
    ["nothing", null],
    ["no JSON", "{"],
    ["a list", "[]"],
    ["null", "null"],
  ])("starts anew with %s", (_, json) => {
    expect(parseGame(json)).toBe(NEW_GAME);
  });

  const [first, ...others] = saved.people;
  it.each<[string, object]>([
    ["an unknown version", { version: 2 }],
    ["missing people", { people: undefined }],
    ["a person without a name", { people: [{ ...first, name: 1 }, ...others] }],
    ["an invalid figure", { people: [{ ...first, look: -1 }, ...others] }],
    ["the same person twice", { people: [first, ...saved.people] }],
    ["an unknown kind of rule", { rules: [{ type: "x", a: "p0", b: "p1" }] }],
    ["a rule for strangers", { rules: [{ type: "fixed", a: "p0", b: "p9" }] }],
    ["a rule with oneself", { rules: [{ type: "fixed", a: "p0", b: "p0" }] }],
    ["lots of the wrong type", { lots: [] }],
    ["lots for some people only", { lots: { p0: "p1", p1: "p0" } }],
    ["a person who draws themselves", { lots: { ...saved.lots, p0: "p0" } }],
    ["two lots for one person", { lots: { ...saved.lots, p0: "p2" } }],
    ["a stranger who had a turn", { opened: ["p9"] }],
  ])("starts anew with %s", (_, changes) => {
    expect(parse(changes)).toBe(NEW_GAME);
  });
});

describe("browserStorage", () => {
  afterEach(() => vi.restoreAllMocks());
  const storage = browserStorage();
  const game = { round, sound: true };

  it("loads what it saved", () => {
    expect(storage.load()).toEqual(NEW_GAME);
    expect(storage.save(game)).toBe(true);
    expect(storage.load()).toEqual(game);
  });

  it("reports a browser that blocks storage instead of failing", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    expect(storage.load()).toBe(NEW_GAME);
    expect(storage.save(game)).toBe(false);
  });

  it("reports changes from other tabs until it is stopped", () => {
    const listener = vi.fn();
    const stop = storage.onOtherTab(listener);
    const send = (key: string | null, newValue: string | null) =>
      dispatchEvent(new StorageEvent("storage", { key, newValue }));

    send("something else", "1");
    expect(listener).not.toHaveBeenCalled();
    send(STORAGE_KEY, serialiseGame(game));
    expect(listener).toHaveBeenLastCalledWith(game);
    send(null, null);
    expect(listener).toHaveBeenLastCalledWith(NEW_GAME);
    stop();
    send(STORAGE_KEY, serialiseGame(game));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
