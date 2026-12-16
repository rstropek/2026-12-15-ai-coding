import {
  createContext,
  type Dispatch,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type { Chime, Strike } from "@/audio/chime";
import {
  type GameAction,
  type GameState,
  reduceGame,
  startGame,
} from "./state";
import type { GameStorage } from "./storage";

interface Game {
  readonly state: GameState;
  readonly dispatch: Dispatch<GameAction>;
  /** Plays a tone unless the sound is switched off. */
  readonly strike: (strike: Strike) => void;
  /** False if this browser does not keep the round. */
  readonly saved: boolean;
}

const GameContext = createContext<Game | null>(null);

export function useGame(): Game {
  const game = use(GameContext);
  if (!game) throw new Error("useGame needs a GameProvider");
  return game;
}

interface GameProviderProps {
  readonly storage: GameStorage;
  readonly chime: Chime;
  readonly children: ReactNode;
}

export function GameProvider({ storage, chime, children }: GameProviderProps) {
  const [state, dispatch] = useReducer(reduceGame, storage, (s) =>
    startGame(s.load()),
  );
  const { round, sound } = state;

  const [saved, setSaved] = useState(true);
  useEffect(() => {
    setSaved(storage.save({ round, sound }));
  }, [storage, round, sound]);
  useEffect(
    () =>
      storage.onOtherTab((other) => dispatch({ type: "load", saved: other })),
    [storage],
  );
  useCover(state, dispatch);

  // Read at the moment of the strike, so that muting also affects a running song.
  const audible = useRef(sound);
  useEffect(() => {
    audible.current = sound;
  }, [sound]);
  const strike = useCallback(
    (tone: Strike) => {
      if (audible.current) chime.strike(tone);
    },
    [chime],
  );

  const game = useMemo(
    () => ({ state, dispatch, strike, saved }),
    [state, strike, saved],
  );
  return <GameContext value={game}>{children}</GameContext>;
}

const GUARD = "wichtelnGuard";

/** Takes secrets off the screen when it locks or someone goes back. See docs/geheimhaltung.md. */
function useCover({ screen }: GameState, dispatch: Dispatch<GameAction>): void {
  useEffect(() => {
    // The browser may freeze or photograph the page right after these events,
    // so the screen has to change before the handler returns.
    const cover = () => flushSync(() => dispatch({ type: "cover" }));
    const hidden = () => {
      if (document.hidden) cover();
    };
    const back = () => dispatch({ type: "back" });
    document.addEventListener("visibilitychange", hidden);
    addEventListener("pagehide", cover);
    addEventListener("popstate", back);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      removeEventListener("pagehide", cover);
      removeEventListener("popstate", back);
    };
  }, [dispatch]);

  // A spare history entry, so that "back" covers the gift instead of leaving.
  const guarded = ["closed", "open", "organisation"].includes(screen.name);
  useEffect(() => {
    if (guarded && !history.state?.[GUARD])
      history.pushState({ ...history.state, [GUARD]: true }, "");
  }, [guarded]);
}
