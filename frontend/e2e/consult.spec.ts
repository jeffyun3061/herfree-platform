import { expect, test, type Page } from '@playwright/test';
import { CONSULT_BOARD, mockConsult } from './fixtures/consult';

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

test.describe('상담문의', () => {
  test('비회원은 안내와 로그인 후 글쓰기 버튼만 보고, 카톡 안내는 없다', async ({ page }, info) => {
    await mockConsult(page, 'GUEST');
    await page.goto('/consult');
    await expect(page.getByRole('heading', { name: /무엇이든\s*편하게 물어보세요/ })).toBeVisible();
    await expect(page.getByRole('link', { name: '문의 남기기' })).toHaveAttribute('href', `/login?from=${encodeURIComponent('/consult/write')}`);
    await expect(page.getByRole('heading', { name: '내 문의' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /FAQ에서 찾기/ })).toHaveAttribute('href', '/qna');
    await expect(page.getByRole('link', { name: /커뮤니티에 익명으로 묻기/ })).toHaveAttribute('href', /\/login\?from=.*boardId%3D7/);
    await expect(page.getByText('카카오톡')).toHaveCount(0);
    await expect(page.getByText('의료 진단·처방은 답할 수 없어요.', { exact: false })).toBeVisible();
    await fits(page);
    await page.screenshot({ path: info.outputPath('consult-guest.png'), fullPage: true });
  });

  test('회원은 상담문의와 예전 운영 문의를 한 목록에서 본다', async ({ page }, info) => {
    await mockConsult(page, 'USER');
    await page.goto('/consult');
    const list = page.getByRole('region', { name: '내 문의' });
    await expect(list.getByText('5건')).toBeVisible();
    const rows = list.getByRole('listitem');
    await expect(rows).toHaveCount(5);
    await expect(rows.nth(0)).toContainText('개인일지에 어제 기록이 안 보여요');
    await expect(rows.nth(0)).toContainText('개인일지 · 12월 8일');
    await expect(rows.nth(0)).toContainText('답변대기');
    await expect(rows.nth(1)).toContainText('답변완료');
    await expect(rows.nth(2)).toContainText('운영 문의 · 11월 20일');
    await expect(rows.nth(3)).toContainText('운영 문의 · 11월 10일');
    await expect(rows.nth(4)).toContainText('상담문의 · 11월 5일');
    await expect(rows.nth(0).getByRole('link')).toHaveAttribute('href', '/consult/101');
    await expect(list).not.toContainText('다른 회원 문의');
    await fits(page);
    // 하단 메뉴는 폰·태블릿 폭에서만 보인다.
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('navigation', { name: '하단 메뉴' }).getByRole('link', { name: '마이페이지' })).toHaveAttribute('aria-current', 'page');
    await page.setViewportSize(viewport);
    await page.screenshot({ path: info.outputPath('consult-member.png'), fullPage: true });
  });

  test('문의 남기기: 분류를 고르지 않으면 막고, 분류는 제목 앞에 붙여 저장한다', async ({ page }, info) => {
    const sent = await mockConsult(page, 'USER');
    await page.goto('/consult/write');
    await expect(page.getByRole('heading', { name: '문의 남기기' })).toBeVisible();
    await page.getByLabel('제목').fill('개인일지에 어제 기록이 안 보여요');
    const body = '어제 저녁에 기록했는데 달력에 표시가 없어요.';
    await page.getByLabel('내용').fill(body);
    await expect(page.getByText(`${Array.from(body).length} / 1000`)).toBeVisible();
    await page.getByRole('button', { name: '문의 등록하기' }).click();
    await expect(page.getByText('어떤 문의인지 분류를 골라 주세요.')).toBeVisible();
    expect(sent).toHaveLength(0);
    await page.getByRole('button', { name: '개인일지', exact: true }).click();
    await expect(page.getByRole('button', { name: '개인일지', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await fits(page);
    await page.screenshot({ path: info.outputPath('consult-write.png'), fullPage: true });
    await page.getByRole('button', { name: '문의 등록하기' }).click();
    await expect(page).toHaveURL(/\/consult\/200$/);
    expect(sent[0]).toMatchObject({
      method: 'POST',
      path: '/api/posts',
      body: { boardId: CONSULT_BOARD, title: '[개인일지] 개인일지에 어제 기록이 안 보여요', isAnonymous: false },
    });
  });

  test('내 문의 상세: 운영자 답변이 이어 보이고, 추가로 물어보기는 새 문의로 이전 번호를 남긴다', async ({ page }, info) => {
    const sent = await mockConsult(page, 'USER');
    await page.goto('/consult/102');
    await expect(page.getByRole('heading', { name: '닉네임을 바꾸고 싶어요' })).toBeVisible();
    await expect(page.getByText('회원정보 · 12월 3일')).toBeVisible();
    const answer = page.getByRole('region', { name: '운영자 답변' });
    await expect(answer.getByText('헤르프리 운영자')).toBeVisible();
    await expect(answer).toContainText('회원정보 수정에서 바꿀 수 있어요');
    await expect(page.getByText('새 문의로 등록되며, 이전 문의 번호가 함께 남아요.')).toBeVisible();
    await fits(page);
    await page.screenshot({ path: info.outputPath('consult-detail.png'), fullPage: true });

    await page.getByRole('link', { name: '추가로 물어보기' }).click();
    await expect(page).toHaveURL(/\/consult\/write\?followUp=102$/);
    await expect(page.getByText('이전 문의 #102에 이어서 남기는 문의예요.', { exact: false })).toBeVisible();
    await expect(page.getByLabel('제목')).toHaveValue('추가 문의: 닉네임을 바꾸고 싶어요');
    await expect(page.getByRole('button', { name: '회원정보', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await page.getByLabel('내용').fill('설정 메뉴가 안 보여요.');
    await page.getByRole('button', { name: '문의 등록하기' }).click();
    await expect(page).toHaveURL(/\/consult\/200$/);
    expect(sent[0].body).toMatchObject({
      title: '[회원정보] 추가 문의: 닉네임을 바꾸고 싶어요',
      content: '설정 메뉴가 안 보여요.\n\n(이전 문의 #102에 이어서)',
    });
  });

  test('답변이 아직 없으면 기다리는 중이라고 알린다', async ({ page }) => {
    await mockConsult(page, 'USER');
    await page.goto('/consult/101');
    await expect(page.getByText('아직 답변이 없어요.')).toBeVisible();
    await expect(page.getByText('답변대기')).toBeVisible();
  });

  test('다른 회원 문의는 열 수 없다', async ({ page }) => {
    await mockConsult(page, 'USER');
    await page.goto('/consult/300');
    await expect(page.getByText('이 문의를 볼 수 없어요.', { exact: false })).toBeVisible();
    await expect(page.getByText('다른 회원 글')).toHaveCount(0);
  });

  test('예전 운영 문의 주소는 상담문의로 이어지고, 이미지가 있는 글은 기존 편집기로 고쳐 이미지를 지우지 않는다', async ({ page }) => {
    const sent = await mockConsult(page, 'USER');
    await page.goto('/inquiry');
    await expect(page).toHaveURL(/\/consult$/);
    await page.goto('/inquiry/write?postId=90');
    await expect(page).toHaveURL(/\/consult\/write\?postId=90$/);
    await expect(page.getByLabel(/^제목/)).toHaveValue('예전 운영 문의 글');
    await page.getByLabel(/^제목/).fill('예전 운영 문의 글 (고침)');
    await page.getByRole('button', { name: '수정하기' }).click();
    await expect(page).toHaveURL(/\/consult\/90$/);
    expect(sent[0]).toMatchObject({ method: 'PATCH', path: '/api/posts/90', body: { imageUrl: null } });
    // 다시 불러온 상세에 고친 제목과 원래 첨부 이미지가 그대로 있다
    await expect(page.getByRole('heading', { name: '예전 운영 문의 글 (고침)' })).toBeVisible();
    await expect(page.getByAltText('문의 첨부 이미지')).toHaveCount(1);
  });

  test('회원이 예전 글 주소로 자기 문의를 열면 상담문의 상세로 간다', async ({ page }) => {
    await mockConsult(page, 'USER');
    await page.goto('/community/posts/102');
    await expect(page).toHaveURL(/\/consult\/102$/);
    await expect(page.getByRole('heading', { name: '닉네임을 바꾸고 싶어요' })).toBeVisible();
  });

  test('운영자는 전체 문의에서 답변대기만 골라 보고, 답변 화면으로 간다', async ({ page }, info) => {
    await mockConsult(page, 'ADMIN');
    await page.goto('/consult?status=pending');
    const list = page.getByRole('region', { name: '전체 문의' });
    await expect(list.getByRole('button', { name: '답변대기 3' })).toHaveAttribute('aria-pressed', 'true');
    await expect(list.getByRole('listitem')).toHaveCount(3);
    await expect(list.getByRole('listitem').first().getByRole('link')).toHaveAttribute('href', '/community/posts/300');
    await expect(page.getByRole('link', { name: '문의 남기기' })).toHaveCount(0);
    await list.getByRole('button', { name: '전체' }).click();
    await expect(list.getByRole('listitem')).toHaveCount(6);
    await fits(page);
    await page.screenshot({ path: info.outputPath('consult-admin.png'), fullPage: true });
  });

  test('60자 넘는 예전 제목도 분류 없이 그대로 고칠 수 있다', async ({ page }) => {
    const sent = await mockConsult(page, 'USER');
    const longTitle = `분류 없이 남긴 아주 긴 예전 제목 ${'가'.repeat(60)}`;
    await page.goto('/consult/write?postId=95');
    await expect(page.getByRole('heading', { name: '문의 수정' })).toBeVisible();
    await expect(page.getByLabel('제목')).toHaveValue(longTitle);
    await expect(page.locator('[aria-pressed="true"]')).toHaveCount(0);
    await page.getByLabel('내용').fill('내용만 고쳤어요');
    await page.getByRole('button', { name: '수정하기' }).click();
    await expect(page).toHaveURL(/\/consult\/95$/);
    expect(sent[0].body).toMatchObject({ title: longTitle, content: '내용만 고쳤어요', imageUrl: null });
  });

  test('문의가 많으면 더 보기로 최신순을 지키며 끝까지 불러온다', async ({ page }) => {
    await mockConsult(page, 'USER', { bulk: 25 });
    await page.goto('/consult');
    const list = page.getByRole('region', { name: '내 문의' });
    await expect(list.getByText('30건')).toBeVisible();
    await expect(list.getByRole('listitem')).toHaveCount(22);
    await expect(list.getByRole('listitem').first()).toContainText('개인일지에 어제 기록이 안 보여요');
    await list.getByRole('button', { name: '문의 더 보기' }).click();
    await expect(list.getByRole('listitem')).toHaveCount(30);
    await expect(list.getByRole('listitem').last()).toContainText('예전 문의 25');
    await expect(list.getByRole('button', { name: '문의 더 보기' })).toHaveCount(0);
  });

  test('뒤로가기: 들어온 화면으로 돌아가고, 등록 뒤에는 글쓰기 화면을 다시 만나지 않는다', async ({ page }) => {
    await mockConsult(page, 'USER');
    await page.goto('/qna');
    await page.getByRole('link', { name: '상담문의', exact: true }).click();
    await expect(page).toHaveURL(/\/consult$/);
    await page.getByRole('button', { name: '이전 화면으로' }).click();
    await expect(page).toHaveURL(/\/qna$/);

    await page.goto('/consult/102');
    await page.getByRole('button', { name: '내 문의 목록으로' }).click();
    await expect(page).toHaveURL(/\/consult$/);

    await page.getByRole('link', { name: '문의 남기기' }).click();
    await expect(page).toHaveURL(/\/consult\/write$/);
    await page.getByRole('button', { name: '기타', exact: true }).click();
    await page.getByLabel('제목').fill('질문');
    await page.getByLabel('내용').fill('내용');
    await page.getByRole('button', { name: '문의 등록하기' }).click();
    await expect(page).toHaveURL(/\/consult\/200$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/consult$/);
  });

  test('서식 있는 예전 글은 기존 편집기로 고치고, 다시 열어도 굵은 글씨가 남는다', async ({ page }) => {
    const sent = await mockConsult(page, 'USER');
    await page.goto('/consult/96');
    await expect(page.locator('strong', { hasText: '굵게 쓴 부분' })).toHaveCount(1);
    await page.getByRole('link', { name: '수정' }).click();
    await expect(page).toHaveURL(/\/consult\/write\?postId=96$/);
    await page.getByLabel(/^제목/).fill('서식 있는 예전 상담문의 (고침)');
    await page.getByRole('button', { name: '수정하기' }).click();
    await expect(page).toHaveURL(/\/consult\/96$/);
    expect(sent[0].body).toMatchObject({ imageUrl: null });
    expect(JSON.stringify(sent[0].body?.richContent ?? '')).toContain('bold');
    await expect(page.getByRole('heading', { name: '서식 있는 예전 상담문의 (고침)' })).toBeVisible();
    await expect(page.locator('strong', { hasText: '굵게 쓴 부분' })).toHaveCount(1);
  });

  test('한 게시판 목록이 실패하면 빈 목록 대신 오류를 보이고, 다시 불러오면 합쳐서 보인다', async ({ page }) => {
    await mockConsult(page, 'USER', { failInquiryOnce: true });
    await page.goto('/consult');
    const list = page.getByRole('region', { name: '내 문의' });
    await expect(list.getByText('일시적인 오류가 발생했어요.')).toBeVisible();
    await expect(list.getByText('아직 남긴 문의가 없어요.')).toHaveCount(0);
    await list.getByRole('button', { name: '다시 불러오기' }).click();
    await expect(list.getByRole('listitem')).toHaveCount(5);
  });

  test('운영자: 불러온 범위에 답변대기가 없어도 확정하지 않고 더 불러와 찾는다', async ({ page }) => {
    await mockConsult(page, 'ADMIN', { bulk: 25, pendingOnlyOld: true });
    await page.goto('/consult?status=pending');
    const list = page.getByRole('region', { name: '전체 문의' });
    await expect(list.getByRole('button', { name: '불러온 문의 중 답변대기 0', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(list.getByText('불러온 문의 중에는 답변대기가 없어요.', { exact: false })).toBeVisible();
    await expect(list.getByText('답변을 기다리는 문의가 없어요.')).toHaveCount(0);
    await list.getByRole('button', { name: '문의 더 보기' }).click();
    await expect(list.getByRole('button', { name: '답변대기 1' })).toBeVisible();
    await expect(list.getByRole('listitem')).toHaveCount(1);
    await expect(list.getByRole('listitem').first()).toContainText('예전 문의 25');
  });
});
