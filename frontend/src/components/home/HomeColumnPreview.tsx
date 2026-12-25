'use client';

import Link from 'next/link';
import { ColumnImage } from '@/components/content/ColumnListParts';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { useContentList } from '@/hooks/useContents';
import { cn } from '@/lib/cn';

// 폰은 화면 끝까지 이어지는 가로 넘기기, PC는 네 장이 한 줄.
const LIST_CLASS =
  '-mx-[var(--hf-page-px)] mt-4 flex gap-3 overflow-x-auto px-[var(--hf-page-px)] pb-1 [scroll-padding-inline:var(--hf-page-px)] [scroll-snap-type:x_mandatory] [@media(pointer:coarse)]:[scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-5';
const CARD_CLASS = 'aspect-[4/5] w-[76%] max-w-[320px] shrink-0 snap-start lg:w-auto lg:max-w-none';

/** 칼럼. 큰 사진 위에 제목을 얹고 옆으로 넘겨 본다. */
export function HomeColumnPreview({ maxItems = 4 }: { maxItems?: number }) {
  const { contentPage, isLoading, error } = useContentList(undefined, maxItems);
  const items = contentPage.content.slice(0, maxItems);

  return (
    <section aria-label="칼럼">
      <HomeSectionHeading title="칼럼" href="/contents" />
      {isLoading ? (
        <div role="status" aria-label="칼럼 불러오는 중" className={cn(LIST_CLASS, 'overflow-x-hidden')}>
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className={cn(CARD_CLASS, 'animate-pulse rounded-hf-l bg-[#EFE8DB]')} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="border-b border-[#E2DACB] py-10 text-center text-[14px] leading-[1.7] text-[#5C645A]">
          {error ? '칼럼을 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '아직 올라온 칼럼이 없어요.'}
        </p>
      ) : (
        <ul className={LIST_CLASS}>
          {items.map((item) => (
            <li key={item.id} className={CARD_CLASS}>
              <Link
                href={`/contents/${item.id}`}
                className="group relative flex h-full items-end overflow-hidden rounded-hf-l bg-[#2B3A34] focus-visible:outline focus-visible:outline-[3px] focus-visible:-outline-offset-[3px] focus-visible:outline-[#FFFDF8]"
              >
                <span className="absolute inset-0">
                  <ColumnImage content={item} lazy />
                </span>
                {/* 밝은 사진에서도 흰 글자가 읽히도록 글자 뒤는 늘 어둡게 둔다. */}
                <span className="relative block w-full bg-[linear-gradient(to_top,rgba(10,20,17,.86)_0,rgba(10,20,17,.62)_calc(100%-72px),transparent_100%)] px-5 pb-5 pt-[72px] text-white">
                  <span className="block text-[12px] font-bold leading-[1.4]">{item.category}</span>
                  <span className="mt-1.5 line-clamp-3 break-keep text-[20px] font-bold leading-[1.4] tracking-[-0.02em] decoration-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline lg:text-[18px]">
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
