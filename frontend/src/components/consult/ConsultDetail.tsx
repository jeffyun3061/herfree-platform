'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AuthImage } from '@/components/common/AuthImage';
import { Pagination, PLAIN_PAGINATION_CLASS } from '@/components/common/Pagination';
import { ReadableContent } from '@/components/content/ReadableContent';
import {
  ConsultHeader,
  ConsultIcon,
  InquiryStatusBadge,
} from '@/components/consult/ConsultParts';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { useComments } from '@/hooks/useComments';
import { usePostDetail, usePostMutation } from '@/hooks/usePosts';
import {
  formatMonthDay,
  inquiryCategoryLabel,
  isInquiryBoard,
  parseInquiryTitle,
} from '@/domain/consult/inquiry';
import { isStaff } from '@/domain/user/types';
import { navigateBack } from '@/lib/navigateBack';

function DetailError({ message }: { message: string }) {
  return (
    <div className="hf-page-x space-y-4 py-6">
      <ErrorMessage message={message} className="!rounded-hf-m" />
      <Link href="/consult" className="inline-flex min-h-11 items-center font-bold text-primary underline">
        상담문의로 돌아가기
      </Link>
    </div>
  );
}

export function ConsultDetail() {
  const params = useParams();
  const router = useRouter();
  const postId = Number(params.postId);
  const validId = Number.isSafeInteger(postId) && postId > 0;
  const { user } = useAuth();
  const staffUser = isStaff(user?.role);

  const { boards, isLoading: boardsLoading } = useBoards();
  const { post, isLoading: postLoading, error: postError } = usePostDetail(validId ? postId : 0);
  const board = post ? boards.find((item) => item.id === post.boardId) : undefined;
  const isInquiry = isInquiryBoard(board?.boardType);

  useEffect(() => {
    // 운영자는 답변을 쓰는 기존 글 화면으로 보낸다(게시판 확인 후)
    if (staffUser && post && isInquiry) router.replace(`/community/posts/${post.id}`);
  }, [staffUser, post, isInquiry, router]);

  const goList = () => navigateBack(router, { backHref: '/consult' });

  let body: React.ReactNode;
  if (!validId) {
    body = <DetailError message="문의를 찾을 수 없어요." />;
  } else if (postLoading || boardsLoading || (staffUser && isInquiry)) {
    body = <LoadingSpinner label="문의를 불러오는 중…" />;
  } else if (postError || !post || !board || !isInquiry || !post.isMyPost) {
    body = <DetailError message="이 문의를 볼 수 없어요. 내가 남긴 문의만 열 수 있어요." />;
  } else {
    body = <InquiryThread post={post} boardType={board.boardType} />;
  }

  return (
    <main className="mx-auto max-w-app hf-scroll-pad-nav lg:max-w-[760px] lg:pb-12">
      <ConsultHeader title="내 문의" onBack={goList} backLabel="내 문의 목록으로" />
      {body}
    </main>
  );
}

type ThreadPost = NonNullable<ReturnType<typeof usePostDetail>['post']>;

function InquiryThread({ post, boardType }: { post: ThreadPost; boardType: string }) {
  const router = useRouter();
  const { category, title } = parseInquiryTitle(post.title);
  const { commentPage, page, setPage, isLoading: commentsLoading, error: commentsError, refetch } = useComments(post.id);
  const { deletePost, isSubmitting, error: deleteError } = usePostMutation();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    if (await deletePost(post.id)) router.replace('/consult');
    setConfirmDelete(false);
  };

  return (
    <div className="hf-page-x pt-5">
      <article>
        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#666D64]">
          <InquiryStatusBadge staffReplied={post.staffReplied} />
          <span>
            {inquiryCategoryLabel(category, boardType)} · {formatMonthDay(post.createdAt)}
          </span>
        </div>
        <h2 className="mt-2 break-keep text-[22px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621] [overflow-wrap:anywhere]">
          {title}
        </h2>
        {post.imageUrl ? (
          <div className="mt-4 overflow-hidden rounded-hf-m border border-[#E2DACB] bg-hf-card">
            <AuthImage src={post.imageUrl} alt="문의 첨부 이미지" className="max-h-[420px] w-full object-contain" />
          </div>
        ) : null}
        <div className="mt-4">
          <ReadableContent
            text={post.content}
            richContent={post.richContent}
            variant="community"
            className="!text-[16px] !leading-[1.8] text-[#2C342E]"
          />
        </div>
        <div className="mt-3 flex justify-end gap-1 text-[14px] text-[#5C645A]">
          <Link href={`/consult/write?postId=${post.id}`} className="inline-flex min-h-11 items-center px-2 font-semibold">
            수정
          </Link>
          <span aria-hidden className="self-center">·</span>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex min-h-11 items-center px-2 font-semibold"
          >
            삭제
          </button>
        </div>
        {deleteError ? <ErrorMessage message={deleteError} className="!rounded-hf-m" /> : null}
      </article>

      <section aria-label="운영자 답변" className="mt-3 border-t border-[#CCC3B2]">
        {commentsError ? (
          <div className="pt-4">
            <ErrorMessage message={commentsError} className="!rounded-hf-m" />
            <button type="button" onClick={() => void refetch()} className="hf-btn hf-btn-light mt-3 min-h-11 rounded-hf-m border border-[#CCC3B2] px-4 text-[14px] font-bold text-[#1E2621]">
              답변 다시 불러오기
            </button>
          </div>
        ) : commentsLoading && commentPage.content.length === 0 ? (
          <div className="mt-4 h-24 animate-pulse rounded-hf-m bg-[#F4EEE3]" aria-label="답변 불러오는 중" />
        ) : commentPage.content.length === 0 ? (
          <p className="border-b border-[#E2DACB] py-8 text-center text-[14px] leading-[1.7] text-[#5C645A]">
            아직 답변이 없어요.
            <br />
            운영자가 순서대로 확인하고 있어요.
          </p>
        ) : (
          // 비공개 문의 게시판은 운영자만 댓글을 달 수 있어 댓글이 곧 운영자 답변이다
          commentPage.content.map((comment) => (
            <article key={comment.id} className="border-b border-[#E2DACB] py-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B3B36] text-[13px] font-bold text-white" aria-hidden>
                  h.
                </span>
                <span className="flex-1 text-[14px] font-bold text-[#15695E]">헤르프리 운영자</span>
                <span className="text-[12px] text-[#666D64]">{formatMonthDay(comment.createdAt)}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-keep text-[16px] leading-[1.8] text-[#2C342E] [overflow-wrap:anywhere]">
                {comment.content}
              </p>
            </article>
          ))
        )}
        {commentPage.totalPages > 1 ? (
          <div className={PLAIN_PAGINATION_CLASS}><Pagination page={page} totalPages={commentPage.totalPages} onPageChange={setPage} /></div>
        ) : null}
      </section>

      <div className="pt-6">
        <Link
          href={`/consult/write?followUp=${post.id}`}
          className="hf-btn hf-btn-light flex min-h-[52px] items-center justify-center gap-2 rounded-hf-m border border-[#CCC3B2] text-[16px] font-bold text-[#1E2621] hover:bg-[#F3EDE1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ConsultIcon name="reply" className="h-[18px] w-[18px]" />
          추가로 물어보기
        </Link>
        <p className="mt-2.5 break-keep text-center text-[12px] text-[#666D64]">새 문의로 등록되며, 이전 문의 번호가 함께 남아요.</p>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="문의를 삭제할까요?"
        message="삭제하면 운영자 답변도 함께 볼 수 없어요."
        confirmLabel="삭제"
        variant="danger"
        isLoading={isSubmitting}
        onConfirm={() => void handleDelete()}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
