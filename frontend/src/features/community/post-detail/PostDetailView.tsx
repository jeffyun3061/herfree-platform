'use client';

import { AuthImage } from '@/components/common/AuthImage';
import { ReactionBar } from '@/components/community/ReactionBar';
import { ReadableContent } from '@/components/content/ReadableContent';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { ReplyArrowIcon } from '@/components/home/HomeIcons';
import { isAnonymousConcernBoard, isNoticeBoardType } from '@/domain/board/privateBoard';
import { getBoardLabelClass } from '@/domain/board/types';
import { formatRelativeTime } from '@/domain/common/format';
import { displayAuthorNickname, type PostDetail } from '@/domain/post/types';
import { NoticeContent } from '@/features/community/post-detail/NoticeContent';
import { PostDetailActionBar } from '@/features/community/post-detail/PostDetailActionBar';
import type { PendingPostDetailConfirmation } from '@/features/community/post-detail/types';

type PostDetailViewProps = {
  post: PostDetail;
  boardTagLabel: string;
  isMaskedPost: boolean;
  isStaffOnlyPost: boolean;
  isLoggedIn: boolean;
  isStaffUser: boolean;
  isAdminUser: boolean;
  boardType?: string;
  bookmarked: boolean;
  bookmarkLoading: boolean;
  bookmarkUpdating: boolean;
  bookmarkError: string | null;
  onToggleBookmark: () => void;
  onOpenReport: () => void;
  onRequestConfirmation: (confirmation: PendingPostDetailConfirmation) => void;
};

export function PostDetailView({
  post,
  boardTagLabel,
  isMaskedPost,
  isStaffOnlyPost,
  isLoggedIn,
  isStaffUser,
  isAdminUser,
  boardType,
  bookmarked,
  bookmarkLoading,
  bookmarkUpdating,
  bookmarkError,
  onToggleBookmark,
  onOpenReport,
  onRequestConfirmation,
}: PostDetailViewProps) {
  const isContentMasked = post.readable === false;

  const waitsForReply = !post.staffReplied && (isMaskedPost || isAnonymousConcernBoard(boardType));

  return (
    <section className="px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-bold leading-[1.4]">
        <span className={getBoardLabelClass(boardType ?? 'FREE')}>{boardTagLabel}</span>
        {post.staffReplied && (
          <span className="inline-flex items-center gap-0.5 text-[#15695E]">
            <ReplyArrowIcon className="h-4 w-4" />
            헤르프리가 답했어요
          </span>
        )}
        {waitsForReply && <span className="font-medium text-[#666D64]">답변 대기</span>}
      </div>

      <h1 className="hf-display mt-2 break-keep text-[24px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621] [overflow-wrap:anywhere]">
        {post.title}
      </h1>

      <div className="mt-3 flex min-w-0 items-center gap-2 border-b border-[#E2DACB] pb-4 text-[14px] leading-[1.4] text-[#5C645A]">
        <span className="min-w-0 truncate">{displayAuthorNickname(post.authorNickname)}</span>
        <time dateTime={post.createdAt} className="shrink-0">{formatRelativeTime(post.createdAt)}</time>
      </div>

      {post.imageUrl && (
        <AuthImage
          src={post.imageUrl}
          alt="게시글 첨부 이미지"
          className="mt-5 max-h-[480px] w-full object-contain"
        />
      )}
      <div className={isContentMasked ? 'mt-5 rounded-hf-m bg-[#F3EDE1] px-4 py-5' : 'pt-5'}>
        {isNoticeBoardType(boardType) && !isContentMasked && !post.richContent ? (
          <NoticeContent content={post.content} />
        ) : (
          <ReadableContent
            text={post.content}
            richContent={isContentMasked ? null : post.richContent}
            variant="community"
            className={isContentMasked ? 'text-[#5C645A]' : 'text-[#2C342E]'}
          />
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        {!isMaskedPost && !isContentMasked && (
          <ReactionBar variant="detail" targetType="POST" targetId={post.id} />
        )}
        <PostDetailActionBar
          post={post}
          boardType={boardType}
          isLoggedIn={isLoggedIn}
          isStaffUser={isStaffUser}
          isAdminUser={isAdminUser}
          isStaffOnlyPost={isStaffOnlyPost}
          isMaskedPost={isMaskedPost}
          bookmarked={bookmarked}
          bookmarkLoading={bookmarkLoading}
          bookmarkUpdating={bookmarkUpdating}
          onToggleBookmark={onToggleBookmark}
          onOpenReport={onOpenReport}
          onRequestConfirmation={onRequestConfirmation}
        />
      </div>
      {bookmarkError && <ErrorMessage message={bookmarkError} className="mt-3 !rounded-hf-m" />}
    </section>
  );
}
