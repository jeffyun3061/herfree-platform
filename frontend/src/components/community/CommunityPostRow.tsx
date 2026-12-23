'use client';

import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { CommentIcon, HeartIcon, LockIcon } from '@/components/home/HomeIcons';
import { getBoardTagClass } from '@/domain/board/types';
import { getCommunityBoardTabLabel, isAnonymousConcernBoard, isSecretStoryBoardType } from '@/domain/board/privateBoard';
import { formatShortDate } from '@/domain/common/format';
import type { Post } from '@/domain/post/types';
import { cn } from '@/lib/cn';

export type CommunityAudience = 'guest' | 'member';

type CommunityPostRowProps = {
  post: Post;
  audience: CommunityAudience;
};

function boardLabel(post: Post): string {
  return (getCommunityBoardTabLabel(post.boardType) ?? post.boardName ?? '커뮤니티').replace(/게시판|방/g, '').trim() || '커뮤니티';
}

export function communityPostHref(postId: number, audience: CommunityAudience): string {
  const path = `/community/posts/${postId}`;
  return audience === 'guest' ? `/login?from=${encodeURIComponent(path)}` : path;
}

/** 커뮤니티 목록 한 줄. 비회원은 자물쇠와 함께 로그인으로 보낸다. */
export function CommunityPostRow({ post, audience }: CommunityPostRowProps) {
  const label = boardLabel(post);
  const tagClass = cn('community-feed-tag rounded-[7px] px-2 py-[3px] text-[11.5px] font-bold leading-[1.35]', getBoardTagClass(post.boardType));
  const canOpen = post.readable !== false || isSecretStoryBoardType(post.boardType);
  const isGuest = audience === 'guest';

  if (!canOpen) {
    return (
      <article className="community-feed-row px-4 py-3.5 opacity-70">
        <div className="flex min-w-0 items-start gap-2">
          <span className={tagClass}>{label}</span>
          <span className="community-feed-row__title min-w-0 flex-1 text-[14.5px] font-semibold text-muted">{post.title}</span>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#7D8580]">다른 회원의 비공개 글입니다.</p>
      </article>
    );
  }

  const replyBadge = post.staffReplied ? '답변 완료' : isAnonymousConcernBoard(post.boardType) ? '답변 대기' : null;
  const reactions = post.reactionCount ?? 0;
  const comments = post.commentCount ?? 0;

  const RowLink = isGuest ? AuthEntryLink : Link;

  return (
    <RowLink href={communityPostHref(post.id, audience)} className="block transition-colors hover:bg-[#F7F1E6] focus-visible:bg-[#F7F1E6]">
      <article className="community-feed-row px-4 py-3.5">
        <div className="flex min-w-0 items-start gap-2">
          <span className={tagClass}>{label}</span>
          <span className="community-feed-row__title line-clamp-2 min-w-0 flex-1 whitespace-normal break-keep text-[14.5px] font-semibold leading-[1.45] text-[#1E2621] [overflow-wrap:anywhere]">
            {post.title}
          </span>
          {isGuest ? (
            <>
              <LockIcon className="mt-0.5 h-[15px] w-[15px] shrink-0 text-[#A39D8E]" />
              <span className="sr-only">로그인 후 읽을 수 있어요</span>
            </>
          ) : null}
        </div>
        <div className="mt-2 flex min-w-0 items-center gap-2 text-[12px] text-[#757C73]">
          <span className="max-w-[40%] truncate">{post.authorNickname}</span>
          <span aria-hidden className="h-0.5 w-0.5 shrink-0 rounded-full bg-[#CBD0C7]" />
          <time dateTime={post.createdAt} className="shrink-0">{formatShortDate(post.createdAt)}</time>
          {replyBadge ? (
            <span
              className={cn(
                'shrink-0 rounded px-1.5 py-[2px] text-[10.5px] font-bold leading-none',
                post.staffReplied ? 'bg-[#E1EFE9] text-[#15695E]' : 'bg-[#ECEDE9] text-[#65736B]',
              )}
            >
              {replyBadge}
            </span>
          ) : null}
          <span className="ml-auto flex shrink-0 items-center gap-2.5">
            <span className="inline-flex items-center gap-1" aria-label={`좋아요 ${reactions}개`}>
              <HeartIcon className="h-[13px] w-[13px]" />
              <span aria-hidden>{reactions}</span>
            </span>
            <span className="inline-flex items-center gap-1" aria-label={`댓글 ${comments}개`}>
              <CommentIcon className="h-[13px] w-[13px]" />
              <span aria-hidden>{comments}</span>
            </span>
          </span>
        </div>
      </article>
    </RowLink>
  );
}

export function CommunityPostRowSkeleton() {
  return (
    <div className="animate-pulse px-4 py-4">
      <div className="flex gap-2">
        <div className="h-5 w-12 rounded-md bg-[#EFE8DB]" />
        <div className="h-5 flex-1 rounded bg-[#EFE8DB]" />
      </div>
      <div className="mt-2.5 h-3 w-28 rounded bg-[#F4EEE3]" />
    </div>
  );
}
