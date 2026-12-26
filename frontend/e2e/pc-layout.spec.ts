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
    if (url.pathname === '/api/users/me/activity') data = { totalPosts: 12, symptomPosts: 0, receivedReactions: 34, bookmarkCount: 5, lastPostAt: null, memberSince: '2026-01-01T00:00:00Z' };
    else if (url.pathname === '/api/users/me/account') data = { passwordChangeAvailable: true };
    else if (url.pathname === '/api/users/me/posts') data = { ...paged([post(1, 'FREE'), { ...post(2, 'PRIVATE_CONSULT'), title: '내 문의', staffReplied: false }]), totalPages: 2 };
    else if (url.pathname === '/api/users/me') data = { id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' };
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
  // PC는 네 장이 한 줄, 폰은 옆으로 넘긴다. 제목은 늘 사진 위에 놓인다.
  expect((await box(links.nth(3))).y).toBe((await box(links.nth(0))).y);
  const wide = await box(links.nth(0).locator('img'));
  expect(wide.width / wide.height).toBeCloseTo(4 / 5, 1);
  expect(await noSideScroll(page)).toBe(true);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const [first, second] = [await box(links.nth(0)), await box(links.nth(1))];
    expect(second.y).toBe(first.y);
    // 다음 사진이 살짝 보여야 옆으로 넘길 수 있다는 것을 안다.
    expect(second.x).toBeGreaterThan(first.x + first.width);
    expect(second.x).toBeLessThan(width - 24);
    const title = await box(links.nth(0).getByText(/^칼럼 1 /));
    const photo = await box(links.nth(0).locator('img'));
    expect(title.y).toBeGreaterThan(photo.y);
    expect(title.y + title.height).toBeLessThanOrEqual(photo.y + photo.height);
    await links.nth(3).focus();
    await expect.poll(async () => { const last = await box(links.nth(3)); return last.x >= 0 && last.x + last.width <= width; }).toBe(true);
    expect(await noSideScroll(page)).toBe(true);
  }
});

test('mypage splits into two columns on wide screens and stacks on phones', async ({ page }) => {
  await memberFixtures(page);
  const section = (name: string) => page.getByRole('region', { name, exact: true });
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('/mypage');
  await expect(section('내 활동').getByRole('link', { name: /받은 공감/ })).toContainText('34');
  const stats = page.getByLabel('내 숫자');
  await expect(stats).toContainText('12개');
  expect((await box(section('내 활동'))).x).toBeGreaterThan((await box(stats)).x + (await box(stats)).width);
  expect((await box(section('도움'))).y).toBe((await box(section('설정'))).y);
  expect(await noSideScroll(page)).toBe(true);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect((await box(section('내 활동'))).y).toBeGreaterThan((await box(stats)).y);
    expect((await box(section('도움'))).y).toBeGreaterThan((await box(section('설정'))).y);
    expect((await box(page.getByRole('button', { name: '회원탈퇴' }))).height).toBeGreaterThanOrEqual(44);
    expect(await noSideScroll(page)).toBe(true);
  }
});

test('mypage inner screens keep one title and a back button at every width', async ({ page }) => {
  await memberFixtures(page);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const [path, title] of [['/mypage/posts', '내가 쓴 글'], ['/mypage/account', '회원정보 수정'], ['/mypage/consent', '개인정보 · 동의 관리']] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText([title]);
      await expect(page.getByRole('button', { name: '뒤로 가기' })).toHaveCount(1);
      expect(await noSideScroll(page)).toBe(true);
    }
  }
  // PC에서는 두 묶음이 나란히, 폰에서는 위아래로 온다.
  for (const [path, first, second] of [['/mypage/account', '닉네임 변경', '비밀번호 변경'], ['/mypage/consent', '개인일지 건강정보 처리', '건강정보 통계 활용']] as const) {
    await page.goto(path);
    const [left, right] = [first, second].map((name) => page.getByRole('region', { name, exact: true }));
    await expect(right).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 800 });
    expect((await box(right)).x).toBeGreaterThan((await box(left)).x + (await box(left)).width);
    await page.setViewportSize({ width: 390, height: 800 });
    expect((await box(right)).y).toBeGreaterThan((await box(left)).y + (await box(left)).height);
  }
  await page.goto('/mypage/posts');
  for (const name of ['다음 페이지', '2']) {
    const target = await box(page.getByRole('button', { name, exact: true }));
    expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(44);
  }
  await expect(page.getByRole('listitem').filter({ hasText: '내 문의' })).toContainText('답변 대기');
  await expect(page.getByRole('navigation', { name: '페이지 이동' })).toBeVisible();
  await page.getByRole('button', { name: '뒤로 가기' }).click();
  await expect(page).toHaveURL(/\/mypage$/);
});

test('guests can go back from every mypage inner screen', async ({ page }) => {
  await guestFixtures(page);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/mypage/posts', '/mypage/account', '/mypage/consent']) {
      await page.goto(path);
      await expect(page.getByRole('link', { name: '로그인하기' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await page.getByRole('button', { name: '뒤로 가기' }).click();
      await expect(page).toHaveURL(/\/mypage$/);
    }
  }
});

test('page numbers never overlap the arrows on the narrowest phone', async ({ page }) => {
  await memberFixtures(page);
  await page.route('**/api/users/me/posts?**', (route) => route.fulfill({ json: { success: true, data: { ...paged([post(1, 'FREE')]), totalPages: 10 } } }));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/mypage/posts');
  const nav = page.getByRole('navigation', { name: '페이지 이동' });
  await nav.getByRole('button', { name: '5', exact: true }).click();
  await expect(nav.getByRole('button', { name: '5', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByText('...')).toHaveCount(2);
  // 쪽을 바꾸면 불러오는 동안 쪽 번호가 잠깐 사라졌다 다시 나온다.
  await expect(async () => {
    const boxes = await nav.getByRole('button').evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
    expect(boxes).toHaveLength(9);
    boxes.slice(1).forEach((current, index) => expect(current.left).toBeGreaterThanOrEqual(boxes[index].right - 0.1));
  }).toPass({ timeout: 5_000 });
  expect(await noSideScroll(page)).toBe(true);
});

test('FAQ keeps the topics beside the questions on wide screens and returns to the top of a new topic', async ({ page }) => {
  await guestFixtures(page);
  const topics = page.getByRole('group', { name: 'FAQ 분류' });
  const popular = page.getByRole('region', { name: '가장 많이 찾는 질문' });
  const ask = page.getByRole('region', { name: '직접 물어보기' });
  for (const width of [1024, 1440]) {
    await page.setViewportSize({ width, height: 768 });
    await page.goto('/qna');
    await expect(popular).toBeVisible();
    const [left, right, card] = [await box(topics), await box(popular), await box(ask)];
    expect(left.x + left.width).toBeLessThan(right.x);
    expect(card.x + card.width).toBeLessThan(right.x);
    await expect(ask).toHaveCount(1);
    expect(await noSideScroll(page)).toBe(true);
  }
  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect.poll(async () => page.evaluate(() => window.scrollY)).toBe(1200);
  const held = (await box(topics)).y;
  expect(held).toBeGreaterThan(64);
  expect(held).toBeLessThan(120);
  await topics.getByRole('button', { name: /기초정보/ }).click();
  const heading = page.getByRole('heading', { name: '기초정보' });
  await expect(heading).toBeInViewport();
  const top = (await box(heading)).y;
  expect(top).toBeGreaterThan(64);
  expect(top).toBeLessThan(400);

  // 낮은 화면에서는 옆 칸이 함께 올라가 카드 버튼까지 볼 수 있다.
  await page.setViewportSize({ width: 1024, height: 520 });
  await page.goto('/qna');
  await expect(popular).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect(ask.getByRole('link', { name: '상담문의' })).toBeInViewport({ ratio: 1 });
});

test('FAQ topics scroll sideways on phones, and clearing a search brings the questions back', async ({ page }) => {
  await guestFixtures(page);
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/qna');
    const topics = page.getByRole('group', { name: 'FAQ 분류' });
    const popular = page.getByRole('region', { name: '가장 많이 찾는 질문' });
    expect((await box(topics)).y).toBeLessThan((await box(popular)).y);
    const next = page.getByRole('button', { name: '다음 분류 보기' });
    expect((await box(next)).width).toBeGreaterThanOrEqual(44);
    await next.click();
    await expect.poll(async () => topics.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
    await topics.getByRole('button', { name: /서비스 이용/ }).click();
    await expect(page.getByRole('heading', { name: '서비스 이용' })).toBeVisible();
    await expect(page.getByRole('button', { name: '이전 분류 보기' })).toBeVisible();
    const search = page.getByRole('searchbox', { name: 'FAQ 검색' });
    await search.fill('제왕절개');
    await expect(page.getByRole('region', { name: '검색 결과' })).toBeVisible();
    await page.getByRole('button', { name: '검색어 지우기' }).click();
    await expect(search).toBeFocused();
    await expect(popular).toBeVisible();
    await expect(page.getByRole('region', { name: '직접 물어보기' })).toHaveCount(1);
    expect(await noSideScroll(page)).toBe(true);
  }
});

test('home shows this week, and each past day opens its own record', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T03:00:00Z')); // 목요일 낮 12시(한국)
  await memberFixtures(page);
  const timelineDays = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 11, 11 + index)).toISOString().slice(0, 10);
    return { date, recorded: date !== '2026-12-23', hadSymptoms: date === '2026-12-22', hasProdromal: false, sleepDeficit: false, highStress: false, medicationMissed: false };
  });
  await page.route('**/api/journal/dashboard', (route) => route.fulfill({ json: { success: true, message: 'ok', data: { relapseFreeDays: 3, lastRelapseDate: '2026-12-21', todayRecord: null, recentRelapses: [], timelineDays } } }));
  const week = page.getByRole('region', { name: '이번 주 기록' });
  for (const width of [320, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(week.getByText('이번 주 3일 기록했어요')).toBeVisible();
    await expect(week.getByRole('listitem')).toHaveCount(7);
    await expect(week.getByRole('link')).toHaveCount(4);
    await expect(week.getByRole('link', { name: '12월 24일 목요일 오늘, 기록함' })).toHaveAttribute('aria-current', 'date');
    await expect(week.getByRole('link', { name: '12월 22일 화요일, 증상 기록함' })).toBeVisible();
    for (const link of await week.getByRole('link').all()) {
      expect((await box(link)).height).toBeGreaterThanOrEqual(44);
      expect((await box(link)).width).toBeGreaterThanOrEqual(44);
    }
    expect(await noSideScroll(page)).toBe(true);
  }
  await week.getByRole('link', { name: '12월 23일 수요일, 기록 없음' }).click();
  await expect(page).toHaveURL(/\/record\?date=2026-12-23$/);
});

test('question pills on home open the answer in FAQ for guests and members', async ({ page }) => {
  await guestFixtures(page);
  for (const [index, width] of [390, 1280].entries()) {
    if (index === 1) await memberFixtures(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const pills = page.getByRole('region', { name: '많이 찾는 질문' });
    await expect(pills.getByRole('link')).toHaveCount(4);
    for (const link of await pills.getByRole('link').all()) expect((await box(link)).height).toBeGreaterThanOrEqual(44);
    await pills.getByRole('link', { name: '완치가 가능한가요?' }).click();
    await expect(page.locator('#faq-0-3')).toHaveAttribute('open', '');
  }
});

test('home shows the Herfree answer under an anonymous question to members only', async ({ page }) => {
  const post = { id: 7, boardId: 9, boardName: '익명 고민', boardType: 'ANONYMOUS_QUESTION', title: '확진받고 너무 불안해요', contentPreview: '', authorNickname: '익명', viewCount: 0, commentCount: 2, reactionCount: 0, createdAt: '2026-12-20T00:00:00Z', isMyPost: false, readable: true, staffReplied: true };
  const comment = (id: number, content: string, operatorReply: boolean) => ({ id, postId: 7, authorNickname: '회원', content, isAnonymous: false, parentId: null, isMyComment: false, operatorReply, createdAt: '2026-12-20T00:00:00Z' });
  let reads = 0;
  const serve = async () => {
    await page.route(/\/api\/posts(\?|$)/, (route) => route.fulfill({ json: { success: true, data: paged([post]) } }));
    await page.route('**/api/posts/7/comments**', (route) => {
      reads += 1;
      return route.fulfill({ json: { success: true, data: paged([comment(1, '다른 회원의 댓글', false), comment(2, '누구나 그런 마음이 들어요.', true)]) } });
    });
  };
  const community = page.getByRole('region', { name: '커뮤니티' });
  await page.setViewportSize({ width: 390, height: 800 });
  await guestFixtures(page);
  await serve();
  await page.goto('/');
  await expect(community).toContainText('헤르프리가 답했어요');
  expect(reads).toBe(0);
  await memberFixtures(page);
  await serve();
  await page.goto('/');
  await expect(community).toContainText('누구나 그런 마음이 들어요.');
  await expect(community).not.toContainText('다른 회원의 댓글');
  await expect(community).not.toContainText('헤르프리가 답했어요');
});

test('phone home runs journal, quotes, community, questions, columns', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const audience of [guestFixtures, memberFixtures]) {
    await audience(page);
    await page.goto('/');
    await expect(page.getByRole('region', { name: '커뮤니티' }).getByText('이야기 6', { exact: true })).toBeVisible();
    const journal = audience === guestFixtures ? page.getByRole('heading', { name: '개인 건강일지' }) : page.getByRole('button', { name: /오늘 기록 완료/ });
    const tops = [(await box(journal)).y];
    for (const name of ['오늘의 한마디', '커뮤니티', '많이 찾는 질문', '칼럼']) tops.push((await box(page.getByRole('region', { name, exact: true }))).y);
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  }
});

test('no daily quote touches the label above or the buttons below, even on the narrowest phone', async ({ page }) => {
  await guestFixtures(page);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const section = page.getByRole('region', { name: '오늘의 한마디' });
    await expect(section.getByRole('figure')).toHaveCount(10);
    const gaps = await section.evaluate((node) => {
      const [label] = Array.from(node.querySelectorAll('span')).filter((item) => item.textContent === '오늘의 한마디');
      const button = node.querySelector('button[aria-label^="자동 넘김"]')!;
      return Array.from(node.querySelectorAll('figure')).map((figure) => {
        const text = figure.getBoundingClientRect();
        return Math.min(text.top - label.getBoundingClientRect().bottom, button.getBoundingClientRect().top - text.bottom);
      });
    });
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(0);
  }
});

test('daily quotes turn by themselves, stop on request and loop past the last card', async ({ page }) => {
  await guestFixtures(page);
  await page.clock.install({ time: new Date('2026-12-25T03:00:00Z') });
  const section = page.getByRole('region', { name: '오늘의 한마디' });
  const list = section.getByRole('list', { name: '명언 카드' });
  const front = () => list.evaluate((node) => {
    const [first, second] = Array.from(node.children) as HTMLElement[];
    return Math.round(node.scrollLeft / (second.offsetLeft - first.offsetLeft));
  });
  const settle = async () => { await page.clock.runFor(1000); await page.waitForTimeout(500); await page.clock.runFor(1000); };
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await section.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await settle();
    await expect(list.getByRole('listitem')).toHaveCount(10);
    expect(await front()).toBe(0);
    await page.clock.runFor(8000);
    await expect.poll(front).toBe(1);
    await section.getByRole('button', { name: '자동 넘김 멈추기' }).click();
    await page.mouse.move(0, 0);
    await settle();
    const stopped = await front();
    await page.clock.runFor(20000);
    await page.waitForTimeout(400);
    expect(await front()).toBe(stopped);
    expect((await box(section.getByRole('button', { name: '자동 넘김 켜기' }))).height).toBeGreaterThanOrEqual(44);
    // 마지막 카드 다음은 첫 카드이고, 다음 카드가 늘 옆에 보인다.
    await list.evaluate((node) => { const cards = Array.from(node.children) as HTMLElement[]; node.scrollTo({ left: 10 * (cards[1].offsetLeft - cards[0].offsetLeft), behavior: 'instant' }); });
    await page.waitForTimeout(100);
    await settle();
    expect(await front()).toBe(0);
    await expect(section).toContainText('1 / 10');
    expect(await noSideScroll(page)).toBe(true);
  }
  await section.getByRole('button', { name: '이전 명언' }).click();
  await page.waitForTimeout(700);
  await settle();
  await expect(section).toContainText('10 / 10');
});

test('daily quotes keep turning after a tap on a touch screen', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'touch screens only');
  await guestFixtures(page);
  await page.clock.install({ time: new Date('2026-12-25T03:00:00Z') });
  await page.goto('/');
  const list = page.getByRole('list', { name: '명언 카드' });
  const left = () => list.evaluate((node) => node.scrollLeft);
  await list.scrollIntoViewIfNeeded();
  await page.clock.runFor(1000);
  await list.tap();
  await page.clock.runFor(500);
  const before = await left();
  await page.clock.runFor(8000);
  await expect.poll(left).not.toBe(before);
});

test('daily quotes wait while a button has keyboard focus and stop when reduced motion turns on', async ({ page }) => {
  await guestFixtures(page);
  await page.clock.install({ time: new Date('2026-12-25T03:00:00Z') });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const section = page.getByRole('region', { name: '오늘의 한마디' });
  const list = section.getByRole('list', { name: '명언 카드' });
  const left = () => list.evaluate((node) => node.scrollLeft);
  await section.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await page.clock.runFor(1000);

  await list.focus();
  await page.keyboard.press('Tab');
  await expect(section.getByRole('button', { name: '이전 명언' })).toBeFocused();
  await page.clock.runFor(20000);
  await page.waitForTimeout(400);
  expect(await left()).toBe(0);

  await section.getByRole('button', { name: '이전 명언' }).blur();
  await page.clock.runFor(9000);
  await expect.poll(left).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(section.getByRole('button', { name: '자동 넘김 켜기' })).toBeVisible();
});
