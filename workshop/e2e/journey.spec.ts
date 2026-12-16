import { expect, test } from "@playwright/test";
import { button, drawLots, enterNames, takeTurn, title } from "./app";

const FAMILY = ["Oma", "Mama", "Papa", "Anna", "Ben"];

test("a family plays a round from the first name to the confetti", async ({
  page,
}) => {
  const requests: string[] = [];
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");
  page.on("request", (request) => requests.push(request.url()));

  await enterNames(page, FAMILY);
  await button(page, "Regel hinzufügen").click();
  await page.getByLabel("Wer?", { exact: true }).selectOption("Anna");
  await page.getByLabel("Und wer noch?").selectOption("Ben");
  await button(page, "Regel speichern").click();
  await button(page, "Regel hinzufügen").click();
  await page.getByText("Fixe Kombination").click();
  await page.getByLabel("Wer schenkt?").selectOption("Mama");
  await page.getByLabel("Wen?").selectOption("Papa");
  await button(page, "Regel speichern").click();
  await button(page, "Jetzt auslosen").click();

  const lots: Record<string, string> = {};
  for (const name of FAMILY) lots[name] = await takeTurn(page, name);

  await expect(title(page)).toHaveText("Alle Lose sind verteilt!");
  expect(Object.values(lots).sort()).toEqual([...FAMILY].sort());
  for (const [giver, receiver] of Object.entries(lots))
    expect(receiver).not.toBe(giver);
  expect(lots.Mama).toBe("Papa");
  expect(lots.Anna).not.toBe("Ben");
  expect(lots.Ben).not.toBe("Anna");

  // The overview has to tell the same story as the gifts.
  await button(page, "Organisation").click();
  await button(page, "Übersicht anzeigen").click();
  await button(page, "Trotzdem anzeigen").click();
  for (const [giver, receiver] of Object.entries(lots))
    await expect(
      page.getByRole("listitem").filter({ hasText: new RegExp(`^${giver}`) }),
    ).toContainText(new RegExp(`beschenkt\\s*${receiver}$`));

  expect(requests, "names and lots stay in the browser").toEqual([]);
  expect(problems).toEqual([]);
});

test.describe("with animations", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the mallet, the gift and the carol play to the end", async ({
    page,
  }) => {
    await drawLots(page, ["Oma", "Papa", "Anna"]);
    for (const name of ["Oma", "Papa", "Anna"]) await takeTurn(page, name);
    await expect(page.locator(".confetti").first()).toBeVisible();
    const party = page.locator(".party");
    await expect(party).toHaveClass(/playing/);
    await expect(party).not.toHaveClass(/playing/, { timeout: 15_000 });
  });
});

test("preparation and first turn work with the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox").focus();
  for (const name of ["Oma", "Papa", "Anna"]) {
    await page.keyboard.type(name);
    await page.keyboard.press("Enter");
    await expect(button(page, `${name} entfernen`)).toBeVisible();
  }
  // The app returns the focus to the name field one frame after adding a name.
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await button(page, "Jetzt auslosen").focus();
  await page.keyboard.press("Enter");
  await expect(title(page)).toHaveText("Gib das Handy an Oma");
  await expect(title(page)).toBeFocused();

  // From the focused heading the next stop is always the one thing to do.
  await page.keyboard.press("Tab");
  await expect(button(page, "Ich bin Oma")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(title(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(button(page, "Geschenk auspacken")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(title(page)).toHaveText(/^Du beschenkst/);
  await page.keyboard.press("Tab");
  await expect(button(page, "Verstecken und weitergeben")).toBeFocused();
});
