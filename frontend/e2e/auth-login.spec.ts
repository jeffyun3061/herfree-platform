import { expect, test } from '@playwright/test';
import { mockAuth } from './fixtures/auth';

test.describe('로그인', () => {
  test('다른 화면에서 넘어오면 이유를 맨 위에 보이고, 회원가입 버튼이 돌아갈 화면을 유지한다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/login?from=%2Fjournal%3Ftab%3Drecords');

    const notice = page.getByRole('status').filter({ hasText: '개인일지는 로그인 후 쓸 수 있어요' });
    await expect(notice).toBeVisible();
    const noticeBox = await notice.boundingBox();
    const titleBox = await page.getByRole('heading', { name: '만나서 반가워요' }).boundingBox();
    expect(noticeBox!.y).toBeLessThan(titleBox!.y);

    await expect(page.getByText(/커뮤니티엔\s*닉네임만 보여요/)).toBeVisible();
    await expect(page.getByText(/개인일지는\s*나만 봐요/)).toBeVisible();
    await expect(page.getByText(/친구에게 알려지지/)).toHaveCount(0);
    await expect(page.getByRole('link', { name: /처음이신가요\?\s*1분 만에 회원가입/ })).toHaveAttribute(
      'href',
      '/signup?from=%2Fjournal%3Ftab%3Drecords',
    );
  });

  test('그냥 들어오면 안내 줄이 없고 회원가입은 기본 주소', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: '만나서 반가워요' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
    await expect(page.getByRole('link', { name: /1분 만에 회원가입/ })).toHaveAttribute('href', '/signup');
  });

  test('글에서 넘어와도 열람을 약속하지 않는다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/login?from=%2Fcommunity%2Fposts%2F7');
    await expect(page.getByText('로그인하면 이 글로 돌아가요. 공개 범위에 따라 열람이 제한될 수 있어요.')).toBeVisible();
  });

  test('세션 만료 안내가 있으면 그것만 보인다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/login?from=%2Fjournal&reason=session_expired');
    await expect(page.getByText('로그인이 만료됐어요. 다시 로그인해 주세요.')).toBeVisible();
    await expect(page.getByText(/개인일지는 로그인 후/)).toHaveCount(0);
  });

  test('로그인하면 원래 보던 화면으로 돌아간다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/login?from=%2Fqna%3Fcategory%3D%ED%99%95%EC%A7%84%EC%B4%88%EA%B8%B0');
    await page.getByLabel('이메일', { exact: true }).fill('member@example.com');
    await page.getByLabel('비밀번호', { exact: true }).fill('Herfree-Test!1');
    await page.getByRole('button', { name: '로그인', exact: true }).click();
    await expect(page).toHaveURL(/\/qna\?category=/);
  });

  test('403 개발용 문구 대신 다시 시도 안내를 보인다', async ({ page }) => {
    await mockAuth(page, { login: { status: 403, message: 'Invalid CSRF token.' } });
    await page.goto('/login');
    await page.getByLabel('이메일', { exact: true }).fill('member@example.com');
    await page.getByLabel('비밀번호', { exact: true }).fill('Herfree-Test!1');
    await page.getByRole('button', { name: '로그인', exact: true }).click();
    await expect(page.getByText('잠시 후 다시 시도해 주세요.')).toBeVisible();
    await expect(page.getByText(/Wi-Fi|CSRF|백엔드/)).toHaveCount(0);
  });

  test('정지 계정 안내는 그대로 보인다', async ({ page }) => {
    await mockAuth(page, { login: { status: 403, code: 'SUSPENDED_ACCOUNT', message: '정지된 계정입니다. 운영자에게 문의하세요.' } });
    await page.goto('/login');
    await page.getByLabel('이메일', { exact: true }).fill('member@example.com');
    await page.getByLabel('비밀번호', { exact: true }).fill('Herfree-Test!1');
    await page.getByRole('button', { name: '로그인', exact: true }).click();
    await expect(page.getByText('정지된 계정입니다. 운영자에게 문의하세요.')).toBeVisible();
  });
});

test.describe('소셜 가입 마무리', () => {
  test('닉네임 자동 확인과 동의 4개로 마치고, 건강정보 동의는 false로 보낸다', async ({ page }) => {
    const { sent } = await mockAuth(page);
    await page.goto('/signup/oauth?token=profile-token&from=%2Fqna');

    await expect(page.getByRole('heading', { name: '거의 다 됐어요' })).toBeVisible();
    await expect(page.getByRole('button', { name: '중복확인' })).toHaveCount(0);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.locator('#oauth-signup-nickname')).toBeFocused();

    await page.locator('#oauth-signup-nickname').fill(' 소셜별명 ');
    await page.locator('#oauth-signup-nickname').blur();
    await expect(page.getByText('사용할 수 있는 닉네임이에요')).toBeVisible();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByRole('checkbox', { name: /필수\s*이용약관/ })).toBeFocused();

    await page.getByRole('checkbox', { name: '전체 동의하기' }).check();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page).toHaveURL(/\/qna$/);
    const body = sent.find((r) => r.path === '/api/auth/oauth/complete-profile')?.body;
    expect(body).toMatchObject({
      profileCompletionToken: 'profile-token',
      nickname: '소셜별명',
      agreeTerms: true,
      agreePrivacy: true,
      agreeAge: true,
      agreeMarketing: true,
      agreeSensitive: false,
      agreeHealthStatistics: false,
    });
  });

  test('닉네임이 겹치면(409) 닉네임 칸에 알려준다', async ({ page }) => {
    await mockAuth(page, { completeProfile: { status: 409, message: '이미 사용 중인 닉네임입니다.' } });
    await page.goto('/signup/oauth?token=profile-token');
    await page.locator('#oauth-signup-nickname').fill('겹치는별명');
    await page.getByRole('checkbox', { name: '전체 동의하기' }).check();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByText('이미 사용 중인 닉네임이에요. 다른 별명을 입력해 주세요.')).toBeVisible();
    await expect(page.locator('#oauth-signup-nickname')).toBeFocused();
  });

  test('토큰이 없으면 돌아갈 화면을 유지한 로그인 링크를 보인다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/signup/oauth?from=%2Fjournal');
    await expect(page.getByRole('link', { name: '로그인 화면으로' })).toHaveAttribute('href', '/login?from=%2Fjournal');
  });
});

test.describe('개인일지 첫 동의', () => {
  test('통계 활용(선택)에 체크하면 일지 동의 뒤에 통계 동의를 저장한다', async ({ page }) => {
    const { sent } = await mockAuth(page, { member: true, healthData: { agreed: false } });
    await page.goto('/journal');
    await expect(page.getByRole('heading', { name: '개인일지 이용 동의가 필요해요' })).toBeVisible();
    await page.getByRole('checkbox', { name: /건강정보 통계 활용/ }).check();
    await page.getByRole('button', { name: '확인하고 개인일지 시작하기' }).click();
    await expect.poll(() => sent.map((r) => `${r.method} ${r.path}`)).toEqual(
      expect.arrayContaining(['PATCH /api/users/me/consents/health-data', 'PATCH /api/users/me/consents/health-statistics']),
    );
    const order = sent.map((r) => r.path);
    expect(order.indexOf('/api/users/me/consents/health-data')).toBeLessThan(order.indexOf('/api/users/me/consents/health-statistics'));
  });

  test('체크하지 않으면 통계 동의 API를 부르지 않는다', async ({ page }) => {
    const { sent } = await mockAuth(page, { member: true, healthData: { agreed: false } });
    await page.goto('/record');
    await expect(page.getByRole('heading', { name: '개인일지 이용 동의가 필요해요' })).toBeVisible();
    await page.getByRole('button', { name: '확인하고 개인일지 시작하기' }).click();
    await expect.poll(() => sent.some((r) => r.path === '/api/users/me/consents/health-data')).toBe(true);
    await page.waitForTimeout(300);
    expect(sent.some((r) => r.path === '/api/users/me/consents/health-statistics')).toBe(false);
  });

  test('통계 동의만 실패하면 일지는 열고 따로 알려준다', async ({ page }) => {
    await mockAuth(page, { member: true, healthData: { agreed: false }, statisticsFails: true });
    await page.goto('/journal');
    await page.getByRole('checkbox', { name: /건강정보 통계 활용/ }).check();
    await page.getByRole('button', { name: '확인하고 개인일지 시작하기' }).click();
    await expect(page.getByText(/통계 활용 동의는 저장하지 못했어요/)).toBeVisible();
    await expect(page.getByRole('heading', { name: '개인일지 이용 동의가 필요해요' })).toHaveCount(0);
  });

  test('/record에서 통계 저장과 동의 재조회가 함께 실패해도 안내가 보인다', async ({ page }) => {
    await mockAuth(page, { member: true, healthData: { agreed: false, failRefetch: true }, statisticsFails: true });
    await page.goto('/record');
    await page.getByRole('checkbox', { name: /건강정보 통계 활용/ }).check();
    await page.getByRole('button', { name: '확인하고 개인일지 시작하기' }).click();
    await expect(page.getByText(/통계 활용 동의는 저장하지 못했어요/)).toBeVisible();
  });
});
