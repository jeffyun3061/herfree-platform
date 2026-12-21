'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Post } from '@/domain/post/types';
import { mergeInquiryCursors, type BoardCursor } from '@/domain/consult/inquiry';
import { getErrorMessage } from '@/lib/api/client';
import { fetchPosts } from '@/lib/api/posts';

const PAGE_SIZE = 20;

type FeedState = {
  cursors: Record<number, BoardCursor<Post>>;
  isLoading: boolean;
  error: string | null;
};

/**
 * 상담문의·예전 운영 문의 게시판 글을 함께 불러와 최신순으로 합친다.
 * 서버가 일반 회원에게는 본인 글만, 운영자에게는 전체 글을 준다.
 * 계정이 바뀌면 이 훅을 쓰는 컴포넌트를 user id key로 다시 만들어 이전 데이터를 남기지 않는다.
 */
export function useInquiryFeed(boardIds: number[]) {
  const key = boardIds.join(',');
  const ids = useMemo(() => (key ? key.split(',').map(Number) : []), [key]);
  const [state, setState] = useState<FeedState>({ cursors: {}, isLoading: ids.length > 0, error: null });
  const cursorsRef = useRef(state.cursors);
  cursorsRef.current = state.cursors;
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (reset: boolean) => {
      const requestId = ++requestIdRef.current;
      const base = reset ? {} : cursorsRef.current;
      const targets = ids.filter((id) => reset || !base[id] || !base[id].exhausted);
      if (targets.length === 0) return;
      setState((prev) => ({ cursors: reset ? {} : prev.cursors, isLoading: true, error: null }));
      try {
        const pages = await Promise.all(
          targets.map((id) => fetchPosts(id, base[id]?.nextPage ?? 0, PAGE_SIZE, '', 'createdAt,desc')),
        );
        if (requestId !== requestIdRef.current) return;
        const next = { ...base };
        targets.forEach((id, index) => {
          const page = pages[index];
          const previous = base[id];
          next[id] = {
            items: [...(previous?.items ?? []), ...page.content],
            nextPage: (previous?.nextPage ?? 0) + 1,
            exhausted: page.last || page.content.length === 0,
            totalElements: page.totalElements,
          };
        });
        setState({ cursors: next, isLoading: false, error: null });
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        setState((prev) => ({ ...prev, isLoading: false, error: getErrorMessage(error) }));
      }
    },
    [ids],
  );

  useEffect(() => {
    if (ids.length > 0) void load(true);
  }, [ids, load]);

  const cursorList = ids.map((id) => state.cursors[id]).filter((cursor): cursor is BoardCursor<Post> => Boolean(cursor));
  const loadedAll = cursorList.length === ids.length;
  const merged = mergeInquiryCursors(cursorList);

  return {
    items: loadedAll ? merged.visible : [],
    totalElements: loadedAll ? merged.totalElements : null,
    complete: loadedAll && merged.complete,
    isLoading: state.isLoading,
    error: state.error,
    loadMore: () => load(false),
    retry: () => load(!loadedAll),
  };
}
