import { expect, test } from '@playwright/test';

test('body text uses the bundled Noto Sans KR, and rare letters load only when needed', async ({ page }) => {
  const files: string[] = [];
  page.on('response', (response) => { if (response.url().includes('/fonts/noto-sans-kr/') && response.ok()) files.push(response.url().split('/').pop()!); });
  await page.route('**/api/**', (route) => route.fulfill({ status: 401, json: { success: false, message: '로그인이 필요합니다.' } }));
  await page.goto('/qna');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain('Noto Sans KR');
  expect(files).toContain('NotoSansKR-common.woff2');
  expect(files).not.toContain('NotoSansKR-extended.woff2');

  await page.evaluate(async () => { await document.fonts.load('400 16px "Noto Sans KR"', '뷁'); });
  await expect.poll(() => files.includes('NotoSansKR-extended.woff2')).toBe(true);
});
