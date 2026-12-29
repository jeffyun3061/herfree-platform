import Link from 'next/link';
import { NOTICE_LIST_PATH } from '@/domain/board/privateBoard';
import { noticeHref } from '@/domain/post/noticeHref';
import type { Post } from '@/domain/post/types';

/** 공지 전체 목록으로 가는 링크. */
export function NoticeListLink() {
  return (
    <Link
      href={NOTICE_LIST_PATH}
      aria-label="공지사항 전체보기"
      className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 text-[14px] font-medium text-[#5C645A] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      전체보기
    </Link>
  );
}

/** 주요 공지 한 줄과 전체보기. 공지가 없으면 자리를 차지하지 않는다. */
export function CommunityNoticeLine({ post, isLoading }: { post: Post | null; isLoading: boolean }) {
  if (isLoading) return <div className="mt-3 h-11 animate-pulse rounded-hf-m bg-[#F3ECDD]" aria-hidden />;
  if (!post) return null;

  return (
    <div className="mt-3 flex items-center gap-2 hf-lift-s rounded-hf-m bg-[#F3ECDD] px-3.5 text-[14px] text-[#1E2621]">
      <Link
        href={noticeHref(post)}
        className="group flex min-h-11 min-w-0 flex-1 items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        <span className="shrink-0 font-bold text-[#15695E]">공지</span>
        <span className="min-w-0 flex-1 truncate font-medium underline-offset-4 group-hover:underline">{post.title}</span>
      </Link>
      <NoticeListLink />
    </div>
  );
}
