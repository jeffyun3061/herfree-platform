import type { Page } from '@playwright/test';

/** 운영과 비슷한 영상 6개. withTopics=false면 지금 서버처럼 주제·고정 칸이 없다. */
type FixtureVideo = Record<string, unknown> & { id: number; topic?: string; isPinned?: boolean };

function video(id: number, title: string, patch: Partial<FixtureVideo> = {}): FixtureVideo {
  return {
    id, title, youtubeUrl: `https://www.youtube.com/watch?v=vid${id}`, youtubeVideoId: `vid${id}`,
    thumbnailUrl: id % 2 ? '/images/dashboard/journal-bg-750.webp' : '/images/main.png',
    description: title, relatedBoardId: null, isVisible: true, sortOrder: 0, isFeatured: false,
    createdAt: '2026-11-01T01:00:00Z', ...patch,
  };
}

const BASE = [
  video(5, '라이신 영양제 추천 | 네이버 상위 3개 직접 비교했습니다', { isFeatured: true, topic: 'NUTRITION_RELAPSE' }),
  video(1, '헤르페스 2형 진단받았다면 | 확진 후 가장 먼저 해야 할 것들', { isPinned: true, topic: 'EARLY_DIAGNOSIS', description: '확진 직후 꼭 알아야 할 것들을 정리했어요.' }),
  video(2, '애인이 헤르페스가 있다면 반드시 알아야 할 상식 3가지', { topic: 'RELATIONSHIP' }),
  video(3, '헤르페스 영상 댓글 1,700개 다 읽어봤습니다', { topic: 'EARLY_DIAGNOSIS' }),
  video(4, '헤르페스 2형 Q&A | 아직도 헤르페스 하면 문란한 사람이 떠오르나요?', { topic: 'EARLY_DIAGNOSIS' }),
  video(6, '헤르페스 재발, 막아준다는 제품에 돈 쓰기 전에 보세요', { topic: 'NUTRITION_RELAPSE' }),
];

export function videoFixtures(withTopics: boolean) {
  return BASE.map(({ topic, isPinned, ...rest }) => (withTopics ? { ...rest, topic, isPinned: isPinned ?? false } : rest));
}

export async function mockVideos(page: Page, withTopics: boolean) {
  const videos = videoFixtures(withTopics);
  await page.route(/youtube(-nocookie)?\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path === '/api/users/me') {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, message: '인증이 필요합니다.' }) });
      return;
    }
    let data: unknown = {};
    if (path === '/api/videos') {
      data = { content: videos, totalElements: videos.length, totalPages: 1, number: 0, size: 50, first: true, last: true };
    } else if (path.startsWith('/api/videos/')) {
      const found = videos.find((item) => item.id === Number(path.split('/').pop()));
      if (!found) {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, message: '영상을 찾을 수 없습니다.' }) });
        return;
      }
      data = found;
    } else if (path === '/api/boards') {
      data = [{ id: 7, name: '익명 질문', boardType: 'ANONYMOUS_QUESTION' }];
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
  });
}
