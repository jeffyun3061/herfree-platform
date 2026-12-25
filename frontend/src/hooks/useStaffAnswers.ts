'use client';

import { isAnonymousConcernBoard } from '@/domain/board/privateBoard';
import type { Post } from '@/domain/post/types';
import * as commentsApi from '@/features/community/api';
import { useApiQuery } from '@/hooks/useApiQuery';

/** 답변은 등록순으로 오므로 댓글이 많은 글에서도 닿도록 넉넉히 읽는다. */
const COMMENT_COUNT = 100;

export type StaffAnswers = Record<number, string>;

/** 목록에는 답변 내용이 없어, 헤르프리가 답한 익명 고민만 댓글에서 첫 답변을 읽는다.
 * 회원만 읽을 수 있는 내용이므로 비회원 화면에서는 enabled를 끈다. 못 읽은 글은 조용히 뺀다. */
export function useStaffAnswers(posts: Post[], enabled: boolean): StaffAnswers {
  const ids = posts
    .filter((post) => post.staffReplied && post.readable !== false && isAnonymousConcernBoard(post.boardType))
    .map((post) => post.id);
  const { data } = useApiQuery<StaffAnswers>(
    async () => {
      const answers = await Promise.all(
        ids.map(async (id) => {
          const page = await commentsApi.fetchComments(id, 0, COMMENT_COUNT).catch(() => null);
          const answer = page?.content.find((comment) => comment.operatorReply)?.content.replace(/\s+/g, ' ').trim();
          return [id, answer ?? ''] as const;
        }),
      );
      return Object.fromEntries(answers.filter(([, answer]) => answer));
    },
    [ids.join(',')],
    { enabled: enabled && ids.length > 0 },
  );
  if (!enabled || !data) return {};
  // 목록이 새로 바뀌어 답변이 사라진 글에는 전에 읽은 답변을 붙이지 않는다.
  return Object.fromEntries(ids.filter((id) => data[id]).map((id) => [id, data[id]]));
}
