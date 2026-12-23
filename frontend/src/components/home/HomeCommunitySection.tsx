'use client';

import Link from 'next/link';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { ChevronRightIcon, LockIcon, PencilIcon } from '@/components/home/HomeIcons';
import { getCommunityBoardTabLabel } from '@/domain/board/privateBoard';
import { getBoardTagClass } from '@/domain/board/types';
import { cn } from '@/lib/cn';
import { formatShortDate } from '@/domain/common/format';
import type { Post } from '@/domain/post/types';

type HomeCommunitySectionProps = {
  audience: 'guest' | 'member';
  posts: Post[];
  isLoading: boolean;
  hasError?: boolean;
};

function postHref(postId: number, audience: 'guest' | 'member'): string {
  const path = `/community/posts/${postId}`;
  return audience === 'guest' ? `/login?from=${encodeURIComponent(path)}` : path;
}

export function HomeCommunitySection({ audience, posts, isLoading, hasError = false }: HomeCommunitySectionProps) {
  const isGuest = audience === 'guest';
  const RowIcon = isGuest ? LockIcon : ChevronRightIcon;

  return (
    <section aria-label="커뮤니티">
      <HomeSectionHeading title="커뮤니티" href="/community" />
      <div className="hf-card overflow-hidden">
        {isLoading ? (
          <div role="status" aria-label="커뮤니티 불러오는 중">
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="animate-pulse border-t border-[#F2ECE1] px-4 py-4 first:border-t-0">
                <div className="h-4 w-24 rounded bg-[#EFE8DB]" />
                <div className="mt-2.5 h-4 w-3/4 rounded bg-[#EFE8DB]" />
                <div className="mt-2.5 h-3 w-16 rounded bg-[#F4EEE3]" />
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <p className="px-5 py-10 text-center text-[13.5px] leading-[1.7] text-[#5C645A]">
            {hasError ? '글을 불러오지 못했어요. 잠시 후 다시 열어 주세요.' : '아직 올라온 글이 없어요.'}
          </p>
        ) : (
          <ul>
            {posts.map((post) => (
              <li key={post.id} className="border-t border-[#F2ECE1] first:border-t-0">
                <Link
                  href={postHref(post.id, audience)}
                  className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-[#F7F1E6]"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-[12px]">
                      <span className={cn('rounded-full px-2 py-[3px] font-semibold leading-none', getBoardTagClass(post.boardType))}>
                        {getCommunityBoardTabLabel(post.boardType) ?? post.boardName}
                      </span>
                      <time dateTime={post.createdAt} className="text-[#757C73]">
                        {formatShortDate(post.createdAt)}
                      </time>
                    </span>
                    <span className="mt-1.5 line-clamp-2 break-keep text-[14.5px] font-semibold leading-[1.5] text-[#1E2621] [overflow-wrap:anywhere]">
                      {post.title}
                    </span>
                    <span className="mt-1 flex items-center gap-2.5 text-[12px] text-[#757C73]">
                      댓글 {post.commentCount ?? 0}
                      {post.staffReplied ? <span className="font-semibold text-[#15695E]">헤르프리 답변</span> : null}
                    </span>
                  </span>
                  <RowIcon className="h-[17px] w-[17px] shrink-0 text-[#A39D8E]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link
          href={isGuest ? '/login?from=%2Fcommunity' : '/community/write'}
          className="flex min-h-[50px] items-center justify-center gap-2 bg-primary text-[14px] font-bold text-white transition-colors hover:bg-primary-light"
        >
          {isGuest ? <LockIcon className="h-4 w-4 text-[#F0C778]" /> : <PencilIcon className="h-4 w-4 text-[#F0C778]" />}
          {isGuest ? '로그인하고 글 읽기' : '내 이야기 남기기'}
        </Link>
      </div>
    </section>
  );
}
