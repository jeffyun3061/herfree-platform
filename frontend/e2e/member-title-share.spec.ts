import { expect, test, type Page } from '@playwright/test';

const memberPost = {
  id: 13, boardId: 1, boardName: '자유게시판', title: '회원 글의 공유 제목',
  content: '회원에게만 보여 줄 본문', visibility: 'MEMBERS_ONLY',
  shareable: true, readable: true, isMyPost: true,
  isAnonymous: true, authorNickname: '익명', imageUrl: null, staffReplied: false,
  viewCount: 1, createdAt: '2026-10-25T00:00:00Z', updatedAt: '2026-10-25T00:00:00Z',
};

async function fixture(page: Page, signedIn: boolean, onCreate?: (body: Record<string, unknown>) => void) {
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    let status = 200;
    let data: unknown = null;
    if (path === '/api/users/me') {
      status = signedIn ? 200 : 401;
      data = signedIn ? { id: 7, nickname: '미리보기 사용자', role: 'USER' } : null;
    } else if (path === '/api/boards') {
      data = [{ id: 1, name: '자유게시판', boardType: 'FREE', description: '' }];
    } else if (path === '/api/posts' && method === 'POST') {
      onCreate?.(route.request().postDataJSON());
      status = 201;
      data = memberPost;
    } else if (path === '/api/posts/13') {
      status = signedIn ? 200 : 404;
      data = signedIn ? memberPost : null;
    } else if (path.endsWith('/comments')) {
      data = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 };
    } else if (path.endsWith('/bookmark')) {
      data = { bookmarked: false };
    } else if (path === '/api/reactions/summary') {
      data = { counts: [] };
    }
    await route.fulfill({ status, contentType: 'application/json',
      body: JSON.stringify({ success: status < 400, data, message: '요청을 처리할 수 없습니다.' }) });
  });
}

test('member-only posts explain title-only sharing before submission', async ({ page }, info) => {
  let submitted: Record<string, unknown> | null = null;
  await fixture(page, true, body => { submitted = body; });
  await page.goto('/community/write?boardId=1');
  await expect(page.getByText('비밀글로 작성')).toHaveCount(0);
  await expect(page.getByText('익명으로 작성')).toBeVisible();
  await expect(page.getByText(/각각 최대 60자까지/).first()).toBeVisible();
  await page.getByRole('radio', { name: /회원 공개/ }).check();
  await expect(page.getByText(/각각 최대 60자까지/)).toHaveCount(0);
  await expect(page.getByText(/비회원 홈 미리보기에서 제외돼요/).first()).toBeVisible();
  await expect(page.getByText(/링크를 공유하면 비회원에게도 제목이 표시/).first()).toBeVisible();
  await page.locator('#title').fill('회원 글의 공유 제목');
  await page.getByLabel('본문', { exact: true }).fill('회원에게만 보여 줄 본문');
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.screenshot({ path: info.outputPath('member-title-disclosure.png') });
  await page.locator('button[type=submit]').last().click();
  await page.getByRole('button', { name: '글 등록', exact: true }).click();
  await expect.poll(() => submitted).toMatchObject({
    title: '회원 글의 공유 제목', visibility: 'MEMBERS_ONLY',
  });
});

test('anonymous author choice does not silently change public visibility', async ({ page }) => {
  let submitted: Record<string, unknown> | null = null;
  await fixture(page, true, body => { submitted = body; });
  await page.goto('/community/write?boardId=1');
  await page.locator('#title').fill('익명 공개 글');
  await page.getByLabel('본문', { exact: true }).fill('닉네임만 숨긴 공개 본문');
  await page.getByText('익명으로 작성', { exact: true }).click();
  await expect(page.getByRole('switch', { name: /익명으로 작성/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: /전체 공개/ })).toBeChecked();
  await page.locator('button[type=submit]').last().click();
  await page.getByRole('button', { name: '글 등록', exact: true }).click();
  await expect.poll(() => submitted).toMatchObject({ visibility: 'PUBLIC', isAnonymous: true });
});

test('guest opening a shared title sees the login notice and no body', async ({ page }, info) => {
  await fixture(page, false);
  await page.goto('/community/posts/13');
  await expect(page.getByRole('heading', { name: '로그인이 필요하거나 글을 볼 수 없습니다' })).toBeVisible();
  await expect(page.getByRole('link', { name: '로그인하고 보기' })).toHaveAttribute('href', /from=%2Fcommunity%2Fposts%2F13/);
  await expect(page.getByText('회원에게만 보여 줄 본문')).toHaveCount(0);
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
  await page.screenshot({ path: info.outputPath('member-title-login.png') });
});

test('default off never requests preview consent or exposes its control', async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_GUEST_HOME_PREVIEW === 'true', 'Testing the enabled build');
  await fixture(page, true);
  const calls: string[] = [];
  page.on('request', request => {
    if (request.url().includes('/guest-preview-policy')) calls.push(request.url());
  });
  await page.goto('/community/write?boardId=1');
  await expect(page.getByText(/미리보기는 현재 신청할 수 없어요/).first()).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /비회원에게 공개/ })).toHaveCount(0);
  expect(calls).toEqual([]);
});

test.describe('preview client enabled', () => {
  test.skip(process.env.NEXT_PUBLIC_GUEST_HOME_PREVIEW !== 'true', 'Requires the opt-in frontend build');
  test('new public posts require an independent preview choice', async ({ page }) => {
    let submitted: Record<string, unknown> | null = null;
    await fixture(page, true, body => { submitted = body; });
    await page.route('**/api/posts/guest-preview-policy', route => route.fulfill({ json: { success: true, data: 'home-preview-v1' } }));
    await page.goto('/community/write?boardId=1');
    const consent = page.getByRole('checkbox', { name: /비회원에게 공개/ });
    await expect(consent).not.toBeChecked();
    await consent.check();
    await page.getByRole('radio', { name: /회원 공개/ }).check();
    await expect(consent).toHaveCount(0);
    await page.getByRole('radio', { name: /전체 공개/ }).check();
    await expect(consent).not.toBeChecked();
    await consent.check();
    await page.locator('#title').fill('동의 테스트');
    await page.getByLabel('본문', { exact: true }).fill('선택한 글만 공개합니다');
    await page.locator('button[type=submit]').last().click();
    await page.getByRole('button', { name: '글 등록', exact: true }).click();
    await expect.poll(() => submitted).toMatchObject({guestPreviewVersion:'home-preview-v1'});
  });

  for (const previous of [false, true]) {
    test('author can change preview consent on an existing post ' + previous, async ({ page }) => {
      await fixture(page, true);
      await page.route('**/api/posts/guest-preview-policy', route => route.fulfill({ json: { success: true, data: 'home-preview-v1' } }));
      const data = { ...memberPost, visibility: 'PUBLIC', guestPreviewConsented: previous };
      await page.route('**/api/posts/13', route => route.fulfill({ json: { success: true, data } }));
      await page.goto('/community/write?postId=13');
      const consent = page.getByRole('checkbox', { name: /비회원에게 공개/ });
      await expect(consent).toBeVisible();
      await expect(consent).not.toBeChecked();
      if (!previous) await consent.check();
      else await expect(page.getByText(/이 글은 이전에/)).toBeVisible();
      const sent = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/api/posts/13'));
      await page.locator('button[type=submit]').last().click();
      expect((await sent).postDataJSON().guestPreviewVersion).toBe(previous ? null : 'home-preview-v1');
    });
  }
});
