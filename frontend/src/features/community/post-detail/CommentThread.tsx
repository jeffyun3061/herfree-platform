'use client';

import { CommentItem } from '@/components/community/CommentItem';
import { Pagination } from '@/components/common/Pagination';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { buildCommentTree, type Comment, type CommentTreeNode } from '@/domain/comment/types';
import type { PendingPostDetailConfirmation } from '@/features/community/post-detail/types';
import styles from './CommentThread.module.css';

// 공용 쪽 번호의 카드 모양만 벗긴다. 다른 화면은 그대로다.
const SQUARE_PAGINATION_CLASS = [
  '[&_nav]:!rounded-none [&_nav]:!border-x-0 [&_nav]:!border-b-0 [&_nav]:!border-[#E2DACB] [&_nav]:!bg-transparent [&_nav]:!px-0 [&_nav]:!shadow-none',
  '[&_button]:!h-11 [&_button]:!rounded-none [&_button]:!shadow-none [&_nav_div]:!gap-0',
  '[&_.pagination-number]:min-w-[26px] [&_.pagination-number]:text-[14px] [&_[aria-current=page]]:font-bold [&_[aria-current=page]]:text-[#0B3B36] [&_[aria-current=page]]:underline [&_[aria-current=page]]:underline-offset-4',
].join(' ');

type CommentThreadProps = {
  comments: Comment[];
  page: number;
  totalPages: number;
  totalElements: number;
  isLoading: boolean;
  isLoggedIn: boolean;
  isStaffUser: boolean;
  isStaffOnlyPost: boolean;
  isMaskedPost: boolean;
  isConcernPost: boolean;
  canWriteComments: boolean;
  privateCommentHint: boolean;
  activeReplyId: number | null;
  onPageChange: (page: number) => void;
  onRequestConfirmation: (confirmation: PendingPostDetailConfirmation) => void;
  onReport: (commentId: number) => void;
  onReply: (commentId: number) => void;
};

function getThreadRows(root: CommentTreeNode) {
  const rows: { comment: Comment; parent?: Comment }[] = [];

  function append(comment: CommentTreeNode, parent?: Comment) {
    rows.push({ comment, parent });
    for (const reply of comment.replies) {
      append(reply, comment);
    }
  }

  append(root);
  return rows;
}

export function CommentThread({
  comments,
  page,
  totalPages,
  totalElements,
  isLoading,
  isLoggedIn,
  isStaffUser,
  isStaffOnlyPost,
  isMaskedPost,
  isConcernPost,
  canWriteComments,
  privateCommentHint,
  activeReplyId,
  onPageChange,
  onRequestConfirmation,
  onReport,
  onReply,
}: CommentThreadProps) {
  const commentTree = buildCommentTree(comments);
  const commentActions = {
    isLoggedIn,
    isStaff: isStaffUser && (!isStaffOnlyPost || isMaskedPost),
    onDelete: (commentId: number) => onRequestConfirmation({ type: 'delete-comment', commentId }),
    onHide: (commentId: number) => onRequestConfirmation({ type: 'hide-comment', commentId }),
    onReport,
    onReply: canWriteComments ? onReply : undefined,
    activeReplyId,
  };

  return (
    <>
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-[#1E2621] pb-3">
        <h2 className="text-[18px] font-bold leading-[1.4] text-[#1E2621]">
          {isMaskedPost ? '운영자 답변' : isConcernPost ? '답변' : '댓글'}
          {totalElements > 0 || isMaskedPost ? ` ${totalElements.toLocaleString('ko-KR')}` : ''}
        </h2>
        {totalPages > 1 && (
          <span className="text-[12px] text-[#666D64]">
            {page + 1}/{totalPages}페이지
          </span>
        )}
      </div>
      {privateCommentHint && (
        <p className="mt-3 break-keep text-[14px] leading-[1.6] text-[#5C645A]">
          운영자 답변이 등록되면 여기에 표시됩니다. 답글은 운영자만 작성할 수 있습니다.
        </p>
      )}
      {isLoading ? (
        <LoadingSpinner label="댓글 불러오는 중…" />
      ) : commentTree.length > 0 ? (
        <>
          {commentTree.map((root) => (
            <ul key={root.id} role="list" className={styles.thread}>
              {getThreadRows(root).map(({ comment, parent }) => (
                <li key={comment.id} className={parent ? styles.reply : styles.root}>
                  <CommentItem comment={comment} parent={parent} {...commentActions} />
                </li>
              ))}
            </ul>
          ))}
          <div className={SQUARE_PAGINATION_CLASS}>
            <Pagination page={page} totalPages={totalPages} onPageChange={onPageChange} />
          </div>
        </>
      ) : (
        <div className="py-6">
          <p className="text-[16px] font-bold text-[#1E2621]">
            {isMaskedPost ? '아직 운영자 답변이 없어요' : isConcernPost ? '아직 답변이 없어요' : '아직 댓글이 없어요'}
          </p>
          <p className="mt-1 text-[14px] text-[#5C645A]">
            {isMaskedPost ? '답변이 등록되면 이곳에 표시됩니다.' : isConcernPost ? '첫 답변을 남겨 주세요.' : '첫 댓글로 따뜻한 마음을 남겨보세요.'}
          </p>
        </div>
      )}
    </>
  );
}
