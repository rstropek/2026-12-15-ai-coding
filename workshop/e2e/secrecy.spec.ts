import { expect, test } from "@playwright/test";
import { button, drawLots, takeTurn, title, unwrap } from "./app";

const FAMILY = ["Oma", "Papa", "Anna"];

test.beforeEach(async ({ page }) => {
  await drawLots(page, FAMILY);
});

test("back covers an open gift, and forward does not open it again", async ({
  page,
}) => {
  await unwrap(page, "Oma");
  await page.goBack();
  await expect(title(page)).toHaveText("Gib das Handy an Oma");
  await page.goForward();
  await expect(title(page)).toHaveText("Gib das Handy an Oma");
});

test("back never shows the previous person's lot", async ({ page }) => {
  await takeTurn(page, "Oma");
  await button(page, "Ich bin Papa").click();
  await expect(title(page)).toHaveText(/^Hallo Papa/);
  await page.goBack();
  await expect(title(page)).toHaveText("Gib das Handy an Papa");
});

test("reloading covers an open gift and keeps the round", async ({ page }) => {
  await takeTurn(page, "Oma");
  const first = await unwrap(page, "Papa");
  await page.reload();
  expect(await unwrap(page, "Papa")).toBe(first);
});

test("leaving the page covers an open gift", async ({ page }) => {
  await unwrap(page, "Oma");
  await page.goto("about:blank");
  await page.goBack();
  await expect(title(page)).toHaveText("Gib das Handy an Oma");
});

test("back leads from Organisation to the round", async ({ page }) => {
  await button(page, "Organisation").click();
  await button(page, "Übersicht anzeigen").click();
  await button(page, "Trotzdem anzeigen").click();
  await page.goBack();
  await expect(title(page)).toHaveText("Gib das Handy an Oma");
});

test("a second tab takes over the round without opening a gift", async ({
  page,
  context,
}) => {
  const second = await context.newPage();
  await second.goto("/");
  await unwrap(page, "Oma");
  await takeTurn(second, "Oma");
  await expect(title(page)).toHaveText("Gib das Handy an Papa");
});
