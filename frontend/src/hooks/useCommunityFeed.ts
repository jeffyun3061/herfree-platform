'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as postsApi from '@/lib/api/posts';
import type { Post } from '@/domain/post/types';

export const COMMUNITY_FEED_PAGE_SIZE = 20;

type FeedStatus = 'idle' | 'loading' | 'ready' | 'error' | 'loadingMore' | 'errorMore';

type FeedState = {
  key: string;
  items: Post[];
  lastLoadedPage: number;
  isLast: boolean;
  total: number | null;
  status: FeedStatus;
  error: unknown;
  /** 마지막으로 더 불러온 글 수. 화면 낭독기 안내용. */
  added: number | null;
};

export type CommunityFeedQuery = {
  boardId: number | null;
  keyword: string;
  sort: string;
  period?: 'week' | 'all';
  /** 로그인한 사람이 바뀌면 목록을 처음부터 다시 읽는다. 비회원은 null. */
  viewerId: number | null;
  enabled: boolean;
  pageSize?: number;
};

function emptyState(key: string, status: FeedStatus = 'idle'): FeedState {
  return { key, items: [], lastLoadedPage: -1, isLast: false, total: null, status, error: null, added: null };
}

/** 같은 글이 쪽 경계에서 두 번 오면 한 번만 보여준다. 다음 쪽 번호는 서버 쪽 번호로만 정한다. */
export function appendUniquePosts(current: Post[], next: Post[]): Post[] {
  const seen = new Set(current.map((post) => post.id));
  return [...current, ...next.filter((post) => !seen.has(post.id))];
}

/**
 * 커뮤니티 목록을 "더 보기"로 이어 붙인다.
 * 조건이 바뀌거나 꺼지거나 화면을 떠나면 진행 중인 요청의 응답을 버린다.
 */
export function useCommunityFeed({
  boardId,
  keyword,
  sort,
  period,
  viewerId,
  enabled,
  pageSize = COMMUNITY_FEED_PAGE_SIZE,
}: CommunityFeedQuery) {
  const key = JSON.stringify([boardId, keyword, sort, period ?? null, viewerId, pageSize]);
  const [state, setState] = useState<FeedState>(() => emptyState(key));
  const tokenRef = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const fetchPage = useCallback(
    async (page: number, token: number) => {
      try {
        const result = await postsApi.fetchPosts(boardId ?? undefined, page, pageSize, keyword, sort, period);
        if (tokenRef.current !== token) return;
        setState((prev) => {
          if (prev.key !== key) return prev;
          const items = page === 0 ? appendUniquePosts([], result.content) : appendUniquePosts(prev.items, result.content);
          return {
            key,
            items,
            lastLoadedPage: page,
            isLast: result.last || result.content.length === 0,
            total: result.totalElements,
            status: 'ready',
            error: null,
            added: page === 0 ? null : items.length - prev.items.length,
          };
        });
      } catch (error) {
        if (tokenRef.current !== token) return;
        setState((prev) =>
          prev.key !== key ? prev : { ...prev, status: page === 0 ? 'error' : 'errorMore', error, added: null },
        );
      }
    },
    [boardId, keyword, sort, period, pageSize, key],
  );

  useEffect(() => {
    const token = ++tokenRef.current;
    if (!enabled) {
      setState(emptyState(key));
      return () => {
        tokenRef.current += 1;
      };
    }
    setState(emptyState(key, 'loading'));
    void fetchPage(0, token);
    return () => {
      tokenRef.current += 1;
    };
  }, [enabled, key, fetchPage]);

  const view = state.key === key ? state : emptyState(key, enabled ? 'loading' : 'idle');

  const loadMore = useCallback(() => {
    const current = stateRef.current;
    if (current.key !== key) return;
    let page: number;
    let next: FeedState;
    if (current.status === 'error') {
      page = 0;
      next = { ...current, status: 'loading', error: null };
    } else if ((current.status === 'ready' || current.status === 'errorMore') && !current.isLast) {
      page = current.lastLoadedPage + 1;
      next = { ...current, status: 'loadingMore', error: null, added: null };
    } else {
      return;
    }
    // 같은 화면에서 두 번 눌러도 요청은 한 번만 나가게 바로 반영한다.
    stateRef.current = next;
    setState(next);
    void fetchPage(page, tokenRef.current);
  }, [key, fetchPage]);

  return {
    posts: view.items,
    total: view.total,
    isLoading: view.status === 'loading',
    isLoadingMore: view.status === 'loadingMore',
    error: view.status === 'error' ? view.error : null,
    moreError: view.status === 'errorMore' ? view.error : null,
    isLast: view.isLast,
    added: view.added,
    loadMore,
    retry: loadMore,
  };
}
