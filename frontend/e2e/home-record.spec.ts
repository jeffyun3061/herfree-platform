import { expect, test, type Page } from '@playwright/test';

const KEPT = {
  id: 3, recordDate: '2026-12-20', hadSymptoms: false, severity: null, prodromalSymptoms: [], triggers: [], sleepHours: 6.5, avgSleep: 'H6_7',
  stressLevel: 'LOW', supplementTaken: false, exerciseDone: false, medicationStatus: 'NORMAL', memo: '20일에 남긴 메모', mood: null,
  createdAt: '2026-12-20T00:00:00Z', updatedAt: '2026-12-20T00:00:00Z',
};
const EMPTY_PAGE = { content: [], totalElements: 0, totalPages: 0, number: 0, size: 20, first: true, last: true };

/** 오늘은 12월 24일, 기록은 20일에만 있다. slow: 20일 답이 늦게 온다. failing: 그 날짜 조회가 실패한다. */
async function open(page: Page, { member = true, slow = 0, failing = '' } = {}) {
  const saved: Array<Record<string, unknown>> = [];
  await page.clock.setFixedTime(new Date('2026-12-24T03:00:00Z'));
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const reply = (data: unknown) => route.fulfill({ json: { success: true, message: 'ok', data } });
    if (url.pathname.startsWith('/api/users') && !member) return route.fulfill({ status: 401, json: { success: false, message: '로그인이 필요합니다.' } });
    if (url.pathname === '/api/users/me') return reply({ id: 1, nickname: '회원', email: 'fixture@example.invalid', role: 'USER', status: 'ACTIVE' });
    if (url.pathname.includes('consent')) return reply({ agreed: true, agreedAt: '2026-01-01T00:00:00Z' });
    if (url.pathname === '/api/boards') return reply([]);
    if (url.pathname === '/api/journal/dashboard') return reply({ relapseFreeDays: 3, lastRelapseDate: null, todayRecord: null, recentRelapses: [], timelineDays: [] });
    if (url.pathname.endsWith('/records/month')) return reply([KEPT]);
    if (url.pathname.endsWith('/records/by-date')) {
      if (failing && url.search.includes(failing)) return route.fulfill({ status: 500, json: { success: false, message: '오류' } });
      const isKept = url.search.includes(KEPT.recordDate);
      if (isKept && slow) await new Promise((resolve) => { setTimeout(resolve, slow); });
      return reply(isKept ? KEPT : null);
    }
    if (url.pathname === '/api/journal/records' && route.request().method() === 'POST') {
      const input = route.request().postDataJSON();
      saved.push(input);
      return reply({ ...KEPT, id: 9, ...input });
    }
    return reply(EMPTY_PAGE);
  });
  await page.goto('/');
  const card = page.getByRole('group', { name: '바로 기록하기' });
  await expect(card.getByRole('button', { name: member ? '저장하기' : '로그인하고 저장하기', exact: true })).toBeEnabled();
  return {
    saved, card,
    dialog: page.getByRole('dialog'),
    memo: card.getByRole('textbox', { name: '메모' }),
    save: card.getByRole('button', { name: '저장하기', exact: true }),
    ate: card.getByRole('button', { name: '먹었어요', exact: true }),
    details: card.getByRole('button', { name: '증상과 메모도 적기' }),
    pick: (day: number) => card.getByLabel('기록 날짜 고르기').fill(`2026-12-${day}`),
  };
}

test('what a member wrote moves along to a day without a record', async ({ page }) => {
  const { card, saved, dialog, memo, save, ate, details, pick } = await open(page);
  await ate.click();
  await details.click();
  await memo.fill('적던 메모');
  await pick(23);
  await expect(save).toBeEnabled();
  await expect(dialog).toHaveCount(0);
  await expect(memo).toHaveValue('적던 메모');
  await save.click();
  await expect(card.getByRole('heading', { name: '12월 23일 달이 떴어요' })).toBeVisible();
  expect(saved).toEqual([expect.objectContaining({ recordDate: '2026-12-23', supplementTaken: true, memo: '적던 메모' })]);
});

test('a day with a record asks before dropping what was written', async ({ page }) => {
  const { card, dialog, memo, save, ate, details, pick } = await open(page);
  await ate.click();
  await details.click();
  await memo.fill('적던 메모');
  for (const leave of [() => dialog.getByRole('button', { name: '돌아가기' }).click(), () => page.keyboard.press('Escape')]) {
    await pick(20);
    await expect(dialog).toContainText('12월 20일에는 이미 기록이 있어요');
    await leave();
    await expect(dialog).toHaveCount(0);
    await expect(card.getByLabel('기록 날짜 고르기')).toHaveValue('2026-12-24');
    await expect(memo).toHaveValue('적던 메모');
    await expect(save).toBeEnabled();
  }
  await pick(20);
  await dialog.getByRole('button', { name: '지우고 옮기기' }).click();
  await expect(card.getByRole('heading', { name: '12월 20일에 적었어요' })).toBeVisible();
  await card.getByRole('button', { name: '고치기' }).click();
  await details.click();
  await expect(memo).toHaveValue('20일에 남긴 메모');
});

test('a saved record never spills into an empty day', async ({ page }) => {
  const { card, dialog, memo, save, details, pick } = await open(page);
  await pick(20);
  await card.getByRole('button', { name: '고치기' }).click();
  await pick(23);
  await expect(save).toBeEnabled();
  await expect(dialog).toHaveCount(0);
  await details.click();
  await expect(memo).toHaveValue('');

  await pick(20);
  await card.getByRole('button', { name: '고치기' }).click();
  await card.getByRole('button', { name: '높아요' }).click();
  await pick(23);
  await expect(dialog).toContainText('고친 내용이 있어요');
  await dialog.getByRole('button', { name: '지우고 옮기기' }).click();
  await expect(save).toBeEnabled();
  await details.click();
  await expect(memo).toHaveValue('');
  await expect(card.getByRole('button', { name: '높아요' })).toHaveAttribute('aria-pressed', 'false');
});

test('quick date changes and a late answer neither ask nor wipe', async ({ page }) => {
  const { dialog, memo, save, details, pick } = await open(page, { slow: 700 });
  await details.click();
  await memo.fill('적던 메모');
  await pick(20);
  await expect(save).toBeDisabled();
  await pick(24);
  await expect(save).toBeEnabled();
  await page.waitForTimeout(1000);
  await expect(dialog).toHaveCount(0);
  await expect(memo).toHaveValue('적던 메모');
  await pick(20);
  await dialog.getByRole('button', { name: '돌아가기' }).click();
  await pick(20);
  // 앞서 받은 답이 아니라 새 답이 온 뒤에만 묻는다.
  await page.waitForTimeout(250);
  await expect(dialog).toHaveCount(0);
  await expect(dialog).toBeVisible();
});

test('a failed lookup keeps what was written', async ({ page }) => {
  const { card, memo, details, pick } = await open(page, { failing: '2026-12-22' });
  await details.click();
  await memo.fill('적던 메모');
  await pick(22);
  await expect(card.getByText('이 날의 기록을 불러오지 못했어요.')).toBeVisible();
  await pick(23);
  await expect(memo).toHaveValue('적던 메모');
});

test('an early sign is never saved as nothing', async ({ page }) => {
  const { card, saved, save, ate, details } = await open(page);
  await ate.click();
  await details.click();
  await card.getByRole('switch', { name: '전조증상이 있었어요' }).click();
  await save.click();
  await expect(card.getByRole('alert')).toContainText('어떤 느낌이었는지');
  expect(saved).toHaveLength(0);
  await card.getByRole('button', { name: '+ 직접 입력' }).click();
  await card.getByRole('textbox', { name: '전조증상 직접 입력' }).fill(' 다리 저림 ');
  await save.click();
  await expect.poll(() => saved.length).toBe(1);
  expect(saved[0]).toMatchObject({ prodromalSymptoms: ['다리 저림'] });
});

test('a guest is asked for the feeling, and typed text goes along to login', async ({ page }) => {
  const { card, details } = await open(page, { member: false });
  const login = card.getByRole('button', { name: '로그인하고 저장하기' });
  await details.click();
  await card.getByRole('switch', { name: '전조증상이 있었어요' }).click();
  await login.click();
  await expect(card.getByRole('alert')).toContainText('어떤 느낌이었는지');
  await expect(page).toHaveURL(/\/$/);
  await card.getByRole('button', { name: '+ 직접 입력' }).click();
  await card.getByRole('textbox', { name: '전조증상 직접 입력' }).fill('다리 저림');
  await login.click();
  await expect(page).toHaveURL(/\/login\?from=/);
});
