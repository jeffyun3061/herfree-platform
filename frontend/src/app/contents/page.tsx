'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAllContents } from '@/hooks/useContents';
import { ColumnFeaturedCard, ColumnPinnedCard, ColumnRow } from '@/components/content/ColumnListParts';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { UnderlineTabs, type UnderlineTab } from '@/components/ui/UnderlineTabs';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { buildCategoryChips, buildColumnList } from '@/domain/content/columnList';
import { AdminPublishFab, AdminPublishLink } from '@/components/admin/AdminPublishLink';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { cn } from '@/lib/cn';

const ROWS_STEP = 10;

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
  const tabs = useMemo<UnderlineTab[]>(
    () => [
      { key: null, label: '전체', count: complete && all ? items.length : undefined },
      ...chips.map((chip) => ({ key: chip.category, label: chip.category, count: chip.count ?? undefined })),
    ],
    [chips, complete, all, items.length],
  );
  const rows = view.rest.slice(0, visibleRows);

  const selectCategory = (next: string | null) => {
    setCategory(next);
    setVisibleRows(ROWS_STEP);
  };

  return (
    <>
      <div className="content-screen mx-auto max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
        <ScreenHeader title="칼럼" titleClassName="!text-[32px] !font-bold" />

        <div className="hf-page-x">
          <div className="hidden justify-end lg:flex">
            <AdminPublishLink tab="contents" label="칼럼 올리기" />
          </div>

          <div className="mt-1">
            <UnderlineTabs tabs={tabs} selectedKey={category} onSelect={(key) => selectCategory(key as string | null)} label="칼럼 분류" itemName="분류" />
          </div>

          <div className="pt-5">
            {isLoading ? (
              <div role="status" aria-label="칼럼 불러오는 중">
                <div className="aspect-square animate-pulse rounded-hf-l bg-[#EFE8DB] sm:aspect-[16/10] lg:aspect-[2/1]" />
                <div className="mt-10 h-[108px] animate-pulse rounded-hf-m bg-[#F4EEE3]" />
              </div>
            ) : error ? (
              <div>
                <ErrorMessage message={error} className="!rounded-hf-m" />
                <button type="button" onClick={() => void refetch()} className="hf-btn hf-btn-light mt-3 min-h-11 rounded-hf-m border border-[#CCC3B2] px-4 text-[14px] font-bold text-[#1E2621]">
                  다시 불러오기
                </button>
              </div>
            ) : !view.pinned && !view.featured ? (
              <p className="border-y border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">아직 올라온 칼럼이 없어요.</p>
            ) : (
              <>
                {view.pinned ? <ColumnPinnedCard content={view.pinned} /> : null}
                {view.featured ? (
                  <div className={cn(view.pinned && 'mt-4')}>
                    <ColumnFeaturedCard content={view.featured} isLatest={view.featuredIsLatest} />
                  </div>
                ) : null}

                {view.rest.length > 0 ? (
                  <section aria-label="지난 칼럼" className="mt-10">
                    <HomeSectionHeading title="지난 칼럼" note={complete ? `${view.rest.length}개` : undefined} />
                    <ul>
                      {rows.map((item) => (
                        <ColumnRow key={item.id} content={item} />
                      ))}
                    </ul>
                    {view.rest.length > rows.length ? (
                      <button
                        type="button"
                        onClick={() => setVisibleRows((count) => count + ROWS_STEP)}
                        className="hf-btn hf-btn-light mt-4 flex h-12 w-full items-center justify-center rounded-hf-m border border-[#CCC3B2] text-[14px] font-bold text-[#1E2621] hover:bg-[#F3EDE1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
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
