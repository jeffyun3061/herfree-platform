'use client';

import Link from 'next/link';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { PUBLIC_IMAGES } from '@/domain/assets/static';
import { useContentList } from '@/hooks/useContents';

/** 사진이 없는 칼럼끼리 같은 그림으로 보이지 않게 자리를 바꿔 쓴다. */
const FALLBACK_POSITIONS = ['50% 15%', '20% 45%', '80% 60%', '50% 85%'] as const;

export function HomeColumnPreview({ maxItems = 6 }: { maxItems?: number }) {
  const { contentPage, isLoading, error } = useContentList(undefined, maxItems);
  const items = contentPage.content.slice(0, maxItems);

  return (
    <section aria-label="칼럼">
      <HomeSectionHeading title="칼럼" href="/contents" />
      {isLoading ? (
        <div className="flex gap-2.5 overflow-hidden" role="status" aria-label="칼럼 불러오는 중">
          {[0, 1].map((key) => (
            <div key={key} className="hf-card h-[168px] w-[208px] shrink-0 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="hf-card px-5 py-10 text-center text-[13.5px] text-[#5C645A]">
          {error ? '칼럼을 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '아직 올라온 칼럼이 없어요.'}
        </p>
      ) : (
        <ul className="scrollbar-hide -mx-[var(--hf-dashboard-px)] flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-[var(--hf-dashboard-px)] px-[var(--hf-dashboard-px)] pb-6">
          {items.map((item, index) => (
            <li key={item.id} className="flex w-[208px] shrink-0 snap-start">
              <Link
                href={`/contents/${item.id}`}
                className="hf-card flex w-full flex-col overflow-hidden transition-opacity hover:opacity-90"
              >
                <span className="relative block h-[96px] shrink-0 overflow-hidden bg-[#07251F]">
                  <img
                    src={item.imageUrl ?? PUBLIC_IMAGES.journalDashboardCardSmall}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                    style={
                      item.imageUrl
                        ? undefined
                        : { objectPosition: FALLBACK_POSITIONS[index % FALLBACK_POSITIONS.length] }
                    }
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-hf-card px-2.5 py-1 text-[11.5px] font-semibold leading-none text-[#1E2621]">
                    {item.category}
                  </span>
                </span>
                <span className="block px-3.5 pb-4 pt-3">
                  <span className="line-clamp-2 min-h-[42px] break-keep text-[14px] font-semibold leading-[1.5] text-[#1E2621] [overflow-wrap:anywhere]">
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
