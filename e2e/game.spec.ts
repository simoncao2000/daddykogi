import { pathToFileURL } from "node:url";
import { expect, test as base, type Page } from "@playwright/test";
import { MENU } from "../src/dishes.ts";

// Every test also fails on a script error or a file that does not load.
const test = base.extend<{ noErrors: void }>({
  noErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("response", (response) => response.status() >= 400 && errors.push(`${response.status()} ${response.url()}`));
    await page.clock.install();
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

const mainButton = (page: Page) => page.locator("#main-btn");

/** Opens the game with every other dish learned, so this dish is the one served. */
async function openAt(page: Page, id: string, stars: number) {
  const run = Object.fromEntries(MENU.dishes.map((dish) => [dish.id, dish.id === id ? stars : 3]));
  await page.addInitScript((progress) => {
    Math.random = () => 0.5;
    if (!localStorage.getItem("brokogi-menu-game")) localStorage.setItem("brokogi-menu-game", progress);
  }, JSON.stringify({ run, streak: 0, best: 0 }));
  await page.goto("./");
  await expect(page.locator("#ticket-dish")).toHaveText(MENU.dishes.find((dish) => dish.id === id)!.name);
}

/** Presses the main button, past the time in which the game ignores a double tap. */
async function press(page: Page, label: string) {
  await expect(mainButton(page)).toHaveText(label);
  await page.clock.fastForward(1000);
  await mainButton(page).click();
}

async function pick(page: Page, items: string[]) {
  for (const item of items) {
    // A phone shows one topping group at a time, behind tabs.
    const group = Object.keys(MENU.toppings).find((name) => MENU.toppings[name].includes(item));
    const tab = page.getByRole("tab", { name: group });
    if (group && await tab.isVisible()) await tab.click();
    const button = page.locator("button.ingredient").filter({ has: page.getByText(item, { exact: true }) });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
}

test("a new player studies a dish, and the game saves it as seen", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByText("New dish. Study it, then tap Got it.").filter({ visible: true })).toBeVisible();
  await press(page, "Got it");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("brokogi-menu-game")!));
  expect(Object.values(saved.run)).toEqual([0]);
});

test("a perfect plate earns the last star, and a reload keeps it", async ({ page }) => {
  const total = MENU.dishes.length;
  await openAt(page, "bibimbap", 2);
  await pick(page, ["egg", "black sesame", "green onion"]);
  await press(page, "Next: sides");
  await pick(page, ["kimchi", "miso soup", "gochujang"]);
  await press(page, "Send plate");
  await expect(page.getByRole("heading", { name: "Perfect plate" })).toBeVisible();
  await expect(page.getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
  await expect(page.getByText("Every dish is learned.")).toBeVisible();
  await expect(page.getByText(`${total} of ${total} dishes learned`)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Every dish is learned.")).toBeVisible();
});

test("a wrong plate shows what was missed and extra, and clears the stars", async ({ page }) => {
  await openAt(page, "japchae", 2);
  await pick(page, ["green onion", "lemon"]);
  await press(page, "Next: sides");
  await press(page, "Send plate");
  await expect(page.getByRole("heading", { name: "Fix this plate" })).toBeVisible();
  await expect(page.getByRole("img", { name: "0 of 3 stars" })).toBeVisible();
  await expect(page.locator(".report li")).toHaveText([/white sesame\s*Missed/, /lemon\s*Extra/, /green onion\s*Right/, /None\s*Right/]);
});

test("a dish with no sides question goes from toppings to the result", async ({ page }) => {
  await openAt(page, "kbbq-wings", 0);
  await pick(page, ["green onion", "white sesame"]);
  await press(page, "Send plate");
  await expect(page.getByRole("heading", { name: "Perfect plate" })).toBeVisible();
});

test("a double tap does not send an empty plate, and back keeps the toppings", async ({ page }) => {
  await openAt(page, "bibimbap", 2);
  await pick(page, ["egg"]);
  // The clock stands still, so both taps count as one double tap however slow the machine is.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await mainButton(page).click();
  await mainButton(page).click();
  await expect(mainButton(page)).toHaveText("Send plate");
  await page.clock.fastForward(1000);
  await page.getByRole("button", { name: "Back to toppings" }).click();
  await expect(page.locator("button.ingredient[aria-pressed=true]")).toHaveText("egg");
});

test("Enter works the main button", async ({ page }) => {
  await openAt(page, "bibimbap", 0);
  await page.keyboard.press("Enter");
  await expect(mainButton(page)).toHaveText("Send plate");
});

test("start over clears progress only after a yes", async ({ page }) => {
  const total = MENU.dishes.length;
  await openAt(page, "kbbq-wings", 0);
  // A phone hides Start over while the player builds a plate.
  await press(page, "Send plate");
  const startOver = page.getByRole("button", { name: "Start over" });
  page.once("dialog", (dialog) => dialog.dismiss());
  await startOver.click();
  await expect(page.getByText(`${total - 1} of ${total} dishes learned`)).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await startOver.click();
  await expect(page.getByText(`0 of ${total} dishes learned`)).toBeVisible();
  await expect(mainButton(page)).toHaveText("Got it");
});

test("the built page opens by double-click, without a server", async ({ page }) => {
  await page.goto(pathToFileURL("dist/index.html").href);
  await press(page, "Got it");
  await expect(mainButton(page)).toBeVisible();
});
