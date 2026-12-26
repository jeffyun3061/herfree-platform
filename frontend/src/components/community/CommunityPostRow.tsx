'use client';

import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { LockIcon, ReplyArrowIcon } from '@/components/home/HomeIcons';
import { getBoardLabelClass } from '@/domain/board/types';
import { getCommunityBoardTabLabel, isAnonymousConcernBoard, isMaskedBoardType, isSecretStoryBoardType } from '@/domain/board/privateBoard';
import { formatFeedTime } from '@/domain/common/format';
import type { Post } from '@/domain/post/types';
import { cn } from '@/lib/cn';

export type CommunityAudience = 'guest' | 'member';

type CommunityPostRowProps = {
  post: Post;
  audience: CommunityAudience;
  /** 한 게시판만 볼 때는 모든 줄에 같은 이름이 붙으므로 숨긴다. */
  showBoard?: boolean;
  /** 홈처럼 짧게 훑는 자리. 글자를 줄이고 닉네임을 뺀다. */
  compact?: boolean;
  /** 헤르프리가 남긴 답변. 회원에게만 넘기며, 읽는 중이면 null이다. */
  answer?: string | null;
};

export function communityBoardLabel(post: Pick<Post, 'boardType' | 'boardName'>): string {
  return (getCommunityBoardTabLabel(post.boardType) ?? post.boardName ?? '커뮤니티').replace(/게시판|방/g, '').trim() || '커뮤니티';
}

export function communityPostHref(postId: number, audience: CommunityAudience): string {
  const path = `/community/posts/${postId}`;
  return audience === 'guest' ? `/login?from=${encodeURIComponent(path)}` : path;
}

const TITLE_CLASS = 'community-feed-row__title line-clamp-2 min-w-0 flex-1 whitespace-normal break-keep text-[18px] leading-[1.4] tracking-[-0.02em] [overflow-wrap:anywhere]';
const COMPACT_TITLE_CLASS = 'line-clamp-2 min-w-0 flex-1 break-keep text-[16px] leading-[1.45] tracking-[-0.01em] [overflow-wrap:anywhere]';

function BoardLabel({ post }: { post: Post }) {
  return <span className={cn('community-feed-tag mb-1 block px-0 py-0 text-[12px] font-bold leading-[1.4]', getBoardLabelClass(post.boardType))}>{communityBoardLabel(post)}</span>;
}

/** 커뮤니티 목록 한 줄. 비회원은 로그인으로 보내고 본문 미리보기는 그리지 않는다.
 * 커뮤니티에서는 위쪽 안내가 로그인을 말해 주므로 자물쇠는 홈(compact)에서만 보인다. */
export function CommunityPostRow({ post, audience, showBoard = true, compact = false, answer }: CommunityPostRowProps) {
  const isSecretStory = isSecretStoryBoardType(post.boardType);
  const canOpen = post.readable !== false || isSecretStory;
  const isGuest = audience === 'guest';
  const titleClass = compact ? COMPACT_TITLE_CLASS : TITLE_CLASS;

  if (!canOpen) {
    return (
      <article className="community-feed-row py-4">
        {showBoard ? <BoardLabel post={post} /> : null}
        <span className={cn(titleClass, 'font-bold text-[#6B7269]')}>{post.title}</span>
        <p className="mt-1 text-[14px] leading-[1.5] text-[#5C645A]">다른 회원의 비공개 글입니다.</p>
      </article>
    );
  }

  const preview = isGuest || isSecretStory ? '' : (post.contentPreview ?? '').trim();
  const showsAnswer = !isGuest && answer !== undefined;
  // 내 글 목록은 서버가 답변 여부를 주지 않으므로, 읽어 온 답변이 있으면 대기로 보이지 않게 한다.
  const waitsForReply = !post.staffReplied && !showsAnswer && (isAnonymousConcernBoard(post.boardType) || isMaskedBoardType(post.boardType));
  const reactions = post.reactionCount ?? 0;
  const comments = post.commentCount ?? 0;

  const RowLink = isGuest ? AuthEntryLink : Link;

  return (
    <RowLink href={communityPostHref(post.id, audience)} className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
      <article className="community-feed-row py-4">
        {showBoard ? <BoardLabel post={post} /> : null}
        <div className="flex min-w-0 items-start gap-2">
          <span className={cn(titleClass, 'font-bold text-[#1E2621] decoration-1 underline-offset-4 group-hover:underline')}>{post.title}</span>
          {isGuest ? (
            <>
              {compact ? <LockIcon className="mt-1 h-4 w-4 shrink-0 text-[#8D8877]" /> : null}
              <span className="sr-only">로그인 후 읽을 수 있어요</span>
            </>
          ) : null}
        </div>
        {preview ? (
          <p className={cn('mt-1 text-[14px] text-[#5C645A]', compact ? 'line-clamp-2 break-keep leading-[1.6] [overflow-wrap:anywhere]' : 'truncate leading-[1.5]')}>
            {preview}
          </p>
        ) : null}
        {showsAnswer ? (
          <div className="mt-2 flex gap-1.5 text-[14px] leading-[1.6]">
            <ReplyArrowIcon className="mt-[3px] h-4 w-4 shrink-0 text-[#15695E]" />
            {/* 읽는 동안 두 줄 자리를 잡아 두어 아래 글이 밀리지 않게 한다. */}
            <p className={cn('line-clamp-2 min-w-0 break-keep text-[#44534B] [overflow-wrap:anywhere]', answer === null && 'min-h-[3.2em]')}>
              <strong className="mr-1.5 font-bold text-[#15695E]">헤르프리</strong>
              {answer ?? '답변을 불러오는 중…'}
            </p>
          </div>
        ) : null}
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-[1.4] text-[#666D64]">
          {compact ? null : <span className="max-w-[40%] truncate">{post.authorNickname}</span>}
          <time dateTime={post.createdAt} className="shrink-0">{formatFeedTime(post.createdAt)}</time>
          {post.staffReplied && !showsAnswer ? (
            <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#15695E]">
              <ReplyArrowIcon className="h-4 w-4" />
              헤르프리가 답했어요
            </span>
          ) : null}
          {waitsForReply ? <span className="shrink-0">답변 대기</span> : null}
          {reactions > 0 || comments > 0 ? (
            <span className="ml-auto flex shrink-0 items-center gap-3">
              {reactions > 0 ? <span>공감 {reactions.toLocaleString('ko-KR')}</span> : null}
              {comments > 0 ? <span>댓글 {comments.toLocaleString('ko-KR')}</span> : null}
            </span>
          ) : null}
        </div>
      </article>
    </RowLink>
  );
}

export function CommunityPostRowSkeleton() {
  return (
    <div className="animate-pulse border-b border-[#E2DACB] py-4">
      <div className="h-3 w-10 rounded bg-[#EFE8DB]" />
      <div className="mt-2 h-5 w-4/5 rounded bg-[#EFE8DB]" />
      <div className="mt-3 h-3 w-28 rounded bg-[#F4EEE3]" />
    </div>
  );
}
