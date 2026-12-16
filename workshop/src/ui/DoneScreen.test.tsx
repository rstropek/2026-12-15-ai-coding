import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CAROL, scaleStep } from "@/domain/scale";
import { startFakeClock } from "@/test/browser";
import { circle, roundOf } from "@/test/fixtures";
import { button, newUser, renderGame, title } from "@/test/renderGame";

const drawn = circle(roundOf(["Oma", "Papa", "Anna"]));
const done = { ...drawn, opened: ["p0", "p1", "p2"] };
const user = newUser();

beforeEach(() => {
  startFakeClock();
});
afterEach(() => vi.useRealTimers());

it("celebrates with the whole carol after the last turn", async () => {
  const { strike, container } = renderGame({ ...drawn, opened: ["p0", "p1"] });
  await user.click(button("Ich bin Anna"));
  await user.click(button("Geschenk auspacken"));
  strike.mockClear();
  await user.click(button("Verstecken und weitergeben"));

  expect(title()).toHaveTextContent("Alle Lose sind verteilt!");
  expect(container.querySelector(".playing")).toBeInTheDocument();
  act(() => vi.runAllTimers());
  expect(strike.mock.calls.map(([s]) => s.midi)).toEqual(
    CAROL.map(([position]) => scaleStep(position).midi),
  );
  expect(container.querySelector(".playing")).not.toBeInTheDocument();
});

it("stays quiet after a reload until someone wants the song", async () => {
  const { strike } = renderGame(done);
  act(() => vi.runAllTimers());
  expect(strike).not.toHaveBeenCalled();
  await user.click(button("Lied spielen"));
  act(() => vi.runAllTimers());
  expect(strike).toHaveBeenCalledTimes(CAROL.length);
});

it("starts the song from the beginning instead of playing it twice", async () => {
  const { strike } = renderGame(done);
  await user.click(button("Lied spielen"));
  act(() => vi.advanceTimersByTime(1_000));
  strike.mockClear();
  await user.click(button("Lied spielen"));
  act(() => vi.runAllTimers());
  expect(strike).toHaveBeenCalledTimes(CAROL.length);
});

it("falls silent in the middle of the song", async () => {
  const { strike } = renderGame(done);
  await user.click(button("Lied spielen"));
  act(() => vi.advanceTimersByTime(1_000));
  const sound = screen.getByRole("button", { name: "Ton" });
  expect(sound).toHaveAttribute("aria-pressed", "true");
  await user.click(sound);
  strike.mockClear();
  act(() => vi.runAllTimers());
  expect(strike).not.toHaveBeenCalled();
  expect(sound).toHaveAttribute("aria-pressed", "false");
});

it("ends the song when the screen is left", async () => {
  const { strike } = renderGame(done);
  await user.click(button("Lied spielen"));
  await user.click(button("Organisation"));
  strike.mockClear();
  act(() => vi.runAllTimers());
  expect(strike).not.toHaveBeenCalled();
});

it("lets everyone play their own bar again and again", async () => {
  const { strike } = renderGame(done);
  const papa = button("Papa, Ton D");
  const bar = papa.closest("li");
  await user.click(papa);
  const first = bar?.className;
  await user.click(papa);
  // A different class each time, otherwise the animation would not restart.
  expect(bar?.className).not.toBe(first);
  expect(strike).toHaveBeenCalledTimes(2);
  expect(strike).toHaveBeenLastCalledWith({ midi: scaleStep(1).midi });
});

it("puts large families in two rows", () => {
  const names = Array.from({ length: 9 }, (_, i) => `Person ${i}`);
  const round = circle(roundOf(names));
  const { container } = renderGame({
    ...round,
    opened: round.people.map((p) => p.id),
  });
  expect(container.querySelectorAll(".player.back")).toHaveLength(4);
});
