/**
 * 칼럼 목록·이어 읽기 계산. 입력은 서버가 준 순서(고정 → 관리자 정렬 → 최신) 그대로의 공개 칼럼 전체다.
 * complete=false(너무 많아 다 못 읽음)면 정확하다고 보일 수 없는 값(개수·최신·이전 글)은 만들지 않는다.
 */
import { CONTENT_CATEGORIES, type Content } from '@/domain/content/types';

export type ColumnCategoryChip = { category: string; count: number | null };

export type ColumnListView = {
  pinned: Content | null;
  /** 큰 카드. complete=false면 '최신'이라 부르지 않고 첫 글을 쓴다 */
  featured: Content | null;
  featuredIsLatest: boolean;
  rest: Content[];
};

function byNewest(a: Content, b: Content): number {
  // 서버 시각은 소수 초 자릿수가 달라질 수 있어 문자열이 아니라 시간값으로 비교한다.
  return Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id;
}

export function buildCategoryChips(all: Content[], complete: boolean): ColumnCategoryChip[] {
  const counts = new Map<string, number>();
  for (const item of all) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  const extra = Array.from(counts.keys()).filter((category) => category && !CONTENT_CATEGORIES.includes(category));
  const categories = [...CONTENT_CATEGORIES, ...extra];
  if (!complete) return categories.map((category) => ({ category, count: null }));
  return categories
    .map((category) => ({ category, count: counts.get(category) ?? 0 }))
    .filter((chip) => chip.count > 0);
}

export function buildColumnList(all: Content[], category: string | null, complete: boolean): ColumnListView {
  const inTab = category ? all.filter((item) => item.category === category) : all;
  // 고정 카드는 전체 탭에서만. 고정 글이 여러 개면 서버 순서 첫 번째만 카드로, 나머지는 목록 맨 앞.
  const pinnedAll = category ? [] : inTab.filter((item) => item.isPinned);
  const pinned = pinnedAll[0] ?? null;
  const candidates = inTab.filter((item) => !pinnedAll.includes(item));
  const featured = complete ? ([...candidates].sort(byNewest)[0] ?? null) : (candidates[0] ?? null);
  const rest = [...pinnedAll.slice(1), ...candidates.filter((item) => item !== featured)];
  return { pinned, featured, featuredIsLatest: complete && featured != null, rest };
}

export type ColumnNeighbors = { previous: Content | null; sameCategory: Content | null };

/** 이전 글(바로 전에 쓴 글)과 같은 분류의 다른 최신 글. */
export function findColumnNeighbors(all: Content[], current: Content, complete: boolean): ColumnNeighbors {
  const sorted = [...all].sort(byNewest);
  const index = sorted.findIndex((item) => item.id === current.id);
  const previous = complete && index >= 0 ? (sorted[index + 1] ?? null) : null;
  const sameCategory =
    sorted.find((item) => item.category === current.category && item.id !== current.id && item.id !== previous?.id) ?? null;
  return { previous, sameCategory };
}

const NEW_DAYS = 14;

export function isNewColumn(createdAt: string, now = new Date()): boolean {
  const age = now.getTime() - new Date(createdAt).getTime();
  return age >= 0 && age < NEW_DAYS * 24 * 60 * 60 * 1000;
}
