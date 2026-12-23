import { POST_TITLE_MAX_LENGTH } from '@/domain/post/types';

/**
 * 상담문의 — 문의 창구는 상담문의(PRIVATE_CONSULT) 하나로 모은다.
 * 예전 운영 문의(INQUIRY) 글은 옮기지 않고, 목록·상세에서 함께 보여준다.
 */
export const INQUIRY_BOARD_TYPES = ['PRIVATE_CONSULT', 'INQUIRY'] as const;
export type InquiryBoardType = (typeof INQUIRY_BOARD_TYPES)[number];

export function isInquiryBoard(boardType: string | undefined | null): boardType is InquiryBoardType {
  return boardType === 'PRIVATE_CONSULT' || boardType === 'INQUIRY';
}

export const INQUIRY_CATEGORIES = [
  '회원가입·로그인',
  '개인일지',
  '글·댓글 신고',
  '탈퇴·기록 삭제',
  '회원정보',
  '기타',
] as const;
export type InquiryCategory = (typeof INQUIRY_CATEGORIES)[number];

/** 새 문의 제목 입력 한도(분류 접두어 제외). 서버 한도 200자 안에서 여유를 둔다. */
export const INQUIRY_TITLE_MAX = 60;
/** 새 문의 본문 한도. 추가 문의 꼬리말도 이 안에 포함한다. */
export const INQUIRY_CONTENT_MAX = 1000;

/**
 * 임시 저장 규약: 서버에 분류 칸이 생기기 전까지 제목 맨 앞에 "[분류] "를 붙여 저장한다.
 * 정해진 6개 분류만 맨 앞에서 한 번만 읽고, 모르는 접두어는 제목 그대로 둔다.
 */
function categoryPrefix(category: InquiryCategory): string {
  return `[${category}] `;
}

export function parseInquiryTitle(raw: string): { category: InquiryCategory | null; title: string } {
  for (const category of INQUIRY_CATEGORIES) {
    const prefix = categoryPrefix(category);
    if (raw.startsWith(prefix) && raw.slice(prefix.length).trim()) {
      return { category, title: raw.slice(prefix.length) };
    }
  }
  return { category: null, title: raw };
}

export function composeInquiryTitle(category: InquiryCategory | null, title: string): string {
  const trimmed = title.trim();
  return category ? `${categoryPrefix(category)}${trimmed}` : trimmed;
}

/** 분류가 없는 예전 글은 게시판 이름으로 대신 보여준다. */
export function inquiryCategoryLabel(category: InquiryCategory | null, boardType: string): string {
  if (category) return category;
  return boardType === 'INQUIRY' ? '운영 문의' : '상담문의';
}

/** 글자 수는 화면에 보이는 글자 기준(이모지 1자)으로 자른다. */
function sliceChars(value: string, max: number): string {
  return Array.from(value).slice(0, max).join('');
}

export function charLength(value: string): number {
  return Array.from(value).length;
}

export function followUpFooter(postId: number): string {
  return `\n\n(이전 문의 #${postId}에 이어서)`;
}

export function followUpTitle(originalTitle: string): string {
  return sliceChars(`추가 문의: ${originalTitle.trim()}`, INQUIRY_TITLE_MAX);
}

/** 추가 문의는 꼬리말까지 합쳐 서버에 저장되는 본문이 1000자를 넘지 않게 한다. */
export function inquiryContentLimit(followUpId: number | null): number {
  return followUpId ? INQUIRY_CONTENT_MAX - charLength(followUpFooter(followUpId)) : INQUIRY_CONTENT_MAX;
}

export type InquiryFormInput = {
  mode: 'create' | 'edit';
  category: InquiryCategory | null;
  title: string;
  content: string;
  followUpId?: number | null;
};

export function validateInquiryInput(input: InquiryFormInput): string | null {
  if (input.mode === 'create' && !input.category) return '어떤 문의인지 분류를 골라 주세요.';
  if (!input.title.trim()) return '제목을 입력해 주세요.';
  if (input.mode === 'create' && charLength(input.title.trim()) > INQUIRY_TITLE_MAX) {
    return `제목은 ${INQUIRY_TITLE_MAX}자까지 쓸 수 있어요.`;
  }
  if (composeInquiryTitle(input.category, input.title).length > POST_TITLE_MAX_LENGTH) {
    return `제목이 너무 길어요. 분류를 포함해 ${POST_TITLE_MAX_LENGTH}자 이하로 줄여 주세요.`;
  }
  if (!input.content.trim()) return '내용을 입력해 주세요.';
  const limit = inquiryContentLimit(input.mode === 'create' ? input.followUpId ?? null : null);
  if (charLength(input.content) > limit) return `내용은 ${limit}자까지 쓸 수 있어요.`;
  return null;
}

/** 새 폼으로 고쳐도 정보가 사라지지 않는 글: 서식·이미지 없고 1000자 이하. 그 외는 기존 편집기로 고친다. */
export function isPlainInquiry(post: { richContent?: string | null; imageUrl: string | null; content: string }): boolean {
  return !post.richContent && !post.imageUrl && charLength(post.content) <= INQUIRY_CONTENT_MAX;
}

export function formatMonthDay(iso: string): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return '';
  return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', timeZone: 'Asia/Seoul' }).format(time);
}

// ── 두 게시판 목록 합치기 ──────────────────────────────────────────

export type InquiryListItem = {
  id: number;
  createdAt: string;
  staffReplied: boolean;
};

export type BoardCursor<T extends InquiryListItem> = {
  items: T[];
  /** 다음에 불러올 페이지 번호 */
  nextPage: number;
  /** 서버에 더 남은 글이 없음 */
  exhausted: boolean;
  totalElements: number;
};

function timeOf(item: InquiryListItem): number {
  const time = Date.parse(item.createdAt);
  return Number.isNaN(time) ? 0 : time;
}

function byNewest(a: InquiryListItem, b: InquiryListItem): number {
  return timeOf(b) - timeOf(a) || b.id - a.id;
}

/**
 * 게시판마다 최신순으로 나눠 받은 글을 하나의 최신순 목록으로 합친다.
 * 아직 더 남은 게시판이 있으면, 그 게시판들이 마지막으로 준 글보다 확실히 최신인 글만 보여준다.
 * (같은 시각 글은 다음 페이지에 더 있을 수 있어 모두 받은 뒤에 보여준다.)
 */
export function mergeInquiryCursors<T extends InquiryListItem>(cursors: BoardCursor<T>[]) {
  const seen = new Set<number>();
  const all = cursors
    .flatMap((cursor) => cursor.items)
    .filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)))
    .sort(byNewest);
  const active = cursors.filter((cursor) => !cursor.exhausted);
  const totalElements = cursors.reduce((sum, cursor) => sum + cursor.totalElements, 0);

  if (active.length === 0) {
    return { visible: all, totalElements, complete: true };
  }

  const boundary = Math.max(
    ...active.map((cursor) =>
      cursor.items.length === 0 ? Number.POSITIVE_INFINITY : Math.min(...cursor.items.map(timeOf)),
    ),
  );
  return { visible: all.filter((item) => timeOf(item) > boundary), totalElements, complete: false };
}

export type InquiryStatusFilter = 'all' | 'pending';

export function filterInquiries<T extends InquiryListItem>(items: T[], filter: InquiryStatusFilter): T[] {
  return filter === 'pending' ? items.filter((item) => !item.staffReplied) : items;
}

export function inquiryStatusLabel(staffReplied: boolean): string {
  return staffReplied ? '답변완료' : '답변대기';
}
