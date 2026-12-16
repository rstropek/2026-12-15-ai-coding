import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { lockScreen } from "@/test/browser";
import { circle, roundOf } from "@/test/fixtures";
import {
  button,
  newUser,
  renderGame,
  savedRound,
  title,
} from "@/test/renderGame";

const family = roundOf(["Oma", "Papa", "Anna"], [["Oma", "exclude", "Anna"]]);
const drawn = circle(roundOf(["Oma", "Papa", "Anna"]));
const user = newUser();

async function openOrganisation(opened: string[] = []) {
  const view = renderGame({ ...drawn, opened });
  await user.click(button("Organisation"));
  return view;
}

const sheet = () => screen.getByRole("alertdialog");
const overviewRows = () =>
  screen
    .queryAllByRole("listitem")
    .map((item) => item.textContent)
    .filter((text) => text?.includes("beschenkt"));

describe("the overview", () => {
  it("needs a confirmation and can be hidden again", async () => {
    await openOrganisation(["p0"]);
    await user.click(button("Übersicht anzeigen"));
    expect(sheet()).toHaveAccessibleName(
      "Achtung, Spoiler! Wirklich anzeigen?",
    );
    expect(overviewRows()).toEqual([]);

    await user.click(button("Trotzdem anzeigen"));
    expect(overviewRows()).toEqual([
      "Omahat ausgepacktbeschenktPapa",
      "Papanoch nicht dranbeschenktAnna",
      "Annanoch nicht dranbeschenktOma",
    ]);
    expect(button("Wieder verstecken")).toHaveFocus();

    await user.click(button("Wieder verstecken"));
    expect(overviewRows()).toEqual([]);
  });

  it("disappears when the screen is locked", async () => {
    await openOrganisation();
    await user.click(button("Übersicht anzeigen"));
    await user.click(button("Trotzdem anzeigen"));
    lockScreen();
    expect(overviewRows()).toEqual([]);
    expect(title()).toHaveTextContent("Organisation");
  });
});

describe("a question", () => {
  it.each([
    ["the safe answer", () => user.click(button("Lieber nicht"))],
    ["Escape", () => user.keyboard("{Escape}")],
    [
      "a tap beside it",
      () => {
        const veil = sheet().previousElementSibling;
        return user.click(veil as Element);
      },
    ],
  ])("is cancelled by %s and gives the focus back", async (_, cancel) => {
    await openOrganisation();
    await user.click(button("Übersicht anzeigen"));
    expect(within(sheet()).getByRole("heading")).toHaveFocus();
    expect(title().closest("[inert]")).not.toBeNull();

    await cancel();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(title().closest("[inert]")).toBeNull();
    expect(button("Übersicht anzeigen")).toHaveFocus();
    expect(overviewRows()).toEqual([]);
  });

  it("ignores other keys", async () => {
    await openOrganisation();
    await user.click(button("Übersicht anzeigen"));
    await user.keyboard("x");
    expect(sheet()).toBeInTheDocument();
  });
});

describe("a forgotten lot", () => {
  it("is only offered to people who had their turn", async () => {
    await openOrganisation();
    expect(
      screen.getByText("Noch niemand hat ein Geschenk ausgepackt."),
    ).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Oma" }),
    ).not.toBeInTheDocument();
  });

  it("can be opened again, after which the round goes on", async () => {
    await openOrganisation(["p0"]);
    await user.click(button("Oma"));
    expect(sheet()).toHaveAccessibleName("Ist das Handy bei Oma?");
    await user.click(button("Ja, noch einmal öffnen"));
    await user.click(button("Ich bin Oma"));
    await user.click(button("Geschenk auspacken"));
    expect(title()).toHaveTextContent("Du beschenkst Papa");
    await user.click(button("Verstecken und weitergeben"));
    expect(title()).toHaveTextContent("Gib das Handy an Papa");
  });
});

describe("changes after the draw", () => {
  it("discard the lots only after a confirmation", async () => {
    renderGame({ ...family, lots: { p0: "p1", p1: "p2", p2: "p0" } });
    await user.click(button("Organisation"));
    await user.click(button("Ändern"));
    expect(savedRound().lots).not.toBeNull();
    await user.click(button("Lose verwerfen und ändern"));
    expect(title()).toHaveTextContent("Wer macht beim Wichteln mit?");
    expect(title()).toHaveFocus();
    expect(savedRound()).toEqual(family);
  });

  it("start a new round only after a confirmation", async () => {
    await openOrganisation();
    await user.click(button("Neue Runde beginnen"));
    expect(savedRound().people).toHaveLength(3);
    await user.click(button("Löschen und neu beginnen"));
    expect(savedRound().people).toEqual([]);
    expect(button("Noch 3 Personen")).toBeDisabled();
  });
});

it("returns to the round", async () => {
  await openOrganisation(["p0"]);
  await user.click(button("Zurück zur Runde"));
  expect(title()).toHaveTextContent("Gib das Handy an Papa");
});
