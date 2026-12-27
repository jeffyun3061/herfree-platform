import { expect, test, type Page } from '@playwright/test';

async function fixtures(page: Page) {
  const saved: Record<string, unknown>[] = [];
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const reply = (data: unknown) => route.fulfill({
      status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'ok', data }),
    });
    if (path === '/api/users/me') return reply({ id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' });
    if (path.includes('consent')) return reply({ agreed: true, agreedAt: '2026-12-01T00:00:00Z' });
    if (path === '/api/journal/records' && route.request().method() === 'POST') {
      saved.push(route.request().postDataJSON());
      return reply({ id: 1, ...route.request().postDataJSON() });
    }
    return reply(null);
  });
  return saved;
}

test('record form saves exactly what was chosen', async ({ page }) => {
  const saved = await fixtures(page);
  await page.goto('/record');
  await page.getByRole('slider', { name: '수면 시간' }).press('ArrowLeft');
  await page.getByRole('button', { name: '복용', exact: true }).click();
  await page.getByRole('button', { name: '높음', exact: true }).click();
  await page.getByRole('switch', { name: '전조증상이 있었어요' }).click();
  await page.getByRole('textbox', { name: '전조증상 직접 입력' }).fill('당김');
  await page.getByRole('button', { name: '추가', exact: true }).click();
  await page.getByRole('switch', { name: '증상이 있었어요', exact: true }).click();
  await page.getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: '과로', exact: true }).click();
  await page.getByRole('textbox', { name: '메모' }).fill('연고 바름');
  await page.getByRole('button', { name: '기록 저장하기' }).click();
  await expect.poll(() => saved.length).toBe(1);
  expect(saved[0]).toMatchObject({
    sleepHours: 6, avgSleep: 'H6_7', supplementTaken: true, stressLevel: 'HIGH', hadSymptoms: true, severity: 4,
    prodromalSymptoms: ['ITCHING', '당김'], triggers: ['OVERWORK'], memo: '연고 바름',
  });
});

test('turning symptoms off hides and clears severity and triggers', async ({ page }) => {
  const saved = await fixtures(page);
  await page.goto('/record?type=relapse');
  const symptoms = page.getByRole('switch', { name: '증상이 있었어요', exact: true });
  await expect(symptoms).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: '과로', exact: true }).click();
  await symptoms.click();
  await expect(page.getByRole('group', { name: '심각도' })).toHaveCount(0);
  await page.getByRole('button', { name: '기록 저장하기' }).click();
  await expect.poll(() => saved.length).toBe(1);
  expect(saved[0]).toMatchObject({ hadSymptoms: false, severity: null, triggers: [] });
});

test('record form fits a narrow phone with 44px touch areas', async ({ page }) => {
  await fixtures(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/record?type=relapse');
  const targets = [
    page.getByRole('slider', { name: '수면 시간' }),
    page.getByLabel('기록 날짜 선택'),
    ...['기록 화면 닫기', '빠뜨림', '보통', '3', '과로', '기록 저장하기'].map((name) => page.getByRole('button', { name, exact: true })),
  ];
  for (const target of targets) {
    await expect(target).toBeVisible();
    expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
