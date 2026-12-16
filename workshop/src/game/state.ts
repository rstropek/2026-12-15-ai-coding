import {
  addPerson,
  addRule,
  changeInstrument,
  discardLots,
  EMPTY_ROUND,
  type Lots,
  markOpened,
  nextPerson,
  type PersonId,
  type Round,
  type Rule,
  removePerson,
  removeRule,
} from "@/domain/round";

/** What gets saved. The screen is left out on purpose, see docs/persistenz.md. */
export interface SavedGame {
  readonly round: Round;
  readonly sound: boolean;
}

export type Screen =
  | { readonly name: "setup" }
  | { readonly name: "mix" }
  | { readonly name: "pass"; readonly turn: PersonId }
  | { readonly name: "closed"; readonly turn: PersonId }
  | { readonly name: "open"; readonly turn: PersonId }
  /** `celebrate`: the carol starts by itself. */
  | { readonly name: "done"; readonly celebrate: boolean }
  /** `overview`: who gives to whom is visible. */
  | { readonly name: "organisation"; readonly overview: boolean };

export type Question =
  | { readonly kind: "overview" }
  | { readonly kind: "reopen"; readonly person: PersonId }
  | { readonly kind: "edit" }
  | { readonly kind: "reset" };

export interface GameState extends SavedGame {
  readonly screen: Screen;
  readonly question: Question | null;
}

export type GameAction =
  | { readonly type: "addPerson"; readonly name: string }
  | { readonly type: "removePerson"; readonly person: PersonId }
  | { readonly type: "changeInstrument"; readonly person: PersonId }
  | { readonly type: "addRule"; readonly rule: Rule }
  | { readonly type: "removeRule"; readonly key: string }
  | { readonly type: "draw"; readonly lots: Lots }
  | { readonly type: "mixed" }
  | { readonly type: "confirmIdentity" }
  | { readonly type: "unwrap" }
  | { readonly type: "hide" }
  | { readonly type: "openOrganisation" }
  | { readonly type: "resume" }
  | { readonly type: "hideOverview" }
  | { readonly type: "ask"; readonly question: Question }
  | { readonly type: "cancel" }
  | { readonly type: "confirm" }
  | { readonly type: "toggleSound" }
  /** Screen locked, app switched, page left: leave nothing secret on screen. */
  | { readonly type: "cover" }
  | { readonly type: "back" }
  /** Another tab changed the saved game. */
  | { readonly type: "load"; readonly saved: SavedGame };

/** The only way from saved data to a screen. It never leads to an open gift. */
export function startGame(saved: SavedGame): GameState {
  return { ...saved, screen: roundScreen(saved.round, false), question: null };
}

function roundScreen(round: Round, celebrate: boolean): Screen {
  if (!round.lots) return { name: "setup" };
  const next = nextPerson(round);
  return next ? { name: "pass", turn: next.id } : { name: "done", celebrate };
}

export function reduceGame(state: GameState, action: GameAction): GameState {
  const { round, screen } = state;
  switch (action.type) {
    case "addPerson":
      return edit(state, addPerson(round, action.name));
    case "removePerson":
      return edit(state, removePerson(round, action.person));
    case "changeInstrument":
      return edit(state, changeInstrument(round, action.person));
    case "addRule":
      return edit(state, addRule(round, action.rule));
    case "removeRule":
      return edit(state, removeRule(round, action.key));
    case "draw":
      if (screen.name !== "setup") return state;
      return {
        ...state,
        round: { ...round, lots: action.lots, opened: [] },
        screen: { name: "mix" },
      };
    case "mixed":
      return screen.name === "mix" ? resume(state) : state;
    case "confirmIdentity":
      return screen.name === "pass"
        ? { ...state, screen: { name: "closed", turn: screen.turn } }
        : state;
    case "unwrap":
      return screen.name === "closed"
        ? { ...state, screen: { name: "open", turn: screen.turn } }
        : state;
    case "hide":
      return screen.name === "open"
        ? resume({ ...state, round: markOpened(round, screen.turn) })
        : state;
    case "openOrganisation":
      return screen.name === "pass" || screen.name === "done"
        ? { ...state, screen: { name: "organisation", overview: false } }
        : state;
    case "resume":
      return screen.name === "organisation" ? resume(state) : state;
    case "hideOverview":
      return screen.name === "organisation"
        ? { ...state, screen: { name: "organisation", overview: false } }
        : state;
    case "ask":
      return { ...state, question: action.question };
    case "cancel":
      return { ...state, question: null };
    case "confirm":
      return confirm(state);
    case "toggleSound":
      return { ...state, sound: !state.sound };
    case "cover":
      return cover(state);
    case "back":
      return screen.name === "organisation" && !state.question
        ? resume(state)
        : cover(state);
    case "load":
      return startGame(action.saved);
  }
}

/** People and rules can only change before the draw. */
function edit(state: GameState, round: Round): GameState {
  return state.screen.name === "setup" ? { ...state, round } : state;
}

function resume(state: GameState): GameState {
  return {
    ...state,
    screen: roundScreen(state.round, true),
    question: null,
  };
}

function cover(state: GameState): GameState {
  const { screen } = state;
  if (screen.name === "closed" || screen.name === "open")
    return { ...state, screen: { name: "pass", turn: screen.turn } };
  if (screen.name === "organisation")
    return {
      ...state,
      screen: { name: "organisation", overview: false },
      question: null,
    };
  return state;
}

function confirm(state: GameState): GameState {
  const { question, round } = state;
  const answered = { ...state, question: null };
  switch (question?.kind) {
    case "overview":
      return { ...answered, screen: { name: "organisation", overview: true } };
    case "reopen":
      return { ...answered, screen: { name: "pass", turn: question.person } };
    case "edit":
      return {
        ...answered,
        round: discardLots(round),
        screen: { name: "setup" },
      };
    case "reset":
      return { ...answered, round: EMPTY_ROUND, screen: { name: "setup" } };
    case undefined:
      return state;
  }
}
