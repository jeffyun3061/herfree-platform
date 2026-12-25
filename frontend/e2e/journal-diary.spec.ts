import { expect, test, type Page } from '@playwright/test';

const pad = (value: number) => String(value).padStart(2, '0');

/** 이번 달 1일 기록 하나와 어제까지의 상황에 흔들리지 않도록 화면이 묻는 달에 맞춰 답한다. */
async function fixtures(page: Page) {
  const removed: string[] = [];
  const record = (year: string, month: string) => ({
    id: 5, recordDate: `${year}-${pad(Number(month))}-01`, hadSymptoms: false, severity: null, prodromalSymptoms: ['ITCHING'], triggers: [],
    sleepHours: 7, avgSleep: 'H7_PLUS', stressLevel: 'LOW', supplementTaken: true, exerciseDone: false, medicationStatus: 'NORMAL', memo: '점심부터 간질거림',
    mood: null, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z',
  });
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const reply = (data: unknown) => route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'ok', data }),
    });
    if (url.pathname === '/api/users/me') return reply({ id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' });
    if (url.pathname.includes('consent')) return reply({ agreed: true, agreedAt: '2026-01-01T00:00:00Z' });
    if (route.request().method() === 'DELETE') { removed.push(url.pathname); return reply(null); }
    if (url.pathname.endsWith('/records/month')) {
      return reply(removed.length ? [] : [record(url.searchParams.get('year')!, url.searchParams.get('month')!)]);
    }
    if (url.pathname === '/api/journal/dashboard') return reply({ relapseFreeDays: 3, lastRelapseDate: null, todayRecord: null });
    return reply(null);
  });
  return removed;
}

test('diary opens a record, and deletes it only after confirming', async ({ page }) => {
  const removed = await fixtures(page);
  await page.goto('/journal?tab=records');
  await page.getByRole('button', { name: /월 1일 전조증상 기록 보기/ }).click();
  const detail = page.getByRole('dialog', { name: '기록 상세' });
  await expect(detail.getByText('가려움')).toBeVisible();
  // 초점은 상세 화면 안에서만 돌고, 닫으면 눌렀던 날짜로 돌아온다.
  await expect(detail.getByRole('button', { name: '기록 상세 닫기' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(detail.getByRole('button', { name: '이 기록 삭제' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(detail.getByRole('button', { name: '기록 상세 닫기' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /월 1일 전조증상 기록 보기/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(detail.getByText('점심부터 간질거림')).toBeVisible();
  await detail.getByRole('button', { name: '이 기록 삭제' }).click();
  await expect(page.getByText('기록 영구 삭제')).toBeVisible();
  expect(removed).toEqual([]);
  await page.getByRole('button', { name: '삭제', exact: true }).click();
  await expect.poll(() => removed).toEqual(['/api/journal/records/5']);
  await expect(page.getByText('이 달엔 아직 기록이 없어요')).toBeVisible();
});

test('diary filter and buttons keep working on a narrow phone', async ({ page }) => {
  await fixtures(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/journal?tab=records');
  const relapseOnly = page.getByRole('button', { name: '재발만' });
  const today = page.getByRole('button', { name: '오늘 기록하기', exact: true });
  for (const target of [relapseOnly, today, page.getByRole('button', { name: '이전 달' })]) {
    await expect(target).toBeVisible();
    expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  await relapseOnly.click();
  await expect(page.getByText('이 달엔 재발 기록이 없어요')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await today.click();
  await expect(page).toHaveURL(/\/record$/);
});
