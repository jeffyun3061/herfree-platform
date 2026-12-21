'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAllContents } from '@/hooks/useContents';
import { ColumnFeaturedCard, ColumnPinnedCard, ColumnRow } from '@/components/content/ColumnListParts';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { buildCategoryChips, buildColumnList } from '@/domain/content/columnList';
import { AdminPublishFab, AdminPublishLink } from '@/components/admin/AdminPublishLink';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { cn } from '@/lib/cn';

const ROWS_STEP = 10;

function monthDay(value: string): string {
  const date = new Date(value);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

function ContentsPageContent() {
  const searchParams = useSearchParams();
  const [category, setCategory] = useState<string | null>(null);
  const [visibleRows, setVisibleRows] = useState(ROWS_STEP);
  const { all, isLoading, error, refetch } = useAllContents();

  useEffect(() => {
    const fromQuery = searchParams.get('category');
    if (fromQuery) setCategory(fromQuery);
  }, [searchParams]);

  const items = useMemo(() => all?.items ?? [], [all]);
  const complete = all?.complete ?? true;
  const chips = useMemo(() => buildCategoryChips(items, complete), [items, complete]);
  const view = useMemo(() => buildColumnList(items, category, complete), [items, category, complete]);
  const rows = view.rest.slice(0, visibleRows);

  const selectCategory = (next: string | null) => {
    setCategory(next);
    setVisibleRows(ROWS_STEP);
  };

  return (
    <>
      <div className="content-screen mx-auto max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
        <ScreenHeader
          eyebrow="헤르프리 아카이브"
          title="칼럼"
          subtitle="경험에서 나온 이야기를 천천히 읽어보세요"
          tone="editorial"
          titleClassName="font-semibold text-[#15201D]"
        />

        <div className="mx-5 mt-4 hidden items-start justify-end gap-3 lg:flex">
          <AdminPublishLink tab="contents" label="칼럼 올리기" />
        </div>

        <div className="mt-[18px] flex gap-2 overflow-x-auto px-5 pb-1 pr-10 scrollbar-hide" role="group" aria-label="칼럼 분류">
          {[{ category: null as string | null, count: complete && all ? items.length : null }, ...chips].map((chip) => (
            <button
              key={chip.category ?? 'all'}
              type="button"
              aria-pressed={category === chip.category}
              onClick={() => selectCategory(chip.category)}
              className={cn('community-chip', category === chip.category ? 'community-chip-active' : 'community-chip-inactive')}
            >
              {chip.category ?? '전체'}
              {chip.count != null ? <span className="opacity-70">{` ${chip.count}`}</span> : null}
            </button>
          ))}
        </div>

        <div className="mt-[14px] space-y-3 px-5">
          {isLoading ? (
            <div className="space-y-3" role="status" aria-label="칼럼 불러오는 중">
              <div className="h-[92px] animate-pulse rounded-[20px] bg-[#E8DFD2]" />
              <div className="hf-card h-[300px] animate-pulse" />
            </div>
          ) : error ? (
            <div className="space-y-3">
              <ErrorMessage message={error} />
              <button type="button" onClick={() => void refetch()} className="min-h-10 rounded-xl border border-[#E2DACB] px-4 text-[13px] font-semibold text-[#44534B]">
                다시 불러오기
              </button>
            </div>
          ) : !view.pinned && !view.featured ? (
            <EmptyState title="등록된 칼럼이 없습니다" description="곧 새로운 칼럼이 준비될 예정입니다." />
          ) : (
            <>
              {view.pinned ? <ColumnPinnedCard content={view.pinned} /> : null}

              {view.featured ? (
                <section aria-labelledby="column-featured-heading">
                  <h2 id="column-featured-heading" className="mb-2 mt-4 flex items-baseline justify-between px-1">
                    <span className="text-[15px] font-bold text-[#1E2621]">{view.featuredIsLatest ? '최신 칼럼' : '칼럼'}</span>
                    {view.featuredIsLatest ? (
                      <span className="text-[12px] font-normal text-[#6B7268]">{monthDay(view.featured.createdAt)}</span>
                    ) : null}
                  </h2>
                  <ColumnFeaturedCard content={view.featured} labelAsNew={view.featuredIsLatest} />
                </section>
              ) : null}

              {view.rest.length > 0 ? (
                <section aria-labelledby="column-rest-heading">
                  <h2 id="column-rest-heading" className="mb-2 mt-4 flex items-baseline justify-between px-1">
                    <span className="text-[15px] font-bold text-[#1E2621]">지난 칼럼</span>
                    {complete ? <span className="text-[12px] font-normal text-[#6B7268]">{view.rest.length}개</span> : null}
                  </h2>
                  <ul className="hf-card overflow-hidden">
                    {rows.map((item) => (
                      <ColumnRow key={item.id} content={item} />
                    ))}
                  </ul>
                  {view.rest.length > rows.length ? (
                    <button
                      type="button"
                      onClick={() => setVisibleRows((count) => count + ROWS_STEP)}
                      className="mt-3 flex min-h-11 w-full items-center justify-center rounded-[14px] border border-[#E2DACB] bg-hf-card text-[13.5px] font-semibold text-[#44534B]"
                    >
                      칼럼 더 보기
                    </button>
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>
      </div>
      <AdminPublishFab tab="contents" label="칼럼 올리기" />
    </>
  );
}

export default function ContentsPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="칼럼 불러오는 중…" />}>
      <ContentsPageContent />
    </Suspense>
  );
}
