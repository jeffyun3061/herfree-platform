import { CHECK_QUESTIONS, type CheckAnswer } from '@/domain/check/herfreeCheck';

export type CheckProgress = { position: number; answers: (CheckAnswer | undefined)[] };
export const CHECK_START: CheckProgress = { position: 0, answers: [] };

// 글을 읽고 돌아왔을 때 결과가 남아 있도록 이 창의 메모리에만 둔다. 새로 고치거나 창을 닫으면 사라진다.
let kept = CHECK_START;

export const keptCheckProgress = () => kept;
export const keepCheckProgress = (next: CheckProgress) => {
  kept = next;
};

/** 이 창에서 테스트를 끝까지 했는지. 글에서 방금 한 테스트를 다시 권하지 않으려고 본다. */
export const hasFinishedCheck = () => kept.position >= CHECK_QUESTIONS.length;
