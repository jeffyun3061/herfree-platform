import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Post } from '@/domain/post/types';
import { fetchComments } from '@/features/community/api';
import { useStaffAnswers } from '@/hooks/useStaffAnswers';

vi.mock('@/features/community/api', () => ({ fetchComments: vi.fn() }));
const fetchMock = vi.mocked(fetchComments);

const post = (id: number, extra: Partial<Post> = {}): Post => ({
  id, boardId: 9, boardName: '익명 고민', boardType: 'ANONYMOUS_QUESTION', title: '질문', contentPreview: '', authorNickname: '익명',
  viewCount: 0, commentCount: 2, createdAt: '2026-12-20T00:00:00Z', isMyPost: false, readable: true, staffReplied: true, ...extra,
});
const page = (...comments: [string, boolean][]) =>
  ({ content: comments.map(([content, operatorReply], id) => ({ id, content, operatorReply })) }) as never;

describe('useStaffAnswers', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('헤르프리가 답한 익명 고민의 답변만 읽고, 못 읽은 글은 뺀다', async () => {
    fetchMock.mockImplementation((id) => (id === 1 ? Promise.resolve(page(['회원 댓글', false], ['괜찮아요.\n천천히요.', true])) : Promise.reject(new Error('x'))));
    const { result } = renderHook(() => useStaffAnswers([post(1), post(2), post(3, { staffReplied: false }), post(4, { boardType: 'FREE' })], true));
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요. 천천히요.' }));
    expect(fetchMock.mock.calls.map(([id]) => id)).toEqual([1, 2]);
  });

  it('답변이 사라진 글에는 전에 읽은 답변을 남기지 않는다', async () => {
    fetchMock.mockResolvedValue(page(['괜찮아요.', true]));
    const { result, rerender } = renderHook(({ posts }) => useStaffAnswers(posts, true), { initialProps: { posts: [post(1)] } });
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요.' }));
    rerender({ posts: [post(1, { staffReplied: false })] });
    expect(result.current).toEqual({});
  });

  it('비회원이면 아무것도 요청하지 않는다', () => {
    const { result } = renderHook(() => useStaffAnswers([post(1)], false));
    expect(result.current).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
