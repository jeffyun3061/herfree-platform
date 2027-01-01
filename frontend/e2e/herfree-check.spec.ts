import { expect, test, type Page } from '@playwright/test';
import { CHECK_QUESTIONS, JOURNEY_STEPS } from '../src/domain/check/herfreeCheck';

const TOTAL = CHECK_QUESTIONS.length;
const LABEL = { yes: '맞아요', no: '아니에요' } as const;
/** 각 STEP의 문제 번호(1부터). */
const numbersOf = (step: number) => CHECK_QUESTIONS.flatMap((question, index) => (question.step === step ? [index + 1] : []));
const at = (page: Page, position: number) => expect(page.getByText(`${position} / ${TOTAL}`, { exact: true })).toBeVisible();
const begin = (page: Page) => page.getByRole('button', { name: '테스트 시작하기' }).click();
const goOn = (page: Page, position: number) => page.getByRole('button', { name: position < TOTAL ? '다음 문제' : '결과 보기' }).click();

const COLUMNS = ['#0 괜찮아지기까지', '#1 고지, 언제 말하는 게 맞을까', '#2 라이신', '#3 처음 들었던 날', '#4 왜 끝없이 재발하는가', '#5 기록으로', '#6 전조 증상', '#7 왜 나만', '#8 잠', '#9 운동', '#10 초콜릿'].map(
  (title, index) => ({ id: index + 2, authorId: 1, title, content: '본문입니다. '.repeat(80), imageUrl: null, category: '의학정보', contentType: 'ADMIN', createdAt: '2026-12-01T00:00:00', updatedAt: '2026-12-01T00:00:00' }),
);

async function guest(page: Page, columns = COLUMNS) {
  const sent: string[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const { referer = '' } = await route.request().allHeaders();
    sent.push(`${url.pathname}${url.search} ${route.request().postData() ?? ''} ${referer}`);
    if (url.pathname.startsWith('/api/users')) return route.fulfill({ status: 401, json: { success: false, message: '로그인이 필요합니다.' } });
    if (url.pathname === '/api/contents') return route.fulfill({ json: { success: true, data: { content: columns, totalElements: columns.length, totalPages: 1, size: 50, number: 0 } } });
    const column = columns.find(({ id }) => url.pathname === `/api/contents/${id}`);
    if (column) return route.fulfill({ json: { success: true, data: column } });
    if (url.pathname === '/api/boards') return route.fulfill({ json: { success: true, data: [] } });
    return route.fulfill({ json: { success: true, data: { content: [], totalElements: 0, totalPages: 0, size: 20, number: 0 } } });
  });
  return sent;
}

test('a guest can take the check without logging in and gets a place to start', async ({ page }) => {
  const sent = await guest(page);
  const photos: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/images/check/step-')) photos.push(request.url());
  });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/');
  await page.getByRole('region', { name: '헤르페스 이해 테스트' }).getByRole('link').click();
  await expect(page).toHaveURL(/\/check$/);

  // 첫 문제 앞에 안내 화면이 있고, 시작 버튼 하나로 바로 1번 문제로 간다.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('헤르페스, 언제쯤 괜찮아질까?');
  await expect(page.getByText('로그인 없이 참여 가능')).toBeVisible();
  await expect(page.getByRole('button', { name: '테스트 시작하기' })).toBeInViewport({ ratio: 1 });
  await begin(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();

  // 고르면 바로 정답과 설명이 나오고, 본 뒤에는 답을 바꿀 수 없다.
  await at(page, 1);
  await page.getByRole('button', { name: '맞아요' }).click();
  await expect(page.getByRole('status')).toContainText('많이들 헷갈려요. 정답은 ‘아니에요’');
  await expect(page.getByRole('status')).toContainText(CHECK_QUESTIONS[0].fact);
  await expect(page.getByRole('status')).toContainText(CHECK_QUESTIONS[0].more.join(' '));
  await expect(page.getByRole('button', { name: '다음 문제' })).toBeInViewport();
  await page.getByRole('button', { name: '아니에요' }).click({ force: true });
  await expect(page.getByRole('button', { name: '맞아요' })).toHaveAttribute('aria-pressed', 'true');
  await goOn(page, 1);
  await at(page, 2);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByRole('status')).toBeEmpty();
  await page.getByRole('button', { name: '맞아요' }).click();
  await expect(page.getByRole('status')).toContainText('맞았어요');
  // 앞 문제로 돌아가면 골랐던 답과 설명이 남아 있다.
  await page.getByRole('button', { name: '이전' }).click();
  await at(page, 1);
  await expect(page.getByRole('status')).toContainText('많이들 헷갈려요');
  await goOn(page, 1);
  await goOn(page, 2);
  for (let position = 3; position <= TOTAL; position += 1) {
    await at(page, position);
    await page.getByRole('button', { name: '잘 모르겠어요' }).click();
    await expect(page.getByRole('status')).toContainText('모를 수 있어요');
    await expect(page.getByRole('button', { name: position < TOTAL ? '다음 문제' : '결과 보기' })).toBeFocused();
    if (position === TOTAL) {
      // 단계 사진은 답과 상관없이 결과를 보기 전에 우리 사이트에서 일곱 장을 모두 받는다.
      const { origin } = new URL(page.url());
      expect(photos).toEqual([1, 2, 3, 4, 5, 6, 7].map((step) => `${origin}/images/check/step-${step}.webp`));
    }
    await goOn(page, position);
  }

  // 결과가 나온 뒤에는 사진을 더 부르지 않는다.
  await expect(page.getByRole('region', { name: '지금 갈 단계' }).locator('img')).toHaveJSProperty('complete', true);
  expect(photos).toHaveLength(7);

  // STEP 3은 틀린 것이 하나 있어서 같은 개수 중 먼저다.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('지금은 STEP 3부터 보면 돼요');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  const first = page.getByRole('region', { name: '지금 갈 단계' });
  await expect(first).toContainText('이 단계 퀴즈 3개 중 3개가 헷갈렸어요.');
  await expect(page.getByRole('region', { name: '이해한 정도' })).toContainText(`${TOTAL}개 중 1개를 맞혔어요`);
  // 다시 볼 문제는 3개만 먼저 보이고, 나머지는 펼쳐서 본다.
  const review = page.getByRole('region', { name: '다시 보면 좋은 것' });
  await expect(review.getByRole('listitem')).toHaveCount(3);
  await review.getByText(`나머지 ${TOTAL - 4}개 보기`).click();
  await expect(review.getByRole('listitem')).toHaveCount(TOTAL - 1);
  await expect(page.getByRole('link', { name: '상담전화 109' })).toHaveAttribute('href', 'tel:109');
  await expect(page).toHaveURL(/\/check$/);
  // 방문 기록에는 주소만 남고, 고른 답과 갈 단계는 나가지 않는다.
  expect(sent.filter((line) => /unsure|"(yes|no)"/.test(decodeURIComponent(line)))).toEqual([]);
  // 새로 고쳐도 이어지도록 이 탭에만 두고, 탭을 닫아도 남는 곳에는 두지 않는다.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toMatch(/unsure|"(yes|no)"/);

  // 글을 열어도 방문 통계에는 어느 단계인지 남지 않는다.
  await first.getByRole('link', { name: '글 읽기' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('내 몸 알아가기');
  await expect.poll(() => sent.some((line) => line.includes('/check/read'))).toBe(true);
  await page.getByRole('link', { name: '#7 왜 나만' }).scrollIntoViewIfNeeded();
  await page.getByRole('link', { name: '#7 왜 나만' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^#7 왜 나만/);
  expect(sent.filter((line) => /step=/.test(line))).toEqual([]);
});

test('every question and its answer fit every width', async ({ page }) => {
  test.slow();
  await guest(page);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/check');
    // 앞 너비에서 마친 결과가 이 탭에 남아 있으니 지우고 안내 화면부터 본다.
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    await expect(page.getByRole('button', { name: '테스트 시작하기' })).toBeInViewport({ ratio: 1 });
    expect(await fits(), `${width}px 안내`).toBe(true);
    await begin(page);
    for (let position = 1; position <= TOTAL; position += 1) {
      await at(page, position);
      await page.getByRole('button', { name: '잘 모르겠어요' }).click();
      await expect(page.getByRole('button', { name: position < TOTAL ? '다음 문제' : '결과 보기' })).toBeInViewport();
      expect(await fits(), `${width}px ${position}번`).toBe(true);
      await goOn(page, position);
    }
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('지금은 STEP 1부터 보면 돼요');
    expect(await fits()).toBe(true);
  }
});

/** missed 번호만 모른다고 하고 나머지는 모두 맞힌다. */
async function finish(page: Page, missed: number[]) {
  await begin(page);
  await answerAll(page, missed);
}

async function answerAll(page: Page, missed: number[]) {
  for (let position = 1; position <= TOTAL; position += 1) {
    await at(page, position);
    await page.getByRole('button', { name: missed.includes(position) ? '잘 모르겠어요' : LABEL[CHECK_QUESTIONS[position - 1].answer] }).click();
    await goOn(page, position);
  }
}

test('missed questions alone pick the step to go to, and the result survives reading', async ({ page }) => {
  await guest(page);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/check');
  await finish(page, [...numbersOf(6), ...numbersOf(4).slice(0, 2), numbersOf(2)[0], numbersOf(5)[0]]);

  const title = page.getByRole('heading', { level: 1 });
  const first = page.getByRole('region', { name: '지금 갈 단계' });
  await expect(first).toContainText('STEP 6');
  const next = page.getByRole('region', { name: '그다음 볼 단계' });
  await expect(next.getByText(/^STEP \d$/)).toHaveText(['STEP 4', 'STEP 2']);

  // 결과 → 글 → 칼럼 → 글 → 결과. 보던 자리로 돌아온다.
  const step4 = next.getByRole('link', { name: /STEP 4/ });
  await step4.scrollIntoViewIfNeeded();
  await step4.click();
  await expect(title).toHaveText('나에게 맞게 관리하기');
  const more = page.getByRole('region', { name: '더 읽어보기' });
  await expect(more.getByRole('link')).toHaveText([/^#8 /, /^#9 /, /^#10 /]);
  const sleep = more.getByRole('link', { name: '#8 잠' });
  for (const back of ['button', 'browser']) {
    await sleep.scrollIntoViewIfNeeded();
    await sleep.click();
    await expect(title).toHaveText('#8 잠');
    if (back === 'button') await page.getByRole('button', { name: '보던 글로 돌아가기' }).click();
    else await page.goBack();
    await expect(title).toHaveText('나에게 맞게 관리하기');
    await expect(sleep).toBeInViewport();
  }
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(page).toHaveURL(/\/check$/);
  await expect(step4).toBeInViewport();

  // 브라우저의 뒤로 가기로 여러 번 오가도 같다.
  for (let trip = 0; trip < 3; trip += 1) {
    await step4.click();
    await expect(title).toHaveText('나에게 맞게 관리하기');
    await page.goBack();
    await expect(first).toContainText('STEP 6');
    await expect(step4).toBeInViewport();
  }

  // 결과를 누르지 않고 메뉴로 나갔다 와도 남아 있다.
  await page.getByRole('navigation', { name: '하단 메뉴' }).getByRole('link', { name: 'FAQ' }).click();
  await expect(page).toHaveURL(/\/qna/);
  await page.goBack();
  await expect(first).toContainText('STEP 6');

  await page.getByRole('button', { name: '다시 해보기' }).click();
  await expect(page.getByText(`1 / ${TOTAL}`, { exact: true })).toBeVisible();
});

test('an article leads to the next step and back through every step read', async ({ page }) => {
  await guest(page);
  await page.goto('/check');
  await finish(page, numbersOf(1).slice(0, 1));
  await page.getByRole('link', { name: '글 읽기' }).click();
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('헤르페스, 내 인생은 끝난 걸까?');
  // 방금 마친 테스트는 다시 권하지 않고, 결과로 돌아가는 버튼만 둔다.
  await expect(page.getByRole('link', { name: '테스트 해보기' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: '테스트로 돌아가기' })).toBeVisible();

  await page.getByRole('link', { name: /STEP 2 헤르페스 제대로 알기/ }).click();
  await expect(title).toHaveText('헤르페스 제대로 알기');
  await expect(title).toBeInViewport();
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(title).toHaveText('헤르페스, 내 인생은 끝난 걸까?');
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(page.getByRole('region', { name: '지금 갈 단계' })).toContainText('STEP 1');
});

test('articles open directly, stay out of search, and unknown steps go to the check', async ({ page }) => {
  await guest(page);
  await page.goto('/check/read?step=5');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('나를 되찾기');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(page.getByRole('button', { name: '테스트 시작하기' })).toBeVisible();
  for (const step of ['', '?step=0', '?step=8']) {
    await page.goto(`/check/read${step}`);
    await expect(page).toHaveURL(/\/check$/);
  }
});

test('a reader who opens an article first is offered the check, with the next article still open', async ({ page }) => {
  await guest(page);
  for (let step = 1; step <= 7; step += 1) {
    await page.goto(`/check/read?step=${step}&utm_source=naver_kin`);
    const { title, goal } = JOURNEY_STEPS[step - 1];
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', goal);
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await page.request.get(new URL(image!).pathname)).headers()['content-type']).toBe('image/jpeg');
    const invite = page.getByRole('region', { name: '나에게 필요한 글은 무엇일까요?' });
    await expect(invite.getByRole('link', { name: '테스트 해보기' })).toHaveAttribute('href', '/check');
    await expect(page.getByRole('link', { name: '테스트로 돌아가기' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^다음 글/ })).toHaveCount(step < 7 ? 1 : 0);
    // 안내 바로 아래가 '다음 글'이다. STEP 3처럼 다른 링크가 함께 있어도 사이에 끼지 않는다.
    if (step < 7) await expect(invite.locator('xpath=following-sibling::*[1]').getByRole('link')).toHaveText(/^다음 글/);
  }
  await page.getByRole('link', { name: '테스트 해보기' }).click();
  await finish(page, numbersOf(1).slice(0, 1));
  await page.getByRole('link', { name: '글 읽기' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('헤르페스, 내 인생은 끝난 걸까?');
  await expect(page.getByRole('link', { name: '테스트 해보기' })).toHaveCount(0);
  await page.getByRole('link', { name: '테스트로 돌아가기' }).click();
  await expect(page.getByRole('region', { name: '지금 갈 단계' })).toContainText('STEP 1');
});

test('without columns an article still offers the column list', async ({ page }) => {
  await guest(page, []);
  await page.goto('/check/read?step=6');
  await expect(page.getByRole('region', { name: '더 읽어보기' }).getByRole('link')).toHaveText([/칼럼 모두 보기/]);
});

test('every article fits every width', async ({ page }) => {
  test.slow();
  await guest(page);
  for (const width of [320, 390, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (let step = 1; step <= 7; step += 1) {
      await page.goto(`/check/read?step=${step}`);
      await expect(page.getByText(`STEP ${step}`, { exact: true }).first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${width}px STEP ${step}`).toBe(true);
    }
  }
});

test('sharing sends only the address of the check, never the answers', async ({ page }) => {
  await guest(page);
  await page.addInitScript(() => {
    const store = window as unknown as { shared: unknown[] };
    store.shared = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (data: unknown) => void store.shared.push(data) });
  });
  await page.goto('/check');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', '헤르페스, 얼마나 알고 있나요?');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/images\/check\/share\.png$/);
  await finish(page, numbersOf(6));
  await page.getByRole('button', { name: '테스트 공유하기' }).click();
  const shared = () => page.evaluate(() => (window as unknown as { shared: unknown[] }).shared);
  await expect.poll(shared).toEqual([{ title: '헤르페스, 얼마나 알고 있나요?', url: new URL('/check', page.url()).toString() }]);

  // 공유 창이 없는 브라우저에서는 주소를 복사했다고 알려준다.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => undefined } });
  });
  await page.getByRole('button', { name: '테스트 공유하기' }).click();
  await expect(page.getByText('링크를 복사했어요. 보낼 곳에 붙여넣으세요.')).toBeVisible();
});

test('a refresh keeps the answers, the result and the way back from an article', async ({ page }) => {
  await guest(page);
  await page.goto('/check');
  await begin(page);
  await page.getByRole('button', { name: '맞아요' }).click();
  await goOn(page, 1);
  await page.getByRole('button', { name: '맞아요' }).click();
  await page.reload();
  // 2번에서 고른 답과 설명이 그대로고, 앞 문제도 남아 있다.
  await at(page, 2);
  await expect(page.getByRole('status')).toContainText('맞았어요');
  await page.getByRole('button', { name: '이전' }).click();
  await expect(page.getByRole('status')).toContainText('많이들 헷갈려요');
  await goOn(page, 1);
  await goOn(page, 2);
  for (let position = 3; position <= TOTAL; position += 1) {
    await at(page, position);
    await page.getByRole('button', { name: '잘 모르겠어요' }).click();
    await goOn(page, position);
  }
  await page.reload();
  await expect(page.getByRole('region', { name: '지금 갈 단계' })).toContainText('STEP 3');
  await page.getByRole('link', { name: '글 읽기' }).click();
  await expect(page).toHaveURL(/step=3/);
  await page.reload();
  await expect(page.getByRole('link', { name: '테스트로 돌아가기' })).toBeVisible();
  await expect(page.getByRole('link', { name: '테스트 해보기' })).toHaveCount(0);

  // 알아볼 수 없는 값이 들어 있으면 안내 화면부터 다시 시작한다.
  for (const saved of ['{', '{"started":true,"position":5,"answers":["yes"]}', '{"started":true,"position":99,"answers":[]}']) {
    await page.evaluate((value) => sessionStorage.setItem('herfree_check', value), saved);
    await page.goto('/check');
    await expect(page.getByRole('button', { name: '테스트 시작하기' })).toBeVisible();
  }
});

test('counts each stage once, without the answers or a session ID', async ({ page }) => {
  await guest(page);
  const counted: { eventName: string }[] = [];
  page.on('request', (request) => {
    const body = request.postData() ?? '';
    if (/"(test_|recovery_)/.test(body)) counted.push(JSON.parse(body));
  });
  const names = () => counted.map(({ eventName }) => eventName);
  const RUN = ['test_start', 'test_complete', 'test_result_view'];

  await page.goto('/check');
  await expect.poll(names).toEqual(['test_intro_view']);
  await begin(page);
  await page.getByRole('button', { name: '맞아요' }).click();
  await goOn(page, 1);
  // 앞 문제로 돌아가거나 새로 고쳐도 다시 세지 않는다.
  await page.getByRole('button', { name: '이전' }).click();
  await at(page, 1);
  await page.reload();
  await goOn(page, 1);
  for (let position = 2; position <= TOTAL; position += 1) {
    await at(page, position);
    if (position === TOTAL) expect(names()).toEqual(['test_intro_view', 'test_start']);
    await page.getByRole('button', { name: '잘 모르겠어요' }).click();
    if (position === TOTAL) await expect.poll(names).toEqual(['test_intro_view', 'test_start', 'test_complete']);
    await goOn(page, position);
  }
  await expect.poll(names).toEqual(['test_intro_view', ...RUN]);

  // 글을 열면 한 번 세고, 돌아온 결과 화면은 다시 세지 않는다.
  const result = page.getByRole('region', { name: '지금 갈 단계' });
  await result.getByRole('link', { name: '글 읽기' }).click();
  await expect(page).toHaveURL(/\/check\/read/);
  await page.goBack();
  await expect(result).toBeVisible();
  await page.reload();
  await expect(result).toBeVisible();
  const once = ['test_intro_view', ...RUN, 'recovery_guide_click'];
  expect(names()).toEqual(once);

  // 다시 해보기는 안내 없이 1번부터 시작하고 새로 센다.
  await page.getByRole('button', { name: '다시 해보기' }).click();
  await answerAll(page, []);
  await expect.poll(names).toEqual([...once, ...RUN]);

  // 보내는 것은 이름과 주소뿐이다. 답, 점수, STEP, 세션 ID는 없다.
  for (const sent of counted) expect(sent).toEqual({ eventName: sent.eventName, route: '/check' });
});
