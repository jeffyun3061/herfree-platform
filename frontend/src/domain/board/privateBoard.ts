/** 비공개·마스킹 게시판 정책 — 백엔드 PrivateBoardPolicy와 동일한 UX 규칙 */
export const MASKED_PRIVATE_TITLE = '******';

export const SECRET_STORY_DETAIL_MESSAGE = '비밀 사연 입니다.';

export type OffCommunityPrivateBoardType = 'INQUIRY' | 'PRIVATE_CONSULT';

/** @deprecated use {@link OffCommunityPrivateBoardType} */
export type PrivateBoardType = OffCommunityPrivateBoardType;

export function isInquiryBoardType(boardType: string): boolean {
  return boardType === 'INQUIRY';
}

export function isSecretConsultBoardType(boardType: string): boolean {
  return boardType === 'PRIVATE_CONSULT';
}

export function isSecretStoryBoardType(boardType: string): boolean {
  return boardType === 'SECRET_STORY';
}

export function isQuestionBoardType(boardType: string): boolean {
  return boardType === 'QUESTION';
}

export function isAnonymousConcernBoard(boardType: string | undefined): boolean {
  return boardType === 'ANONYMOUS_QUESTION';
}

/** 푸터·전용 글쓰기 경로 — 운영 문의·상담문의 (커뮤니티 탭에는 비공개 게시판 미노출) */
export function isOffCommunityPrivateBoardType(boardType: string): boolean {
  return isInquiryBoardType(boardType) || isSecretConsultBoardType(boardType);
}

/** @deprecated use {@link isOffCommunityPrivateBoardType} */
export function isPrivateBoardType(boardType: string): boolean {
  return isOffCommunityPrivateBoardType(boardType);
}

/** 제목 마스킹·운영자 답글 정책 (비밀사연·문의·상담문의) */
export function isMaskedBoardType(boardType: string): boolean {
  return isInquiryBoardType(boardType)
    || isSecretConsultBoardType(boardType)
    || isSecretStoryBoardType(boardType);
}

/** 커뮤니티 탭에서 제외 (문의·전문가 정보방 — 칼럼 메뉴로 대체) */
export function isOffCommunityTabBoardType(boardType: string): boolean {
  return isInquiryBoardType(boardType) || boardType === 'EXPERT';
}

/** 공지 전체 목록은 커뮤니티 탭이 아니라 별도 화면에서 본다. */
export const NOTICE_LIST_PATH = '/notice';

export function isNoticeBoardType(boardType: string | undefined): boolean {
  return boardType === 'NOTICE';
}

/** 커뮤니티 상단 탭 — 회원이 이야기를 나누는 공개 게시판만 노출한다. 공지는 {@link NOTICE_LIST_PATH}에서 본다. */
export const COMMUNITY_ALL_TAB_LABEL = '전체';

export const COMMUNITY_TAB_BOARD_TYPES = [
  { boardType: 'ANONYMOUS_QUESTION', label: '익명 고민' },
  { boardType: 'FREE', label: '자유게시판' },
  { boardType: 'EXPERIENCE', label: '정보공유' },
  { boardType: 'RELATIONSHIP', label: '연애고지' },
  { boardType: 'PHOBIA', label: '검사대기' },
] as const;

const COMMUNITY_TAB_TYPE_ORDER = COMMUNITY_TAB_BOARD_TYPES.map((tab) => tab.boardType);

export function getCommunityBoardTabLabel(boardType: string): string | undefined {
  return COMMUNITY_TAB_BOARD_TYPES.find((tab) => tab.boardType === boardType)?.label;
}

/** 커뮤니티 탭 — 지정 순서만 노출 */
export function getCommunityBoards<T extends { boardType: string }>(boards: T[]): T[] {
  return COMMUNITY_TAB_TYPE_ORDER.map((boardType) =>
    boards.find((board) => board.boardType === boardType),
  ).filter((board): board is T => board !== undefined);
}

export function getPrivateBoardMetaByType(boardType: string) {
  if (isInquiryBoardType(boardType)) return PRIVATE_BOARD_META.INQUIRY;
  if (isSecretConsultBoardType(boardType)) return PRIVATE_BOARD_META.PRIVATE_CONSULT;
  return null;
}

export const PRIVATE_BOARD_META: Record<
  OffCommunityPrivateBoardType,
  { path: string; writePath: string; title: string; description: string; writeLabel: string }
> = {
  // 운영 문의는 상담문의로 합쳤다. 예전 글은 그대로 두고 화면·경로만 상담문의를 쓴다.
  INQUIRY: {
    path: '/consult',
    writePath: '/consult/write',
    title: '운영 문의',
    description:
      '서비스 문의·건의·악성 이용 신고 등 운영팀에 전달하는 비공개 게시판입니다. 다른 회원 글은 제목만 마스킹되어 보이며, 본인 글만 열람·수정할 수 있습니다. 답글은 운영자만 작성합니다.',
    writeLabel: '문의하기',
  },
  PRIVATE_CONSULT: {
    path: '/consult',
    writePath: '/consult/write',
    title: '상담문의',
    description:
      '서비스 이용·운영 관련 문의를 남기는 비공개 게시판입니다. 작성 내용은 권한이 있는 운영자만 확인하며, 의료 진단·처방·치료 상담은 제공하지 않습니다. 보관·삭제는 개인정보 처리방침을 따릅니다.',
    writeLabel: '문의 남기기',
  },
};

export const SECRET_STORY_BOARD_COPY = {
  title: '비밀사연',
  bannerTitle: '헤르프리에게 사연을 제보해 주세요',
  bannerDescription:
    '마음속 이야기를 안전하게 남겨 주세요. 본문은 운영자만 확인합니다.\n다른 회원에게는 제목만 보이며, 답변이 오면 답변완료로 표시됩니다.',
  writeLabel: '사연 남기기',
};

export function getMaskedBoardBackHref(boardType: string, boardId: number): string {
  if (isNoticeBoardType(boardType)) return NOTICE_LIST_PATH;
  if (isInquiryBoardType(boardType)) return PRIVATE_BOARD_META.INQUIRY.path;
  if (isSecretConsultBoardType(boardType)) return PRIVATE_BOARD_META.PRIVATE_CONSULT.path;
  return `/community/${boardId}`;
}

export function getPrivateBoardWriteHref(boardType: OffCommunityPrivateBoardType): string {
  return PRIVATE_BOARD_META[boardType].writePath;
}

export function resolvePrivateBoardWritePath(
  boards: { id: number; boardType: string }[],
  boardId: number,
): string | null {
  if (boardId <= 0) return null;
  const target = boards.find((board) => board.id === boardId);
  if (!target || !isOffCommunityPrivateBoardType(target.boardType)) return null;
  return getPrivateBoardMetaByType(target.boardType)?.writePath ?? null;
}

export function getPrivatePostWriteHref(boardType: string, postId: number): string | null {
  if (isInquiryBoardType(boardType)) return `${PRIVATE_BOARD_META.INQUIRY.writePath}?postId=${postId}`;
  if (isSecretConsultBoardType(boardType)) {
    return `${PRIVATE_BOARD_META.PRIVATE_CONSULT.writePath}?postId=${postId}`;
  }
  return null;
}
