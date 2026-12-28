import { expect, test, type Page } from '@playwright/test';

const post = {
  id: 7, boardId: 2, boardName: '연애/고지 고민방', boardType: 'RELATIONSHIP', title: '고지 이야기', contentPreview: '언제 말할지 고민이에요', authorNickname: '익명',
  viewCount: 0, commentCount: 1, reactionCount: 0, createdAt: '2026-12-20T01:00:00Z', isMyPost: false, readable: true, staffReplied: true,
};
const pageOf = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0, size: 20, first: true, last: true });

async function fixtures(page: Page, { member = false, failing = '' }: { member?: boolean; failing?: string } = {}) {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const reply = (status: number, data: unknown) => route.fulfill({
      status, contentType: 'application/json', body: JSON.stringify({ success: status < 400, message: '오류', data }),
    });
    if (failing && path === failing) return reply(500, null);
    if (path.startsWith('/api/users/me')) {
      return member ? reply(200, { id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' }) : reply(401, null);
    }
    if (path === '/api/boards') return reply(200, [{ id: 2, name: '연애/고지 고민방', boardType: 'RELATIONSHIP' }]);
    if (path === '/api/posts') return reply(200, pageOf([post]));
    if (path === '/api/contents') return reply(200, pageOf([]));
    return reply(200, {});
  });
}

test('guest search keeps the login notice even without results', async ({ page }) => {
  await fixtures(page);
  await page.goto('/community/search');
  await page.getByRole('textbox', { name: '검색어' }).fill('없는검색어');
  await expect(page.getByRole('heading', { name: /결과가 없어요/ })).toBeVisible();
  await expect(page.getByRole('region', { name: '회원 안내' }).getByRole('link', { name: '로그인하고 검색하기' }))
    .toHaveAttribute('href', '/login?from=%2Fcommunity%2Fsearch');
  await expect(page.getByText('고지 이야기')).toHaveCount(0);
});

test('member search links to posts and marks the found word', async ({ page }) => {
  await fixtures(page, { member: true });
  await page.goto('/community/search');
  await page.getByRole('button', { name: '연애고지' }).click();
  const row = page.getByRole('region', { name: '커뮤니티 검색 결과' }).getByRole('link');
  await expect(row).toHaveAttribute('href', '/community/posts/7');
  await page.getByRole('textbox', { name: '검색어' }).fill('고지');
  await expect(row.locator('mark').first()).toHaveText('고지');
  await expect(page.getByRole('region', { name: '회원 안내' })).toHaveCount(0);
});

test('member-only results disappear as soon as the session ends', async ({ page }) => {
  await fixtures(page, { member: true });
  await page.goto('/community/search');
  await page.getByRole('textbox', { name: '검색어' }).fill('고지');
  await expect(page.locator('a[href="/community/posts/7"]')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('herfree:auth-cleared')));
  await expect(page.getByRole('region', { name: '회원 안내' })).toBeVisible();
  await expect(page.locator('a[href="/community/posts/7"]')).toHaveCount(0);
  await expect(page.getByText('언제 말할지 고민이에요')).toHaveCount(0);
});

test('a failed community search is not shown as an empty result', async ({ page }) => {
  await fixtures(page, { member: true, failing: '/api/posts' });
  await page.goto('/community/search');
  await page.getByRole('textbox', { name: '검색어' }).fill('없는검색어');
  await expect(page.getByText(/커뮤니티 결과를 불러오지 못했어요/)).toBeVisible();
  await expect(page.getByText(/결과가 없어요/)).toHaveCount(0);
});

test('home choices keep a 44px touch area on a narrow phone', async ({ page }) => {
  await fixtures(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const form = page.getByRole('group', { name: '바로 기록하기' });
  await expect(form.getByRole('button', { name: '로그인하고 저장하기' })).toBeEnabled();
  await form.getByRole('button', { name: '증상과 메모도 적기' }).click();
  await form.getByRole('switch', { name: '증상이 있었어요', exact: true }).click();
  const targets = [
    ...['먹었어요', '보통', '심한 정도 3', '과로'].map((name) => form.getByRole('button', { name, exact: true })),
    form.getByRole('switch', { name: '전조증상이 있었어요' }),
    form.getByRole('slider', { name: '잠잔 시간' }),
  ];
  for (const target of targets) await expect.poll(async () => (await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await targets[5].press('ArrowRight');
  await expect(targets[5]).toHaveAttribute('aria-valuetext', '7.5시간');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
