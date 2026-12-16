import { describe, expect, it } from "vitest";
import type { Round } from "@/domain/round";
import { circle, FAMILY, roundOf } from "@/test/fixtures";
import {
  type GameAction,
  type GameState,
  type Question,
  reduceGame,
  startGame,
} from "./state";

const base = roundOf(["Oma", "Papa", "Anna"]);
const [oma, papa, anna] = base.people.map((p) => p.id) as [
  string,
  string,
  string,
];
const drawn = circle(base);
const everyone = { ...drawn, opened: [oma, papa, anna] };

const start = (round: Round) => startGame({ round, sound: true });
const run = (
  state: GameState,
  ...actions: (GameAction | GameAction["type"])[]
) =>
  actions.reduce(
    (s, a) =>
      reduceGame(s, typeof a === "string" ? ({ type: a } as GameAction) : a),
    state,
  );
const ask = (question: Question): GameAction => ({ type: "ask", question });

describe("starting from saved data", () => {
  it("begins with the preparation while nothing is drawn", () => {
    expect(start(base).screen).toEqual({ name: "setup" });
  });

  it("asks to pass the phone to the next person", () => {
    const state = start({ ...drawn, opened: [oma] });
    expect(state.screen).toEqual({ name: "pass", turn: papa });
  });

  it("shows the end quietly when everyone had their turn", () => {
    expect(start(everyone).screen).toEqual({ name: "done", celebrate: false });
  });
});

describe("a round", () => {
  it("goes from the draw through every turn to the celebration", () => {
    const lots = drawn.lots ?? {};
    let state = run(start(base), { type: "draw", lots });
    expect(state.screen.name).toBe("mix");
    state = run(state, "mixed");
    for (const turn of [oma, papa, anna]) {
      expect(state.screen).toEqual({ name: "pass", turn });
      state = run(state, "confirmIdentity");
      expect(state.screen).toEqual({ name: "closed", turn });
      state = run(state, "unwrap");
      expect(state.screen).toEqual({ name: "open", turn });
      state = run(state, "hide");
    }
    expect(state.screen).toEqual({ name: "done", celebrate: true });
    expect(state.round).toEqual({ ...everyone });
  });

  it("only counts a turn once the gift is hidden again", () => {
    const open = run(start(drawn), "confirmIdentity", "unwrap");
    expect(open.round.opened).toEqual([]);
    // Whoever is interrupted while reading gets another chance after a reload.
    expect(start(open.round).screen).toEqual({ name: "pass", turn: oma });
  });

  it("does not change people or rules after the draw", () => {
    const state = start(drawn);
    const changed = run(
      state,
      { type: "addPerson", name: "Ben" },
      { type: "removePerson", person: oma },
      { type: "addRule", rule: { type: "exclude", a: oma, b: papa } },
      { type: "removeRule", key: "exclude:p0:p1" },
      { type: "changeInstrument", person: oma },
      { type: "draw", lots: {} },
    );
    expect(changed.round).toEqual(drawn);
    expect(changed.screen).toEqual(state.screen);
  });
});

describe("steps that do not fit the screen", () => {
  const steps: GameAction["type"][] = [
    "mixed",
    "confirmIdentity",
    "unwrap",
    "hide",
    "openOrganisation",
    "resume",
    "hideOverview",
    "confirm",
  ];
  it.each(steps)("ignores %s during the preparation", (type) => {
    const state = start(roundOf(FAMILY));
    expect(run(state, type)).toEqual(state);
  });

  it("cannot skip the question who holds the phone", () => {
    const state = start(drawn);
    expect(run(state, "unwrap")).toEqual(state);
  });

  it("does not open Organisation during a personal turn", () => {
    const closed = run(start(drawn), "confirmIdentity");
    expect(run(closed, "openOrganisation")).toEqual(closed);
    const open = run(closed, "unwrap");
    expect(run(open, "openOrganisation")).toEqual(open);
  });
});

describe.each(["cover", "back"] as const)("%s", (event) => {
  it.each([
    ["closed", run(start(drawn), "confirmIdentity")],
    ["open", run(start(drawn), "confirmIdentity", "unwrap")],
  ])("returns from a %s gift to the handover", (_, state) => {
    expect(run(state, event).screen).toEqual({ name: "pass", turn: oma });
  });

  it("keeps the turn of someone who looks a second time", () => {
    const again = run(
      start(everyone),
      "openOrganisation",
      ask({ kind: "reopen", person: papa }),
      "confirm",
      "confirmIdentity",
      "unwrap",
    );
    expect(run(again, event).screen).toEqual({ name: "pass", turn: papa });
  });

  it("removes a question, so that nobody else can answer it", () => {
    const asked = run(
      start(drawn),
      "openOrganisation",
      ask({ kind: "overview" }),
    );
    const covered = run(asked, event);
    expect(covered.question).toBeNull();
    expect(run(covered, "confirm")).toEqual(covered);
  });

  it("leaves harmless screens alone", () => {
    for (const round of [base, drawn, everyone]) {
      const state = start(round);
      expect(run(state, event)).toEqual(state);
    }
  });
});

describe("Organisation", () => {
  const organisation = run(start(drawn), "openOrganisation");
  const overview = run(organisation, ask({ kind: "overview" }), "confirm");

  it("shows the overview only after the question", () => {
    expect(organisation.screen).toMatchObject({ overview: false });
    expect(overview.screen).toMatchObject({ overview: true });
    expect(run(overview, "hideOverview")).toEqual(organisation);
  });

  it("hides the overview when the screen locks", () => {
    expect(run(overview, "cover")).toEqual(organisation);
  });

  it("is left with back", () => {
    expect(run(overview, "back").screen).toEqual({ name: "pass", turn: oma });
  });

  it("changes nothing when a question is cancelled", () => {
    for (const kind of ["overview", "edit", "reset"] as const)
      expect(run(organisation, ask({ kind }), "cancel")).toEqual(organisation);
  });

  it("discards the lots but keeps names and rules for changes", () => {
    const state = run(organisation, ask({ kind: "edit" }), "confirm");
    expect(state.screen).toEqual({ name: "setup" });
    expect(state.round).toEqual(base);
  });

  it("starts a new round without names but with the same sound setting", () => {
    const state = run(
      organisation,
      "toggleSound",
      ask({ kind: "reset" }),
      "confirm",
    );
    expect(state.screen).toEqual({ name: "setup" });
    expect(state.round.people).toEqual([]);
    expect(state.sound).toBe(false);
  });

  it("goes on with the next person after a second look", () => {
    const state = run(
      start({ ...drawn, opened: [oma] }),
      "openOrganisation",
      ask({ kind: "reopen", person: oma }),
      "confirm",
      "confirmIdentity",
      "unwrap",
      "hide",
    );
    expect(state.screen).toEqual({ name: "pass", turn: papa });
    expect(state.round.opened).toEqual([oma]);
  });
});

it("takes over a round from another tab without showing anything", () => {
  const open = run(start(drawn), "confirmIdentity", "unwrap");
  const loaded = run(open, {
    type: "load",
    saved: { round: { ...drawn, opened: [oma] }, sound: false },
  });
  expect(loaded.screen).toEqual({ name: "pass", turn: papa });
  expect(loaded.sound).toBe(false);
});
