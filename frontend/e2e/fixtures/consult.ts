import type { Page } from '@playwright/test';

/** 상담문의 화면용 가짜 서버. 회원은 본인 글만, 운영자는 전체 글을 받는 실제 서버 규칙을 흉내 낸다. */
export const CONSULT_BOARD = 20;
export const INQUIRY_BOARD = 21;

type FixturePost = {
  id: number;
  boardId: number;
  title: string;
  content: string;
  createdAt: string;
  staffReplied: boolean;
  imageUrl?: string | null;
  richContent?: string | null;
  mine?: boolean;
};

const POSTS: FixturePost[] = [
  { id: 101, boardId: CONSULT_BOARD, title: '[개인일지] 개인일지에 어제 기록이 안 보여요', content: '어제 저녁에 수면이랑 스트레스 기록했는데 오늘 들어가 보니 달력에 표시가 없어요. 아이폰 사파리로 쓰고 있어요.', createdAt: '2026-12-08T03:00:00Z', staffReplied: false },
  { id: 102, boardId: CONSULT_BOARD, title: '[회원정보] 닉네임을 바꾸고 싶어요', content: '가입할 때 대충 지은 닉네임인데 바꿀 수 있나요? 마이페이지에서 못 찾겠어요.', createdAt: '2026-12-03T03:00:00Z', staffReplied: true },
  { id: 90, boardId: INQUIRY_BOARD, title: '예전 운영 문의 글', content: '예전 운영 문의 게시판에 남긴 글이에요.', createdAt: '2026-11-20T03:00:00Z', staffReplied: true, imageUrl: '/images/main.png' },
  { id: 300, boardId: CONSULT_BOARD, title: '[기타] 다른 회원 문의', content: '다른 회원 글', createdAt: '2026-12-09T03:00:00Z', staffReplied: false, mine: false },
  { id: 96, boardId: CONSULT_BOARD, title: '서식 있는 예전 상담문의', content: '굵게 쓴 부분\n보통 글', createdAt: '2026-11-05T03:00:00Z', staffReplied: true,
    richContent: JSON.stringify({ type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'text', marks: [{ type: 'bold' }], text: '굵게 쓴 부분' }] },
      { type: 'paragraph', content: [{ type: 'text', text: '보통 글' }] },
    ] }) },
  { id: 95, boardId: INQUIRY_BOARD, title: `분류 없이 남긴 아주 긴 예전 제목 ${'가'.repeat(60)}`, content: '서식 없는 예전 글', createdAt: '2026-11-10T03:00:00Z', staffReplied: false },
];

const COMMENTS: Record<number, { id: number; content: string; createdAt: string }[]> = {
  102: [{ id: 1, content: '마이페이지 > 설정 > 회원정보 수정에서 바꿀 수 있어요. 다른 문제가 있으면 여기 이어서 남겨 주세요.', createdAt: '2026-12-04T03:00:00Z' }],
  90: [{ id: 2, content: '확인했어요. 감사합니다.', createdAt: '2026-11-21T03:00:00Z' }],
};

const BOARDS = [
  { id: 7, name: '익명 고민', boardType: 'ANONYMOUS_QUESTION' },
  { id: CONSULT_BOARD, name: '상담문의', boardType: 'PRIVATE_CONSULT' },
  { id: INQUIRY_BOARD, name: '운영 문의', boardType: 'INQUIRY' },
];

export type ConsultRole = 'GUEST' | 'USER' | 'ADMIN';

/** bulk: 예전 운영 문의 게시판에 답변완료 글을 더 넣어 여러 페이지를 만든다(최신 글보다 오래된 시각). */
/**
 * bulk: 예전 운영 문의 게시판에 답변완료 글을 더 넣어 여러 페이지를 만든다(기본 글보다 오래된 시각).
 * pendingOnlyOld: 기본 글은 모두 답변완료로, 맨 마지막 bulk 글만 답변대기로 둔다.
 * failInquiryOnce: 운영 문의 게시판 첫 목록 요청만 실패시킨다.
 */
export async function mockConsult(
  page: Page,
  role: ConsultRole,
  options: { bulk?: number; pendingOnlyOld?: boolean; failInquiryOnce?: boolean } = {},
) {
  const posts: FixturePost[] = POSTS.map((post) => ({ ...post, staffReplied: options.pendingOnlyOld ? true : post.staffReplied }));
  const bulk = options.bulk ?? 0;
  for (let index = 0; index < bulk; index += 1) {
    posts.push({ id: 1000 + index, boardId: INQUIRY_BOARD, title: `[기타] 예전 문의 ${index + 1}`, content: '예전 글', createdAt: new Date(Date.UTC(2026, 9, 30, 0, 0) - index * 60000).toISOString(), staffReplied: !(options.pendingOnlyOld && index === bulk - 1) });
  }
  let inquiryFailures = options.failInquiryOnce ? 1 : 0;
  const sent: { method: string; path: string; body: Record<string, unknown> | null }[] = [];
  const staff = role === 'ADMIN';
  const visible = (post: FixturePost) => staff || post.mine !== false;
  const board = (id: number) => BOARDS.find((item) => item.id === id)!;
  const listItem = (post: FixturePost) => ({
    id: post.id, boardId: post.boardId, boardName: board(post.boardId).name, boardType: board(post.boardId).boardType,
    title: post.title, contentPreview: post.content.slice(0, 40), authorNickname: '나', viewCount: 0,
    commentCount: (COMMENTS[post.id] ?? []).length, createdAt: post.createdAt, isMyPost: post.mine !== false,
    readable: true, staffReplied: post.staffReplied,
  });
  const detail = (post: FixturePost) => ({
    ...listItem(post), content: post.content, richContent: post.richContent ?? null, visibility: 'MEMBERS_ONLY',
    isAnonymous: false, shareable: false, imageUrl: post.imageUrl ?? null, updatedAt: post.createdAt,
  });
  const json = (status: number, payload: unknown) => ({ status, contentType: 'application/json', body: JSON.stringify(payload) });

  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    if (method !== 'GET' && path !== '/api/events') sent.push({ method, path, body: request.postDataJSON() as Record<string, unknown> | null });

    if (path === '/api/users/me') {
      if (role === 'GUEST') return route.fulfill(json(401, { success: false, message: '인증이 필요합니다.' }));
      return route.fulfill(json(200, { success: true, data: { id: staff ? 1 : 7, nickname: staff ? '운영자' : '회원', role } }));
    }
    if (path === '/api/auth/admin-mfa/status') return route.fulfill(json(200, { success: true, data: { enrolled: true, verified: true, expiresIn: 900 } }));
    if (path === '/api/boards') return route.fulfill(json(200, { success: true, data: BOARDS }));
    if (path === '/api/posts' && method === 'GET') {
      const boardId = Number(url.searchParams.get('boardId'));
      if (role === 'GUEST') return route.fulfill(json(403, { success: false, message: '권한이 없습니다.' }));
      if (boardId === INQUIRY_BOARD && inquiryFailures > 0) {
        inquiryFailures -= 1;
        return route.fulfill(json(500, { success: false, message: '일시적인 오류가 발생했어요.' }));
      }
      const all = posts
        .filter((post) => post.boardId === boardId && visible(post))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const number = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 20);
      const content = all.slice(number * size, number * size + size).map(listItem);
      const totalPages = Math.max(1, Math.ceil(all.length / size));
      return route.fulfill(json(200, { success: true, data: { content, totalElements: all.length, totalPages, number, size, first: number === 0, last: number >= totalPages - 1 } }));
    }
    if (path === '/api/posts' && method === 'POST') {
      const body = request.postDataJSON() as { boardId: number; title: string; content: string };
      return route.fulfill(json(200, { success: true, data: detail({ id: 200, boardId: body.boardId, title: body.title, content: body.content, createdAt: '2026-12-10T03:00:00Z', staffReplied: false }) }));
    }
    const commentsMatch = path.match(/^\/api\/posts\/(\d+)\/comments$/);
    if (commentsMatch) {
      const content = (COMMENTS[Number(commentsMatch[1])] ?? []).map((comment) => ({
        ...comment, postId: Number(commentsMatch[1]), authorNickname: '운영자', isAnonymous: false, parentId: null, isMyComment: false,
      }));
      return route.fulfill(json(200, { success: true, data: { content, totalElements: content.length, totalPages: content.length ? 1 : 0, number: 0, size: 20, first: true, last: true } }));
    }
    const postMatch = path.match(/^\/api\/posts\/(\d+)$/);
    if (postMatch) {
      const post = posts.find((item) => item.id === Number(postMatch[1]));
      if (!post || !visible(post)) return route.fulfill(json(403, { success: false, message: '접근 권한이 없습니다.' }));
      if (method === 'PATCH') {
        // 실제 서버처럼 저장한다: imageUrl이 null이면 기존 이미지를 그대로 둔다
        const body = request.postDataJSON() as { title: string; content: string; imageUrl?: string | null; richContent?: string | null };
        post.title = body.title;
        post.content = body.content;
        post.richContent = body.richContent ?? null;
        if (body.imageUrl !== null && body.imageUrl !== undefined) post.imageUrl = body.imageUrl || null;
        return route.fulfill(json(200, { success: true, data: detail(post) }));
      }
      return route.fulfill(json(200, { success: true, data: detail(post) }));
    }
    return route.fulfill(json(200, { success: true, data: null }));
  });
  await page.route('**/images/**', (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>' }));
  return sent;
}
