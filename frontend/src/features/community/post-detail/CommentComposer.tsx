'use client';

import type { ReactNode, RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import { COMMENT_MAX_LENGTH, displayAuthorNickname, type Comment } from '@/domain/comment/types';

type CommentComposerProps = {
  inputRef: RefObject<HTMLTextAreaElement>;
  replyTarget: Comment | null;
  isMaskedPost: boolean;
  isConcernPost: boolean;
  value: string;
  isSubmitting: boolean;
  /** 등록 버튼 왼쪽에 놓는 작성자 표시 선택 */
  identityControl?: ReactNode;
  onChange: (value: string) => void;
  onCancelReply: () => void;
  onSubmit: () => void;
};

export function CommentComposer({
  inputRef,
  replyTarget,
  isMaskedPost,
  isConcernPost,
  value,
  isSubmitting,
  identityControl,
  onChange,
  onCancelReply,
  onSubmit,
}: CommentComposerProps) {
  return (
    <div className="mt-6">
      {replyTarget && (
        <div role="status" className="mb-3 flex min-w-0 items-center justify-between gap-3 rounded-hf-m bg-[#E9F1EC] pl-3">
          <p className="min-w-0 truncate text-[14px] text-[#44534B]">
            <span className="mr-2 font-bold text-[#0B3B36]">답글</span>
            <strong className="font-bold text-[#1E2621]">
              {displayAuthorNickname(replyTarget.authorNickname)}
            </strong>
            님에게 작성 중
          </p>
          <button
            type="button"
            className="min-h-11 shrink-0 px-3 text-[14px] font-medium text-[#44534B] underline underline-offset-2 hover:text-[#0B3B36]"
            onClick={onCancelReply}
          >
            취소
          </button>
        </div>
      )}
      <label htmlFor="community-comment" className="mb-2 block text-[14px] font-bold text-[#1E2621]">
        {replyTarget ? '답글 쓰기' : isMaskedPost || isConcernPost ? '답변 쓰기' : '댓글 쓰기'}
      </label>
      <textarea
        id="community-comment"
        ref={inputRef}
        placeholder={
          replyTarget
            ? `${displayAuthorNickname(replyTarget.authorNickname)}님에게 답글을 남겨 주세요.`
            : isMaskedPost
              ? '운영자 답변을 작성해 주세요.'
              : isConcernPost
                ? '답변을 남겨 주세요.'
                : '따뜻한 댓글을 남겨주세요'
        }
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={COMMENT_MAX_LENGTH}
        className="block min-h-[96px] w-full resize-y rounded-hf-m border border-[#CCC3B2] bg-hf-card px-3 py-3 text-[16px] leading-[1.6] text-[#1E2621] outline-none transition-colors placeholder:text-[#737C73] focus:border-[#0B3B36]"
      />
      <div className="mt-3 flex min-h-12 items-center justify-between gap-3">
        <div className="min-w-0">{identityControl}</div>
        <Button
          type="button"
          disabled={isSubmitting || !value.trim()}
          onClick={onSubmit}
          className="min-h-12 shrink-0 !rounded-hf-m !px-6 !font-bold !shadow-none"
        >
          {replyTarget ? '답글 등록' : isMaskedPost || isConcernPost ? '답변 등록' : '댓글 등록'}
        </Button>
      </div>
    </div>
  );
}
