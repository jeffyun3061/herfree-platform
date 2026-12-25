// V2__seed_boards.sql의 board_type 코드와 동기화
import { isOffCommunityPrivateBoardType } from '@/domain/board/privateBoard';

export type BoardType =
  | 'NOTICE'
  | 'ANONYMOUS_QUESTION'
  | 'PHOBIA'
  | 'SYMPTOM'
  | 'EXPERIENCE'
  | 'RELATIONSHIP'
  | 'SUPPORT'
  | 'EXPERT'
  | 'PRODUCT_REVIEW'
  | 'FREE'
  | 'QUESTION'
  | 'SECRET_STORY'
  | 'INQUIRY'
  | 'PRIVATE_CONSULT';

// GET /api/boards 응답 (BoardResponse)
export type Board = {
  id: number;
  name: string;
  description: string;
  boardType: string;
};

export type BoardIconKey =
  | 'notice'
  | 'phobia'
  | 'symptom'
  | 'experience'
  | 'relationship'
  | 'support'
  | 'expert'
  | 'product'
  | 'free';

const BOARD_ICON_KEYS: Record<string, BoardIconKey> = {
  NOTICE: 'notice',
  PHOBIA: 'phobia',
  SYMPTOM: 'symptom',
  EXPERIENCE: 'experience',
  RELATIONSHIP: 'relationship',
  SUPPORT: 'support',
  EXPERT: 'expert',
  PRODUCT_REVIEW: 'product',
  FREE: 'free',
};

const BOARD_ACCENT_CLASSES: Record<string, string> = {
  NOTICE: 'bg-gold/15 text-gold',
  PHOBIA: 'bg-cream-dark text-muted',
  SYMPTOM: 'bg-primary/10 text-primary',
  EXPERIENCE: 'bg-gold/10 text-primary',
  RELATIONSHIP: 'bg-gold/15 text-gold',
  SUPPORT: 'bg-primary/10 text-primary-light',
  EXPERT: 'bg-primary/15 text-primary',
  PRODUCT_REVIEW: 'bg-gold/10 text-gold',
  FREE: 'bg-cream-dark text-primary',
};

export function getBoardIconKey(boardType: string): BoardIconKey {
  return BOARD_ICON_KEYS[boardType] ?? 'free';
}

export function getBoardAccentClass(boardType: string): string {
  return BOARD_ACCENT_CLASSES[boardType] ?? 'bg-cream-dark text-primary';
}

const BOARD_BANNER_CLASSES: Record<string, string> = {
  NOTICE: 'bg-gold text-gold-foreground',
  SYMPTOM: 'bg-primary text-primary-foreground',
  SUPPORT: 'bg-primary-light text-primary-foreground',
  EXPERT: 'bg-primary text-primary-foreground',
  FREE: 'bg-primary/90 text-primary-foreground',
};

export function getBoardBannerClass(boardType: string): string {
  return BOARD_BANNER_CLASSES[boardType] ?? 'bg-cream text-cream-foreground ring-1 ring-border/80';
}

/** 게시판 표시 색 — 익명 고민은 연한 초록, 연애고지는 연한 분홍, 나머지는 베이지 */
const BOARD_TAG_CLASSES: Record<string, string> = {
  ANONYMOUS_QUESTION: 'bg-[#E4EFE8] text-[#245A47]',
  RELATIONSHIP: 'bg-[#F8E5E3] text-[#8A3A3A]',
};

const DEFAULT_BOARD_TAG_CLASS = 'bg-[#F1E9DA] text-[#5A5243]';

export function getBoardTagClass(boardType: string): string {
  return BOARD_TAG_CLASSES[boardType] ?? DEFAULT_BOARD_TAG_CLASS;
}

/** 배경 없이 글자색만으로 게시판을 구분할 때 */
const BOARD_LABEL_CLASSES: Record<string, string> = {
  ANONYMOUS_QUESTION: 'text-[#15695E]',
  RELATIONSHIP: 'text-[#A2452F]',
};

export function getBoardLabelClass(boardType: string): string {
  return BOARD_LABEL_CLASSES[boardType] ?? 'text-[#6B5B3E]';
}

export function findBoardByType(boards: Board[], boardType: BoardType): Board | undefined {
  return boards.find((board) => board.boardType === boardType);
}

/** 운영자 전용 게시판 — 커뮤니티 글쓰기 UI·API 모두 금지, 공지는 `/admin` CMS 사용 */
export function isStaffOnlyBoardType(boardType: string): boolean {
  return boardType === 'NOTICE' || boardType === 'EXPERT';
}

// 공지·전문가·푸터 전용 비공개 게시판은 일반 커뮤니티 글쓰기 대상에서 제외
export function getWritableBoards(boards: Board[]): Board[] {
  return boards.filter(
    (board) =>
      !isStaffOnlyBoardType(board.boardType) && !isOffCommunityPrivateBoardType(board.boardType),
  );
}

export function canWriteToBoardViaCommunity(board: Board | undefined | null): boolean {
  if (!board) return false;
  return !isStaffOnlyBoardType(board.boardType);
}
