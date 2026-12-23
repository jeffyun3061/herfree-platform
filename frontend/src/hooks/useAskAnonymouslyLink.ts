'use client';

import { useAuth } from '@/hooks/useAuth';
import { useBoards } from '@/hooks/useBoards';

/** 익명 질문 게시판 글쓰기 링크. 비회원은 로그인을 거치고, 게시판이 없으면 커뮤니티로 보낸다. */
export function useAskAnonymouslyLink() {
  const { isLoggedIn } = useAuth();
  const { boards, isLoading } = useBoards();
  const concernId = boards.find((board) => board.boardType === 'ANONYMOUS_QUESTION')?.id;
  const relationshipId = boards.find((board) => board.boardType === 'RELATIONSHIP')?.id;
  const writePath = `/community/write?boardId=${concernId}`;

  return {
    hasAskBoard: Boolean(concernId),
    askLabel: concernId || isLoading ? '익명으로 물어보기' : '커뮤니티 둘러보기',
    askHref: !concernId ? '/community' : isLoggedIn ? writePath : `/login?from=${encodeURIComponent(writePath)}`,
    relationshipHref: relationshipId ? `/community/${relationshipId}` : '/community',
  };
}
