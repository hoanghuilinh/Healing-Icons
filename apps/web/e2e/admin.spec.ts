import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Read-only admin checks: nothing here uploads, saves or deletes.
// The password comes from the environment (CI) or apps/web/.env.local (local runs).
function adminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  try {
    return readFileSync(".env.local", "utf8").match(/^ADMIN_PASSWORD=(.+)$/m)?.[1]?.trim();
  } catch {
    return undefined;
  }
}

const password = adminPassword();
test.skip(!password, "ADMIN_PASSWORD not configured");

test.beforeEach(async ({ page }) => {
  await page.goto("/admin");
  await page.getByLabel("Mật khẩu").fill(password!);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Tất cả icon/ })).toBeVisible();
});

test("signs in with the password and shows who is signed in", async ({ page }) => {
  await expect(page.getByText("Đăng nhập bằng mật khẩu")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Đăng tải icon" })).toBeVisible();
});

test("an uploaded SVG is checked and normalized before upload", async ({ page }) => {
  const raw = `<?xml version="1.0"?><!-- Generator: Sketch -->
<svg width="24px" height="24px" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>x</title><path d="M2 2h20" fill="none" stroke="#000000" stroke-width="2"/></svg>`;
  await page.locator('input[type="file"]').setInputFiles({ name: "Test Arrow.svg", mimeType: "image/svg+xml", buffer: Buffer.from(raw) });
  await expect(page.getByLabel("Tên icon cho Test Arrow.svg")).toHaveValue("test-arrow");
  await expect(page.getByText(/viewBox 24×24, bộ icon dùng lưới 18×18/)).toBeVisible();
  await expect(page.getByText(/Độ dày nét 2/)).toBeVisible();
  await expect(page.getByText(/Đã chuẩn hóa:/)).toBeVisible();
  // a raster image is blocked
  await page.locator('input[type="file"]').setInputFiles({
    name: "photo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg viewBox="0 0 18 18"><image href="a.png"/></svg>'),
  });
  await expect(page.getByText(/ảnh raster/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Đăng tải 2 icon/ })).toBeDisabled();
});

test("selecting icons shows the bulk actions", async ({ page }) => {
  await page.getByLabel("Chọn abstract-dots").check();
  await expect(page.getByText("Đã chọn 1")).toBeVisible();
  for (const name of ["Chuyển danh mục", "Thêm / bỏ tag", "Đổi tên"]) {
    await expect(page.getByRole("button", { name })).toBeEnabled();
  }
  await page.getByRole("button", { name: "Thêm / bỏ tag" }).click();
  await expect(page.getByPlaceholder("Thêm tag (cách nhau dấu phẩy)")).toBeVisible();
});

test("a wrong password is refused", async ({ browser }) => {
  const page = await browser.newPage();
  await page.goto("/admin");
  await page.getByLabel("Mật khẩu").fill("definitely-wrong");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByText("Sai mật khẩu")).toBeVisible();
  await page.close();
});
