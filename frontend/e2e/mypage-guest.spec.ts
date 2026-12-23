import { expect, test } from '@playwright/test';

test.describe('guest mypage', () => {
  test('explains what signing up collects and links to signup and login without member APIs', async ({ page }) => {
    const memberCalls: string[] = [];
    page.on('request', (request) => {
      const path = new URL(request.url()).pathname;
      if (path.startsWith('/api/users/me/') || path.startsWith('/api/journal')) memberCalls.push(path);
    });

    await page.goto('/mypage', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: '헤르프리에 오신 걸 환영해요' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '가입하면 여기에 모여요' })).toBeVisible();
    await expect(page.getByRole('link', { name: '무료로 회원가입' })).toHaveAttribute('href', '/signup?from=%2Fmypage');
    await expect(page.locator('main a[href="/login?from=%2Fmypage"]', { hasText: '로그인' })).toBeVisible();
    const help = page.getByRole('navigation', { name: '도움 링크' });
    await expect(help.getByRole('link', { name: '공지사항' })).toHaveAttribute('href', '/notice');
    await expect(help.getByRole('link', { name: '상담문의' })).toHaveAttribute('href', '/consult');
    await expect(help.getByRole('link', { name: '이용약관' })).toHaveAttribute('href', '/terms');

    await page.waitForTimeout(1_000);
    await expect(page.getByText('로그인이 필요합니다')).toHaveCount(0);
    expect(memberCalls).toEqual([]);
  });
});
