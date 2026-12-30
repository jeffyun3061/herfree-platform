'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { CommunityGuestPostPanel } from '@/components/community/CommunityGuestPostPanel';
import { ReportModal } from '@/components/community/ReportModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { fetchGuestPreviewPolicy } from '@/lib/api/posts';
import { useComments } from '@/hooks/useComments';
import { useBottomNavLeaveGuard } from '@/hooks/useBottomNavLeaveGuard';
import { usePostBookmark } from '@/hooks/usePostBookmark';
import { usePostDetail } from '@/hooks/usePosts';
import { isStaffOnlyBoardType } from '@/domain/board/types';
import {
  getCommunityBoardTabLabel,
  getMaskedBoardBackHref,
  isMaskedBoardType,
  isAnonymousConcernBoard,
  NOTICE_LIST_PATH,
} from '@/domain/board/privateBoard';
import { validateCommentInput } from '@/domain/comment/types';
import { isInquiryBoard } from '@/domain/consult/inquiry';
import { isAdmin, isStaff } from '@/domain/user/types';
import { getErrorMessage } from '@/lib/api/client';
import { navigateBack } from '@/lib/navigateBack';
import { communityPostUrl, shareCommunityPost } from '@/domain/post/share';
import { CommentComposer } from '@/features/community/post-detail/CommentComposer';
import { CommentThread } from '@/features/community/post-detail/CommentThread';
import { PostDetailView } from '@/features/community/post-detail/PostDetailView';
import {
  getPostDetailConfirmationCopy,
  type PendingPostDetailConfirmation,
} from '@/features/community/post-detail/types';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { SOFT_DIALOG_CLASS } from '@/components/ui/Modal';
import { usePostDetailActions } from '@/features/community/post-detail/usePostDetailActions';

function normalizeBoardTagLabel(boardType: string | undefined, boardName: string) {
  const tabLabel = boardType ? getCommunityBoardTabLabel(boardType) : undefined;
  return (tabLabel ?? boardName).replace(/게시판|방/g, '').trim() || boardName;
}

export default function PostDetailContainer() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const postId = Number(params.postId);
  const { isLoggedIn, isReady, user } = useAuth();
  const { boards, isLoading: boardsLoading } = useBoards();
  const { post, isLoading, error, errorStatus, refetch: refetchPost } = usePostDetail(postId);
  const postBoard = boards.find((board) => board.id === post?.boardId);
  const bookmarkEnabled =
    isReady && isLoggedIn && post != null && postBoard != null && !isMaskedBoardType(postBoard.boardType);
  const {
    bookmarked,
    isLoading: bookmarkLoading,
    isUpdating: bookmarkUpdating,
    error: bookmarkError,
    toggle: toggleBookmark,
  } = usePostBookmark(postId, bookmarkEnabled);
  const {
    commentPage,
    page,
    setPage,
    isLoading: commentsLoading,
    mutationError,
    isSubmitting,
    addComment,
    removeComment,
    refetch: refetchComments,
  } = useComments(postId);
  const postActions = usePostDetailActions(postId);

  const [commentText, setCommentText] = useState('');
  const [commentIdentity, setCommentIdentity] = useState<{ postId: number; isAnonymous: boolean } | null>(null);
  const [replyParentId, setReplyParentId] = useState<number | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportCommentId, setReportCommentId] = useState<number | null>(null);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingPostDetailConfirmation | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [copyMessage, setCopyMessage] = useState<string | null>(null);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);
  const { leaveHref, stay } = useBottomNavLeaveGuard(commentText.trim() !== '');

  // 회원이 자기 문의를 예전 글 주소로 열면 상담문의 화면으로 보낸다(운영자는 여기서 답변)
  const openAsInquiry =
    isReady && isLoggedIn && post != null && post.isMyPost && !isStaff(user?.role) && isInquiryBoard(postBoard?.boardType);
  useEffect(() => {
    if (openAsInquiry) router.replace(`/consult/${postId}`);
  }, [openAsInquiry, postId, router]);

  const loginHref = `/login?from=${encodeURIComponent(`/community/posts/${postId}`)}`;
  const staffUser = isStaff(user?.role);
  const isConcernPost = isAnonymousConcernBoard(postBoard?.boardType);
  const commentIsAnonymous = (isConcernPost && post?.isMyPost)
    || (commentIdentity?.postId === postId ? commentIdentity.isAnonymous : isConcernPost);
  const [staffPreviewEnabled, setStaffPreviewEnabled] = useState(false);
  const [approvedDraft, setApprovedDraft] = useState<{ postId: number; text: string } | null>(null);
  useEffect(() => {
    if (!staffUser) return;
    let active = true;
    fetchGuestPreviewPolicy().then(version => {
      if (active) setStaffPreviewEnabled(version === 'home-preview-v1');
    }).catch(() => { if (active) setStaffPreviewEnabled(false); });
    return () => { active = false; };
  }, [staffUser]);
  const canApprove = staffPreviewEnabled && staffUser && replyParentId === null &&
    post?.visibility === 'PUBLIC' && !post.isMyPost && (isConcernPost ||
      (!commentIsAnonymous && user?.nickname === '헤르프리' &&
        ['FREE', 'EXPERIENCE', 'RELATIONSHIP', 'PHOBIA'].includes(postBoard?.boardType ?? '')));
  const approved = canApprove && approvedDraft?.postId === postId && approvedDraft.text === commentText;
  const replyTarget = replyParentId === null
    ? null
    : commentPage.content.find((comment) => comment.id === replyParentId) ?? null;

  const startReply = (commentId: number) => {
    setApprovedDraft(null);
    setReplyParentId(commentId);
    setCommentError(null);
    window.requestAnimationFrame(() => {
      commentInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      commentInputRef.current?.focus({ preventScroll: true });
    });
  };

  const cancelReply = () => {
    setReplyParentId(null);
    setCommentError(null);
    commentInputRef.current?.focus();
  };

  const handleComment = async () => {
    const validation = validateCommentInput(commentText);
    if (validation) {
      setCommentError(validation);
      return;
    }

    setCommentError(null);
    const created = await addComment({
      content: commentText,
      isAnonymous: commentIsAnonymous,
      parentId: replyParentId,
      staffPreviewVersion: approved ? 'home-preview-v1' : undefined,
    });
    if (created) {
      setApprovedDraft(null);
      setCommentText('');
      setReplyParentId(null);
      setCommentIdentity(null);
      await refetchPost();
    }
  };

  const navigateToBoard = () => {
    const board = boards.find((item) => item.id === post?.boardId);
    const href = board
      ? getMaskedBoardBackHref(board.boardType, board.id)
      : '/community';
    router.replace(href);
  };

  const handleConfirm = async () => {
    if (!pendingConfirm) return;

    setIsConfirming(true);
    try {
      if (pendingConfirm.type === 'delete-post') {
        if (await postActions.deleteCurrentPost()) navigateToBoard();
      } else if (pendingConfirm.type === 'delete-comment') {
        await removeComment(pendingConfirm.commentId);
      } else if (pendingConfirm.type === 'hide-post') {
        if (await postActions.hideCurrentPost()) navigateToBoard();
      } else if (pendingConfirm.type === 'hide-comment') {
        if (await postActions.hideComment(pendingConfirm.commentId)) {
          await refetchComments();
        }
      }
      setPendingConfirm(null);
    } catch (cause) {
      setCommentError(getErrorMessage(cause));
    } finally {
      setIsConfirming(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      const result = await shareCommunityPost({
        title: post?.title ?? '',
        url: communityPostUrl(postId, window.location.origin),
        publicPreview: post?.readable !== false && postBoard != null && !isMaskedBoardType(postBoard.boardType),
      });
      if (result === 'cancelled') return;
      setCopyMessage(result === 'shared' ? '공유 창이 열렸어요.' : '공유 내용을 복사했어요.');
    } catch {
      setCopyMessage('공유를 지원하지 않는 환경이에요.');
    }
    window.setTimeout(() => setCopyMessage(null), 2200);
  };

  if (!isReady || isLoading || boardsLoading || openAsInquiry) {
    return (
      <div className="mx-auto max-w-app px-5 py-12">
        <LoadingSpinner label="글을 준비하는 중..." />
      </div>
    );
  }
  if (!isLoggedIn && error && errorStatus !== null && [401, 403, 404].includes(errorStatus)) {
    const returnPath = Number.isSafeInteger(postId) && postId > 0 ? `/community/posts/${postId}` : '/community';
    return (
      <div className="mx-auto max-w-app hf-scroll-pad-nav-tight">
        <PostDetailBackHeader backHref="/community" pathname={pathname} />
        <div className="px-5">
          <CommunityGuestPostPanel unavailable loginFrom={encodeURIComponent(returnPath)} />
        </div>
      </div>
    );
  }
  if (isLoggedIn && (errorStatus === 403 || errorStatus === 404)) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10 sm:px-5">
        <ErrorMessage message="이 글에 접근할 수 없습니다." className="!rounded-hf-m" />
        <Link className="mt-4 inline-block font-bold text-primary underline" href="/">홈으로 이동</Link>
      </div>
    );
  }
  if (error || !post) {
    return (
      <div className="mx-auto max-w-app px-5 py-10">
        <ErrorMessage message={error ? getErrorMessage(error) : '글을 찾을 수 없습니다.'} className="!rounded-hf-m" />
      </div>
    );
  }
  if (!isLoggedIn && !isConcernPost) {
    return (
      <div className="mx-auto max-w-app hf-scroll-pad-nav-tight">
        <PostDetailBackHeader backHref="/community" pathname={pathname} />
        <div className="px-5">
          <CommunityGuestPostPanel loginFrom={encodeURIComponent(`/community/posts/${postId}`)} />
        </div>
      </div>
    );
  }

  const isStaffOnlyPost = postBoard != null && isStaffOnlyBoardType(postBoard.boardType);
  const isMaskedPost = postBoard != null && isMaskedBoardType(postBoard.boardType);
  const isContentMasked = post.readable === false;
  const backHref = postBoard
    ? getMaskedBoardBackHref(postBoard.boardType, postBoard.id)
    : `/community/${post.boardId}`;
  const showComments = (!isMaskedPost || post.isMyPost || staffUser) && !isContentMasked;
  const canWriteComments = isMaskedPost ? staffUser && isLoggedIn : isLoggedIn;
  const privateCommentHint = isMaskedPost && post.isMyPost && !staffUser;
  const boardTagLabel = normalizeBoardTagLabel(postBoard?.boardType, post.boardName);
  const confirmationCopy = getPostDetailConfirmationCopy(pendingConfirm);

  return (
    <>
      <article className="mx-auto max-w-[720px] pb-10 lg:pb-12">
        <div className="flex items-center justify-between gap-3 px-5 pb-3 hf-subpage-top">
          <BackButton backHref={backHref} pathname={pathname} />
          {postBoard && !isMaskedPost && !isContentMasked && <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-[#1E2621]"
            aria-label="게시글 공유"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 13a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1l-1.3 1.3" />
              <path d="M14 11a5 5 0 0 0-7.1 0l-2.8 2.8a5 5 0 0 0 7.1 7.1l1.3-1.3" />
            </svg>
          </button>}
        </div>
        {copyMessage && (
          <p className="mx-5 mb-3 rounded-hf-s bg-[#E1EFE9] px-3 py-2 text-[14px] font-bold text-[#0B3B36]">
            {copyMessage}
          </p>
        )}
        <PostDetailView
          post={post}
          boardTagLabel={boardTagLabel}
          isMaskedPost={isMaskedPost}
          isStaffOnlyPost={isStaffOnlyPost}
          isLoggedIn={isLoggedIn}
          isStaffUser={staffUser}
          isAdminUser={isAdmin(user?.role)}
          boardType={postBoard?.boardType}
          bookmarked={bookmarked}
          bookmarkLoading={bookmarkLoading}
          bookmarkUpdating={bookmarkUpdating}
          bookmarkError={bookmarkError}
          onToggleBookmark={() => void toggleBookmark()}
          onOpenReport={() => setReportOpen(true)}
          onRequestConfirmation={setPendingConfirm}
        />

        {showComments && (
          <section className="px-5 pt-10">
            <CommentThread
              comments={commentPage.content}
              page={page}
              totalPages={commentPage.totalPages}
              totalElements={commentPage.totalElements}
              isLoading={commentsLoading}
              isLoggedIn={isLoggedIn}
              isStaffUser={staffUser}
              isStaffOnlyPost={isStaffOnlyPost}
              isMaskedPost={isMaskedPost}
              isConcernPost={isConcernPost}
              canWriteComments={canWriteComments}
              privateCommentHint={privateCommentHint}
              activeReplyId={replyParentId}
              onPageChange={setPage}
              onRequestConfirmation={setPendingConfirm}
              onReport={setReportCommentId}
              onReply={startReply}
            />

            {canWriteComments ? (
              <>
                {isConcernPost && post.isMyPost && (
                  <p className="mt-4 break-keep text-[14px] leading-[1.6] text-[#5C645A]">글쓴이의 답변과 대댓글은 닉네임 비공개로 표시됩니다. 본문을 볼 수 있는 회원만 답변을 읽을 수 있어요.</p>
                )}
                {isConcernPost && !post.isMyPost && (
                  <fieldset className="mt-6">
                    <legend className="mb-2 text-[14px] font-bold text-[#1E2621]">답변 작성자 표시</legend>
                    <div className="flex w-full gap-2" aria-label="답변 작성자 표시">
                      {[
                        { anonymous: true, label: '익명' },
                        { anonymous: false, label: '닉네임 공개' },
                      ].map((option) => (
                        <label key={option.label} className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-hf-m border text-[14px] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${commentIsAnonymous === option.anonymous ? 'border-[#0B3B36] bg-[#E1EFE9] font-bold text-[#0B3B36]' : 'border-[#CCC3B2] font-medium text-[#5C645A]'}`}>
                          <input
                            type="radio"
                            name="comment-identity"
                            checked={commentIsAnonymous === option.anonymous}
                            onChange={() => setCommentIdentity({ postId, isAnonymous: option.anonymous })}
                            className="sr-only"
                          />
                          {option.label}
                        </label>
                      ))}
                    </div>
                    {!canApprove && <p className="mt-2 break-keep text-[12px] text-[#666D64]">본문을 볼 수 있는 회원만 답변을 읽을 수 있어요.</p>}
                  </fieldset>
                )}
                {canApprove && (
                  <label className="mt-4 block rounded-hf-m bg-[#F3F7F5] p-3 text-sm">
                    <input type="checkbox" className="mr-2 accent-primary" checked={approved}
                      disabled={!commentText.trim() || isSubmitting}
                      onChange={event => setApprovedDraft(event.target.checked ? { postId, text: commentText } : null)} />
                    [선택] 이 답글 앞부분을 비회원에게 공개합니다
                    <span className="mt-1 block text-xs">글쓴이도 동의한 경우에만 홈과 공개 목록 API에 최대 60자가 표시됩니다. 개인을 알아볼 수 있는 내용이나 진료 정보가 없는지 확인해 주세요. 내용을 바꾸면 다시 선택해야 합니다.</span>
                  </label>
                )}
                <CommentComposer
                  inputRef={commentInputRef}
                  replyTarget={replyTarget}
                  isMaskedPost={isMaskedPost}
                  isConcernPost={isConcernPost}
                  value={commentText}
                  isSubmitting={isSubmitting}
                  identityControl={!isMaskedPost && !isConcernPost ? (
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[14px] text-[#44534B]">
                      <input
                        type="checkbox"
                        checked={commentIsAnonymous}
                        onChange={(event) => setCommentIdentity({ postId, isAnonymous: event.target.checked })}
                        className="h-4 w-4 accent-primary"
                      />
                      익명으로 작성
                    </label>
                  ) : null}
                  onChange={text => { setApprovedDraft(null); setCommentText(text); }}
                  onCancelReply={cancelReply}
                  onSubmit={() => void handleComment()}
                />
              </>
            ) : !isLoggedIn ? (
              <div className="mt-5 border-t border-[#E2DACB] py-5">
                <p className="text-sm text-muted">댓글을 남기려면 로그인이 필요합니다.</p>
                <Link href={loginHref} className="mt-3 inline-block">
                  <Button size="sm" className="min-h-11 !rounded-hf-m">로그인하기</Button>
                </Link>
              </div>
            ) : null}
            {commentError && <ErrorMessage message={commentError} className="mt-3 !rounded-hf-m" />}
            {mutationError && <ErrorMessage message={mutationError} className="mt-3 !rounded-hf-m" />}
            {postActions.error && <ErrorMessage message={postActions.error} className="mt-3 !rounded-hf-m" />}
          </section>
        )}
      </article>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="POST"
        targetId={post.id}
      />
      {reportCommentId !== null && (
        <ReportModal
          open
          onClose={() => setReportCommentId(null)}
          targetType="COMMENT"
          targetId={reportCommentId}
        />
      )}
      <ConfirmModal
        open={pendingConfirm !== null}
        className={SOFT_DIALOG_CLASS}
        title={confirmationCopy.title}
        message={confirmationCopy.message}
        confirmLabel={confirmationCopy.confirmLabel}
        variant={confirmationCopy.variant}
        isLoading={isConfirming || postActions.isPending}
        onConfirm={() => void handleConfirm()}
        onClose={() => setPendingConfirm(null)}
      />
      <ConfirmModal
        open={leaveHref !== null}
        className={SOFT_DIALOG_CLASS}
        title="쓰던 댓글이 있어요"
        message="다른 화면으로 가면 쓰던 댓글은 지워져요."
        cancelLabel="계속 쓰기"
        confirmLabel="이동하기"
        onConfirm={() => leaveHref && router.push(leaveHref)}
        onClose={stay}
      />
    </>
  );
}

type BackHeaderProps = {
  backHref: string;
  pathname: string;
};

function BackButton({ backHref, pathname }: BackHeaderProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => navigateBack(router, { pathname, fallbackHref: backHref })}
      className="-ml-1 flex min-h-11 min-w-0 items-center gap-1 text-[16px] font-bold text-[#1E2621]"
    >
      <ChevronRightIcon className="h-5 w-5 rotate-180" />
      {backHref === NOTICE_LIST_PATH ? '공지사항' : '커뮤니티'}
    </button>
  );
}

function PostDetailBackHeader(props: BackHeaderProps) {
  return (
    <div className="flex items-center px-5 pb-3 hf-subpage-top">
      <BackButton {...props} />
    </div>
  );
}
