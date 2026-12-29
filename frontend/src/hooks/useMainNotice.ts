'use client';

import { isNoticeBoardType } from '@/domain/board/privateBoard';
import type { Board } from '@/domain/board/types';
import { usePostList } from '@/hooks/usePosts';

/** 홈과 커뮤니티가 함께 쓰는 주요 공지 한 건. 서버는 상단 고정한 공지를 맨 앞에 준다. */
export function useMainNotice(boards: Board[], enabled = true) {
  const noticeBoardId = boards.find((board) => isNoticeBoardType(board.boardType))?.id ?? null;
  const { postPage, isLoading, error } = usePostList(noticeBoardId, 1, '', 'createdAt,desc', undefined, {
    enabled: enabled && noticeBoardId !== null,
  });
  return { noticeBoardId, notice: postPage.content[0] ?? null, total: postPage.totalElements, isLoading, error };
}
