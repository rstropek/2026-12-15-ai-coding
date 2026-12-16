import { expect, type Page, test } from "@playwright/test";
import { button, drawLots, enterNames, takeTurn, title } from "./app";

const LARGE_FAMILY = [
  "Oma",
  "Opa",
  "Mama",
  "Papa",
  "Anna",
  "Ben",
  "Tante Resi",
  "Onkel Franz",
  "Lena",
  "Maximilian-Alexander",
  "Sophie",
  "Jakob",
  "Uroma Hermine",
  "Emil",
];

/** Nothing sticks out sideways, and nothing except .scroll needs scrolling. */
async function expectToFit(page: Page) {
  const tooLarge = await page.evaluate(() => {
    const sideways = (el: Element) => el.scrollWidth > el.clientWidth + 1;
    const down = (el: Element) => el.scrollHeight > el.clientHeight + 1;
    const found = [...document.querySelectorAll("html, .scroll, .foot")].filter(
      sideways,
    );
    const fixed = [...document.querySelectorAll(".turn-plate, .party")];
    return [...found, ...fixed.filter((el) => sideways(el) || down(el))].map(
      (el) => `${el.tagName}.${el.className}`,
    );
  });
  expect(tooLarge).toEqual([]);
}

for (const [width, height] of [
  [320, 568],
  [360, 640],
  [390, 844],
  [1280, 800],
] as const) {
  test(`a large family fits on ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expectToFit(page);
    await enterNames(page, LARGE_FAMILY);
    await expectToFit(page);
    await button(page, "Jetzt auslosen").click();

    for (const name of LARGE_FAMILY) {
      await expect(title(page)).toHaveText(`Gib das Handy an ${name}`);
      await expectToFit(page);
      await takeTurn(page, name);
    }
    await expect(button(page, "Lied spielen")).toBeInViewport({ ratio: 1 });
    await expectToFit(page);
  });
}

test("the longest names are never cut off on the plate", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const names = ["W".repeat(20), "M".repeat(20), "Maximilian-Alexander"];
  await drawLots(page, names);
  for (const name of names) {
    await expectToFit(page);
    await button(page, `Ich bin ${name}`).click();
    await expectToFit(page);
    await button(page, "Geschenk auspacken").click();
    await expectToFit(page);
    await button(page, "Verstecken und weitergeben").click();
  }
});
