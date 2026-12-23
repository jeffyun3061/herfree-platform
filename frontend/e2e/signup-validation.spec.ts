import { expect, test, type Page } from '@playwright/test';
import { mockAuth } from './fixtures/auth';

const VALID_PASSWORD = 'Herfree-Test!1';

async function checkRequiredAgreements(page: Page) {
  await page.getByRole('checkbox', { name: /필수\s*이용약관/ }).check();
  await page.getByRole('checkbox', { name: /필수\s*개인정보처리방침/ }).check();
  await page.getByRole('checkbox', { name: /필수\s*만 14세 이상이에요/ }).check();
}

async function fillForm(page: Page, { email = 'new@example.com', nickname = ' 담담한하루 ' } = {}) {
  await page.locator('#signup-email').fill(email);
  await page.locator('#signup-password').fill(VALID_PASSWORD);
  await page.locator('#signup-password-confirm').fill(VALID_PASSWORD);
  await page.locator('#signup-nickname').fill(nickname);
}

test.describe('회원가입', () => {
  test('시안 구성: 소셜 시작 버튼, 이메일 가입, 동의 4개 + 전체, 중복확인 버튼 없음', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/signup');

    await expect(page.getByRole('heading', { name: '헤르프리 시작하기' })).toBeVisible();
    await expect(page.getByText('실명·전화번호는 묻지 않아요.')).toBeVisible();
    for (const name of ['카카오로 시작하기', '네이버로 시작하기', 'Google로 시작하기']) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }
    await expect(page.getByText('또는 이메일로 가입')).toBeVisible();
    await expect(page.getByRole('button', { name: '중복확인' })).toHaveCount(0);
    await expect(page.getByRole('checkbox')).toHaveCount(5);
    await expect(page.getByRole('checkbox', { name: /민감정보|통계/ })).toHaveCount(0);
    await expect(page.getByText('건강정보 처리·통계 활용 동의는 개인일지를 처음 쓸 때 따로 여쭤봐요.')).toBeVisible();
    await expect(page.getByText('커뮤니티에 보이는 이름이에요. 실명 대신 별명을 추천해요.')).toBeVisible();
    await expect(page.getByRole('button', { name: '가입하기' })).toBeEnabled();
    await expect(page.getByRole('link', { name: /이용약관 보기/ })).toHaveAttribute('href', '/terms');
  });

  test('칸을 벗어나면 자동으로 확인하고, 값을 바꾸면 결과를 지운다', async ({ page }) => {
    const { checks } = await mockAuth(page);
    await page.goto('/signup');

    const email = page.locator('#signup-email');
    await email.fill('ready@example.com');
    await email.blur();
    await expect(page.getByText('사용할 수 있는 이메일이에요')).toBeVisible();
    await email.blur();
    expect(checks.email).toEqual(['ready@example.com']);

    await email.fill('ready2@example.com');
    await expect(page.getByText('사용할 수 있는 이메일이에요')).toHaveCount(0);

    const nickname = page.locator('#signup-nickname');
    await nickname.fill('가');
    await nickname.blur();
    await expect(page.getByText('닉네임은 2자 이상 입력해 주세요.')).toBeVisible();
    expect(checks.nickname).toEqual([]);
    await nickname.fill('담담');
    await nickname.blur();
    await expect(page.getByText('사용할 수 있는 닉네임이에요')).toBeVisible();
  });

  test('비밀번호 조건과 확인 일치를 바로 보여준다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/signup');

    const rules = page.getByRole('list', { name: '비밀번호 조건' });
    await expect(rules.getByText('10~24자')).toContainText('미충족');
    await page.locator('#signup-password').fill('abcdefghij');
    await expect(rules.getByText('10~24자')).not.toContainText('미충족');
    await expect(rules.getByText('특수문자 1개 이상')).toContainText('미충족');
    await page.locator('#signup-password').fill(VALID_PASSWORD);
    await expect(rules.getByText('특수문자 1개 이상')).not.toContainText('미충족');

    await page.locator('#signup-password-confirm').fill('Different-Test!1');
    await page.locator('#signup-password-confirm').blur();
    await expect(page.getByText('비밀번호가 일치하지 않아요.')).toBeVisible();
    await page.locator('#signup-password-confirm').fill(VALID_PASSWORD);
    await expect(page.getByText('비밀번호가 일치하지 않아요.')).toHaveCount(0);
  });

  test('빈 양식으로 누르면 막지 않고 첫 빠진 칸으로 보낸다', async ({ page }) => {
    const { sent } = await mockAuth(page);
    await page.goto('/signup');

    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.locator('#signup-email')).toBeFocused();
    await expect(page.getByText('이메일을 입력해 주세요.')).toBeVisible();
    await expect(page.getByText('닉네임을 입력해 주세요.')).toBeVisible();
    await expect(page.getByText('필수 항목에 모두 동의해 주세요.')).toBeVisible();

    await fillForm(page);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByRole('checkbox', { name: /필수\s*이용약관/ })).toBeFocused();
    expect(sent.filter((r) => r.path === '/api/auth/signup')).toHaveLength(0);
  });

  test('필수 3개만 동의하고 가입하면 건강정보 동의는 false로 보내고 원래 화면으로 간다', async ({ page }) => {
    const { sent } = await mockAuth(page);
    await page.goto('/signup?from=%2Fqna');

    await fillForm(page);
    await checkRequiredAgreements(page);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page).toHaveURL(/\/qna$/);

    const signup = sent.find((r) => r.path === '/api/auth/signup');
    expect(signup?.body).toMatchObject({
      email: 'new@example.com',
      nickname: '담담한하루',
      agreeTerms: true,
      agreePrivacy: true,
      agreeAge: true,
      agreeMarketing: false,
      agreeSensitive: false,
      agreeHealthStatistics: false,
    });
  });

  test('전체 동의는 보이는 4개만 켜고 건강정보 동의는 여전히 false', async ({ page }) => {
    const { sent } = await mockAuth(page);
    await page.goto('/signup?from=%2Fqna');
    await fillForm(page);
    await page.getByRole('checkbox', { name: '전체 동의하기' }).check();
    await expect(page.getByRole('checkbox', { name: /선택\s*마케팅/ })).toBeChecked();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page).toHaveURL(/\/qna$/);
    const body = sent.find((r) => r.path === '/api/auth/signup')?.body;
    expect(body).toMatchObject({ agreeMarketing: true, agreeSensitive: false, agreeHealthStatistics: false });
  });

  test('이미 가입된 이메일은 빨간 이유를 보이고 그 칸으로 보낸다', async ({ page }) => {
    const { sent } = await mockAuth(page, { email: (value) => value !== 'taken@example.com' });
    await page.goto('/signup');

    await fillForm(page, { email: 'taken@example.com' });
    await checkRequiredAgreements(page);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByText('이미 가입된 이메일이에요. 로그인하거나 비밀번호 찾기를 이용해 주세요.')).toBeVisible();
    await expect(page.locator('#signup-email')).toBeFocused();
    expect(sent.filter((r) => r.path === '/api/auth/signup')).toHaveLength(0);

    await page.locator('#signup-email').fill('free@example.com');
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect.poll(() => sent.filter((r) => r.path === '/api/auth/signup').length).toBe(1);
  });

  test('확인 요청이 실패하면 중복으로 보지 않고 다시 시도하게 한다', async ({ page }) => {
    let fail = true;
    await mockAuth(page, {
      email: () => {
        if (fail) {
          fail = false;
          return 'fail';
        }
        return true;
      },
    });
    await page.goto('/signup');
    await page.locator('#signup-email').fill('flaky@example.com');
    await page.locator('#signup-email').blur();
    await expect(page.getByText('확인하지 못했어요. 다시 시도해 주세요.')).toBeVisible();
    await expect(page.getByText(/이미 가입된/)).toHaveCount(0);
    await page.locator('#signup-email').focus();
    await page.locator('#signup-email').blur();
    await expect(page.getByText('사용할 수 있는 이메일이에요')).toBeVisible();
  });

  test('가입 요청에서 닉네임이 겹치면(409) 닉네임 칸에 알려준다', async ({ page }) => {
    await mockAuth(page, { signup: { status: 409, message: '이미 사용 중인 닉네임입니다.' } });
    await page.goto('/signup');
    await fillForm(page);
    await checkRequiredAgreements(page);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByText('이미 사용 중인 닉네임이에요. 다른 별명을 입력해 주세요.')).toBeVisible();
    await expect(page.locator('#signup-nickname')).toBeFocused();
  });

  test('가입은 됐는데 자동 로그인이 실패하면 다시 가입시키지 않고 로그인 화면으로 보낸다', async ({ page }) => {
    await mockAuth(page, { login: { status: 429, message: '로그인 시도 횟수를 초과했습니다. 30분 후 다시 시도해 주세요.' } });
    await page.goto('/signup?from=%2Fjournal%3Ftab%3Drecords');
    await fillForm(page);
    await checkRequiredAgreements(page);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page).toHaveURL(/\/login\?from=%2Fjournal%3Ftab%3Drecords&reason=signup_done_wait/);
    await expect(page.getByText('가입이 완료됐어요. 잠시 후 로그인해 주세요.')).toBeVisible();
  });

  test('가입 요청이 실패하면 가입 화면에 그대로 남는다', async ({ page }) => {
    await mockAuth(page, { signup: { status: 500, message: '서버 오류' } });
    await page.goto('/signup');
    await fillForm(page);
    await checkRequiredAgreements(page);
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByText('서버 오류')).toBeVisible();
    await expect(page).toHaveURL(/\/signup$/);
  });

  test('로그인 링크는 돌아갈 화면을 유지한다', async ({ page }) => {
    await mockAuth(page);
    await page.goto('/signup?from=%2Fconsult%2Fwrite');
    await expect(page.getByRole('link', { name: '로그인', exact: true })).toHaveAttribute('href', '/login?from=%2Fconsult%2Fwrite');
  });

  test('확인을 기다리는 동안에는 입력과 동의를 바꿀 수 없다', async ({ page }) => {
    const { sent } = await mockAuth(page, { emailDelay: 1500 });
    await page.goto('/signup?from=%2Fqna');
    await fillForm(page);
    await page.getByRole('checkbox', { name: '전체 동의하기' }).check();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.getByRole('checkbox', { name: /선택\s*마케팅/ })).toBeDisabled();
    await expect(page.locator('#signup-email')).toBeDisabled();
    await expect(page).toHaveURL(/\/qna$/);
    expect(sent.find((r) => r.path === '/api/auth/signup')?.body).toMatchObject({ agreeMarketing: true });
  });

  test('이미 사용 불가로 확인된 이메일이 동의 누락보다 먼저다', async ({ page }) => {
    await mockAuth(page, { email: false });
    await page.goto('/signup');
    await fillForm(page);
    await page.locator('#signup-email').blur();
    await expect(page.getByText(/이미 가입된 이메일이에요/)).toBeVisible();
    await page.getByRole('button', { name: '가입하기' }).click();
    await expect(page.locator('#signup-email')).toBeFocused();
  });
});
