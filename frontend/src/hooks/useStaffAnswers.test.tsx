import { StrictMode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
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
const page = (...comments: [content: string, operatorReply: boolean, authorNickname?: string, isAnonymous?: boolean][]) =>
  ({ content: comments.map(([content, operatorReply, authorNickname = '회원', isAnonymous = false], id) => ({ id, content, operatorReply, authorNickname, isAnonymous })) }) as never;

describe('useStaffAnswers', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it('답변이 있을 만한 글만 읽고, 못 읽은 글은 뺀다', async () => {
    fetchMock.mockImplementation((id) => (id === 1 ? Promise.resolve(page(['회원 댓글', false], ['괜찮아요.\n천천히요.', true])) : Promise.reject(new Error('x'))));
    const { result } = renderHook(() => useStaffAnswers([post(1), post(2), post(3, { staffReplied: false, commentCount: 0 }), post(4, { boardType: 'SECRET_STORY' }), post(5, { readable: false })], true));
    expect(result.current).toEqual({ 1: null, 2: null });
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요. 천천히요.' }));
    expect(fetchMock.mock.calls.map(([id]) => id)).toEqual([1, 2]);
  });

  it('다른 게시판에서는 운영자 닉네임으로 답변을 찾고, 익명 댓글은 헤르프리로 보이지 않는다', async () => {
    fetchMock.mockImplementation((id) => Promise.resolve(id === 1
      ? page(['저도 그래요', false, '망둥이'], ['무리하지 마세요.', false, '헤르프리'])
      : page(['익명으로 쓴 댓글', false, '헤르프리', true])));
    const { result } = renderHook(() => useStaffAnswers([post(1, { boardType: 'FREE' }), post(2, { boardType: 'RELATIONSHIP' })], true));
    await waitFor(() => expect(result.current).toEqual({ 1: '무리하지 마세요.' }));
  });

  it('서버가 답변 여부를 알려 주지 않는 글은 댓글이 있을 때만 읽고, 읽는 중 표시는 하지 않는다', async () => {
    fetchMock.mockResolvedValue(page(['무리하지 마세요.', true, '헤르프리']));
    const quiet = { staffReplied: false };
    const posts = [post(1, { ...quiet, boardType: 'FREE' }), post(2, { ...quiet, boardType: 'FREE', commentCount: 0 }), post(3, { ...quiet, boardType: 'NOTICE' }), post(4, quiet)];
    const { result } = renderHook(() => useStaffAnswers(posts, true));
    expect(result.current).toEqual({});
    await waitFor(() => expect(result.current).toEqual({ 1: '무리하지 마세요.', 4: '무리하지 마세요.' }));
    expect(fetchMock.mock.calls.map(([id]) => id)).toEqual([1, 4]);
  });

  it('더 보기로 다른 게시판 글이 섞여도 앞에서 읽은 답변은 남는다', async () => {
    fetchMock.mockResolvedValue(page(['무리하지 마세요.', false, '헤르프리']));
    const first = post(1, { boardType: 'FREE', staffReplied: false });
    const { result, rerender } = renderHook(({ posts }) => useStaffAnswers(posts, true), { initialProps: { posts: [first] } });
    await waitFor(() => expect(result.current).toEqual({ 1: '무리하지 마세요.' }));
    rerender({ posts: [first, post(2)] });
    expect(result.current[1]).toBe('무리하지 마세요.');
  });

  it('두 번 켜지는 개발 모드에서도 답변을 보여 준다', async () => {
    fetchMock.mockResolvedValue(page(['괜찮아요.', true]));
    const { result } = renderHook(() => useStaffAnswers([post(1)], true), { wrapper: StrictMode });
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요.' }));
  });

  it('로그아웃한 뒤 늦게 도착한 답변은 버린다', async () => {
    let arrive: (value: never) => void = () => {};
    fetchMock.mockReturnValueOnce(new Promise<never>((resolve) => { arrive = resolve; }));
    const { result, rerender } = renderHook(({ on }) => useStaffAnswers([post(1)], on), { initialProps: { on: true } });
    rerender({ on: false });
    fetchMock.mockReturnValueOnce(new Promise<never>(() => {}));
    rerender({ on: true });
    await act(async () => arrive(page(['먼저 회원의 답변', true])));
    expect(result.current).toEqual({ 1: null });
  });

  it('더 보기로 글이 늘면 새 글만 읽고, 로그아웃하면 비운다', async () => {
    fetchMock.mockResolvedValue(page(['괜찮아요.', true]));
    const { result, rerender } = renderHook(({ posts, on }) => useStaffAnswers(posts, on), { initialProps: { posts: [post(1)], on: true } });
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요.' }));
    rerender({ posts: [post(1), post(2)], on: true });
    expect(result.current).toEqual({ 1: '괜찮아요.', 2: null });
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요.', 2: '괜찮아요.' }));
    expect(fetchMock.mock.calls.map(([id]) => id)).toEqual([1, 2]);
    rerender({ posts: [post(1), post(2)], on: false });
    expect(result.current).toEqual({});
  });

  it('답변이 사라진 글에는 전에 읽은 답변을 남기지 않는다', async () => {
    fetchMock.mockResolvedValue(page(['괜찮아요.', true]));
    const { result, rerender } = renderHook(({ posts }) => useStaffAnswers(posts, true), { initialProps: { posts: [post(1)] } });
    await waitFor(() => expect(result.current).toEqual({ 1: '괜찮아요.' }));
    rerender({ posts: [post(1, { staffReplied: false, commentCount: 1 })] });
    expect(result.current).toEqual({});
  });

  it('비회원이면 아무것도 요청하지 않는다', () => {
    const { result } = renderHook(() => useStaffAnswers([post(1)], false));
    expect(result.current).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
