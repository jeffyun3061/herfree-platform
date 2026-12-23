import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PageData } from '@/domain/common/types';
import type { Post } from '@/domain/post/types';

const fetchPosts = vi.fn();
vi.mock('@/lib/api/posts', () => ({ fetchPosts: (...args: unknown[]) => fetchPosts(...args) }));

import { useCommunityFeed, type CommunityFeedQuery } from '@/hooks/useCommunityFeed';

function post(id: number): Post {
  return {
    id, boardId: 1, boardName: '자유게시판', boardType: 'FREE', title: `글 ${id}`, contentPreview: '', authorNickname: '익명',
    viewCount: 0, commentCount: 0, createdAt: '2026-12-20T09:00:00', isMyPost: false, readable: true, staffReplied: false,
  };
}

function page(ids: number[], last: boolean, total = 99): PageData<Post> {
  return { content: ids.map(post), totalElements: total, totalPages: 9, number: 0, size: ids.length, first: false, last };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

const base: CommunityFeedQuery = { boardId: null, keyword: '', sort: 'createdAt,desc', viewerId: null, enabled: true };

afterEach(() => fetchPosts.mockReset());

describe('useCommunityFeed', () => {
  it('appends the next server page, skips duplicates and stops at the last page', async () => {
    fetchPosts.mockResolvedValueOnce(page([1, 2], false)).mockResolvedValueOnce(page([2, 3], true));
    const { result } = renderHook(() => useCommunityFeed(base));
    await waitFor(() => expect(result.current.posts.map((p) => p.id)).toEqual([1, 2]));

    act(() => { result.current.loadMore(); result.current.loadMore(); });
    await waitFor(() => expect(result.current.posts.map((p) => p.id)).toEqual([1, 2, 3]));
    expect(fetchPosts).toHaveBeenCalledTimes(2);
    expect(fetchPosts.mock.calls[1][1]).toBe(1);
    expect(result.current.isLast).toBe(true);
    expect(result.current.added).toBe(1);

    act(() => result.current.loadMore());
    expect(fetchPosts).toHaveBeenCalledTimes(2);
  });

  it('ignores a late answer from the previous board', async () => {
    const slow = deferred<PageData<Post>>();
    fetchPosts.mockReturnValueOnce(slow.promise).mockResolvedValueOnce(page([20], true));
    const { result, rerender } = renderHook((query: CommunityFeedQuery) => useCommunityFeed(query), { initialProps: base });
    rerender({ ...base, boardId: 7 });
    await waitFor(() => expect(result.current.posts.map((p) => p.id)).toEqual([20]));
    await act(async () => { slow.resolve(page([1], true)); await slow.promise; });
    expect(result.current.posts.map((p) => p.id)).toEqual([20]);
  });

  it('drops the list when the viewer signs out or the feed is turned off', async () => {
    fetchPosts.mockResolvedValueOnce(page([1], true));
    const { result, rerender } = renderHook((query: CommunityFeedQuery) => useCommunityFeed(query), {
      initialProps: { ...base, viewerId: 5 } as CommunityFeedQuery,
    });
    await waitFor(() => expect(result.current.posts).toHaveLength(1));
    const pending = deferred<PageData<Post>>();
    fetchPosts.mockReturnValueOnce(pending.promise);
    rerender({ ...base, viewerId: null });
    expect(result.current.posts).toHaveLength(0);
    rerender({ ...base, viewerId: null, enabled: false });
    await act(async () => { pending.resolve(page([9], true)); await pending.promise; });
    expect(result.current.posts).toHaveLength(0);
    expect(result.current.isLoading).toBe(false);
  });

  it('keeps loaded posts when the next page fails and retries the same page', async () => {
    fetchPosts
      .mockResolvedValueOnce(page([1, 2], false))
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(page([3], true));
    const { result } = renderHook(() => useCommunityFeed(base));
    await waitFor(() => expect(result.current.posts).toHaveLength(2));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.moreError).not.toBeNull());
    expect(result.current.posts).toHaveLength(2);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.posts.map((p) => p.id)).toEqual([1, 2, 3]));
    expect(fetchPosts.mock.calls[2][1]).toBe(1);
  });
});
