'use client';

import Link from 'next/link';
import { ColumnImage } from '@/components/content/ColumnListParts';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { useContentList } from '@/hooks/useContents';
import { cn } from '@/lib/cn';

const LIST_CLASS = 'lg:grid lg:grid-cols-4 lg:gap-x-5';
const ITEM_CLASS = 'flex flex-row-reverse items-center gap-4 py-4 lg:flex-col lg:items-stretch lg:gap-3 lg:pb-3 lg:pt-5';
const THUMB_CLASS = 'block aspect-[16/10] w-[120px] shrink-0 overflow-hidden rounded-hf-m max-[359px]:w-[104px] lg:aspect-[16/9] lg:w-full';

/** 칼럼 목록. 폰은 줄마다 오른쪽 사진, PC는 사진이 위에 오는 카드 네 장. */
export function HomeColumnPreview({ maxItems = 4 }: { maxItems?: number }) {
  const { contentPage, isLoading, error } = useContentList(undefined, maxItems);
  const items = contentPage.content.slice(0, maxItems);

  return (
    <section aria-label="칼럼">
      <HomeSectionHeading title="칼럼" href="/contents" />
      {isLoading ? (
        <div role="status" aria-label="칼럼 불러오는 중" className={LIST_CLASS}>
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className={cn(ITEM_CLASS, 'animate-pulse border-b border-[#E2DACB] lg:border-b-0')}>
              <div className={cn(THUMB_CLASS, 'bg-[#EFE8DB]')} />
              <div className="min-w-0 flex-1 lg:flex-none">
                <div className="h-3 w-14 rounded bg-[#EFE8DB]" />
                <div className="mt-2 h-5 w-4/5 rounded bg-[#EFE8DB]" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="border-b border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">
          {error ? '칼럼을 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '아직 올라온 칼럼이 없어요.'}
        </p>
      ) : (
        <ul className={cn(LIST_CLASS, '[&>li]:border-b [&>li]:border-[#E2DACB] lg:[&>li]:border-b-0')}>
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/contents/${item.id}`}
                className={cn('group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary', ITEM_CLASS)}
              >
                <span className={THUMB_CLASS}>
                  <ColumnImage content={item} lazy />
                </span>
                <span className="min-w-0 flex-1 lg:flex-none">
                  <span className="block text-[12px] font-bold leading-[1.4] text-[#8A6B2A]">{item.category}</span>
                  <span className="mt-1 line-clamp-2 break-keep text-[16px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">
                    {item.title}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
