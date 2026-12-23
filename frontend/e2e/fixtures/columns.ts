import type { Page } from '@playwright/test';

/** 운영과 비슷한 칼럼 5개(고정 1개, 사진 있음). 본문에 소제목·인용 표시가 들어 있다. */
const body = [
  '항바이러스제를 먹으면 증상이 금방 좋아진다. 그런데 대부분 여기서 같은 질문에 부딪힌다.',
  '',
  '> "왜 또 재발하는 거지?"',
  '',
  '나도 똑같은 질문을 했다. 약을 먹고 나았는데, 한 달 후 다시 증상이 나타났다.',
  '## 바이러스는 어디에 숨어 있을까',
  '헤르페스 바이러스는 첫 감염이 가라앉은 뒤에도 감각신경을 따라 신경절에 잠복한다.',
].join('\n');

function column(id: number, title: string, category: string, createdAt: string, patch: Record<string, unknown> = {}) {
  return {
    id, authorId: 1, title, content: body, imageUrl: id % 2 ? '/images/dashboard/journal-bg-750.webp' : '/images/main.png',
    category, contentType: 'ADMIN', status: 'ACTIVE', sortOrder: 0, isPinned: false,
    createdAt, updatedAt: createdAt, ...patch,
  };
}

export const COLUMNS = [
  column(1, '#0 헤르페스가 괜찮아지기 까지', '심리케어', '2026-08-12T01:00:00Z', { isPinned: true }),
  column(6, '#5 왜 끝없이 재발하는가?', '의학정보', '2026-12-15T01:00:00Z'),
  column(5, '#4 헤르페스라는 말을 처음 들었던 날', '심리케어', '2026-10-19T01:00:00Z'),
  column(4, '#3 라이신 영양제, 함량이 높을수록 좋은 걸까?', '의학정보', '2026-10-16T01:00:00Z'),
  column(3, '#2 헤르페스 고지, 언제 말하는 게 맞을까', '생활관리', '2026-10-01T01:00:00Z'),
];

export async function mockColumns(page: Page) {
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path === '/api/users/me') {
      await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ success: false, message: '인증이 필요합니다.' }) });
      return;
    }
    let data: unknown = {};
    if (path === '/api/contents') {
      const category = url.searchParams.get('category');
      const items = category ? COLUMNS.filter((item) => item.category === category) : COLUMNS;
      data = { content: items, totalElements: items.length, totalPages: 1, number: 0, size: 50, first: true, last: true };
    } else if (path.startsWith('/api/contents/')) {
      const id = Number(path.split('/').pop());
      const found = COLUMNS.find((item) => item.id === id);
      if (!found) {
        await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ success: false, message: '글을 찾을 수 없습니다.' }) });
        return;
      }
      data = found;
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, data }) });
  });
}
