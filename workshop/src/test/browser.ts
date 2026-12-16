import { act } from "@testing-library/react";
import { vi } from "vitest";

/**
 * Testing Library waits for a real timeout after every click and only knows how
 * to skip it with Jest. So the fake clock has to keep ticking on its own.
 */
export function startFakeClock(): void {
  vi.useFakeTimers({ shouldAdvanceTime: true });
}

export function setReducedMotion(matches: boolean): void {
  window.matchMedia = () => ({ matches }) as MediaQueryList;
}

/** Like locking the phone and unlocking it again. */
export function lockScreen(): void {
  for (const hidden of [true, false]) {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: hidden,
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
  }
}
