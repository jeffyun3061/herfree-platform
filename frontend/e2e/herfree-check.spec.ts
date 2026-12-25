import { expect, test, type Page } from '@playwright/test';

async function guest(page: Page) {
  const sent: string[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    sent.push(`${url.pathname}${url.search} ${route.request().postData() ?? ''}`);
    if (url.pathname.startsWith('/api/users')) return route.fulfill({ status: 401, json: { success: false, message: '로그인이 필요합니다.' } });
    if (url.pathname === '/api/boards') return route.fulfill({ json: { success: true, data: [] } });
    return route.fulfill({ json: { success: true, data: { content: [], totalElements: 0, totalPages: 0, size: 20, number: 0 } } });
  });
  return sent;
}

test('a guest can take the check without logging in and gets a place to start', async ({ page }) => {
  const sent = await guest(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('region', { name: '헤르페스 이해 테스트' }).getByRole('link').click();
  await expect(page).toHaveURL(/\/check$/);
  const next = async (position: number) => expect(page.getByText(`${position} / 11`, { exact: true })).toBeVisible();

  await next(1);
  await page.getByRole('button', { name: '아니에요' }).click();
  await next(2);
  // 앞 질문으로 돌아가면 골랐던 답이 남아 있고, 다시 고를 수 있다.
  await page.getByRole('button', { name: '이전' }).click();
  await next(1);
  await expect(page.getByRole('button', { name: '아니에요' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '아니에요' }).click();
  for (let position = 2; position <= 10; position += 1) {
    await next(position);
    await page.getByRole('button', { name: '잘 모르겠어요' }).click();
  }
  await next(11);
  await page.getByRole('button', { name: '연애와 고지가 걱정돼요' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('이제 하나씩 알아가면 돼요');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByRole('region', { name: '이해한 정도' })).toContainText('알고 있는 것 1개 · 다시 볼 것 9개');
  await expect(page.getByRole('region', { name: '다시 보면 좋은 것' }).getByRole('listitem')).toHaveCount(9);
  await expect(page.getByRole('region', { name: '먼저 볼 단계' })).toContainText('STEP 6');
  await expect(page.getByRole('link', { name: '상담전화 109' })).toHaveCount(0);
  await expect(page).toHaveURL(/\/check$/);
  // 방문 기록에는 주소만 남고, 고른 답과 고민은 나가지 않는다.
  expect(sent.filter((line) => /고지|unsure|"(yes|no)"/.test(decodeURIComponent(line)))).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toMatch(/unsure|고지/);

  await page.getByRole('region', { name: '먼저 볼 단계' }).getByRole('link', { name: '연애와 고지 질문 보기' }).click();
  await expect(page.getByRole('heading', { name: '연애고지' })).toBeVisible();
});

test('the check fits every width and offers someone to talk to for the heaviest worries', async ({ page }) => {
  await guest(page);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/check');
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    for (let position = 1; position <= 10; position += 1) {
      await expect(page.getByText(`${position} / 11`, { exact: true })).toBeVisible();
      expect(await fits()).toBe(true);
      await page.getByRole('button', { name: '맞아요' }).click();
    }
    await page.getByRole('button', { name: '확진받은 충격이 아직 커요' }).click();
    await expect(page.getByRole('link', { name: '상담전화 109' })).toHaveAttribute('href', 'tel:109');
    expect(await fits()).toBe(true);
  }
});
