import { expect, test, type Page } from '@playwright/test';

const paged = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0, size: 20, first: true, last: true });
const post = (id: number, boardType: string) => ({
  id, boardId: boardType === 'NOTICE' ? 1 : 9, boardType, boardName: boardType === 'NOTICE' ? '공지사항' : '자유게시판',
  title: boardType === 'NOTICE' ? '이용 안내' : `이야기 ${id}`, contentPreview: '', authorNickname: '익명',
  viewCount: 0, commentCount: 0, reactionCount: 0, createdAt: '2026-12-20T00:00:00Z', isMyPost: false, readable: true,
});

async function guestFixtures(page: Page) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith('/api/users')) return route.fulfill({ status: 401, json: { success: false, message: '로그인이 필요합니다.' } });
    let data: unknown = {};
    if (url.pathname === '/api/boards') data = [{ id: 1, name: '공지사항', boardType: 'NOTICE' }, { id: 9, name: '자유게시판', boardType: 'FREE' }];
    else if (url.pathname === '/api/posts') data = url.searchParams.get('boardId') === '1' ? paged([post(90, 'NOTICE')]) : paged(Array.from({ length: 20 }, (_, i) => post(i + 1, 'FREE')));
    else if (url.pathname.startsWith('/api/contents')) data = paged([]);
    return route.fulfill({ json: { success: true, data } });
  });
}

test('wide screens use the top menu, a separate list and a side column', async ({ page }) => {
  await guestFixtures(page);
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/community');
    const menu = page.getByRole('navigation', { name: '주요 메뉴' });
    await expect(menu.getByRole('link', { name: '커뮤니티' })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('navigation', { name: '하단 메뉴' })).toBeHidden();
    await expect(page.getByRole('link', { name: '헤르프리 홈' })).toHaveCount(1);
    await expect(page.locator('.community-feed-row')).toHaveCount(20);
    const side = page.getByRole('complementary', { name: '커뮤니티 안내' });
    await expect(side.getByRole('link', { name: '로그인' })).toBeVisible();
    await expect(side.getByRole('link', { name: '이용 안내' })).toBeVisible();
    await expect(page.getByRole('region', { name: '회원 안내' })).toHaveCount(1);
    const list = await page.locator('.community-screen').boundingBox();
    expect((await side.boundingBox())!.x).toBeGreaterThanOrEqual(list!.x + list!.width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('the top menu stays while scrolling and the full menu covers and locks the page', async ({ page }) => {
  await guestFixtures(page);
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto('/community');
  await expect(page.locator('.community-feed-row')).toHaveCount(20);
  await page.evaluate(() => window.scrollTo(0, 600));
  const menu = page.getByRole('navigation', { name: '주요 메뉴' });
  await expect.poll(async () => (await menu.boundingBox())!.y).toBe(0);
  await page.getByRole('button', { name: '메뉴', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: '전체 메뉴' });
  const box = await dialog.boundingBox();
  expect(box!.y).toBe(0);
  expect(box!.height).toBe(700);
  await expect(dialog.getByRole('link', { name: '상담문의' })).toBeVisible();
  await page.mouse.wheel(0, 400);
  expect(await page.evaluate(() => window.scrollY)).toBe(600);
  await dialog.getByRole('button', { name: '닫기', exact: true }).click();
  await expect(dialog).toHaveCount(0);
});

test('phones and tablets keep the bottom menu and the single column', async ({ page }) => {
  await guestFixtures(page);
  for (const width of [390, 1023]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/community');
    await expect(page.getByRole('navigation', { name: '하단 메뉴' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: '주요 메뉴' })).toHaveCount(0);
    await expect(page.getByRole('complementary', { name: '커뮤니티 안내' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: '회원 안내' })).toBeVisible();
  }
});

test('login keeps its own screen without the top menu', async ({ page }) => {
  await guestFixtures(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/login');
  await expect(page.getByRole('navigation', { name: '주요 메뉴' })).toHaveCount(0);
});
