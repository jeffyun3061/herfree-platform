'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { ColumnImage } from '@/components/content/ColumnListParts';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { pickStepColumns } from '@/domain/check/herfreeCheck';
import { estimateReadMinutes } from '@/domain/content/types';
import { useAllContents } from '@/hooks/useContents';
import { cn } from '@/lib/cn';
import { canNavigateBackInApp } from '@/lib/navigateBack';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const MORE_ID = 'more';

export function StepBackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (canNavigateBackInApp() ? router.back() : router.replace('/check'))}
      className={cn('-ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-[14px] font-medium text-[#5C645A] hover:text-[#1E2621]', FOCUS)}
    >
      <ChevronRightIcon className="h-4 w-4 rotate-180" />
      뒤로
    </button>
  );
}

/** 글 아래 "더 읽어보기"로 내려간다. 주소를 바꾸지 않아 뒤로 가기가 한 번 더 필요하지 않다. */
export function MoreButton({ className, children }: { className?: string; children: ReactNode }) {
  const show = () => {
    const heading = document.getElementById(MORE_ID);
    heading?.scrollIntoView({ block: 'start' });
    heading?.focus({ preventScroll: true });
  };
  return (
    <button type="button" onClick={show} className={className}>
      {children}
    </button>
  );
}

/** 단계에 맞는 칼럼. 칼럼을 못 불러오면 칼럼 목록으로 가는 길만 남긴다. */
export function StepColumns({ numbers }: { numbers: number[] }) {
  const { all, isLoading } = useAllContents();
  const columns = pickStepColumns(all?.items ?? [], numbers);

  return (
    <section aria-labelledby={MORE_ID} className="mt-12">
      <h2 id={MORE_ID} tabIndex={-1} className="hf-display scroll-mt-20 border-b border-[#CCC3B2] pb-3 text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621] outline-none">
        더 읽어보기
      </h2>
      {isLoading ? (
        <div role="status" aria-label="칼럼 불러오는 중" className="mt-3 h-[108px] animate-pulse rounded-hf-m bg-[#EFE8DB] motion-reduce:animate-none" />
      ) : null}
      <ul>
        {columns.map((column) => (
          <li key={column.id} className="border-b border-[#E2DACB]">
            <Link href={`/contents/${column.id}?from=check`} className={cn('flex items-center gap-4 py-3.5 transition-colors hover:bg-[#F4EEE3]', FOCUS)}>
              <span className="aspect-[4/3] w-[104px] shrink-0 overflow-hidden rounded-hf-m max-[359px]:w-[88px]">
                <ColumnImage content={column} lazy />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-3 break-keep text-[16px] font-bold leading-[1.45] text-[#1E2621] [overflow-wrap:anywhere]">{column.title}</span>
                <span className="mt-1 block text-[12px] text-[#666D64]">{estimateReadMinutes(column.content)}분 읽기</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!isLoading && columns.length === 0 ? (
        <Link href="/contents" className={cn('mt-1.5 inline-flex min-h-11 items-center gap-1 text-[14px] font-bold text-primary underline-offset-4 hover:underline', FOCUS)}>
          칼럼 모두 보기
          <ChevronRightIcon className="h-4 w-4" />
        </Link>
      ) : null}
    </section>
  );
}
