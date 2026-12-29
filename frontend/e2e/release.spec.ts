import {
  expect,
  request as playwrightRequest,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { verifyIfIsolatedRelease } from './support/isolated-release-target';
import {
  expectedMutationBackendEnvironment,
  mutationEnvironmentEnabled,
} from './support/mutation-environment';

const baseURL = process.env.PLAYWRIGHT_BASE_URL?.trim() || 'http://127.0.0.1:3100';
const stagingApiURL = process.env.STAGING_API_URL?.trim().replace(/\/$/, '');
const origin = new URL(baseURL).origin;
const mutationEnabled = mutationEnvironmentEnabled(baseURL);
const expectedBackendEnvironment = expectedMutationBackendEnvironment(baseURL);
const expectedReadOnlyBackendEnvironment =
  new URL(baseURL).hostname === '127.0.0.1' && process.env.E2E_LOCAL_H2 === 'true' && !mutationEnabled
    ? 'test'
    : new Set(['https://www.herpfree.co.kr', 'https://herpfree.co.kr']).has(origin)
      ? 'prod'
      : expectedBackendEnvironment;
const basicAuthUsername = process.env.E2E_HTTP_USERNAME?.trim();
const basicAuthPassword = process.env.E2E_HTTP_PASSWORD?.trim();
const httpCredentials = basicAuthUsername && basicAuthPassword
  ? { username: basicAuthUsername, password: basicAuthPassword }
  : undefined;

test.beforeEach(() => {
  if (process.env.ISOLATED_RELEASE_SHARE_QA === 'true') test.setTimeout(180_000);
  verifyIfIsolatedRelease();
});

type Envelope<T> = { success: boolean; message: string; data: T };
type TestAccount = {
  api: APIRequestContext;
  email: string;
  csrfToken: string;
  user: {
    userId: number;
    nickname: string;
    role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  };
};

async function data<T>(response: Awaited<ReturnType<APIRequestContext['get']>>): Promise<T> {
  expect(response.ok(), await response.text()).toBeTruthy();
  const body = (await response.json()) as Envelope<T>;
  expect(body.success).toBe(true);
  return body.data;
}

async function newApiContext(): Promise<APIRequestContext> {
  return playwrightRequest.newContext({
    baseURL,
    extraHTTPHeaders: { Origin: origin },
    httpCredentials,
  });
}

async function assertMutationBackend(api: APIRequestContext): Promise<void> {
  const health = await data<{ status: string; environment: string }>(await api.get('/api/health'));
  expect(health.status).toBe('UP');
  expect(health.environment).toBe(expectedBackendEnvironment);
}

async function signupAndLogin(suffix: string): Promise<TestAccount> {
  const api = await newApiContext();
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const email = `e2e-${suffix}-${unique}@example.invalid`;
  const password = 'E2e-Test-Password!4829';
  const nickname = `e2e${suffix.slice(0, 5)}${unique.slice(-9)}`.slice(0, 20);

  try {
    await assertMutationBackend(api);
    const signup = await api.post('/api/auth/signup', {
      data: {
        email,
        password,
        nickname,
        agreeTerms: true,
        agreePrivacy: true,
        agreeSensitive: true,
        agreeAge: true,
        agreeMarketing: false,
        agreeHealthStatistics: false,
      },
    });
    expect(signup.status(), await signup.text()).toBe(201);

    const login = await api.post('/api/auth/login', { data: { email, password } });
    const loginData = await data<{
      userId: number;
      nickname: string;
      role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
      accessToken?: unknown;
    }>(login);
    expect(loginData.accessToken).toBeUndefined();

    const state = await api.storageState();
    const accessCookie = state.cookies.find((cookie) => cookie.name.endsWith('herfree-access'));
    const csrfCookie = state.cookies.find((cookie) => cookie.name.endsWith('herfree-csrf'));
    expect(accessCookie?.httpOnly).toBe(true);
    expect(csrfCookie?.value).toBeTruthy();

    const me = await api.get('/api/users/me');
    const currentUser = await data<{ id: number; nickname: string; role: TestAccount['user']['role'] }>(me);
    expect(currentUser.id).toBe(loginData.userId);

    return {
      api,
      email,
      csrfToken: csrfCookie!.value,
      user: {
        userId: currentUser.id,
        nickname: currentUser.nickname,
        role: currentUser.role,
      },
    };
  } catch (error) {
    await api.dispose();
    throw error;
  }
}

function csrf(account: TestAccount) {
  return { 'X-Herfree-CSRF': account.csrfToken };
}

async function useAccountOnPage(page: Page, account: TestAccount): Promise<void> {
  const state = await account.api.storageState();
  await page.context().clearCookies();
  await page.context().addCookies(state.cookies);
  await page.addInitScript(() => {
    window.sessionStorage.removeItem('accessToken');
    window.sessionStorage.removeItem('sessionUser');
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
}

async function deleteAccount(account: TestAccount): Promise<void> {
  try {
    verifyIfIsolatedRelease();
    const response = await account.api.delete('/api/users/me', { headers: csrf(account) });
    expect([204, 401, 404], await response.text()).toContain(response.status());
  } finally {
    await account.api.dispose();
  }
}

test.describe('release smoke', () => {
  for (const path of [
    '/',
    '/signup',
    '/login',
    '/community',
    '/journal',
    '/qna',
    '/mypage',
    '/mypage/account',
    '/mypage/received-reactions',
    '/mypage/bookmarks',
    '/notice',
    '/terms',
    '/privacy',
    '/admin',
  ]) {
    test(`${path} renders without a server error`, async ({ page }) => {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response, `${path} did not return a response`).not.toBeNull();
      expect(response!.status(), `${path} returned ${response!.status()}`).toBeLessThan(500);
      await expect(page.locator('body')).toBeVisible();
    });
  }

  test('primary routes load within navigation budget', async ({ page }) => {
    const routes = ['/', '/community', '/journal', '/mypage', '/login', '/qna'];
    const budgetMs = 8_000;

    for (const path of routes) {
      const started = Date.now();
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      const elapsed = Date.now() - started;

      expect(response, `${path} did not return a response`).not.toBeNull();
      expect(response!.status(), `${path} returned ${response!.status()}`).toBeLessThan(500);
      expect(elapsed, `${path} took ${elapsed}ms`).toBeLessThan(budgetMs);
      await expect(page.locator('body')).toBeVisible();
    }
  });

  test('guest home explains the journal first and sends saving and reading to login', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('하루를 적으면달이 하나 떠요');
    await page.getByRole('button', { name: '먹었어요', exact: true }).click();
    await expect(page.getByRole('button', { name: '먹었어요', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: '가입하고 이어 읽기' })).toHaveAttribute('href', '/signup?from=%2Fcommunity');
    await page.getByRole('button', { name: '로그인하고 저장하기' }).click();
    await expect(page).toHaveURL(/\/login\?from=%2Frecord%3Fdate%3D/);
  });

  test('guest community lists public titles and sends reading to login', async ({ page }) => {
    await page.goto('/community', { waitUntil: 'domcontentloaded' });
    const invite = page.getByRole('region', { name: '회원 안내' });
    await expect(invite.getByText('글은 로그인하면 보여요')).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    const rows = page.locator('.community-feed-row');
    await expect(rows.first()).toBeVisible();
    const count = await rows.count();
    await expect(page.locator('.community-feed-list a').first()).toHaveAttribute('href', /^\/login\?from=%2Fcommunity%2Fposts%2F\d+$/);
    await expect(page.getByText('로그인 후 읽을 수 있어요')).toHaveCount(count);
    await expect(page.locator('.community-feed-list')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('FAQ deep link opens the requested item', async ({ page }) => {
    await page.goto('/qna?faq=0-0#faq-0-0');
    await expect(page.locator('#faq-0-0')).toHaveAttribute('open', '');
  });

  test('FAQ filters stay usable after a deep link and browser back', async ({ page }) => {
    await page.goto('/qna?faq=3-3');
    await expect(page.locator('#faq-3-3')).toHaveAttribute('open', '');
    await page.getByRole('group', { name: 'FAQ 분류' }).getByRole('button', { name: /연애고지/ }).click();
    await expect(page.locator('#faq-3-3')).toHaveCount(0);
    await page.getByRole('searchbox', { name: 'FAQ 검색' }).fill('제왕절개');
    await expect(page.locator('#faq-0-6')).toBeVisible();
    await page.goto('/terms');
    await page.goBack();
    await expect(page.locator('#faq-3-3')).toHaveAttribute('open', '');
  });

  test('public API and authorization boundary', async ({ request }) => {
    const home = await request.get('/');
    expect(home.headers()['content-security-policy']).toContain("default-src 'self'");

    // Always exercise the frontend same-origin proxy. Checking only the direct
    // backend URL would miss a broken Amplify -> Spring connection.
    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);
    expect(health.headers()['x-request-id']).toBeTruthy();
    const healthData = await data<{ status: string; environment: string }>(health);
    expect(healthData.status).toBe('UP');
    expect(healthData.environment).toBe(expectedReadOnlyBackendEnvironment);
    const homeStats = await request.get('/api/journal/public/home-stats');
    const homeStatsData = await data<{ activeMemberCount: number; postsToday: number }>(homeStats);
    expect(Object.keys(homeStatsData).sort()).toEqual(['activeMemberCount', 'postsToday']);
    expect(Number.isSafeInteger(homeStatsData.activeMemberCount)).toBe(true);
    expect(homeStatsData.activeMemberCount).toBeGreaterThanOrEqual(0);
    expect(Number.isSafeInteger(homeStatsData.postsToday)).toBe(true);
    expect(homeStatsData.postsToday).toBeGreaterThanOrEqual(0);
    expect(homeStats.headers()['cache-control']).toContain('no-store');
    await data(await request.get('/api/boards'));
    await data(await request.get('/api/posts?page=0&size=5'));
    await data(await request.get('/api/contents?page=0&size=1'));
    await data(await request.get('/api/videos?page=0&size=1'));

    if (stagingApiURL) {
      const backendHealth = await request.get(`${stagingApiURL}/api/health`);
      expect(backendHealth.status()).toBe(200);
    }

    const admin = await request.get('/api/admin/reports');
    expect([401, 403]).toContain(admin.status());
  });
});

test.describe('staging data flow', () => {
  test.skip(!mutationEnabled, 'Set E2E_ALLOW_MUTATION=true only for local or approved staging QA.');

  test('anonymous concern creation, guest search, sharing and comments preserve privacy', async ({ page, request }, testInfo) => {
    const account = await signupAndLogin(`concern-${testInfo.project.name}`);
    let postId: number | undefined;
    try {
      const boards = await data<Array<{ id: number; boardType: string }>>(await account.api.get('/api/boards'));
      const board = boards.find(item => item.boardType === 'ANONYMOUS_QUESTION');
      expect(board).toBeTruthy();
      const title = `E2E anonymous concern ${Date.now()}`;
      const payload = { boardId: board!.id, title, content: 'Temporary public experience for staging verification.', isAnonymous: false, visibility: 'PUBLIC' };
      const rejected = await account.api.post('/api/posts', { headers: csrf(account), data: payload });
      expect(rejected.status()).toBe(400);
      const created = await data<{ id: number; authorNickname: string; isAnonymous: boolean }>(await account.api.post('/api/posts', { headers: csrf(account), data: { ...payload, publicDisclosureAccepted: true } }));
      postId = created.id;
      expect(created.isAnonymous).toBe(true);
      expect(created.authorNickname).not.toBe(account.user.nickname);
      expect(created).not.toHaveProperty('authorIpMasked');
      expect((await request.get(`/api/posts/${postId}`)).status()).toBe(404);
      const member = await data<{ authorNickname: string }>(await account.api.get(`/api/posts/${postId}`));
      expect(member.authorNickname).toBe('익명(나)');
      expect(member).not.toHaveProperty('authorIpMasked');
      const search = await data<{ content: Array<{ id: number }> }>(await request.get(`/api/posts?boardId=${board!.id}&keyword=${encodeURIComponent(title)}&page=0&size=20`));
      expect(search.content.some(item => item.id === postId)).toBe(false);
      const preview = await data<Record<string, unknown>>(await request.get(`/api/posts/${postId}/share-preview`));
      expect(preview.title).toBe(title);
      expect(preview.description).toBe('로그인 후 게시글을 확인해 주세요.');
      expect(Object.keys(preview).sort()).toEqual(['boardType', 'description', 'id', 'title']);
      await data(await account.api.post(`/api/posts/${postId}/comments`, { headers: csrf(account), data: { content: 'Temporary anonymous experience.', isAnonymous: false } }));
      expect((await request.get(`/api/posts/${postId}/comments`)).status()).toBe(404);
      const comments = await data<{ content: Array<{ authorNickname: string; operatorReply: boolean }> }>(await account.api.get(`/api/posts/${postId}/comments`));
      expect(comments.content).toEqual(expect.arrayContaining([expect.objectContaining({ authorNickname: '익명(나)', operatorReply: false })]));
      await page.context().clearCookies();
      await page.goto(`/community/posts/${postId}`);
      await expect(page.getByRole('link', { name: '로그인하고 보기' })).toBeVisible();
      await expect(page.getByText(account.user.nickname, { exact: true })).toHaveCount(0);
      const html = await request.get(`/community/posts/${postId}`, { headers: { 'User-Agent': 'kakaotalk-scrap/1.0' } });
      const head = (await html.text()).match(/<head>[\s\S]*?<\/head>/)?.[0] || '';
      const shareTitle = `${Array.from(title).slice(0, 17).join('')}…`;
      expect(head).toContain(`property="og:title" content="${shareTitle}"`);
      expect(head).toContain('property="og:description" content="로그인 후 게시글을 확인해 주세요."');
      expect(head).not.toContain(payload.content);
    } finally {
      verifyIfIsolatedRelease();
      if (postId) expect((await account.api.delete(`/api/posts/${postId}`, { headers: csrf(account) })).status()).toBe(204);
      await deleteAccount(account);
    }
  });

  test('member-only title sharing reveals only the title to guests', async ({ page, request }, testInfo) => {
    const account = await signupAndLogin(`title-${testInfo.project.name}`);
    let postId: number | undefined;
    try {
      const boards = await data<Array<{ id: number; boardType: string }>>(await account.api.get('/api/boards'));
      const board = boards.find(item => item.boardType === 'FREE');
      expect(board).toBeTruthy();
      const title = `E2E member title ${Date.now()}`;
      const privateBody = `E2E member body ${Date.now()} should never appear in guest preview`;
      const created = await data<{ id: number; shareable: boolean }>(await account.api.post('/api/posts', {
        headers: csrf(account),
        data: { boardId: board!.id, title, content: privateBody, isAnonymous: true,
          visibility: 'MEMBERS_ONLY' },
      }));
      postId = created.id;
      expect(created.shareable).toBe(true);

      const preview = await data<{ title: string; description: string }>(
        await request.get(`/api/posts/${postId}/share-preview`));
      expect(preview).toMatchObject({ title, description: '로그인 후 게시글을 확인해 주세요.' });
      expect(JSON.stringify(preview)).not.toContain(privateBody);

      const guestDetail = await request.get(`/api/posts/${postId}`);
      expect([401, 403, 404]).toContain(guestDetail.status());
      expect(await guestDetail.text()).not.toContain(privateBody);

      const html = await request.get(`/community/posts/${postId}`, {
        headers: { 'User-Agent': 'kakaotalk-scrap/1.0' },
      });
      const head = (await html.text()).match(/<head>[\s\S]*?<\/head>/)?.[0] ?? '';
      const shareTitle = Array.from(title).slice(0, 17).join('') + '…';
      expect(head).toContain('property="og:title" content="' + shareTitle + '"');
      expect(head).toContain('로그인 후 게시글을 확인해 주세요.');
      expect(head).not.toContain(privateBody);

      await page.context().clearCookies();
      await page.goto(`/community/posts/${postId}`);
      await expect(page.getByRole('link', { name: '로그인하고 보기' }))
        .toHaveAttribute('href', new RegExp(`from=%2Fcommunity%2Fposts%2F${postId}`));
      await expect(page.getByText(privateBody)).toHaveCount(0);
    } finally {
      verifyIfIsolatedRelease();
      if (postId) expect((await account.api.delete(`/api/posts/${postId}`, { headers: csrf(account) })).status()).toBe(204);
      await deleteAccount(account);
    }
  });

  test('logged-in journal exits the initial loading state', async ({ page }, testInfo) => {
    const account = await signupAndLogin(`journal-${testInfo.project.name}`);

    try {
      await useAccountOnPage(page, account);
      const response = await page.goto('/journal', { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('button', { name: '기록 저장하기' })).toBeVisible({ timeout: 8_000 });
      await expect(page.getByText('개인일지를 준비하는 중...')).toHaveCount(0);
    } finally {
      verifyIfIsolatedRelease();
      await deleteAccount(account);
    }
  });

  test('mypage account menu and security settings keep their intended order', async ({ page }, testInfo) => {
    const account = await signupAndLogin(`account-${testInfo.project.name}`);

    try {
      await useAccountOnPage(page, account);
      await page.goto('/mypage', { waitUntil: 'domcontentloaded' });
      const accountLink = page.getByRole('link', { name: /회원정보 수정/ });
      const receivedLink = page.getByRole('link', { name: /받은 공감/ });
      const bookmarkLink = page.getByRole('link', { name: /스크랩한 글/ });
      const consultLink = page.getByRole('link', { name: /상담문의/ });
      await expect(accountLink).toBeVisible();
      await expect(receivedLink).toBeVisible();
      await expect(bookmarkLink).toBeVisible();
      await expect(consultLink).toBeVisible();

      // 시안 05: 내 활동(받은 공감·스크랩) → 설정(회원정보 수정) → 도움(상담문의)
      const positions = await Promise.all(
        [receivedLink, bookmarkLink, accountLink, consultLink].map(async (item) => (await item.boundingBox())?.y),
      );
      expect(positions.every((value) => value !== undefined)).toBe(true);
      expect(positions[0]!).toBeLessThan(positions[1]!);
      expect(positions[1]!).toBeLessThan(positions[2]!);
      expect(positions[2]!).toBeLessThan(positions[3]!);
      await expect(page.getByRole('link', { name: /문의하기/ })).toHaveCount(0);
      await expect(page.getByRole('button', { name: /동의 철회/ })).toHaveCount(0);

      await accountLink.click();
      await expect(page).toHaveURL(/\/mypage\/account$/);
      await expect(page.getByRole('heading', { name: '닉네임 변경' })).toBeVisible();
      await expect(page.getByLabel('새 닉네임')).toBeVisible();
      await expect(page.getByRole('heading', { name: '비밀번호 변경' })).toBeVisible();
      await expect(page.getByLabel('현재 비밀번호')).toBeVisible();
      await expect(page.locator('#new-password')).toBeVisible();
      await expect(page.getByLabel('새 비밀번호 확인')).toBeVisible();
    } finally {
      verifyIfIsolatedRelease();
      await deleteAccount(account);
    }
  });

  test('consent management keeps both cards and cancelling revocation sends nothing', async ({ page }, testInfo) => {
    const account = await signupAndLogin(`consent-${testInfo.project.name}`);

    try {
      await useAccountOnPage(page, account);
      await page.goto('/mypage', { waitUntil: 'domcontentloaded' });
      await page.getByRole('link', { name: /개인정보 · 동의 관리/ }).click();
      await expect(page).toHaveURL(/\/mypage\/consent$/);
      await expect(page.getByText('개인일지 건강정보 처리', { exact: true })).toBeVisible();
      await expect(page.getByText('건강정보 통계 활용', { exact: true })).toBeVisible();

      const revoke = page.getByRole('button', { name: '동의 철회 및 기록 삭제' });
      await expect(revoke).toBeVisible();
      const consentWrites: string[] = [];
      page.on('request', (request) => {
        if (request.method() !== 'GET' && request.url().includes('consent')) consentWrites.push(`${request.method()} ${request.url()}`);
      });
      await revoke.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByText('개인일지 건강정보 동의 철회')).toBeVisible();
      // 로컬 dev 서버의 Next.js 표시기가 휴대폰 폭에서 취소 버튼을 가려서, 클릭 이벤트를 버튼에 직접 보낸다.
      await dialog.getByRole('button', { name: '취소' }).dispatchEvent('click');
      await expect(dialog).toHaveCount(0);
      await expect(page.getByText('동의 중', { exact: true })).toBeVisible();
      expect(consentWrites).toEqual([]);
    } finally {
      verifyIfIsolatedRelease();
      await deleteAccount(account);
    }
  });

  test('mypage shows written, received-reaction and bookmarked post collections', async ({ page }, testInfo) => {
    const accounts: TestAccount[] = [];
    let owner: TestAccount | undefined;
    let reader: TestAccount | undefined;
    let postId: number | undefined;
    let reactionAdded = false;
    let bookmarkAdded = false;

    try {
      owner = await signupAndLogin(`collections-owner-${testInfo.project.name}`);
      accounts.push(owner);
      reader = await signupAndLogin(`collections-reader-${testInfo.project.name}`);
      accounts.push(reader);

      const boards = await data<Array<{ id: number; boardType: string }>>(await owner.api.get('/api/boards'));
      const board = boards.find((item) => item.boardType === 'FREE');
      expect(board).toBeTruthy();
      const title = `E2E mypage collections ${Date.now()}`;
      const created = await data<{ id: number }>(await owner.api.post('/api/posts', {
        headers: csrf(owner),
        data: {
          boardId: board!.id,
          title,
          content: 'Temporary automated collection verification post.',
          isAnonymous: false,
          visibility: 'PUBLIC',
        },
      }));
      postId = created.id;

      const bookmark = await reader.api.put(`/api/posts/${postId}/bookmark`, {
        headers: csrf(reader),
      });
      expect(bookmark.status(), await bookmark.text()).toBe(200);
      bookmarkAdded = true;

      const reaction = await reader.api.post('/api/reactions', {
        headers: csrf(reader),
        data: { targetType: 'POST', targetId: postId, reactionType: 'EMPATHY' },
      });
      expect(reaction.status(), await reaction.text()).toBe(200);
      reactionAdded = true;

      await useAccountOnPage(page, owner);
      await page.goto('/mypage', { waitUntil: 'domcontentloaded' });
      await page.getByRole('link', { name: /내가 쓴 글/ }).click();
      await expect(page).toHaveURL(/\/mypage\/posts$/);
      await expect(page.getByRole('heading', { name: '내가 쓴 글' })).toBeVisible();
      await expect(page.getByText(title)).toBeVisible();
      await page.getByText(title).click();
      await expect(page).toHaveURL(new RegExp(`/community/posts/${postId}`));
      await page.goto('/mypage', { waitUntil: 'domcontentloaded' });
      await page.getByRole('link', { name: /받은 공감/ }).click();
      await expect(page).toHaveURL(/\/mypage\/received-reactions$/);
      await expect(page.getByRole('heading', { name: '받은 공감' })).toBeVisible();
      await expect(page.getByText(title)).toBeVisible();

      await useAccountOnPage(page, reader);
      await page.goto('/mypage', { waitUntil: 'domcontentloaded' });
      await page.getByRole('link', { name: /스크랩한 글/ }).click();
      await expect(page).toHaveURL(/\/mypage\/bookmarks$/);
      await expect(page.getByRole('heading', { name: '스크랩한 글' })).toBeVisible();
      await expect(page.getByText(title)).toBeVisible();
    } finally {
      verifyIfIsolatedRelease();
      if (reader && bookmarkAdded && postId) {
        await reader.api.delete(`/api/posts/${postId}/bookmark`, { headers: csrf(reader) });
      }
      if (reader && reactionAdded && postId) {
        await reader.api.post('/api/reactions', {
          headers: csrf(reader),
          data: { targetType: 'POST', targetId: postId, reactionType: 'EMPATHY' },
        });
      }
      if (owner && postId) {
        await owner.api.delete(`/api/posts/${postId}`, { headers: csrf(owner) });
      }
      for (const account of accounts.reverse()) {
        await deleteAccount(account);
      }
    }
  });

  test('signup, post, comment, journal and private-board isolation', async ({ request }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'Run destructive flow once.');

    const accounts: TestAccount[] = [];
    let first: TestAccount | undefined;
    let second: TestAccount | undefined;
    let publicPostId: number | undefined;
    let privatePostId: number | undefined;
    let journalId: number | undefined;

    try {
      first = await signupAndLogin('a');
      accounts.push(first);
      second = await signupAndLogin('b');
      accounts.push(second);

      const boards = await data<Array<{ id: number; boardType: string }>>(await first.api.get('/api/boards'));
      const publicBoard = boards.find((board) => board.boardType === 'FREE');
      const privateBoard = boards.find((board) => board.boardType === 'INQUIRY');
      expect(publicBoard).toBeTruthy();
      expect(privateBoard).toBeTruthy();

      const imageUpload = await first.api.post('/api/posts/images/upload', {
        headers: csrf(first),
        multipart: {
          file: {
            name: 'e2e-logo.png',
            mimeType: 'image/png',
            buffer: readFileSync(join(process.cwd(), 'public', 'assets', 'logo-h-mark.png')),
          },
        },
      });
      const uploadedImage = await data<{ imageUrl: string }>(imageUpload);

      const createdPublic = await data<{ id: number; imageUrl: string | null }>(
        await first.api.post('/api/posts', {
          headers: csrf(first),
          data: {
            boardId: publicBoard!.id,
            title: 'E2E release verification',
            content: 'Temporary automated verification post.',
            isAnonymous: false,
            visibility: 'PUBLIC',
            imageUrl: uploadedImage.imageUrl,
          },
        }),
      );
      publicPostId = createdPublic.id;
      expect(createdPublic.imageUrl).toBe(uploadedImage.imageUrl);

      const comment = await second.api.post(`/api/posts/${publicPostId}/comments`, {
        headers: csrf(second),
        data: { content: 'Temporary verification comment.', isAnonymous: false, parentId: null },
      });
      expect(comment.status(), await comment.text()).toBe(201);

      const privateImage = await data<{ imageUrl: string }>(
        await first.api.post('/api/posts/images/upload', {
          headers: csrf(first),
          multipart: {
            file: {
              name: 'e2e-private.png',
              mimeType: 'image/png',
              buffer: readFileSync(join(process.cwd(), 'public', 'assets', 'logo-h-mark.png')),
            },
          },
        }),
      );
      const createdPrivate = await data<{ id: number }>(
        await first.api.post('/api/posts', {
          headers: csrf(first),
          data: {
            boardId: privateBoard!.id,
            title: 'Private E2E verification',
            content: 'This must not be visible to another user.',
            isAnonymous: false,
            visibility: 'MEMBERS_ONLY',
            imageUrl: privateImage.imageUrl,
          },
        }),
      );
      privatePostId = createdPrivate.id;

      const guestImage = await request.get(privateImage.imageUrl);
      expect([400, 404]).toContain(guestImage.status());

      const otherImage = await second.api.get(privateImage.imageUrl);
      expect([400, 404]).toContain(otherImage.status());

      const ownerImage = await first.api.get(privateImage.imageUrl);
      expect(ownerImage.status()).toBe(200);
      expect(ownerImage.headers()['cache-control']).toContain('private');
      expect(ownerImage.headers()['cache-control']).toContain('no-store');

      const forbiddenDetail = await second.api.get(`/api/posts/${privatePostId}`);
      expect([403, 404]).toContain(forbiddenDetail.status());

      const otherPrivateList = await data<{ content: Array<{ id: number }> }>(
        await second.api.get(`/api/posts?boardId=${privateBoard!.id}&page=0&size=20`),
      );
      expect(otherPrivateList.content.some((post) => post.id === privatePostId)).toBe(false);

      const record = await data<{ id: number }>(
        await first.api.post('/api/journal/records', {
          headers: csrf(first),
          data: {
            recordDate: new Date().toISOString().slice(0, 10),
            medicationStatus: 'NORMAL',
            avgSleep: 'H6_7',
            stressLevel: 'MEDIUM',
            hadSymptoms: false,
            prodromalSymptoms: [],
            triggers: [],
            memo: 'Temporary E2E journal record.',
            mood: 'NORMAL',
            supplementTaken: false,
            exerciseDone: false,
          },
        }),
      );
      journalId = record.id;

      const otherJournal = await second.api.get(`/api/journal/records/${journalId}`);
      expect([403, 404]).toContain(otherJournal.status());

      const normalUserAdmin = await first.api.get('/api/admin/reports');
      expect([401, 403]).toContain(normalUserAdmin.status());
    } finally {
      verifyIfIsolatedRelease();
      if (first && journalId) {
        await first.api.delete(`/api/journal/records/${journalId}`, { headers: csrf(first) });
      }
      if (first && privatePostId) {
        await first.api.delete(`/api/posts/${privatePostId}`, { headers: csrf(first) });
      }
      if (first && publicPostId) {
        await first.api.delete(`/api/posts/${publicPostId}`, { headers: csrf(first) });
      }
      for (const account of accounts.reverse()) {
        await deleteAccount(account);
      }
    }
  });
});
