import { expect, test, type Page } from "@playwright/test";

const grid = (page: Page) => page.getByRole("list", { name: "Icons" });
const cell = (page: Page, name: string) => grid(page).getByTitle(name, { exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(grid(page).locator("a").first()).toBeVisible();
});

test("search tolerates typos and ranks the best match first", async ({ page }) => {
  await page.getByRole("searchbox", { name: "Search icons" }).fill("hart");
  await expect(grid(page).locator("a").first()).toHaveAttribute("title", "heart");
  await expect(page).toHaveURL(/\?q=hart/);
});

test("icon dialog: compare styles, navigate, close", async ({ page }) => {
  await cell(page, "accessibility").click();
  const dialog = page.getByRole("dialog", { name: "accessibility" });
  await expect(dialog).toBeVisible();
  // all four style tiles show the icon once the other styles have loaded
  await expect(dialog.getByRole("radiogroup", { name: "Style" }).locator("svg")).toHaveCount(4, { timeout: 15_000 });
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("dialog", { name: "add-above" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("customize and export a PNG", async ({ page }) => {
  await cell(page, "accessibility").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Color color").fill("#e11d48");
  await expect(dialog.locator("pre")).toContainText('color="#e11d48"');
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "PNG" }).click();
  expect((await download).suggestedFilename()).toBe("accessibility@2x.png");
});

test("select icons and download a ZIP", async ({ page }) => {
  await page.getByRole("button", { name: "Select" }).click();
  await cell(page, "abstract-dots").click();
  await cell(page, "accessibility").click();
  await expect(page.getByText("2 selected")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download ZIP" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("healing-icons-outline.zip");
  // ZIP local file header magic
  const stream = await file.createReadStream();
  const first = await new Promise<Buffer>((resolve) => stream.once("data", (b) => resolve(b as Buffer)));
  expect(first.subarray(0, 4).toString("hex")).toBe("504b0304");
});

test("select icons and download a sprite", async ({ page }) => {
  await page.getByRole("button", { name: "Select" }).click();
  await cell(page, "abstract-dots").click();
  await cell(page, "accessibility").click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download an SVG sprite of the selected icons" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("healing-icons-outline-sprite.svg");
  const stream = await file.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  const sprite = Buffer.concat(chunks).toString("utf8");
  expect(sprite).toContain('<symbol id="abstract-dots"');
  expect(sprite).toContain('<symbol id="accessibility"');
});

test("icon dialog shows code for each framework", async ({ page }) => {
  await cell(page, "accessibility").click();
  const dialog = page.getByRole("dialog");
  const frameworks = dialog.getByRole("radiogroup", { name: "Framework" });
  await frameworks.getByRole("radio", { name: "Svelte" }).click();
  await expect(dialog.locator("pre")).toContainText('import AccessibilityIcon from "@healing-icons/svelte/outline/AccessibilityIcon"');
  await frameworks.getByRole("radio", { name: "HTML" }).click();
  await expect(dialog.locator("pre")).toContainText('<healing-icon name="accessibility"></healing-icon>');
});

test("icon dialog: Font tab with ligature, class and code point", async ({ page }) => {
  await cell(page, "accessibility").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("radiogroup", { name: "Framework" }).getByRole("radio", { name: "Font" }).click();
  const pre = dialog.locator("pre");
  await expect(pre).toContainText('import "@healing-icons/font";');
  await expect(pre).toContainText('<i class="hi-font-outline" aria-hidden="true">accessibility</i>');
  await expect(pre).toContainText('<i class="hi-font-outline hi-accessibility" aria-hidden="true"></i>');
  const codePoint = dialog.getByRole("group", { name: "Code point" });
  await expect(codePoint.getByRole("button", { name: "U+E001" })).toBeVisible();
  await expect(codePoint.getByRole("button", { name: "&#xE001;" })).toBeVisible();
  await dialog.getByRole("radiogroup", { name: "Install from" }).getByRole("radio", { name: "CDN" }).click();
  await expect(pre).toContainText(/cdn\.jsdelivr\.net\/npm\/@healing-icons\/font@\d+\.\d+\/dist\/healing-icons\.css/);
  await expect(dialog.getByRole("link", { name: /Install the font/ })).toHaveAttribute("href", "/docs#font");
});

test("docs: icon font section with TTF downloads", async ({ page }) => {
  await page.goto("/docs#font");
  await expect(page.getByRole("heading", { level: 2, name: "Icon font" })).toBeInViewport();
  const downloads = page.locator("#font").getByRole("link", { name: /Download \.ttf/ });
  await expect(downloads).toHaveCount(4);
  await expect(downloads.first()).toHaveAttribute("href", /@healing-icons\/font@[\d.]+\/dist\/healing-icons-outline\.ttf$/);
});

test("command palette opens an icon", async ({ page }) => {
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search icons or commands" }).fill("heart");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "heart" })).toBeVisible();
});

test("command palette over the icon dialog: Esc closes only the palette, focus goes back", async ({ page }) => {
  await cell(page, "accessibility").click();
  const dialog = page.getByRole("dialog", { name: "accessibility" });
  const favorite = dialog.getByRole("button", { name: "Save", exact: true });
  await favorite.focus();
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Command palette" });
  await expect(palette).toBeVisible();
  await page.keyboard.press("Tab"); // stays in the modal palette
  await expect(page.getByRole("combobox", { name: "Search icons or commands" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(palette).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(favorite).toBeFocused();
  // Closing the dialog then quickly opening another icon from the palette keeps the new one open.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search icons or commands" }).fill("heart");
  await page.keyboard.press("Enter");
  const heart = page.getByRole("dialog", { name: "heart" });
  await page.waitForTimeout(400); // longer than the 180 ms exit animation
  await expect(heart).toBeVisible();
  await expect(heart).toBeFocused();
});

test("arrow keys move through the grid", async ({ page }) => {
  await grid(page).locator('a[data-index="0"]').focus();
  await page.keyboard.press("ArrowRight");
  await expect(grid(page).locator('a[data-index="1"]')).toBeFocused();
  await page.keyboard.press("End");
  await expect(grid(page).locator("a:focus")).toHaveAttribute("data-index", /\d+/);
});

test("favorites persist and can be shared", async ({ page }) => {
  await cell(page, "accessibility").click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0); // closed (and ?icon= gone from the URL)
  await page.reload();
  await page.getByRole("navigation", { name: "Categories" }).getByRole("button", { name: /^★ Favorites/ }).click();
  await expect(grid(page).locator("a")).toHaveCount(1);
});

test("theme choice survives a reload", async ({ page }) => {
  const toggle = page.getByRole("banner").getByRole("button", { name: /theme/ });
  await toggle.click(); // system -> light
  await toggle.click(); // light -> dark
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("Vietnamese page @mobile", async ({ page }) => {
  await page.goto("/vi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("icon, 4 kiểu");
  await expect(page.getByRole("searchbox", { name: "Tìm icon" })).toBeVisible();
});

test("docs: table of contents, copy code, language switch @mobile", async ({ page }) => {
  await page.goto("/docs");
  await expect(page.getByRole("heading", { level: 1, name: "Documentation" })).toBeVisible();
  // code blocks and tables scroll inside themselves; the page never scrolls sideways
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: "Angular" }).click();
  await expect(page).toHaveURL(/#angular$/);
  await expect(page.getByRole("heading", { level: 2, name: "Angular" })).toBeInViewport();
  await page.getByRole("banner").getByRole("link", { name: "Tiếng Việt" }).click();
  await expect(page).toHaveURL(/\/vi\/docs$/);
  await expect(page.getByRole("heading", { level: 1, name: "Tài liệu" })).toBeVisible();
});

test("icon page renders and links back @mobile", async ({ page }) => {
  await page.goto("/icons/heart");
  await expect(page.getByRole("heading", { level: 1, name: "heart" })).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Style" }).locator("svg")).toHaveCount(4);
  await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "All icons" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("works offline after the first visit (service worker)", async ({ page, context }) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready; // installed and active
  });
  await page.reload(); // now controlled by the worker: data and assets get cached
  await expect(grid(page).locator("a").first()).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(grid(page).locator("a").first()).toBeVisible();
  await page.getByRole("searchbox", { name: "Search icons" }).fill("heart");
  await expect(grid(page).locator("a").first()).toHaveAttribute("title", "heart");
});

test("showcase renders real icons @mobile", async ({ page }) => {
  await page.goto("/showcase");
  await expect(page.getByRole("heading", { level: 1, name: "Showcase" })).toBeVisible();
  expect(await page.locator("figure svg").count()).toBeGreaterThan(30);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
