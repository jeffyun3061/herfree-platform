import { expect, test, type Page } from '@playwright/test';

const boards = [
  { id: 1, name: '공지', boardType: 'NOTICE' },
  { id: 2, name: '자유게시판', boardType: 'FREE' },
];

function post(id: number, boardType = 'FREE') {
  return {
    id, boardId: boardType === 'NOTICE' ? 1 : 2, boardName: boardType === 'NOTICE' ? '공지' : '자유게시판', boardType,
    title: `${boardType === 'NOTICE' ? '공지' : '이야기'} ${id}`, contentPreview: '', authorNickname: '익명', viewCount: 0,
    commentCount: 1, reactionCount: 2, createdAt: '2026-12-20T01:00:00Z', isMyPost: false, readable: true, staffReplied: false,
  };
}

type PageSpec = { posts: ReturnType<typeof post>[]; last: boolean; total?: number };

async function fixtures(page: Page, pages: PageSpec[], role?: 'USER') {
  const requested: number[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path === '/api/users/me' && !role) {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, message: '인증이 필요합니다.' }) });
      return;
    }
    let data: unknown = {};
    if (path === '/api/users/me') data = { id: 1, nickname: '회원', email: 'fixture@example.invalid', role, status: 'ACTIVE' };
    else if (path === '/api/boards') data = boards;
    else if (path === '/api/posts' && url.searchParams.get('boardId') === '1') {
      data = { content: [post(900, 'NOTICE')], totalElements: 1, totalPages: 1, number: 0, size: 1, first: true, last: true };
    } else if (path === '/api/posts') {
      const index = Number(url.searchParams.get('page') ?? 0);
      requested.push(index);
      const spec = pages[index] ?? { posts: [], last: true };
      const total = spec.total ?? pages.reduce((sum, p) => sum + p.posts.length, 0);
      data = { content: spec.posts, totalElements: total, totalPages: pages.length, number: index, size: 20, first: index === 0, last: spec.last };
    } else if (path === '/api/journal/public/home-stats') data = { activeMemberCount: 0, postsToday: 0 };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
  });
  return requested;
}

const range = (from: number, count: number, boardType = 'FREE') => Array.from({ length: count }, (_, i) => post(from + i, boardType));

for (const count of [3, 5, 20]) {
  test(`guest feed with ${count} posts shows one login card after the fifth post or at the end`, async ({ page }) => {
    await fixtures(page, [{ posts: range(1, count), last: true }]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/community');
    const rows = page.locator('.community-feed-row');
    await expect(rows).toHaveCount(count);
    const card = page.getByRole('region', { name: '회원 안내' });
    await expect(card).toHaveCount(1);
    await expect(page.getByText('로그인 후 읽을 수 있어요')).toHaveCount(count);
    await expect(page.locator('.community-feed-list a').first()).toHaveAttribute('href', '/login?from=%2Fcommunity%2Fposts%2F1');
    const cardBox = await card.boundingBox();
    const before = await rows.nth(Math.min(count, 5) - 1).boundingBox();
    expect(cardBox!.y).toBeGreaterThan(before!.y);
    if (count > 5) {
      const after = await rows.nth(5).boundingBox();
      expect(after!.y).toBeGreaterThan(cardBox!.y);
    }
    await expect(page.getByRole('button', { name: /이야기 더 보기|마지막 이야기예요/ })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('more button appends the next page and stays focused at the end', async ({ page }) => {
  const requested = await fixtures(page, [{ posts: range(1, 20), last: false }, { posts: range(21, 5), last: true }], 'USER');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/community');
  await expect(page.locator('.community-feed-row')).toHaveCount(20);
  await expect(page.getByRole('region', { name: '회원 안내' })).toHaveCount(0);
  await expect(page.getByText('로그인 후 읽을 수 있어요')).toHaveCount(0);
  await expect(page.getByRole('link', { name: '글쓰기' })).toBeVisible();
  const more = page.getByRole('button', { name: '이야기 더 보기' });
  await more.click();
  await expect(page.locator('.community-feed-row')).toHaveCount(25);
  const end = page.getByRole('button', { name: '마지막 이야기예요' });
  await expect(end).toHaveAttribute('aria-disabled', 'true');
  await expect(end).toBeFocused();
  await expect(page.getByRole('status').filter({ hasText: '이야기 5개를 더 불러왔어요.' })).toHaveCount(1);
  // aria-disabled 버튼이라 직접 눌러도 요청이 더 나가지 않는지 확인한다.
  await end.dispatchEvent('click');
  expect(requested).toEqual([0, 1]);
});

test('a first page made only of notices still lets members reach the next page', async ({ page }) => {
  await fixtures(page, [{ posts: range(1, 20, 'NOTICE'), last: false }, { posts: range(21, 3), last: true }], 'USER');
  await page.goto('/community');
  await expect(page.getByRole('button', { name: '이야기 더 보기' })).toBeVisible();
  await expect(page.locator('.community-feed-row')).toHaveCount(0);
  await expect(page.getByText('아직 글이 없어요')).toHaveCount(0);
  await page.getByRole('button', { name: '이야기 더 보기' }).click();
  await expect(page.locator('.community-feed-row')).toHaveCount(3);
});

test('a feed with only notices shows the empty message', async ({ page }) => {
  await fixtures(page, [{ posts: range(1, 3, 'NOTICE'), last: true }], 'USER');
  await page.goto('/community');
  await expect(page.getByText('아직 글이 없어요')).toBeVisible();
  await expect(page.locator('.community-feed-row')).toHaveCount(0);
});
