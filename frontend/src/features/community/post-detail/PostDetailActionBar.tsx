'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import type { PostDetail } from '@/domain/post/types';
import { getPrivatePostWriteHref } from '@/domain/board/privateBoard';
import type { PendingPostDetailConfirmation } from '@/features/community/post-detail/types';

const ACTION_CLASS = 'min-h-11 !rounded-hf-m !px-2 !font-medium';
const MUTED_ACTION_CLASS = `${ACTION_CLASS} !text-[#5C645A]`;

type PostDetailActionBarProps = {
  post: PostDetail;
  boardType?: string;
  isLoggedIn: boolean;
  isStaffUser: boolean;
  isAdminUser: boolean;
  isStaffOnlyPost: boolean;
  isMaskedPost: boolean;
  bookmarked: boolean;
  bookmarkLoading: boolean;
  bookmarkUpdating: boolean;
  onToggleBookmark: () => void;
  onOpenReport: () => void;
  onRequestConfirmation: (confirmation: PendingPostDetailConfirmation) => void;
};

export function PostDetailActionBar({
  post,
  boardType,
  isLoggedIn,
  isStaffUser,
  isAdminUser,
  isStaffOnlyPost,
  isMaskedPost,
  bookmarked,
  bookmarkLoading,
  bookmarkUpdating,
  onToggleBookmark,
  onOpenReport,
  onRequestConfirmation,
}: PostDetailActionBarProps) {
  const privateEditHref = boardType ? getPrivatePostWriteHref(boardType, post.id) : null;

  return (
    <div className="-mr-2 ml-auto flex flex-wrap justify-end gap-x-1">
      {isLoggedIn && !isMaskedPost && (
        <Button
          variant="ghost"
          size="sm"
          className={bookmarked ? `${ACTION_CLASS} !font-bold` : MUTED_ACTION_CLASS}
          disabled={bookmarkLoading || bookmarkUpdating}
          onClick={onToggleBookmark}
        >
          {bookmarked ? '스크랩 취소' : '스크랩'}
        </Button>
      )}
      {isLoggedIn && !isMaskedPost && (
        <Button variant="ghost" size="sm" className={MUTED_ACTION_CLASS} onClick={onOpenReport}>
          신고
        </Button>
      )}
      {isStaffUser && isMaskedPost && (
        <Button
          variant="ghost"
          size="sm"
          className={MUTED_ACTION_CLASS}
          onClick={() => onRequestConfirmation({ type: 'hide-post' })}
        >
          숨김 처리
        </Button>
      )}
      {isStaffUser && !isStaffOnlyPost && !isMaskedPost && (
        <>
          <Link href={`/community/write?postId=${post.id}&admin=1`}>
            <Button variant="ghost" size="sm" className={MUTED_ACTION_CLASS}>
              수정
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className={MUTED_ACTION_CLASS}
            onClick={() => onRequestConfirmation({ type: 'hide-post' })}
          >
            숨김 처리
          </Button>
        </>
      )}
      {post.isMyPost && isStaffOnlyPost && isAdminUser && (
        <Link href="/admin?tab=notices">
          <Button variant="ghost" size="sm" className={MUTED_ACTION_CLASS}>
            공지 관리
          </Button>
        </Link>
      )}
      {post.isMyPost && !isStaffOnlyPost && post.readable !== false && (
        <>
          <Link href={privateEditHref ?? `/community/write?postId=${post.id}`}>
            <Button variant="ghost" size="sm" className={MUTED_ACTION_CLASS}>
              수정
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className={`${ACTION_CLASS} !text-red-700`}
            onClick={() => onRequestConfirmation({ type: 'delete-post' })}
          >
            삭제
          </Button>
        </>
      )}
    </div>
  );
}
