import { expect, test, type Page } from '@playwright/test';

const paged = (content: unknown[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0, size: 20, first: true, last: true });
const post = (id: number, boardType: string, title: string) => ({
  id, boardId: boardType === 'NOTICE' ? 1 : 9, boardType, boardName: boardType === 'NOTICE' ? '공지사항' : '자유게시판', title,
  contentPreview: '', content: '본문', authorNickname: '익명', visibility: 'PUBLIC', isAnonymous: true, imageUrl: null,
  viewCount: 0, commentCount: 0, reactionCount: 0, createdAt: '2026-12-20T00:00:00Z', updatedAt: '2026-12-20T00:00:00Z', isMyPost: false, readable: true,
});

async function open(page: Page, { member = false, notice = '헤르프리를 앱처럼 쓰는 법' } = {}) {
  await page.route('**/api/**', async (route) => {
    const { pathname, searchParams } = new URL(route.request().url());
    const reply = (data: unknown) => route.fulfill({ json: { success: true, message: 'ok', data } });
    if (pathname.startsWith('/api/users') && !member) return route.fulfill({ status: 401, json: { success: false, message: '로그인이 필요합니다.' } });
    if (pathname === '/api/users/me') return reply({ id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' });
    if (pathname === '/api/boards') return reply([{ id: 1, name: '공지사항', boardType: 'NOTICE' }, { id: 9, name: '자유게시판', boardType: 'FREE' }]);
    if (pathname === '/api/posts') return reply(paged(searchParams.get('boardId') === '1' ? [post(44, 'NOTICE', notice)] : [post(7, 'FREE', '이야기')]));
    if (/^\/api\/posts\/\d+$/.test(pathname)) return member ? reply(post(7, 'FREE', '이야기')) : route.fulfill({ status: 404, json: { success: false, message: '게시글을 찾을 수 없습니다.' } });
    if (pathname.endsWith('/bookmark')) return reply({ bookmarked: false });
    if (pathname === '/api/reactions/summary') return reply({ targetType: 'POST', targetId: 7, counts: [] });
    return reply(paged([]));
  });
}

for (const [name, width, height] of [['small phone', 320, 640], ['phone', 390, 844], ['pc', 1440, 900]] as const) {
  for (const member of [true, false]) {
    test(`a post keeps the bottom menu and the way home: ${member ? 'member' : 'guest'}, ${name}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, { member });
      await page.goto('/community/posts/7');
      const nav = page.getByRole('navigation', { name: '하단 메뉴' });
      await expect(nav).toBeInViewport({ ratio: 1 });
      await expect(nav.getByRole('link', { name: '커뮤니티' })).toHaveAttribute('aria-current', 'page');
      if (member) {
        // 끝까지 내렸을 때 마지막 버튼이 메뉴에 가려지지 않는다.
        const send = page.getByRole('button', { name: '댓글 등록' });
        await expect(send).toBeVisible();
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        const [button, bar] = [(await send.boundingBox())!, (await nav.boundingBox())!];
        expect(button.y + button.height).toBeLessThanOrEqual(bar.y);
      }
      await nav.getByRole('link', { name: '홈' }).click();
      await expect(page).toHaveURL(/\/$/);
    });
  }
}

test('a comment being written is not lost by a tap on the menu', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, { member: true });
  await page.goto('/community/posts/7');
  const comment = page.getByRole('textbox', { name: /댓글/ });
  const home = page.getByRole('navigation', { name: '하단 메뉴' }).getByRole('link', { name: '홈' });
  const dialog = page.getByRole('dialog');
  await comment.fill('쓰던 댓글');
  await home.click();
  await expect(dialog).toContainText('쓰던 댓글이 있어요');
  // 좁은 폰에서도 '닫기'가 두 줄로 꺾이지 않는다.
  const close = dialog.getByRole('button', { name: '닫기' });
  expect(await close.evaluate((button) => { const range = document.createRange(); range.selectNodeContents(button); return range.getClientRects().length; })).toBe(1);
  await dialog.getByRole('button', { name: '계속 쓰기' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(comment).toHaveValue('쓰던 댓글');
  await home.click();
  await dialog.getByRole('button', { name: '이동하기' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('without a notice, home leaves no empty space for it', async ({ page }) => {
  await open(page);
  await page.route(/\/api\/posts\?.*boardId=1(&|$)/, (route) => route.fulfill({ status: 500, json: { success: false, message: '오류' } }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /언제쯤 괜찮아질까/ })).toBeVisible();
  await expect(page.locator('[class*="noticeWait"]')).toHaveCount(0);
  await expect(page.getByRole('main').getByRole('link', { name: /^공지/ })).toHaveCount(0);
});

for (const [notice, target] of [['헤르프리를 앱처럼 쓰는 법', '/notice/app'], ['커뮤니티 이용수칙', '/community/posts/44']] as const) {
  test(`home, community and the notice list open the same notice: ${notice}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, { notice });
    for (const path of ['/', '/community', '/notice']) {
      await page.goto(path);
      await expect(page.getByRole('main').getByRole('link', { name: new RegExp(notice) })).toHaveAttribute('href', target);
    }
  });
}
