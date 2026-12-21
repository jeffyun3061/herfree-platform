import { describe, expect, it } from 'vitest';
import type { Content } from '@/domain/content/types';
import { buildCategoryChips, buildColumnList, findColumnNeighbors, isNewColumn } from '@/domain/content/columnList';

function column(id: number, category: string, createdAt: string, patch: Partial<Content> = {}): Content {
  return { id, authorId: 1, title: `#${id}`, content: '본문', imageUrl: null, category, contentType: 'ADMIN', createdAt, updatedAt: createdAt, isPinned: false, sortOrder: 0, ...patch };
}

// 서버 순서: 고정 → sortOrder → 최신. 3번은 관리자 정렬로 앞에 있지만 가장 최신은 아니다.
const all = [
  column(0, '심리케어', '2026-08-12', { isPinned: true }),
  column(3, '의학정보', '2026-10-16', { sortOrder: 5 }),
  column(5, '의학정보', '2026-10-29'),
  column(4, '심리케어', '2026-10-19'),
  column(2, '생활관리', '2026-10-01'),
];

describe('buildCategoryChips', () => {
  it('counts each category and hides empty ones', () => {
    expect(buildCategoryChips(all, true)).toEqual([
      { category: '의학정보', count: 2 },
      { category: '생활관리', count: 1 },
      { category: '심리케어', count: 2 },
    ]);
  });

  it('adds server categories that are not in the preset list', () => {
    expect(buildCategoryChips([column(9, '새분류', '2026-01-01')], true)).toEqual([{ category: '새분류', count: 1 }]);
  });

  it('shows every category without counts when the list is incomplete', () => {
    expect(buildCategoryChips(all, false).every((chip) => chip.count === null)).toBe(true);
    expect(buildCategoryChips(all, false).map((chip) => chip.category)).toContain('영양관리');
  });
});

describe('buildColumnList', () => {
  it('pins the first pinned column, features the newest other one and keeps server order for the rest', () => {
    const view = buildColumnList(all, null, true);
    expect(view.pinned?.id).toBe(0);
    expect(view.featured?.id).toBe(5);
    expect(view.featuredIsLatest).toBe(true);
    expect(view.rest.map((item) => item.id)).toEqual([3, 4, 2]);
  });

  it('never features a second pinned column and lists it first', () => {
    const twoPinned = [column(1, '의학정보', '2026-12-01', { isPinned: true }), column(6, '의학정보', '2026-12-10', { isPinned: true }), ...all.slice(1)];
    const view = buildColumnList(twoPinned, null, true);
    expect(view.pinned?.id).toBe(1);
    expect(view.featured?.id).toBe(5);
    expect(view.rest[0].id).toBe(6);
  });

  it('has no pinned card in a category tab', () => {
    const view = buildColumnList(all, '심리케어', true);
    expect(view.pinned).toBeNull();
    expect(view.featured?.id).toBe(4);
    expect(view.rest.map((item) => item.id)).toEqual([0]);
  });

  it('does not call the first column the latest when the list is incomplete', () => {
    const view = buildColumnList(all.slice(1), null, false);
    expect(view.featured?.id).toBe(3);
    expect(view.featuredIsLatest).toBe(false);
  });
});

describe('findColumnNeighbors', () => {
  it('finds the previously written column and another one in the same category', () => {
    const neighbors = findColumnNeighbors(all, all[2], true);
    expect(neighbors.previous?.id).toBe(4);
    expect(neighbors.sameCategory?.id).toBe(3);
  });

  it('skips the previous column when it is also the same-category pick', () => {
    const neighbors = findColumnNeighbors(all, all[3], true);
    expect(neighbors.previous?.id).toBe(3);
    expect(neighbors.sameCategory?.id).toBe(0);
  });

  it('hides the previous column when the list is incomplete', () => {
    expect(findColumnNeighbors(all, all[2], false).previous).toBeNull();
  });
});

describe('time ordering', () => {
  it('compares instants, not strings, when fractional seconds differ', () => {
    const items = [column(1, '의학정보', '2026-10-29T01:00:00Z'), column(2, '의학정보', '2026-10-29T01:00:00.100Z')];
    expect(buildColumnList(items, null, true).featured?.id).toBe(2);
  });
});

describe('isNewColumn', () => {
  it('marks columns from the last 14 days', () => {
    const now = new Date('2026-12-21T00:00:00Z');
    expect(isNewColumn('2026-12-10T00:00:00Z', now)).toBe(true);
    expect(isNewColumn('2026-12-01T00:00:00Z', now)).toBe(false);
  });
});
