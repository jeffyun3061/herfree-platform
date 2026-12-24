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

async function memberFixtures(page: Page) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    const record = {
      id: 5, recordDate: day, hadSymptoms: true, severity: 3, prodromalSymptoms: ['ITCHING'], triggers: [], sleepHours: 7, avgSleep: 'H7_PLUS',
      stressLevel: 'LOW', supplementTaken: true, exerciseDone: false, medicationStatus: 'NORMAL', memo: '', mood: null, createdAt: `${day}T00:00:00Z`, updatedAt: `${day}T00:00:00Z`,
    };
    let data: unknown = null;
    if (url.pathname === '/api/users/me') data = { id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' };
    else if (url.pathname.includes('consent')) data = { agreed: true, agreedAt: '2026-01-01T00:00:00Z' };
    else if (url.pathname === '/api/boards') data = [];
    else if (url.pathname === '/api/posts') data = paged(Array.from({ length: 6 }, (_, i) => post(i + 1, 'FREE')));
    else if (url.pathname === '/api/journal/dashboard') data = { relapseFreeDays: 3, lastRelapseDate: null, todayRecord: record, recentRelapses: [], timelineDays: [] };
    else if (url.pathname.endsWith('/records/month')) data = [record];
    else if (url.pathname.endsWith('/records/by-date')) data = record;
    else if (url.pathname.startsWith('/api/contents') || url.pathname === '/api/journal/records') data = paged([]);
    return route.fulfill({ json: { success: true, message: 'ok', data } });
  });
}

const box = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!;
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('home puts the journal beside the community on wide screens only', async ({ page }) => {
  await memberFixtures(page);
  const journal = page.getByRole('button', { name: /오늘 기록 완료/ });
  const community = page.getByRole('region', { name: '커뮤니티' });
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/');
  await expect(community.getByText('이야기 6', { exact: true })).toBeVisible();
  await expect(journal).toBeVisible();
  expect((await box(community)).x).toBeGreaterThan((await box(journal)).x + (await box(journal)).width);
  expect(await noSideScroll(page)).toBe(true);
  await page.setViewportSize({ width: 390, height: 800 });
  expect((await box(community)).y).toBeGreaterThan((await box(journal)).y);
  expect(await noSideScroll(page)).toBe(true);
});

test('guest home shows the example and the form side by side on wide screens', async ({ page }) => {
  await guestFixtures(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const title = page.getByRole('heading', { name: '개인 건강일지' });
  const form = page.getByRole('region', { name: '개인일지 체험' });
  await expect(form).toBeVisible();
  expect((await box(form)).x).toBeGreaterThan((await box(title)).x + (await box(title)).width);
  expect((await box(page.getByRole('region', { name: '칼럼' }))).y).toBeGreaterThan((await box(form)).y + (await box(form)).height);
});

test('record page sits under the top menu and scrolls with the page on wide screens', async ({ page }) => {
  await memberFixtures(page);
  await page.setViewportSize({ width: 1280, height: 520 });
  await page.goto('/record');
  const save = page.getByRole('button', { name: '수정 저장하기' });
  await expect(save).toBeVisible();
  const menu = page.getByRole('navigation', { name: '주요 메뉴' });
  await expect(menu.getByRole('link', { name: '개인일지' })).toHaveAttribute('aria-current', 'page');
  expect((await box(page.getByRole('button', { name: '기록 화면 닫기' }))).y).toBeGreaterThanOrEqual(64);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 2000);
  await expect(save).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  // 창을 좁히면 폰처럼 화면을 덮고 뒤 화면이 잠기며, 다시 넓히면 풀린다.
  await page.setViewportSize({ width: 800, height: 700 });
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await page.setViewportSize({ width: 1280, height: 700 });
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
  // 좁은 화면에서 기록 화면을 떠나면 잠금도 함께 풀린다.
  await page.setViewportSize({ width: 390, height: 700 });
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('hidden');
  await page.getByRole('button', { name: '기록 화면 닫기' }).click();
  await expect(page).toHaveURL(/\/journal$/);
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('');
});

test('diary keeps the calendar beside the list and opens a record as a window on wide screens', async ({ page }) => {
  await memberFixtures(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/journal?tab=records');
  const list = page.getByRole('group', { name: '기록 필터' });
  const next = page.getByRole('button', { name: '다음 달' });
  await expect(list).toBeVisible();
  expect((await box(list)).x).toBeGreaterThan((await box(next)).x + (await box(next)).width);
  await page.getByRole('button', { name: /재발 기록 보기/ }).click();
  const detail = page.getByRole('dialog', { name: '기록 상세' });
  await expect(detail).toBeVisible();
  await page.setViewportSize({ width: 800, height: 800 });
  await page.mouse.click(40, 400);
  await expect(detail).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.mouse.click(40, 400);
  await expect(detail).toHaveCount(0);
});

test('home shows a picture for every column, with a default picture when none was uploaded', async ({ page }) => {
  await guestFixtures(page);
  const column = (id: number, imageUrl: string | null) => ({ id, authorId: 1, title: `칼럼 ${id} 라이신 영양제, 함량이 높을수록 정말 좋은 걸까? 재발이 잦을 때 살펴볼 것`, content: '본문', imageUrl, category: '생활관리', contentType: 'ADMIN', createdAt: '2026-12-20T00:00:00Z', updatedAt: '2026-12-20T00:00:00Z' });
  await page.route('**/api/contents**', (route) => route.fulfill({ json: { success: true, data: paged([column(1, '/column-one.svg'), column(2, null), column(3, null), column(4, null)]) } }));
  await page.route('**/column-one.svg', (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"/>' }));
  const section = page.getByRole('region', { name: '칼럼' });
  const links = section.getByRole('listitem').getByRole('link');
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/');
  await expect(links).toHaveCount(4);
  await section.scrollIntoViewIfNeeded();
  await expect(links.nth(0).locator('img')).toHaveAttribute('src', '/column-one.svg');
  for (let index = 0; index < 4; index += 1) {
    await expect.poll(() => links.nth(index).locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  }
  await expect(links.nth(1).locator('img')).toHaveAttribute('src', '/assets/bg.png');
  // PC는 네 장이 한 줄, 폰은 한 줄에 하나씩이고 사진이 제목 오른쪽에 온다.
  expect((await box(links.nth(3))).y).toBe((await box(links.nth(0))).y);
  const wide = await box(links.nth(0).locator('img'));
  expect(wide.width / wide.height).toBeCloseTo(16 / 9, 1);
  expect(await noSideScroll(page)).toBe(true);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect((await box(links.nth(1))).y).toBeGreaterThan((await box(links.nth(0))).y);
    const title = await box(links.nth(0).getByText(/^칼럼 1 /));
    expect((await box(links.nth(0).locator('img'))).x).toBeGreaterThanOrEqual(title.x + title.width);
    expect(await noSideScroll(page)).toBe(true);
  }
});
