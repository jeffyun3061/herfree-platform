'use client';

import { cn } from '@/lib/cn';
import type { PostListPeriod, PostSortOption } from '@/domain/post/sort';

const SORT_OPTIONS: { value: PostSortOption; label: string }[] = [
  { value: 'latest', label: '최신' },
  { value: 'popular', label: '인기' },
  { value: 'comments', label: '댓글 많은' },
];

type CommunitySortTabsProps = {
  value: PostSortOption;
  onChange: (value: PostSortOption) => void;
};

export function CommunitySortTabs({ value, onChange }: CommunitySortTabsProps) {
  return (
    <div className="-mr-2 inline-flex items-center" role="group" aria-label="게시글 정렬">
      {SORT_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-11 px-2 text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
              selected ? 'font-bold text-[#1E2621]' : 'font-medium text-[#6B7269] hover:text-[#1E2621]',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const PERIOD_OPTIONS: { value: PostListPeriod; label: string }[] = [
  { value: 'week', label: '이번 주' },
  { value: 'all', label: '전체' },
];

type CommunityPeriodToggleProps = {
  value: PostListPeriod;
  onChange: (value: PostListPeriod) => void;
};

export function CommunityPeriodToggle({ value, onChange }: CommunityPeriodToggleProps) {
  return (
    <div className="inline-flex gap-1" role="group" aria-label="정렬 기간">
      {PERIOD_OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-11 border px-4 text-[12px] font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              selected
                ? 'border-[#1E2621] font-bold text-[#1E2621]'
                : 'border-[#E2DACB] text-[#5C645A] hover:border-[#1E2621]/40',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export type { PostListPeriod, PostSortOption } from '@/domain/post/sort';
export { postSortToQuery } from '@/domain/post/sort';
