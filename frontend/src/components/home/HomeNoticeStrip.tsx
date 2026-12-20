import Link from 'next/link';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { formatShortDate } from '@/domain/common/format';
import type { Post } from '@/domain/post/types';

/** 가장 최근 공지 한 줄. 공지가 없으면 자리를 차지하지 않는다. */
export function HomeNoticeStrip({ post, isLoading }: { post: Post | null; isLoading: boolean }) {
  if (isLoading) return <div className="hf-card h-[66px] animate-pulse" aria-hidden />;
  if (!post) return null;

  return (
    <Link
      href={`/community/posts/${post.id}`}
      className="hf-card flex items-center gap-3 px-4 py-3.5 transition-opacity hover:opacity-90"
    >
      <span
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E9F0EC] text-[15px] font-bold text-primary"
        aria-hidden
      >
        !
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[12px]">
          <span className="font-bold text-[#15695E]">공지</span>
          <time dateTime={post.createdAt} className="text-[#757C73]">
            {formatShortDate(post.createdAt)}
          </time>
        </span>
        <span className="mt-0.5 block truncate text-[14px] font-semibold text-[#1E2621]">{post.title}</span>
      </span>
      <ChevronRightIcon className="h-[17px] w-[17px] shrink-0 text-[#A39D8E]" />
    </Link>
  );
}
