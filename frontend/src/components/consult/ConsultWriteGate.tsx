'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ConsultWriteForm } from '@/components/consult/ConsultWriteForm';
import { PrivateBoardWriteForm } from '@/components/community/PrivateBoardWriteForm';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';
import { usePostDetail } from '@/hooks/usePosts';
import { isInquiryBoard, isPlainInquiry } from '@/domain/consult/inquiry';
import { isStaff } from '@/domain/user/types';

function positiveId(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function GateError({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-app hf-page-x space-y-4 py-10">
      <ErrorMessage message={message} className="!rounded-hf-m" />
      <Link href="/consult" className="inline-flex min-h-11 items-center font-bold text-primary underline">
        상담문의로 돌아가기
      </Link>
    </div>
  );
}

/**
 * /consult/write 진입점. 새 문의·추가 문의·수정을 가른다.
 * 서식·이미지가 있거나 1000자를 넘는 예전 글은 정보가 사라지지 않도록 기존 편집기로 고친다.
 */
export function ConsultWriteGate() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const staffUser = isStaff(user?.role);
  const editId = positiveId(searchParams.get('postId'));
  const followUpId = editId ? null : positiveId(searchParams.get('followUp'));
  const sourceId = editId ?? followUpId ?? 0;

  const { boards, isLoading: boardsLoading, error: boardsError } = useBoards();
  const { post, isLoading: postLoading, error: postError } = usePostDetail(sourceId);
  const consultBoard = boards.find((board) => board.boardType === 'PRIVATE_CONSULT');
  const sourceBoard = post ? boards.find((board) => board.id === post.boardId) : undefined;

  useEffect(() => {
    if (staffUser) router.replace('/consult');
  }, [staffUser, router]);

  if (staffUser) return null;
  if (boardsLoading || (sourceId > 0 && postLoading)) return <LoadingSpinner label="불러오는 중…" />;
  if (boardsError) return <GateError message={boardsError} />;

  if (sourceId > 0) {
    if (postError || !post || post.id !== sourceId || !sourceBoard || !isInquiryBoard(sourceBoard.boardType) || !post.isMyPost) {
      return <GateError message="이 문의를 불러올 수 없어요." />;
    }
    if (editId) {
      if (!isPlainInquiry(post)) {
        return <PrivateBoardWriteForm key={`legacy-${post.id}`} boardType={sourceBoard.boardType} />;
      }
      return <ConsultWriteForm key={`edit-${post.id}`} mode="edit" boardId={sourceBoard.id} post={post} />;
    }
  }

  if (!consultBoard) return <GateError message="문의 게시판을 불러오지 못했어요. 잠시 후 다시 시도해 주세요." />;

  return (
    <ConsultWriteForm
      // 수정·추가 문의에서 새 문의로 넘어오면 이전 입력이 남지 않게 새로 만든다
      key={followUpId && post ? `followup-${post.id}` : 'create'}
      mode="create"
      boardId={consultBoard.id}
      followUp={followUpId && post ? { id: post.id, title: post.title } : undefined}
    />
  );
}
