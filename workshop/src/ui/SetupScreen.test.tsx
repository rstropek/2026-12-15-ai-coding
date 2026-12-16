import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { scaleStep } from "@/domain/scale";
import { browserStorage } from "@/game/storage";
import { FAMILY, roundOf } from "@/test/fixtures";
import { button, newUser, renderGame, savedRound } from "@/test/renderGame";

const nameField = () => screen.getByRole("textbox");
const names = () => savedRound().people.map((p) => p.name);

describe("names", () => {
  it("are added until the draw is possible", async () => {
    const user = newUser();
    renderGame();
    expect(button("Noch 3 Personen")).toBeDisabled();
    expect(screen.getByText("Platz für Person 3")).toBeVisible();

    await user.type(nameField(), "Oma{Enter}");
    await user.type(nameField(), "Papa");
    await user.click(button("Dazu"));
    expect(button("Noch 1 Person")).toBeDisabled();
    expect(screen.queryByText(/Platz für Person/)).not.toBeInTheDocument();

    await user.type(nameField(), "Anna{Enter}");
    expect(button("Jetzt auslosen")).toBeEnabled();
    expect(screen.getByText("Passt!")).toBeVisible();
    expect(names()).toEqual(["Oma", "Papa", "Anna"]);
  });

  it("keep the focus in the field, so that typing can go on", async () => {
    const user = newUser();
    renderGame();
    await user.type(nameField(), "Oma");
    await user.click(button("Dazu"));
    expect(nameField()).toHaveValue("");
    await waitFor(() => expect(nameField()).toHaveFocus());
  });

  it("sound like the bar they get", async () => {
    const user = newUser();
    const { strike } = renderGame(roundOf(["Oma", "Papa"]));
    await user.type(nameField(), "Anna{Enter}");
    expect(strike).toHaveBeenCalledExactlyOnceWith({ midi: scaleStep(2).midi });
  });

  it.each([
    ["   ", "Bitte gib einen Namen ein."],
    ["oma", "oma ist schon dabei."],
  ])("explain at the field why %j is rejected", async (name, message) => {
    const user = newUser();
    renderGame(roundOf(FAMILY));
    await user.type(nameField(), `${name}{Enter}`);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(nameField()).toBeInvalid();
    expect(nameField()).toHaveAccessibleDescription(message);

    await user.clear(nameField());
    await user.type(nameField(), "Opa{Enter}");
    expect(nameField()).toBeValid();
    expect(names()).toEqual([...FAMILY, "Opa"]);
  });

  it("can be removed, and the focus does not get lost", async () => {
    const user = newUser();
    renderGame(roundOf(FAMILY));
    await user.click(button("Mama entfernen"));
    expect(names()).toEqual(["Oma", "Papa", "Anna", "Ben"]);
    expect(nameField()).toHaveFocus();
  });

  it("change the instrument at a tap", async () => {
    const user = newUser();
    renderGame(roundOf(FAMILY));
    await user.click(button("Instrument von Oma wechseln, jetzt Geige"));
    expect(
      button("Instrument von Oma wechseln, jetzt Gitarre"),
    ).toBeInTheDocument();
  });
});

describe("rules", () => {
  const people = roundOf(FAMILY);
  const choose = async (
    user: ReturnType<typeof newUser>,
    first: string,
    second: string,
  ) => {
    const [one, two] = screen.getAllByRole("combobox");
    await user.selectOptions(one as HTMLElement, first);
    await user.selectOptions(two as HTMLElement, second);
  };

  it("can be added from three people on", () => {
    renderGame(roundOf(["Oma", "Papa"]));
    expect(
      screen.queryByRole("button", { name: "Regel hinzufügen" }),
    ).not.toBeInTheDocument();
  });

  it("add an exclusion", async () => {
    const user = newUser();
    renderGame(people);
    await user.click(button("Regel hinzufügen"));
    expect(screen.getByRole("radio", { name: "Ausschluss" })).toHaveFocus();
    expect(button("Regel speichern")).toBeDisabled();

    await choose(user, "Anna", "Ben");
    await user.click(button("Regel speichern"));
    expect(
      button("Regel entfernen: Anna und Ben ziehen einander nicht"),
    ).toBeInTheDocument();
    expect(button("1 Regel")).toBeInTheDocument();
    expect(savedRound().rules).toEqual([{ type: "exclude", a: "p3", b: "p4" }]);
  });

  it("add a fixed combination", async () => {
    const user = newUser();
    renderGame(people);
    await user.click(button("Regel hinzufügen"));
    await user.click(screen.getByRole("radio", { name: "Fixe Kombination" }));
    expect(screen.getByText("Gilt nur in diese Richtung.")).toBeVisible();
    await choose(user, "Mama", "Papa");
    await user.click(button("Regel speichern"));
    expect(savedRound().rules).toEqual([{ type: "fixed", a: "p1", b: "p2" }]);
  });

  it("explain what is wrong before anything is saved", async () => {
    const user = newUser();
    renderGame(roundOf(FAMILY, [["Anna", "exclude", "Ben"]]));
    await user.click(button("Regel hinzufügen"));
    await choose(user, "Ben", "Ben");
    await user.click(button("Regel speichern"));
    expect(
      screen.getByText("Wähle zwei verschiedene Personen."),
    ).toBeInTheDocument();

    await choose(user, "Ben", "Anna");
    expect(
      screen.queryByText("Wähle zwei verschiedene Personen."),
    ).not.toBeInTheDocument();
    await user.click(button("Regel speichern"));
    expect(screen.getByText("Diese Regel gibt es schon.")).toBeInTheDocument();
    expect(savedRound().rules).toHaveLength(1);
  });

  it("can be cancelled", async () => {
    const user = newUser();
    renderGame(people);
    await user.click(button("Regel hinzufügen"));
    await user.click(button("Abbrechen"));
    expect(button("Jetzt auslosen")).toBeEnabled();
    expect(savedRound().rules).toEqual([]);
  });

  it("close the form when a person leaves who may be selected", async () => {
    const user = newUser();
    renderGame(people);
    await user.click(button("Regel hinzufügen"));
    await choose(user, "Anna", "Ben");
    await user.click(button("Anna entfernen"));
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("block the draw with an explanation until one is removed", async () => {
    const user = newUser();
    renderGame(
      roundOf(FAMILY, [
        ["Anna", "exclude", "Ben"],
        ["Mama", "fixed", "Papa"],
        ["Oma", "fixed", "Papa"],
      ]),
    );
    expect(button("Jetzt auslosen")).toBeDisabled();
    expect(
      screen.getByText(/Mama und Oma sollen beide fix Papa beschenken/),
    ).toBeVisible();
    const marked = screen
      .getAllByRole("listitem")
      .filter((item) => within(item).queryByText("Widerspruch"));
    expect(marked).toHaveLength(2);

    await user.click(button("Regel entfernen: Oma beschenkt Papa"));
    expect(button("Jetzt auslosen")).toBeEnabled();
    expect(screen.queryByText("Widerspruch")).not.toBeInTheDocument();
  });

  it("warn when only one distribution is possible, but allow it", () => {
    renderGame(roundOf(["Mama", "Papa", "Kind"], [["Mama", "fixed", "Papa"]]));
    expect(
      screen.getByText(/Es gibt nur eine mögliche Verteilung/),
    ).toBeVisible();
    expect(button("Jetzt auslosen")).toBeEnabled();
  });
});

it("jumps to names and rules from the footer", async () => {
  const user = newUser();
  renderGame(roundOf(FAMILY));
  await user.click(button("Person dazu"));
  expect(nameField()).toHaveFocus();
  await user.click(button("Regeln"));
  expect(screen.getByRole("heading", { name: "Regeln" })).toHaveFocus();
});

it("says so when the browser does not save the round", () => {
  const storage = { ...browserStorage(), save: () => false };
  renderGame(roundOf(FAMILY), { storage });
  expect(screen.getByText(/Dieser Browser speichert nichts/)).toBeVisible();
});
