import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

export const title = (page: Page) => page.getByRole("heading", { level: 1 });

export async function enterNames(page: Page, names: readonly string[]) {
  for (const name of names) {
    await page.getByRole("textbox").fill(name);
    await button(page, "Dazu").click();
    await expect(button(page, `${name} entfernen`)).toBeVisible();
  }
}

export async function drawLots(page: Page, names: readonly string[]) {
  await page.goto("/");
  await enterNames(page, names);
  await button(page, "Jetzt auslosen").click();
  await expect(title(page)).toHaveText(/^Gib das Handy an/);
}

/** Unwraps the gift and returns whom the person gives to. */
export async function unwrap(page: Page, name: string): Promise<string> {
  await expect(title(page)).toHaveText(`Gib das Handy an ${name}`);
  await button(page, `Ich bin ${name}`).click();
  await button(page, "Geschenk auspacken").click();
  await expect(title(page)).toHaveText(/^Du beschenkst/);
  return (await title(page).innerText()).replace(/^Du beschenkst\s+/, "");
}

export async function takeTurn(page: Page, name: string): Promise<string> {
  const receiver = await unwrap(page, name);
  await button(page, "Verstecken und weitergeben").click();
  return receiver;
}
