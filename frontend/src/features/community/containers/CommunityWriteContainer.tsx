'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { fetchGuestPreviewPolicy } from '@/lib/api/posts';
import { useBoards } from '@/hooks/useBoards';
import { usePostDetail, usePostMutation } from '@/hooks/usePosts';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { SymptomBoardRedirectBanner } from '@/components/community/SymptomBoardRedirectBanner';
import { SecretStoryBoardBanner } from '@/components/community/SecretStoryBoardBanner';
import { BoardTabBar } from '@/components/community/BoardTabBar';
import { CommunityPhotoAttach } from '@/components/community/CommunityPhotoAttach';
import { CommunityWriteTipsSheet } from '@/components/community/CommunityWriteTipsSheet';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { getWritableBoards, isStaffOnlyBoardType } from '@/domain/board/types';
import {
  getPrivateBoardMetaByType,
  isMaskedBoardType,
  isAnonymousConcernBoard,
  isOffCommunityPrivateBoardType,
  isSecretStoryBoardType,
  resolvePrivateBoardWritePath,
  SECRET_STORY_BOARD_COPY,
  getCommunityBoardTabLabel,
} from '@/domain/board/privateBoard';
import { POST_TITLE_MAX_LENGTH, validatePostInput, pickPostImageUrlForCreate } from '@/domain/post/types';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { isStaff } from '@/domain/user/types';
import { getErrorMessage } from '@/lib/api/client';
import * as adminApi from '@/lib/api/admin';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { Modal, SOFT_DIALOG_CLASS } from '@/components/ui/Modal';
import { ReadableContent } from '@/components/content/ReadableContent';
import type { PostVisibility } from '@/domain/post/types';

const NEW_POST_TITLE_MAX_LENGTH = 50;

function WritePostForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editPostId = Number(searchParams.get('postId')) || null;
  const initialBoardId = Number(searchParams.get('boardId')) || 0;
  const isAdminEdit = searchParams.get('admin') === '1';
  const isEditMode = editPostId !== null;
  const titleMaxLength = isEditMode ? POST_TITLE_MAX_LENGTH : NEW_POST_TITLE_MAX_LENGTH;

  const { user } = useAuth();
  const staffUser = isStaff(user?.role);
  const isStaffAdminEdit = isEditMode && isAdminEdit && staffUser;

  const { boards, isLoading: boardsLoading, error: boardsError } = useBoards();
  const writableBoards = useMemo(
    () => getWritableBoards(boards).filter((board) => !(staffUser && isMaskedBoardType(board.boardType))),
    [boards, staffUser],
  );
  const { post: existingPost, isLoading: postLoading } = usePostDetail(editPostId ?? 0);
  const { createPost, updatePost, isSubmitting, error } = usePostMutation();

  const [boardId, setBoardId] = useState(0);
  const [title, setTitle] = useState('');
  const titleOverLimit = title.length > titleMaxLength;
  const [content, setContent] = useState('');
  const [showContentPreview, setShowContentPreview] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [visibility, setVisibility] = useState<PostVisibility>('PUBLIC');
  const [previewEnabled, setPreviewEnabled] = useState(false);
  const [previewConsent, setPreviewConsent] = useState(false);
  useEffect(() => {
    let active = true;
    setPreviewConsent(false);
    setPreviewEnabled(false);
    if (user?.userId && !isStaffAdminEdit) {
      fetchGuestPreviewPolicy().then(version => {
        if (active) setPreviewEnabled(version === 'home-preview-v1');
      }).catch(() => { /* No new consent if policy lookup fails. */ });
    }
    return () => { active = false; };
  }, [user?.userId, editPostId, isStaffAdminEdit]);
  const [publicDisclosureAccepted, setPublicDisclosureAccepted] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [adminSubmitError, setAdminSubmitError] = useState<string | null>(null);
  const [isAdminSubmitting, setIsAdminSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const submitting = useRef(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const field = contentRef.current;
    if (!field) return;
    const fit = () => {
      field.style.height = 'auto';
      field.style.height = field.scrollHeight + 'px';
    };
    fit();
    window.addEventListener('resize', fit);
    document.fonts.addEventListener('loadingdone', fit);
    return () => {
      window.removeEventListener('resize', fit);
      document.fonts.removeEventListener('loadingdone', fit);
    };
  }, [content, boardId]);
  const disclosureRef = useRef<HTMLInputElement>(null);
  const draftKey = user && !isEditMode ? `herfree:community-draft:${user.userId}:${initialBoardId}` : null;
  const closeConfirmation = useCallback(() => setConfirmOpen(false), []);

  const privateWriteRedirect = useMemo(
    () => resolvePrivateBoardWritePath(boards, initialBoardId),
    [boards, initialBoardId],
  );

  useEffect(() => {
    if (!privateWriteRedirect) return;
    router.replace(privateWriteRedirect);
  }, [privateWriteRedirect, router]);

  useEffect(() => {
    if (boardsLoading || boards.length === 0) return;
    if (privateWriteRedirect) return;
    if (isEditMode) return;
    const target = boards.find((board) => board.id === initialBoardId);
    if (target && isStaffOnlyBoardType(target.boardType)) {
      router.replace('/admin?tab=notices');
    }
  }, [boardsLoading, boards, initialBoardId, isEditMode, privateWriteRedirect, router]);

  useEffect(() => {
    if (!isEditMode || !existingPost || boards.length === 0) return;
    const board = boards.find((item) => item.id === existingPost.boardId);
    if (board && isOffCommunityPrivateBoardType(board.boardType)) {
      const meta = getPrivateBoardMetaByType(board.boardType);
      if (meta) {
        router.replace(`${meta.writePath}?postId=${existingPost.id}`);
      }
      return;
    }
    if (board && isStaffOnlyBoardType(board.boardType)) {
      router.replace('/admin?tab=notices');
    }
  }, [isEditMode, existingPost, boards, router]);

  useEffect(() => {
    if (isEditMode) return;
    if (privateWriteRedirect) return;
    if (writableBoards.length === 0 || initialized) return;
    const defaultBoardId = writableBoards.some((b) => b.id === initialBoardId)
      ? initialBoardId
      : writableBoards[0].id;
    setBoardId(defaultBoardId);
    if (draftKey) {
      try {
        const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
        const draftBoard = writableBoards.find((board) => board.id === draft?.boardId);
        // 익명 고민으로 들어왔다면 다른 게시판의 닉네임 초안으로 바뀌지 않게 한다.
        const openedConcern = isAnonymousConcernBoard(
          writableBoards.find((board) => board.id === defaultBoardId)?.boardType,
        );
        const isOtherBoardDraft = openedConcern && draftBoard?.id !== defaultBoardId;
        if (draftBoard && !isOtherBoardDraft && !isMaskedBoardType(draftBoard.boardType) && typeof draft.title === 'string' && typeof draft.content === 'string') {
          setBoardId(draftBoard.id);
          setTitle(draft.title);
          setContent(draft.content);
          setVisibility(draft.visibility === 'MEMBERS_ONLY' ? 'MEMBERS_ONLY' : 'PUBLIC');
          setIsAnonymous(draft.isAnonymous === true);
          setDraftStatus('임시저장한 글을 불러왔어요.');
        }
      } catch {
        // Storage may be unavailable in some browser sessions.
      }
    }
    setInitialized(true);
  }, [isEditMode, privateWriteRedirect, writableBoards, initialBoardId, initialized, draftKey]);

  useEffect(() => {
    if (!isEditMode || !existingPost || initialized) return;
    setBoardId(existingPost.boardId);
    setTitle(existingPost.title);
    setContent(existingPost.content);
    setIsAnonymous(existingPost.isAnonymous);
    setVisibility(existingPost.visibility);
    setImageUrl(existingPost.imageUrl ?? null);
    setInitialized(true);
  }, [isEditMode, existingPost, initialized]);

  const submitPost = async (confirmed = false) => {
    if (submitting.current || isSubmitting || isAdminSubmitting || isImageUploading) return;
    if (titleOverLimit) {
      setValidationError(`제목을 ${titleMaxLength}자 이내로 줄여 주세요.`);
      titleRef.current?.focus();
      return;
    }
    const validation = validatePostInput({ title, content });
    if (validation) {
      setValidationError(validation);
      if (!title.trim()) titleRef.current?.focus();
      else if (!content.trim()) {
        setShowContentPreview(false);
        requestAnimationFrame(() => contentRef.current?.focus());
      }
      return;
    }
    if (!boardId) {
      setValidationError('게시판을 선택해 주세요.');
      return;
    }
    const selected = boards.find((board) => board.id === boardId);
    const concern = isAnonymousConcernBoard(selected?.boardType);
    if (concern && !isEditMode && !publicDisclosureAccepted) {
      setValidationError('제목 공개와 미리보기 변경 안내를 확인해 주세요.');
      disclosureRef.current?.focus();
      return;
    }
    if (selected && isStaffOnlyBoardType(selected.boardType)) {
      setValidationError('이 게시판에는 운영 관리 화면에서만 글을 등록할 수 있습니다.');
      return;
    }
    if (selected && isMaskedBoardType(selected.boardType) && staffUser) {
      setValidationError('문의·상담·비밀사연 글은 일반 회원만 작성할 수 있습니다.');
      return;
    }
    setValidationError(null);
    if (!confirmed && !isEditMode && selected && !isMaskedBoardType(selected.boardType)) {
      setConfirmOpen(true);
      return;
    }

    submitting.current = true;
    setConfirmOpen(false);
    try {
      if (isEditMode && editPostId) {
        if (isStaffAdminEdit) {
          setIsAdminSubmitting(true);
          setAdminSubmitError(null);
          try {
            await adminApi.updateAdminPost(editPostId, {
              title: title.trim(),
              content: content.trim(),
            });
            router.replace(`/community/posts/${editPostId}`);
          } catch (err) {
            setAdminSubmitError(getErrorMessage(err));
          } finally {
            setIsAdminSubmitting(false);
          }
          return;
        }

        const result = await updatePost(editPostId, {
          guestPreviewVersion: previewChoice,
          title,
          content,
          isAnonymous: concern || isAnonymous,
          imageUrl: imageUrl ?? '',
        });
        if (result) router.replace(`/community/posts/${result.id}`);
        return;
      }

      const result = await createPost({
        boardId,
        title,
        content,
        isAnonymous: concern || isAnonymous,
        visibility: concern ? 'PUBLIC' : visibility,
        guestPreviewVersion: previewChoice,
        publicDisclosureAccepted: concern && publicDisclosureAccepted,
        imageUrl: pickPostImageUrlForCreate(imageUrl),
      });
      if (result) {
        if (draftKey) {
          try { sessionStorage.removeItem(draftKey); } catch {}
        }
        const createdBoard = boards.find((item) => item.id === boardId);
        const privateMeta = createdBoard ? getPrivateBoardMetaByType(createdBoard.boardType) : null;
        if (privateMeta) {
          router.replace(privateMeta.path);
        } else if (createdBoard && isSecretStoryBoardType(createdBoard.boardType)) {
          router.replace(`/community/${boardId}`);
        } else {
          router.replace(`/community/posts/${result.id}`);
        }
      }
    } finally {
      submitting.current = false;
    }
  };

  if (!isEditMode && (boardsLoading || privateWriteRedirect)) {
    return <LoadingSpinner label="불러오는 중…" />;
  }

  if (isEditMode && (postLoading || !initialized)) {
    return <LoadingSpinner label="글 불러오는 중…" />;
  }

  if (boardsLoading) {
    return <LoadingSpinner label="게시판 불러오는 중…" />;
  }

  if (boardsError) {
    return (
      <div className="px-4 py-6">
        <ErrorMessage message={boardsError} />
      </div>
    );
  }

  if (writableBoards.length === 0) {
    return (
      <div className="px-4 py-6">
        <ErrorMessage message="글을 쓸 수 있는 게시판을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." />
      </div>
    );
  }

  const selectedBoard = writableBoards.find((b) => b.id === boardId);
  const isConcernWrite = isAnonymousConcernBoard(selectedBoard?.boardType);
  const isSymptomBoard = selectedBoard?.boardType === 'SYMPTOM';
  const privateMeta = selectedBoard ? getPrivateBoardMetaByType(selectedBoard.boardType) : null;
  const isSecretStoryWrite = selectedBoard != null && isSecretStoryBoardType(selectedBoard.boardType);
  const isMaskedWrite = Boolean(privateMeta) || isSecretStoryWrite;
  const lockedPrivateBoard =
    !isEditMode &&
    initialBoardId > 0 &&
    writableBoards.some((board) => board.id === initialBoardId && isOffCommunityPrivateBoardType(board.boardType));
  const writeTitle = isStaffAdminEdit
    ? '운영자 글 수정'
    : isEditMode
      ? '글 수정'
      : privateMeta
        ? privateMeta.writeLabel
        : isSecretStoryWrite
          ? SECRET_STORY_BOARD_COPY.writeLabel
          : '새 글 쓰기';
  const titlePlaceholder = isSecretStoryWrite
    ? '사연 제목을 입력해 주세요'
    : privateMeta
      ? selectedBoard?.boardType === 'INQUIRY'
        ? '문의 제목을 입력해 주세요'
        : '상담 제목을 입력해 주세요'
      : selectedBoard?.boardType === 'QUESTION'
        ? '질문 제목을 입력해 주세요'
        : '주제를 입력해 주세요';
  const contentPlaceholder = isSecretStoryWrite
    ? '헤르프리에게 전하고 싶은 사연을 편하게 적어 주세요. 운영자만 전체 내용을 확인합니다.'
    : privateMeta
      ? selectedBoard?.boardType === 'INQUIRY'
        ? '문의·건의·신고 내용을 자세히 적어 주세요. 운영팀만 전체 내용을 확인합니다.'
        : '서비스 이용·운영 관련 문의를 적어 주세요. 의료 진단·처방·치료 상담은 제공하지 않습니다.'
      : selectedBoard?.boardType === 'QUESTION'
        ? '궁금한 점을 구체적으로 적어 주세요. 다른 회원들이 댓글로 답해 줄 수 있습니다.'
        : '같은 경험을 가진 사람들에게 하고 싶은 이야기를 편하게 적어주세요. 담담하게, 솔직하게.';

  const backHref = boardId > 0 ? `/community/${boardId}` : '/community';
  const bottomSubmitLabel = isImageUploading
    ? '사진 업로드 중…'
    : isSubmitting || isAdminSubmitting
      ? '저장 중…'
      : isStaffAdminEdit
        ? '운영자 수정 저장'
        : isEditMode
          ? '수정하기'
          : '등록하기';
  const boardPickerDisabled = isEditMode || lockedPrivateBoard;
  const saving = isSubmitting || isAdminSubmitting || isImageUploading;
  const homeBoard = selectedBoard && getCommunityBoardTabLabel(selectedBoard.boardType) !== undefined;
  const canChoosePreview = homeBoard && !isStaffAdminEdit && (isConcernWrite || visibility === 'PUBLIC')
    && (!isEditMode || existingPost?.isMyPost === true);
  const previewChoice = canChoosePreview && previewEnabled && previewConsent ? 'home-preview-v1' : null;
  const previewNotice = previewEnabled
    ? '동의한 글만 비회원 홈에 본문과 헤르프리 답글 앞부분이 각각 최대 60자까지 표시돼요.'
    : '미리보기는 현재 신청할 수 없어요. 시행 후 동의한 글만 비회원 홈에 본문과 헤르프리 답글 앞부분이 각각 최대 60자까지 표시돼요.';
  const scopeDescription = isConcernWrite
    ? '비회원도 제목을 볼 수 있어요. 글 전체와 댓글 목록은 로그인 후 볼 수 있어요.\n' +
      previewNotice + '\n익명 고민은 회원 공개를 선택할 수 없어요. 닉네임을 숨겨도 제목은 공개돼요.'
    : visibility === 'PUBLIC'
      ? '비회원도 제목을 볼 수 있어요. 글 전체와 댓글 목록은 로그인 후 볼 수 있어요.' +
        (homeBoard ? '\n' + previewNotice : '')
      : '회원 공개 글의 본문과 답글은 비회원 홈 미리보기에서 제외돼요.\n링크를 공유하면 비회원에게도 제목이 표시될 수 있어요.';
  const authorDescription = isConcernWrite || isAnonymous ? '익명' : '내 닉네임';
  const saveDraft = () => {
    if (!draftKey || isMaskedWrite) return;
    if (!title.trim() && !content.trim()) {
      setDraftStatus('제목이나 본문을 작성해 주세요.');
      return;
    }
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ boardId, title, content, visibility, isAnonymous }));
      setDraftStatus('이 탭에 임시저장했어요. 사진은 저장되지 않아요.');
    } catch {
      setDraftStatus('이 브라우저에서는 임시저장할 수 없어요.');
    }
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[720px] flex-col pb-6 hf-subpage-top">
      <header className="mx-5 grid grid-cols-[1fr_auto_1fr] items-center border-b border-[#E2DACB] pb-2">
        <Link href={backHref} aria-label="뒤로 가기" className="-ml-3 flex h-11 w-11 items-center justify-center text-[#1E2621]">
          <ChevronRightIcon className="h-5 w-5 rotate-180" />
        </Link>
        <h1 className="text-[18px] font-bold text-[#1E2621]">{writeTitle}</h1>
      </header>

      <form
        id="community-write-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submitPost();
        }}
        className="flex flex-1 flex-col px-5"
      >
        {isSymptomBoard && !isEditMode && <div className="pt-5"><SymptomBoardRedirectBanner /></div>}
        <section aria-labelledby="write-board-heading" className="pt-5">
          <h2 id="write-board-heading" className="text-[14px] font-bold text-[#1E2621]">게시판 선택</h2>
          <BoardTabBar
            boards={writableBoards}
            selectedBoardId={boardId}
            onSelect={(next) => {
              if (next === null) return;
              setPreviewConsent(false);
              setBoardId(next);
              setPublicDisclosureAccepted(false);
              setDraftStatus('');
              setValidationError(null);
            }}
            disabled={boardPickerDisabled || saving}
            variant="underline"
          />
          {isConcernWrite && (
            <p className="mt-3 break-keep text-[14px] leading-[1.6] text-[#44534B]">
              닉네임만 숨겨져요. <br />비회원도 제목을 볼 수 있어요. 본문 미리보기는 별도 동의가 필요해요.
            </p>
          )}
        </section>

        {isSecretStoryWrite && <SecretStoryBoardBanner className="mt-4" />}

        <section aria-label="제목과 본문 입력" className="pt-5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="title" className="text-[14px] font-bold text-[#1E2621]">제목 <span className="text-[12px] font-medium text-[#666D64]">필수</span></label>
            <button type="button" onClick={() => setTipsOpen(true)} className="min-h-11 text-[14px] font-medium text-[#0B3B36] underline underline-offset-4">
              글쓰기 예시
            </button>
          </div>
          <input
            id="title"
            ref={titleRef}
            required
            value={title}
            maxLength={titleMaxLength}
            onChange={(event) => { setTitle(event.target.value); setDraftStatus(''); setValidationError(null); }}
            placeholder={titlePlaceholder}
            aria-describedby="community-title-count"
            aria-invalid={titleOverLimit || undefined}
            className="w-full rounded-none border-0 border-b border-[#CCC3B2] bg-transparent px-0 pb-3 pt-1 text-[18px] font-bold text-[#1E2621] outline-none transition-colors placeholder:font-medium placeholder:text-[#737C73] focus:border-[#0B3B36]"
          />
          <p id="community-title-count" className={`mt-1 text-right text-[12px] ${titleOverLimit ? 'text-red-700' : 'text-[#666D64]'}`}>
            {titleOverLimit && `제목을 ${titleMaxLength}자 이내로 줄여 주세요. `}
            {title.length} / {titleMaxLength}
          </p>

          <div className="mt-3 flex items-center justify-between">
            <label htmlFor="content" className="text-[14px] font-bold text-ink">본문</label>
            {!isMaskedWrite && <button type="button" aria-expanded={showContentPreview} aria-controls="post-preview"
              className="min-h-11 text-[14px] font-medium text-primary underline underline-offset-4"
              onClick={() => setShowContentPreview(!showContentPreview)}>
              {showContentPreview ? '미리보기 닫기' : '본문 미리보기'}
            </button>}
          </div>
          <textarea id="content" ref={contentRef} required value={content} wrap="soft"
            onChange={(event) => { setContent(event.target.value); setDraftStatus(''); setValidationError(null); }}
            placeholder={contentPlaceholder}
            className="hf-community-writing-content block min-h-[180px] w-full resize-y border-0 bg-transparent p-0 placeholder:text-[#737C73] focus-visible:outline-primary" />
          {showContentPreview && !isMaskedWrite && (
            <section id="post-preview" data-testid="community-post-preview" aria-label="게시글 본문 미리보기" className="mt-5 border-t border-[#EAE3D6] pt-4">
              <h2 className="mb-3 text-[14px] font-bold">게시글 본문 미리보기</h2>
              {content.trim() ? <ReadableContent text={content} variant="community" /> : <p>본문을 입력하면 여기에 표시돼요.</p>}
            </section>
          )}

          {!isMaskedWrite && (
            <div className="mt-3">
              <CommunityPhotoAttach
                imageUrl={imageUrl}
                onChange={setImageUrl}
                onUploadingChange={setIsImageUploading}
                disabled={saving}
                variant="compact"
                emptyText="사진 추가"
              />
            </div>
          )}
        </section>

        {!isMaskedWrite && (
          <section aria-label="공개 및 작성자 설정" className="mt-6 border-t border-[#E2DACB] pt-5">
            {isConcernWrite ? (
              <>
                <h2 className="text-[14px] font-bold text-[#1E2621]">공개 범위 · 익명 고민</h2>
                <div className="mt-2 break-keep rounded-hf-m bg-[#E9F1EC] px-4 pb-1 pt-3 text-[14px] leading-[1.6] text-[#263B32]">
                  <p className="font-bold">닉네임 비공개로 작성됩니다.</p>
                  <p className="whitespace-pre-line">{scopeDescription}</p>
                  {!isEditMode && (
                    <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2">
                      <input ref={disclosureRef} type="checkbox" checked={publicDisclosureAccepted} onChange={(event) => { setPublicDisclosureAccepted(event.target.checked); setValidationError(null); }} className="h-4 w-4 shrink-0 accent-primary" />
                      제목 공개와 미리보기 변경 안내를 확인했습니다.
                    </label>
                  )}
                </div>
              </>
            ) : (
              <>
                {!isEditMode && (
                  <fieldset>
                    <legend className="text-[14px] font-bold text-[#1E2621]">공개 범위</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {([
                        ['PUBLIC', '전체 공개', homeBoard ? '제목 공개 · 미리보기 선택' : '비회원에게 제목 공개'],
                        ['MEMBERS_ONLY', '회원 공개', '비회원 본문 미리보기 제외'],
                      ] as const).map(([value, label, hint]) => (
                        <label key={value} className="flex min-w-0 cursor-pointer items-start gap-2 rounded-hf-m border border-[#CCC3B2] p-3 has-[:checked]:border-[#0B3B36] has-[:checked]:bg-[#E9F1EC]">
                          <input
                            type="radio"
                            name="post-visibility"
                            value={value}
                            checked={visibility === value}
                            onChange={() => { setPreviewConsent(false); setVisibility(value); setDraftStatus(''); }}
                            className="mt-1 h-4 w-4 shrink-0 accent-primary"
                          />
                          <span className="min-w-0">
                            <strong className="block text-[14px] font-bold text-[#1E2621]">{label}</strong>
                            <span className="mt-1 block break-keep text-[12px] leading-[1.5] [text-wrap:balance] text-[#5C645A]">{hint}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <label className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-4">
                  <span><strong className="block text-[14px] font-bold text-[#1E2621]">익명으로 작성</strong><span className="text-[12px] text-[#5C645A]">닉네임을 숨겨요</span></span>
                  <span className="relative shrink-0">
                    <input
                      type="checkbox"
                      role="switch"
                      checked={isAnonymous}
                      onChange={(event) => { setIsAnonymous(event.target.checked); setDraftStatus(''); }}
                      className="peer sr-only"
                    />
                    <span aria-hidden className="block h-6 w-11 rounded-full bg-[#B4BBB2] after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary" />
                  </span>
                </label>
                <p className="whitespace-pre-line break-keep text-[14px] leading-[1.6] text-[#44534B]" aria-live="polite">
                  {scopeDescription}{'\n'}{isAnonymous ? '작성자는 익명으로 표시돼요.' : '내 닉네임이 표시돼요.'}
                </p>
              </>
            )}
            {canChoosePreview && (previewEnabled || existingPost?.guestPreviewConsented) && (
              <div className="mt-4 space-y-2 rounded-hf-m bg-[#E9F1EC] p-4 text-sm leading-relaxed">
                {existingPost?.guestPreviewConsented && (
                  <p>이 글은 이전에 미리보기에 동의했어요. 다시 체크하지 않고 수정 내용을 저장하면 동의가 철회돼요.</p>
                )}
                {previewEnabled && (
                  <>
                    <label className="flex items-start gap-2 font-bold">
                      <input type="checkbox" className="mt-1 shrink-0" checked={previewConsent}
                        onChange={event => setPreviewConsent(event.target.checked)} />
                      [선택] 이 글과 운영자가 공개를 선택한 헤르프리 답글의 앞부분을 비회원에게 공개하는 데 동의합니다.
                    </label>
                    <p>가입 전 커뮤니티 소개를 위해 홈과 공개 목록 API에 각각 최대 60자까지 표시해요. 나중에 달리는 답글도 포함돼요. 건강정보가 포함될 수 있고, 외부에 복사된 내용은 철회 후에도 남을 수 있어요.</p>
                    <p>동의하지 않아도 글을 올릴 수 있어요. 글 삭제 또는 동의 철회까지 적용되며, 글 수정 화면에서 체크하지 않고 저장하면 철회돼요.</p>
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {!isMaskedWrite && !isEditMode && (
          <details className="mt-5 border-t border-[#E2DACB] text-[14px] text-[#5C645A]">
            <summary className="min-h-11 cursor-pointer py-3 font-medium text-[#1E2621]">글쓰기 안내</summary>
            <p className="break-keep pb-3 leading-[1.6]">익명으로 써도 글에 적은 정보는 가려지지 않아요. 제목·본문·사진에 실명, 연락처, 병원명 등 나와 다른 사람을 알아볼 수 있는 정보를 넣지 마세요. 나만 볼 건강 기록은 개인일지에 남겨 주세요.</p>
          </details>
        )}

        {(validationError || adminSubmitError || error) && (
          <div className="space-y-2 pt-4" role="alert">
            {validationError && <ErrorMessage message={validationError} className="!rounded-hf-m" />}
            {adminSubmitError && <ErrorMessage message={adminSubmitError} className="!rounded-hf-m" />}
            {error && <ErrorMessage message={error} className="!rounded-hf-m" />}
          </div>
        )}
        {draftStatus && <p role="status" className="py-3 text-[14px] text-[#5C645A]">{draftStatus}</p>}

        <div className="sticky bottom-0 z-10 -mx-5 mt-auto flex items-center gap-2 border-t border-[#E2DACB] bg-hf-page px-5 pt-2 lg:mx-0 lg:px-0 pb-[max(.5rem,env(safe-area-inset-bottom))]">
          {draftKey && !isMaskedWrite && <Button type="button" variant="ghost" size="sm" className="min-h-12 shrink-0 !rounded-hf-m !px-3 !text-[#1E2621]" onClick={saveDraft} disabled={saving}>임시저장</Button>}
          <Button type="submit" disabled={saving || boardId <= 0} className="min-h-12 flex-1 !rounded-hf-m !font-bold">{bottomSubmitLabel}</Button>
        </div>
      </form>

      <CommunityWriteTipsSheet open={tipsOpen} onClose={() => setTipsOpen(false)} />
      <Modal open={confirmOpen} title="이 설정으로 등록할까요?" onClose={closeConfirmation} className={SOFT_DIALOG_CLASS}>
        <p className="break-words text-[16px] font-bold text-ink">{title.trim()}</p>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 rounded-hf-m bg-[#E9F1EC] p-3 text-[14px] text-ink">
          <dt className="text-muted">게시판</dt><dd className="font-semibold">{selectedBoard?.name}</dd>
          {canChoosePreview && previewEnabled && (
            <><dt className="text-muted">비회원 미리보기</dt><dd>{previewChoice ? '동의함' : '동의하지 않음'}</dd></>
          )}
          <dt className="text-muted">공개 범위</dt><dd className="whitespace-pre-line break-keep">{scopeDescription}</dd>
          <dt className="text-muted">작성자 표시</dt><dd>{authorDescription}</dd>
        </dl>
        <p className="mt-3 break-keep text-[14px] leading-[1.6] text-[#5C645A]">제목, 본문, 사진에 개인정보가 없는지 확인해 주세요.</p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={closeConfirmation}>계속 수정</Button>
          <Button type="button" disabled={saving} onClick={() => void submitPost(true)}>글 등록</Button>
        </div>
      </Modal>
    </div>
  );
}

export function CommunityWriteContainer() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <RequireAuth>
        <WritePostForm />
      </RequireAuth>
    </Suspense>
  );
}
