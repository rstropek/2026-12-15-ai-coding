import {
  EMPTY_ROUND,
  type Lots,
  type Person,
  type Round,
  type Rule,
} from "@/domain/round";
import type { SavedGame } from "./state";

export const STORAGE_KEY = "wichteln";
const VERSION = 1;

export const NEW_GAME: SavedGame = { round: EMPTY_ROUND, sound: true };

/** The browser's storage, or a replacement in tests. */
export interface GameStorage {
  load(): SavedGame;
  /** False if the browser refuses, for example because storage is blocked. */
  save(game: SavedGame): boolean;
  /** Calls back when another tab saved a game. Returns a function to stop. */
  onOtherTab(listener: (saved: SavedGame) => void): () => void;
}

export function browserStorage(): GameStorage {
  return {
    load() {
      try {
        return parseGame(localStorage.getItem(STORAGE_KEY));
      } catch {
        return NEW_GAME;
      }
    },
    save(game) {
      try {
        localStorage.setItem(STORAGE_KEY, serialiseGame(game));
        return true;
      } catch {
        return false;
      }
    },
    onOtherTab(listener) {
      const handle = (event: StorageEvent) => {
        // A null key means that the whole storage was cleared.
        if (event.key === STORAGE_KEY || event.key === null)
          listener(parseGame(event.newValue));
      };
      addEventListener("storage", handle);
      return () => removeEventListener("storage", handle);
    },
  };
}

export function serialiseGame({ round, sound }: SavedGame): string {
  return JSON.stringify({ version: VERSION, sound, ...round });
}

/** Anything unreadable or inconsistent counts as no saved game at all. */
export function parseGame(json: string | null): SavedGame {
  if (!json) return NEW_GAME;
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return NEW_GAME;
  }
  if (!isRecord(data) || data.version !== VERSION) return NEW_GAME;
  const round = parseRound(data);
  return round ? { round, sound: data.sound !== false } : NEW_GAME;
}

function parseRound(data: Record<string, unknown>): Round | null {
  const { people, rules, lots, opened } = data;
  if (!isListOf(people, isPerson)) return null;
  const ids = new Set(people.map((p) => p.id));
  if (ids.size !== people.length) return null;
  const known = (id: unknown): id is string =>
    typeof id === "string" && ids.has(id);

  if (!isListOf(rules, isRule)) return null;
  if (!rules.every((r) => known(r.a) && known(r.b) && r.a !== r.b)) return null;
  if (lots !== null && !isLots(lots, ids)) return null;
  if (!isListOf(opened, known)) return null;
  return { people, rules, lots, opened };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isListOf<T>(
  value: unknown,
  check: (item: unknown) => item is T,
): value is T[] {
  return Array.isArray(value) && value.every(check);
}

function isPerson(value: unknown): value is Person {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    isIndex(value.look) &&
    isIndex(value.instrument)
  );
}

function isIndex(value: unknown): boolean {
  return Number.isInteger(value) && Number(value) >= 0;
}

function isRule(value: unknown): value is Rule {
  return (
    isRecord(value) &&
    (value.type === "exclude" || value.type === "fixed") &&
    typeof value.a === "string" &&
    typeof value.b === "string"
  );
}

/** Everyone gives once, everyone receives once, nobody draws themselves. */
function isLots(value: unknown, ids: ReadonlySet<string>): value is Lots {
  if (!isRecord(value)) return false;
  const pairs = Object.entries(value);
  const receivers = new Set(pairs.map(([, receiver]) => receiver));
  return (
    pairs.length === ids.size &&
    receivers.size === ids.size &&
    pairs.every(
      ([giver, receiver]) =>
        ids.has(giver) && ids.has(String(receiver)) && giver !== receiver,
    )
  );
}
