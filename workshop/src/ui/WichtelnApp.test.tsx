import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { GameProvider, useGame } from "@/game/GameProvider";
import { STORAGE_KEY, serialiseGame } from "@/game/storage";
import { circle, roundOf } from "@/test/fixtures";
import { button, newUser, title } from "@/test/renderGame";
import { instrumentLabel } from "./Wichtel";
import { WichtelnApp } from "./WichtelnApp";

it("opens the saved round of this browser", () => {
  const round = circle(roundOf(["Oma", "Papa", "Anna"]));
  localStorage.setItem(STORAGE_KEY, serialiseGame({ round, sound: true }));
  render(<WichtelnApp />);
  expect(title()).toHaveTextContent("Gib das Handy an Oma");
});

it("sends an empty shell from the server instead of a wrong screen", () => {
  expect(renderToString(<WichtelnApp />)).not.toContain("<h1");
});

it("returns the focus in strict mode, where effects run twice", async () => {
  const user = newUser();
  const round = circle(roundOf(["Oma", "Papa", "Anna"]));
  localStorage.setItem(STORAGE_KEY, serialiseGame({ round, sound: true }));
  render(<WichtelnApp />, { wrapper: StrictMode });
  await user.click(button("Organisation"));
  await user.click(button("Ändern"));
  await user.click(button("Lose behalten"));
  expect(button("Ändern")).toHaveFocus();
});

it("repeats the instruments after the eighth person", () => {
  const names = Array.from({ length: 9 }, (_, i) => `Person ${i}`);
  const labels = roundOf(names).people.map(instrumentLabel);
  expect(new Set(labels.slice(0, 8)).size).toBe(8);
  expect(labels[8]).toBe(labels[0]);
});

function Lost() {
  return <p>{useGame().state.screen.name}</p>;
}

it("reports a component that was rendered outside of the game", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<Lost />)).toThrow(GameProvider.name);
});
