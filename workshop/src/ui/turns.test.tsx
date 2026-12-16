import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { REVEAL_CHORD, scaleStep } from "@/domain/scale";
import { STORAGE_KEY, serialiseGame } from "@/game/storage";
import { lockScreen, setReducedMotion, startFakeClock } from "@/test/browser";
import { circle, roundOf } from "@/test/fixtures";
import {
  button,
  newUser,
  renderGame,
  savedRound,
  title,
} from "@/test/renderGame";
import { malletPath } from "./MixScreen";
import { nameSize } from "./TurnScreens";

const family = roundOf(["Oma", "Papa", "Anna"]);
const drawn = circle(family); // Oma → Papa → Anna → Oma
const user = newUser();

async function unwrapGift(name: string) {
  await user.click(button(`Ich bin ${name}`));
  await user.click(button("Geschenk auspacken"));
}

afterEach(() => vi.useRealTimers());

describe("drawing the lots", () => {
  it("plays over all bars and hands the phone to the first person", async () => {
    startFakeClock();
    const { strike } = renderGame(family);
    await user.click(button("Jetzt auslosen"));
    expect(title()).toHaveTextContent("Die Lose werden gemischt");
    expect(title()).toHaveFocus();
    // Already saved, so a reload does not draw a second time.
    expect(savedRound().lots).not.toBeNull();

    act(() => vi.runAllTimers());
    expect(strike.mock.calls.map(([s]) => s.midi)).toEqual(
      [0, 1, 2, 1, 0].map((i) => scaleStep(i).midi),
    );
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
  });

  it("stands still with reduced motion", async () => {
    setReducedMotion(true);
    startFakeClock();
    const { strike } = renderGame(family);
    await user.click(button("Jetzt auslosen"));
    act(() => vi.runAllTimers());
    expect(strike).not.toHaveBeenCalled();
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
  });

  it("strikes every bar twice, except for the turning point", () => {
    expect(malletPath(4)).toEqual([0, 1, 2, 3, 2, 1, 0]);
  });
});

describe("a turn", () => {
  it("leads from the handover to the next person", async () => {
    renderGame(drawn);
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
    expect(screen.getByText("0 von 3 waren dran")).toBeVisible();

    await user.click(button("Ich bin Oma"));
    expect(title()).toHaveTextContent("Hallo Oma! Pack dein Geschenk aus");
    expect(title()).toHaveFocus();

    await user.click(button("Geschenk auspacken"));
    expect(title()).toHaveTextContent("Du beschenkst Papa");

    await user.click(button("Verstecken und weitergeben"));
    expect(title()).toHaveTextContent("Gib das Handy an Papa");
    expect(screen.getByText("1 von 3 waren dran")).toBeVisible();
    expect(savedRound().opened).toEqual(["p0"]);
  });

  it("keeps the lot out of the page until the gift is opened", async () => {
    const { container } = renderGame(drawn);
    await user.click(button("Ich bin Oma"));
    expect(container).not.toHaveTextContent("Papa");
    expect(container).not.toHaveTextContent("Anna");
  });

  it("sounds the same for everyone and uses only the opener's colours", async () => {
    const colours = (root: Element) =>
      new Set(root.innerHTML.match(/--color-tone-\w/g));
    const { container, strike } = renderGame(drawn);
    await user.click(button("Ich bin Oma"));
    const closed = colours(container);
    await user.click(button("Geschenk auspacken"));

    expect(strike.mock.calls.map(([s]) => s.midi)).toEqual([...REVEAL_CHORD]);
    expect(colours(container)).toEqual(closed);
    expect(colours(container)).not.toContain("--color-tone-d"); // Papa's
  });

  it("does not offer Organisation while someone has the phone", async () => {
    renderGame(drawn);
    expect(button("Organisation")).toBeVisible();
    await user.click(button("Ich bin Oma"));
    expect(screen.queryByText("Organisation")).not.toBeInTheDocument();
    await user.click(button("Geschenk auspacken"));
    expect(screen.queryByText("Organisation")).not.toBeInTheDocument();
  });

  it("tells screen readers how far the round is", () => {
    renderGame({ ...drawn, opened: ["p0"] });
    const [oma, papa, anna] = screen
      .getAllByRole("listitem")
      .filter((item) => /Oma|Papa|Anna/.test(item.textContent ?? ""));
    expect(oma).toHaveTextContent("war schon dran");
    expect(papa).toHaveTextContent("ist jetzt dran");
    expect(anna).toHaveTextContent("kommt noch");
  });
});

describe("an open gift disappears", () => {
  it("when the screen is locked", async () => {
    renderGame(drawn);
    await unwrapGift("Oma");
    lockScreen();
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
    expect(screen.queryByText("Du beschenkst")).not.toBeInTheDocument();
  });

  it("before the browser keeps a copy of the page", async () => {
    renderGame(drawn);
    await unwrapGift("Oma");
    // Without act: the page has to be safe as soon as the event is over.
    dispatchEvent(new Event("pagehide"));
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
  });

  it("when someone goes back", async () => {
    renderGame(drawn);
    await unwrapGift("Oma");
    act(() => {
      dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
  });

  it("when the page is loaded again", async () => {
    const { unmount } = renderGame(drawn);
    await unwrapGift("Oma");
    unmount();
    renderGame();
    expect(title()).toHaveTextContent("Gib das Handy an Oma");
  });

  it("when the round changes in another tab", async () => {
    renderGame(drawn);
    await unwrapGift("Oma");
    const newValue = serialiseGame({
      round: { ...drawn, opened: ["p0"] },
      sound: true,
    });
    act(() => {
      dispatchEvent(
        new StorageEvent("storage", { key: STORAGE_KEY, newValue }),
      );
    });
    expect(title()).toHaveTextContent("Gib das Handy an Papa");
  });
});

describe("nameSize", () => {
  it("shrinks with every letter, but stays readable", () => {
    expect(nameSize("Oma")).toBe("clamp(34px, 38cqw, 92px)");
    expect(nameSize("Maximilian")).toBe("clamp(34px, 12cqw, 92px)");
  });

  it("goes by the longest word, because names may wrap", () => {
    expect(nameSize("Anna-Lena Maximilian")).toBe(nameSize("Maximilian"));
  });
});
