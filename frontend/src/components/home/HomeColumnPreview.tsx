'use client';

import Link from 'next/link';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { useContentList } from '@/hooks/useContents';

/** 칼럼 제목 목록. 사진은 직접 올린 것이 있을 때만 작게 붙인다. */
export function HomeColumnPreview({ maxItems = 4 }: { maxItems?: number }) {
  const { contentPage, isLoading, error } = useContentList(undefined, maxItems);
  const items = contentPage.content.slice(0, maxItems);

  return (
    <section aria-label="칼럼">
      <HomeSectionHeading title="칼럼" href="/contents" />
      {isLoading ? (
        <div role="status" aria-label="칼럼 불러오는 중">
          {[0, 1, 2].map((key) => (
            <div key={key} className="animate-pulse border-b border-[#E2DACB] py-4">
              <div className="h-3 w-14 rounded bg-[#EFE8DB]" />
              <div className="mt-2 h-5 w-4/5 rounded bg-[#EFE8DB]" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="border-b border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">
          {error ? '칼럼을 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '아직 올라온 칼럼이 없어요.'}
        </p>
      ) : (
        <ul className="lg:grid lg:grid-cols-2 lg:gap-x-12 [&>li]:border-b [&>li]:border-[#E2DACB] lg:[&>li:nth-child(n+3)]:border-b-0">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/contents/${item.id}`}
                className="group flex items-start gap-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-bold leading-[1.4] text-[#8A6B2A]">{item.category}</span>
                  <span className="mt-1 line-clamp-2 break-keep text-[16px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">
                    {item.title}
                  </span>
                </span>
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-hf-s bg-[#EFE8DB] object-cover" />
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
