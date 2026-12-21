import { expect, test } from '@playwright/test';

test.describe('guest journal example', () => {
  test('shows a labelled example without asking the journal API or raising a login notice', async ({ page }) => {
    const journalCalls: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).pathname.startsWith('/api/journal/records')) journalCalls.push(request.url());
    });

    await page.goto('/journal', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('가상 기록으로 만든 예시예요. 실제 회원의 기록이 아니에요.')).toBeVisible();
    await expect(page.getByRole('heading', { name: '재발 간격' })).toBeVisible();
    await expect(page.getByText('예시', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: '시작하기' })).toHaveAttribute('href', '/signup?from=%2Fjournal');

    await page.waitForTimeout(1_000);
    await expect(page.getByText('로그인이 필요합니다')).toHaveCount(0);
    expect(journalCalls).toEqual([]);
  });

  test('sends the record and diary tabs to login', async ({ page }) => {
    await page.goto('/journal', { waitUntil: 'domcontentloaded' });
    await page.getByRole('navigation', { name: '개인일지 메뉴' }).getByRole('button', { name: '일지' }).click();
    await expect(page).toHaveURL(/\/login\?from=%2Fjournal%3Ftab%3Drecords/);
  });
});
