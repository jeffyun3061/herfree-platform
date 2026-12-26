'use client';

import { useEffect, useRef, useState } from 'react';
import { isSecretStoryBoardType } from '@/domain/board/privateBoard';
import type { Comment } from '@/domain/comment/types';
import type { Post } from '@/domain/post/types';
import * as commentsApi from '@/features/community/api';

/** 답변은 등록순으로 오므로 댓글이 많은 글에서도 닿도록 넉넉히 읽는다. */
const COMMENT_COUNT = 100;
/** 서버는 익명 고민에서만 운영자 댓글을 표시해 준다. 다른 게시판은 중복될 수 없는 운영자 닉네임으로 찾는다. */
const OPERATOR_NICKNAME = '헤르프리';

/** 글 번호별 답변. null은 읽는 중, 없으면 보여줄 답변이 없다는 뜻이다. */
export type StaffAnswers = Record<number, string | null>;

/** 익명 고민의 운영자 댓글은 상세 화면에서도 '운영자 답변'으로 공개되므로 익명이어도 답변으로 본다. */
function isStaffAnswer(comment: Comment): boolean {
  return comment.operatorReply === true || (!comment.isAnonymous && comment.authorNickname === OPERATOR_NICKNAME);
}

/** 내 글이나 게시판 하나만 보는 목록에서는 서버가 답변 여부를 알려 주지 않는다. 그래서 댓글이 달린 글은 모두 읽어 본다. */
function mayHaveAnswer(post: Post): boolean {
  return (
    post.readable !== false &&
    post.boardType !== 'NOTICE' &&
    !isSecretStoryBoardType(post.boardType) &&
    (post.staffReplied || post.commentCount > 0)
  );
}

/** 댓글 수가 바뀌면 답변이 새로 달렸거나 지워졌을 수 있으므로 다시 읽는다. */
function answerKey(post: Post): string {
  return `${post.id}:${post.commentCount}`;
}

async function readStaffAnswer(postId: number): Promise<string> {
  try {
    const page = await commentsApi.fetchComments(postId, 0, COMMENT_COUNT);
    return page.content.find(isStaffAnswer)?.content.replace(/\s+/g, ' ').trim() ?? '';
  } catch {
    return '';
  }
}

/** 목록에는 답변 내용이 없어, 댓글에서 헤르프리의 첫 답변을 읽는다. 한 번 읽은 글은 다시 읽지 않는다.
 * 회원만 읽을 수 있는 내용이므로 비회원 화면에서는 enabled를 끈다. 못 읽은 글은 조용히 뺀다. */
export function useStaffAnswers(posts: Post[], enabled: boolean): StaffAnswers {
  const candidates = enabled ? posts.filter(mayHaveAnswer) : [];
  const keys = candidates.map(answerKey).join(',');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const requested = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled) {
      // 로그아웃하면 읽어 둔 답변을 비우고, 늦게 도착한 응답도 버린다.
      requested.current = new Set();
      setAnswers((prev) => (Object.keys(prev).length > 0 ? {} : prev));
      return;
    }
    const session = requested.current;
    for (const key of keys.split(',').filter(Boolean)) {
      if (session.has(key)) continue;
      session.add(key);
      void readStaffAnswer(Number(key.split(':')[0])).then((answer) => {
        if (requested.current === session) setAnswers((prev) => ({ ...prev, [key]: answer }));
      });
    }
  }, [enabled, keys]);

  const result: StaffAnswers = {};
  for (const post of candidates) {
    const answer = answers[answerKey(post)];
    if (answer) result[post.id] = answer;
    else if (answer === undefined && post.staffReplied) result[post.id] = null;
  }
  return result;
}
