import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import type { Strike } from "@/audio/chime";
import type { Round } from "@/domain/round";
import { GameProvider } from "@/game/GameProvider";
import {
  browserStorage,
  type GameStorage,
  parseGame,
  STORAGE_KEY,
  serialiseGame,
} from "@/game/storage";
import { CurrentScreen } from "@/ui/WichtelnApp";

interface Options {
  readonly sound?: boolean;
  readonly storage?: GameStorage;
}

/**
 * Opens the app with a saved round, as if the page had just been loaded.
 * Everything is real except the loudspeaker.
 */
export function renderGame(round?: Round, options: Options = {}) {
  const { sound = true, storage = browserStorage() } = options;
  if (round) localStorage.setItem(STORAGE_KEY, serialiseGame({ round, sound }));
  const strike = vi.fn<(strike: Strike) => void>();
  const view = render(
    <GameProvider storage={storage} chime={{ strike }}>
      <CurrentScreen />
    </GameProvider>,
  );
  return { strike, ...view };
}

export function savedRound(): Round {
  return parseGame(localStorage.getItem(STORAGE_KEY)).round;
}

export const button = (name: string | RegExp) =>
  screen.getByRole("button", { name });

export const title = () => screen.getByRole("heading", { level: 1 });

/** Works with and without fake timers. */
export function newUser() {
  return userEvent.setup({
    advanceTimers: (ms) => {
      if (vi.isFakeTimers()) vi.advanceTimersByTime(ms);
    },
  });
}
