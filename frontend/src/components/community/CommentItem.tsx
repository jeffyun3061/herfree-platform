import { LinkedText } from '@/components/content/LinkedText';
import type { Comment } from '@/domain/comment/types';
import { displayAuthorNickname } from '@/domain/comment/types';
import { formatRelativeTime } from '@/domain/common/format';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

const ACTION_CLASS = 'min-h-11 !rounded-hf-m !px-2 !text-[14px] !font-medium';
const MUTED_ACTION_CLASS = `${ACTION_CLASS} !text-[#5C645A]`;

type CommentItemProps = {
  comment: Comment;
  parent?: Comment;
  isLoggedIn?: boolean;
  isStaff?: boolean;
  onDelete?: (commentId: number) => void;
  onHide?: (commentId: number) => void;
  onReport?: (commentId: number) => void;
  onReply?: (commentId: number) => void;
  activeReplyId?: number | null;
};

export function CommentItem({
  comment,
  parent,
  isLoggedIn = false,
  isStaff = false,
  onDelete,
  onHide,
  onReport,
  onReply,
  activeReplyId = null,
}: CommentItemProps) {
  const canDelete = comment.isMyComment;
  const canReport = isLoggedIn && !comment.isMyComment;
  const canHide = isStaff && onHide;
  const hasActions = (isLoggedIn && onReply) || canReport || canHide || (canDelete && onDelete);
  const isReplyTarget = activeReplyId === comment.id;

  return (
    <article
      id={`comment-${comment.id}`}
      tabIndex={-1}
      className={cn(
        '-mx-2 min-w-0 scroll-mt-20 rounded-hf-s px-2 transition-colors focus:bg-[#EDF4F0]',
        parent ? 'pb-1 pt-3' : 'pb-2 pt-4',
        isReplyTarget && 'bg-[#EDF4F0]',
      )}
    >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="min-w-0 break-words text-[14px] font-bold text-[#1E2621]">
            {displayAuthorNickname(comment.authorNickname)}
          </span>
          {comment.operatorReply && (
            <span className="text-[12px] font-bold text-[#15695E]">운영자 답변</span>
          )}
          <time dateTime={comment.createdAt} className="text-[12px] text-[#666D64]">
            {formatRelativeTime(comment.createdAt)}
          </time>
        </div>
        {parent ? (
          <button
            type="button"
            className="min-h-11 max-w-full break-words text-left text-[12px] font-medium text-[#15695E] underline decoration-[#A3B7AA] underline-offset-2"
            onClick={() => {
              const target = document.getElementById(`comment-${parent.id}`);
              target?.focus({ preventScroll: true });
              target?.scrollIntoView({ block: 'start' });
            }}
          >
            {displayAuthorNickname(parent.authorNickname)}님에게 답글
          </button>
        ) : comment.parentId !== null && (
          <p className="mt-1 text-[12px] text-[#666D64]">답글 · 원댓글은 이 페이지에서 볼 수 없어요</p>
        )}
        <p className={cn('whitespace-pre-wrap break-keep text-[16px] leading-[1.7] text-[#2C342E] [overflow-wrap:anywhere]', !parent && 'mt-1')}>
          <LinkedText text={comment.content} />
        </p>
        {hasActions && (
          <div className="-ml-2 flex flex-wrap items-center gap-x-1">
            {isLoggedIn && onReply && (
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={isReplyTarget}
                className={isReplyTarget ? `${ACTION_CLASS} !font-bold` : MUTED_ACTION_CLASS}
                onClick={() => onReply(comment.id)}
              >
                {isReplyTarget ? '선택됨' : '답글'}
              </Button>
            )}
            {canReport && onReport && (
              <Button variant="ghost" size="sm" className={MUTED_ACTION_CLASS} onClick={() => onReport(comment.id)}>
                신고
              </Button>
            )}
            {canHide && (
              <Button variant="ghost" size="sm" className={MUTED_ACTION_CLASS} onClick={() => onHide(comment.id)}>
                숨김
              </Button>
            )}
            {canDelete && onDelete && (
              <Button
                variant="ghost"
                size="sm"
                className={`${ACTION_CLASS} !text-red-700`}
                onClick={() => onDelete(comment.id)}
              >
                삭제
              </Button>
            )}
          </div>
        )}
    </article>
  );
}
