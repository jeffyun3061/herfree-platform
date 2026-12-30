import { expect, test } from '@playwright/test';

for (const path of ['/terms', '/privacy']) {
  test(path + ' distinguishes proposed excerpts from the current policy', async ({ page }) => {
    await page.route('**/api/**', route => route.fulfill({ status: 401, json: { success: false } }));
    await page.goto(path);
    await expect(page.getByText('변경 예정(시행일 미정)', { exact: true })).toBeVisible();
    await expect(page.getByText(/각각 최대 60자까지/)).toBeVisible();
    await expect(page.getByText(/내가 쓴 글/).first()).toBeVisible();
    await expect(page.getByText(/본문과 댓글이 비회원에게 공개되고/)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
