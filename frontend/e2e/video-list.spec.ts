import { expect, test } from '@playwright/test';
import { mockVideos } from './fixtures/videos';

test.describe('video list and detail', () => {
  test('without topics from the server the list shows the featured video and compact rows only', async ({ page }) => {
    await mockVideos(page, false);
    await page.goto('/videos');
    await expect(page.getByRole('heading', { name: '추천 영상' })).toBeVisible();
    await expect(page.getByRole('group', { name: '영상 주제' })).toHaveCount(0);
    await expect(page.getByText('확진 직후라면 이 영상부터')).toHaveCount(0);
    await expect(page.getByRole('region', { name: '전체 영상' })).toContainText('5개');
    await expect(page.getByRole('region', { name: '전체 영상' }).getByRole('listitem')).toHaveCount(5);
    await expect(page.getByText('YouTube', { exact: true })).toHaveCount(0);
  });

  test('with topics the list counts topics, pins the starter video and filters', async ({ page }) => {
    await mockVideos(page, true);
    await page.goto('/videos');
    const chips = page.getByRole('group', { name: '영상 주제' });
    await expect(chips.getByRole('button', { name: '전체 6' })).toHaveAttribute('aria-pressed', 'true');
    await expect(chips.getByRole('button', { name: '확진 초기 3' })).toBeVisible();
    await expect(chips.getByRole('button', { name: /완치 소식/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /확진 직후라면 이 영상부터/ })).toHaveAttribute('href', '/videos/1');
    await expect(page.getByRole('region', { name: '전체 영상' })).toContainText('4개');

    await chips.getByRole('button', { name: '확진 초기 3' }).click();
    await expect(page.getByText('확진 직후라면 이 영상부터')).toHaveCount(0);
    await expect(page.getByRole('region', { name: '확진 초기 영상' })).toContainText('3개');
  });

  test('detail puts the player first, shows the title once and links FAQ, YouTube and an anonymous question', async ({ page }) => {
    await mockVideos(page, true);
    await page.goto('/videos/1');
    await expect(page.locator('iframe[title^="헤르페스 2형 진단받았다면"]')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('헤르페스 2형 진단받았다면 | 확진 후 가장 먼저 해야 할 것들');
    await expect(page.getByText('확진 직후 꼭 알아야 할 것들을 정리했어요.')).toBeVisible();
    await expect(page.getByRole('link', { name: '유튜브에서 보기' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=vid1');
    await expect(page.getByRole('link', { name: /관련 FAQ \d+개/ })).toHaveAttribute('href', `/qna?category=${encodeURIComponent('확진초기')}`);
    await expect(page.getByRole('link', { name: '글쓰기' })).toHaveAttribute('href', `/login?from=${encodeURIComponent('/community/write?boardId=7')}`);
    await expect(page.getByText('상담문의로')).toHaveCount(0);
    const related = page.getByRole('region', { name: '확진 초기 영상 더 보기' });
    await expect(related.locator('li')).toHaveCount(2);
    await expect(related.getByRole('link', { name: /헤르페스 2형 진단받았다면/ })).toHaveCount(0);
  });

  test('detail without topics hides a description equal to the title and the FAQ button', async ({ page }) => {
    await mockVideos(page, false);
    await page.goto('/videos/3');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('헤르페스 영상 댓글 1,700개 다 읽어봤습니다');
    await expect(page.getByText('헤르페스 영상 댓글 1,700개 다 읽어봤습니다')).toHaveCount(1);
    await expect(page.getByRole('link', { name: /관련 FAQ/ })).toHaveCount(0);
    const related = page.getByRole('region', { name: '다른 영상 더 보기' });
    await expect(related.locator('li')).toHaveCount(3);
    await expect(related.locator('li a').first()).toHaveAttribute('href', '/videos/4');
  });

  test('FAQ opens the category linked from a video', async ({ page }) => {
    await page.goto(`/qna?category=${encodeURIComponent('연애고지')}`);
    await expect(page.getByRole('button', { name: /연애고지/, pressed: true })).toBeVisible();
  });
});
