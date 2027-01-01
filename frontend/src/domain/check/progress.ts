import { CHECK_ANSWERS, CHECK_QUESTIONS, type CheckAnswer } from '@/domain/check/herfreeCheck';

/** started는 안내 화면에서 '테스트 시작하기'를 눌렀는지. */
export type CheckProgress = { started: boolean; position: number; answers: (CheckAnswer | undefined)[] };
export const CHECK_START: CheckProgress = { started: false, position: 0, answers: [] };

export const CHECK_STORAGE_KEY = 'herfree_check';
const TOTAL = CHECK_QUESTIONS.length;
const ANSWER_KEYS: readonly unknown[] = CHECK_ANSWERS.map(({ key }) => key);

// 새로 고쳐도 이어서 하도록 이 탭의 sessionStorage에만 둔다. 서버로 보내지 않고, 탭을 닫으면 사라진다.
let kept: CheckProgress | null = null;
const listeners = new Set<() => void>();

function parse(saved: string | null): CheckProgress {
  const { started, position, answers } = (JSON.parse(saved ?? 'null') ?? {}) as Partial<CheckProgress>;
  const valid =
    started === true && Number.isInteger(position) && Array.isArray(answers) && answers.length <= TOTAL &&
    // 지금 문제까지 오려면 앞 문제에 모두 답했어야 한다.
    position! >= 0 && position! <= TOTAL && Array.from({ length: position! }, (_, index) => answers[index]).every((answer) => ANSWER_KEYS.includes(answer));
  if (!valid) return CHECK_START;
  return { started, position: position!, answers: answers.map((answer) => (ANSWER_KEYS.includes(answer) ? answer : undefined)) };
}

export function getCheckProgress(): CheckProgress {
  if (!kept) {
    try {
      kept = parse(window.sessionStorage.getItem(CHECK_STORAGE_KEY));
    } catch {
      kept = CHECK_START;
    }
  }
  return kept;
}

export function keepCheckProgress(next: CheckProgress) {
  kept = next;
  try {
    window.sessionStorage.setItem(CHECK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 저장소가 막힌 브라우저에서는 새로 고치기 전까지만 남는다.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeCheckProgress(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const isCheckFinished = ({ position }: CheckProgress) => position >= TOTAL;
