import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Automated accessibility checks (WCAG 2.1 A/AA). Serious and critical issues fail the build.
// Reduced motion: check the settled UI, not elements caught mid fade-in (that reads as low contrast).
test.use({ contextOptions: { reducedMotion: "reduce" } });
for (const path of ["/", "/vi", "/icons/heart", "/whats-new", "/docs", "/showcase", "/app?category=accessibility&icon=accessibility"]) {
  test(`no serious accessibility issues on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}

test("icon dialog has no serious accessibility issues", async ({ page }) => {
  await page.goto("/?icon=heart");
  await expect(page.getByRole("dialog")).toBeVisible();
  // The other styles load after the dialog opens; check once their buttons have settled.
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(["wcag2a", "wcag2aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

  // The Font tab adds code point buttons and a docs link.
  await page.getByRole("dialog").getByRole("radio", { name: "Font" }).click();
  await expect(page.getByRole("group", { name: "Code point" })).toBeVisible();
  const font = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(font.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.help}`)).toEqual([]);
});
