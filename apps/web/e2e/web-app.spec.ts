import { expect, test, type Page } from "@playwright/test";

const grid = (page: Page) => page.getByRole("list", { name: "Icons" });
const card = (page: Page, name: string) => grid(page).locator(`[data-name="${name}"]`);

test.beforeEach(async ({ page }) => {
  await page.goto("/app");
  await expect(card(page, "accessibility")).toBeVisible();
});

test("editor bakes size, padding and rotation into the exported SVG", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await card(page, "accessibility").click();
  const editor = page.getByRole("region", { name: "accessibility" });
  await expect(editor).toBeVisible();
  await expect(page).toHaveURL(/\?icon=accessibility/);
  await editor.getByLabel("Size").fill("48");
  await editor.getByLabel("Padding").fill("6");
  await editor.getByLabel("Rotate").fill("90");
  await editor.getByRole("button", { name: "Copy SVG" }).click();
  const svg = await page.evaluate(() => navigator.clipboard.readText());
  expect(svg).toMatch(/^<svg width="48" height="48"/);
  expect(svg).toContain('viewBox="-3 -3 24 24"');
  expect(svg).toContain('transform="rotate(90 9 9)"');
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
});

test("arrow keys move the selection; C collects; collection downloads as ZIP", async ({ page }) => {
  await card(page, "accessibility").click();
  await page.keyboard.press("c");
  await page.keyboard.press("ArrowRight");
  await expect(page).not.toHaveURL(/icon=accessibility/);
  await page.keyboard.press("c");
  await expect(page.getByRole("button", { name: /2 in collection/ })).toBeVisible();
  await page.getByRole("button", { name: /2 in collection/ }).click();
  await expect(grid(page).getByRole("listitem")).toHaveCount(2);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download ZIP" }).first().click();
  expect((await download).suggestedFilename()).toBe("healing-icons.zip");
});

test("search and Ctrl+F", async ({ page }) => {
  await page.keyboard.press("Control+f");
  await expect(page.getByRole("searchbox", { name: "Search icons" })).toBeFocused();
  await page.keyboard.type("hart");
  await expect(grid(page).locator("[data-name]").first()).toHaveAttribute("data-name", "heart");
});

test("edits persist, preview in the grid, and arrow keys don't fill Recently viewed", async ({ page }) => {
  await card(page, "accessibility").click();
  const editor = page.getByRole("region", { name: "accessibility" });
  await editor.getByRole("radio", { name: "2", exact: true }).click();
  await expect(card(page, "accessibility").locator("[stroke-width]").first()).toHaveAttribute("stroke-width", "2");
  await expect(page.getByText("Edits applied to every icon")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.reload();
  await expect(card(page, "accessibility").locator("[stroke-width]").first()).toHaveAttribute("stroke-width", "2");
  await expect(page.getByRole("button", { name: /Recently viewed\s*1/ })).toBeVisible();
  await page.locator("p", { hasText: "Edits applied" }).getByRole("button", { name: "Reset" }).click();
  await expect(page.getByText("Edits applied to every icon")).toHaveCount(0);
});

test("? opens the shortcuts list", async ({ page }) => {
  await page.keyboard.press("?");
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("slow data still renders one page of icons, not all of them", async ({ browser }) => {
  const page = await browser.newPage({ serviceWorkers: "block" });
  await page.route("**/data/*.json", async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goto("/app");
  await expect(card(page, "accessibility")).toBeVisible();
  expect(await grid(page).locator("[data-name]").count()).toBe(240);
  await page.close();
});
