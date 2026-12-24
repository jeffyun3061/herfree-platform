import Link from 'next/link';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import type { Post } from '@/domain/post/types';

/** 커뮤니티 탭 바로 아래 공지 한 줄. 공지가 없으면 자리를 차지하지 않는다. */
export function CommunityNoticeLine({ post, isLoading }: { post: Post | null; isLoading: boolean }) {
  if (isLoading) return <div className="h-11 animate-pulse border-b border-[#E8E0D2]" aria-hidden />;
  if (!post) return null;

  return (
    <Link
      href={`/community/posts/${post.id}`}
      className="group flex min-h-11 items-center gap-2 border-b border-[#E8E0D2] text-[14px] text-[#1E2621] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="shrink-0 font-bold text-[#15695E]">공지</span>
      <span className="min-w-0 flex-1 truncate font-medium underline-offset-4 group-hover:underline">{post.title}</span>
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
    </Link>
  );
}
