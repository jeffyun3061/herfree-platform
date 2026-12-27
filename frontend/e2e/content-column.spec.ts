import { expect, test } from '@playwright/test';
import { mockColumns } from './fixtures/columns';

test.describe('column list and detail', () => {
  test('list shows counted categories, the pinned starter, the latest column and past rows', async ({ page }) => {
    await mockColumns(page);
    await page.goto('/contents');
    const chips = page.getByRole('group', { name: '칼럼 분류' });
    await expect(chips.getByRole('button', { name: '전체 5' })).toHaveAttribute('aria-pressed', 'true');
    await expect(chips.getByRole('button', { name: '의학정보 2' })).toBeVisible();
    await expect(chips.getByRole('button', { name: /영양관리/ })).toHaveCount(0);

    const pinned = page.getByRole('link', { name: /확진 직후라면 여기부터/ });
    await expect(pinned).toHaveAttribute('href', '/contents/1');
    await expect(page.getByRole('heading', { name: /최신 칼럼/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /#5 왜 끝없이 재발하는가\?/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /지난 칼럼/ })).toContainText('3개');
    await expect(page.locator('ul.hf-card li')).toHaveCount(3);
    const row = page.locator('ul.hf-card li').first();
    for (const width of [1024, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const image = (await row.locator('img').boundingBox())!;
      const title = (await row.getByText(/^#4 /).boundingBox())!;
      expect(image.width / image.height).toBeCloseTo(1.6, 1);
      expect(title.x).toBeGreaterThanOrEqual(image.x + image.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }

    await chips.getByRole('button', { name: '심리케어 2' }).click();
    await expect(page.getByRole('link', { name: /확진 직후라면 여기부터/ })).toHaveCount(0);
    await expect(chips.getByRole('button', { name: '전체 5' })).toBeVisible();
  });

  test('detail renders headings and quotes, shares the link and leads to the journal and community', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await mockColumns(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    });
    await page.goto('/contents/6');
    await expect(page.getByRole('heading', { level: 1, name: '#5 왜 끝없이 재발하는가?' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: '바이러스는 어디에 숨어 있을까' })).toBeVisible();
    await expect(page.locator('blockquote')).toHaveText('"왜 또 재발하는 거지?"');
    await expect(page.getByText('## ')).toHaveCount(0);

    await page.getByRole('button', { name: '칼럼 공유하기' }).click();
    await expect(page.getByRole('status').filter({ hasText: '링크를 복사했어요' })).toBeVisible();

    await expect(page.getByRole('link', { name: '일지 쓰기' })).toHaveAttribute('href', '/journal');
    await expect(page.getByRole('link', { name: /이 글에 대해 이야기 나누기/ })).toHaveAttribute('href', '/community');
    await expect(page.getByText('서비스 이용 문의')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /이전 글.*#4 헤르페스라는 말을/ })).toHaveAttribute('href', '/contents/5');
    await expect(page.getByRole('link', { name: /같은 분류.*#3 라이신/ })).toHaveAttribute('href', '/contents/4');
  });
});
