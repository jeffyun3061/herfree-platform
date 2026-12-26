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

async function fixtures(page: Page, pages: PageSpec[], role?: 'USER' | 'ADMIN') {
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
    else if (path === '/api/auth/admin-mfa/status') data = { enrolled: true, verified: true, expiresIn: 900 };
    else if (path === '/api/posts' && url.searchParams.get('boardId') === '1') {
      const noticeTotal = Math.max(1, pages.flatMap((p) => p.posts).filter((p) => p.boardType === 'NOTICE').length);
      data = { content: [post(900, 'NOTICE')], totalElements: noticeTotal, totalPages: 1, number: 0, size: 1, first: true, last: true };
    } else if (path === '/api/posts/900') {
      data = { ...post(900, 'NOTICE'), content: '공지 본문', visibility: 'PUBLIC', isAnonymous: false, imageUrl: null, updatedAt: '2026-12-20T01:00:00Z' };
    } else if (path === '/api/posts/900/comments') {
      data = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20, first: true, last: true };
    } else if (path.startsWith('/api/reactions')) {
      data = [];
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
  test(`guest feed with ${count} posts explains login once above an unbroken list`, async ({ page }) => {
    await fixtures(page, [{ posts: range(1, count), last: true }]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/community');
    const rows = page.locator('.community-feed-row');
    await expect(rows).toHaveCount(count);
    const card = page.getByRole('region', { name: '회원 안내' });
    await expect(card).toHaveCount(1);
    await expect(page.getByText('로그인 후 읽을 수 있어요')).toHaveCount(count);
    await expect(page.locator('.community-feed-list a').first()).toHaveAttribute('href', '/login?from=%2Fcommunity%2Fposts%2F1');
    await expect(card.getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login?from=%2Fcommunity');
    await expect(page.locator('.community-feed-list')).toHaveCount(1);
    const cardBox = await card.boundingBox();
    const firstRow = await rows.first().boundingBox();
    expect(cardBox!.y + cardBox!.height).toBeLessThan(firstRow!.y);
    await expect(page.getByRole('button', { name: /이야기 더 보기|마지막 이야기예요/ })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('login invite takes the same space as its placeholder on a small phone', async ({ page }) => {
  await fixtures(page, [{ posts: range(1, 3), last: true }]);
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/users/me', async (route) => {
    await held;
    await route.fallback();
  });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/community');
  const tabs = page.getByRole('button', { name: '전체', exact: true }).or(page.getByRole('tab', { name: '전체', exact: true }));
  await expect(tabs).toBeVisible();
  await expect(page.getByRole('region', { name: '회원 안내' })).toHaveCount(0);
  const before = await tabs.boundingBox();
  release();
  await expect(page.getByRole('region', { name: '회원 안내' })).toBeVisible();
  expect((await tabs.boundingBox())!.y).toBeCloseTo(before!.y, 0);
});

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

test('community shows one main notice and links to the separate notice list', async ({ page }) => {
  await fixtures(page, [{ posts: [...range(1, 3, 'NOTICE'), ...range(21, 3)], last: true }], 'USER');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/community');
  await expect(page.locator('.community-feed-row')).toHaveCount(3);
  await expect(page.getByText('이야기 3개')).toBeVisible();
  await expect(page.getByRole('link', { name: '공지 900' }).locator('visible=true')).toHaveCount(1);
  await expect(page.getByRole('group', { name: '게시판 카테고리' }).getByRole('button', { name: '공지', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: '공지사항 전체보기' }).locator('visible=true').click();
  await expect(page).toHaveURL(/\/notice$/);
  await expect(page.getByRole('heading', { name: '공지사항' })).toBeVisible();
  await page.getByRole('button', { name: '뒤로 가기' }).click();
  await expect(page).toHaveURL(/\/community$/);
});

test('the notice list returns to the page it was opened from', async ({ page }) => {
  await fixtures(page, [{ posts: range(21, 3), last: true }], 'USER');
  for (const from of ['/mypage', '/community', '/community/2']) {
    await page.goto(from);
    await page.getByRole('link', { name: /^공지사항/ }).locator('visible=true').first().click();
    await expect(page).toHaveURL(/\/notice$/);
    // 글을 읽고 목록으로 돌아온 뒤에도 뒤로 가기 한 번이면 온 곳으로 간다.
    await page.getByRole('link', { name: /공지 900/ }).click();
    await expect(page).toHaveURL(/\/community\/posts\/900$/);
    await page.getByRole('button', { name: '공지사항', exact: true }).click();
    await expect(page).toHaveURL(/\/notice$/);
    await page.getByRole('button', { name: '뒤로 가기' }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(from);
  }
});

test('the old notice board address opens the notice list without a redirect loop', async ({ page }) => {
  await fixtures(page, [{ posts: range(21, 3), last: true }], 'USER');
  await page.route('**/api/boards', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.fallback();
  });
  await page.goto('/community/1');
  await expect(page.locator('.community-feed-row')).toHaveCount(0);
  await expect(page).toHaveURL(/\/notice$/);
  await page.getByRole('button', { name: '뒤로 가기' }).click();
  await expect(page).toHaveURL(/\/community$/);
  await expect(page.locator('.community-feed-row')).toHaveCount(3);
});

test('a feed with only notices shows the empty message', async ({ page }) => {
  await fixtures(page, [{ posts: range(1, 3, 'NOTICE'), last: true }], 'USER');
  await page.goto('/community');
  await expect(page.getByText('아직 글이 없어요')).toBeVisible();
  await expect(page.locator('.community-feed-row')).toHaveCount(0);
});

test('previews are shown to members only, even if a response carries them to a guest', async ({ page }) => {
  const withPreview = [{ ...post(1), contentPreview: '본문 첫 줄이에요' }];
  await fixtures(page, [{ posts: withPreview, last: true }]);
  await page.goto('/community');
  await expect(page.locator('.community-feed-row')).toHaveCount(1);
  expect(await page.content()).not.toContain('본문 첫 줄이에요');

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await fixtures(page, [{ posts: withPreview, last: true }], 'USER');
  await page.reload();
  await expect(page.locator('.community-feed-row').getByText('본문 첫 줄이에요')).toBeVisible();
});

test('rows show staff replies and reactions, and leave zero counts out', async ({ page }) => {
  await fixtures(page, [{ posts: [
    { ...post(1), staffReplied: true, reactionCount: 3, commentCount: 2 },
    { ...post(2), reactionCount: 0, commentCount: 0 },
  ], last: true }], 'USER');
  await page.goto('/community');
  const rows = page.locator('.community-feed-row');
  await expect(rows.nth(0)).toContainText('헤르프리가 답했어요');
  await expect(rows.nth(0)).toContainText('공감 3');
  await expect(rows.nth(0)).toContainText('댓글 2');
  await expect(rows.nth(1)).not.toContainText(/공감|댓글|답했어요/);
});

test('members read the Herfree answer in the list, guests only see that it exists', async ({ page }) => {
  const posts = [{ ...post(1), staffReplied: true, commentCount: 2 }, { ...post(2, 'ANONYMOUS_QUESTION'), commentCount: 0 }];
  const reads: string[] = [];
  const serve = async (role?: 'USER') => {
    await fixtures(page, [{ posts, last: true }], role);
    await page.route('**/api/posts/*/comments**', (route) => {
      reads.push(new URL(route.request().url()).pathname);
      const comment = (id: number, authorNickname: string, content: string) => ({ id, postId: 1, authorNickname, content, isAnonymous: false, parentId: null, isMyComment: false, operatorReply: false, createdAt: '2026-12-20T00:00:00Z' });
      return route.fulfill({ json: { success: true, data: { content: [comment(1, '망둥이', '저도 그래요'), comment(2, '헤르프리', '잠부터 푹 주무세요.')], totalElements: 2, totalPages: 1, number: 0, size: 100, first: true, last: true } } });
    });
  };
  const row = page.locator('.community-feed-row').first();
  await serve();
  await page.goto('/community');
  await expect(row).toContainText('헤르프리가 답했어요');
  expect(reads).toEqual([]);

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await serve('USER');
  await page.reload();
  await expect(row).toContainText('잠부터 푹 주무세요.');
  await expect(row).not.toContainText(/헤르프리가 답했어요|저도 그래요/);
  expect(new Set(reads)).toEqual(new Set(['/api/posts/1/comments']));
});

for (const width of [320, 390]) {
  test(`the write invite never covers the list at ${width}px`, async ({ page }) => {
    await fixtures(page, [{ posts: range(1, 8), last: true }], 'USER');
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/community');
    const write = page.getByRole('link', { name: '글쓰기' });
    await expect(write).toHaveCount(1);
    await expect(page.locator('.community-feed-row')).toHaveCount(8);
    await page.evaluate(() => window.scrollTo(0, 400));
    const writeBox = await write.boundingBox();
    const firstRow = await page.locator('.community-feed-row').first().boundingBox();
    expect(writeBox!.y + writeBox!.height).toBeLessThanOrEqual(firstRow!.y);
    expect(writeBox!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test('the write invite waits for the boards and shows only where the member can write', async ({ page }) => {
  await fixtures(page, [{ posts: range(1, 3), last: true }], 'USER');
  let release = () => {};
  const gate = new Promise<void>((resolve) => { release = resolve; });
  let available = boards;
  await page.route('**/api/boards', async (route) => {
    await gate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: available }) });
  });
  await page.goto('/community');
  const write = page.getByRole('link', { name: '글쓰기' });
  await expect(page.getByRole('heading', { name: '커뮤니티', exact: true })).toBeVisible();
  await expect(page.locator('.community-feed-row')).toHaveCount(3);
  await expect(write).toHaveCount(0);
  release();
  await expect(write).toHaveAttribute('href', '/community/write');

  await page.getByRole('link', { name: '공지사항 전체보기' }).locator('visible=true').click();
  await expect(page).toHaveURL(/\/notice$/);
  await expect(write).toHaveCount(0);

  await page.goto('/community/2');
  await expect(write).toHaveAttribute('href', '/community/write?boardId=2');

  available = [boards[0]];
  await page.goto('/community');
  await expect(page.getByRole('link', { name: '공지사항 전체보기' }).locator('visible=true')).toBeVisible();
  await expect(write).toHaveCount(0);
});

test('staff can write from the feed but not into the notice board', async ({ page }) => {
  await fixtures(page, [{ posts: range(1, 3), last: true }], 'ADMIN');
  await page.goto('/community');
  await expect(page.getByRole('link', { name: '글쓰기' })).toHaveCount(1);
  // 공지는 공지사항 화면에서 관리자 화면으로만 올린다.
  await page.goto('/community/1');
  await expect(page).toHaveURL(/\/notice$/);
  await expect(page.getByRole('link', { name: '공지 올리기' }).locator('visible=true')).toHaveAttribute('href', '/admin?tab=notices');

  // 비밀 사연은 운영자가 쓸 수 없으므로 그 게시판만 있으면 글쓰기도 보이지 않는다.
  await page.route('**/api/boards', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data: [boards[0], { id: 3, name: '비밀 사연', boardType: 'SECRET_STORY' }] }) }));
  await page.goto('/community');
  await expect(page.getByRole('link', { name: '공지사항 전체보기' }).locator('visible=true')).toBeVisible();
  await expect(page.getByRole('link', { name: '글쓰기' })).toHaveCount(0);
});
