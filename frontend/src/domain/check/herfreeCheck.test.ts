import { describe, expect, it } from 'vitest';
import { CHECK_QUESTIONS, CHECK_SOURCES, JOURNEY_STEPS, getCheckResult, parseStep, pickStepColumns, type CheckAnswer } from '@/domain/check/herfreeCheck';

const opposite = (answer: CheckAnswer): CheckAnswer => (answer === 'yes' ? 'no' : 'yes');

/** STEP별로 틀릴 개수와 모른다고 할 개수를 정해 답을 만든다. 나머지는 모두 맞힌다. */
function answersFor(misses: Record<number, { wrong?: number; unsure?: number }>): CheckAnswer[] {
  const left = new Map(Object.entries(misses).map(([step, { wrong = 0, unsure = 0 }]) => [Number(step), { wrong, unsure }]));
  return CHECK_QUESTIONS.map(({ step, answer }) => {
    const miss = left.get(step);
    if (miss && miss.wrong > 0) {
      miss.wrong -= 1;
      return opposite(answer);
    }
    if (miss && miss.unsure > 0) {
      miss.unsure -= 1;
      return 'unsure';
    }
    return answer;
  });
}

describe('herfreeCheck', () => {
  it('STEP마다 3문제씩이고, 맞아요와 아니에요가 섞여 있고, 문장이 겹치지 않는다', () => {
    for (let step = 1; step <= 7; step += 1) {
      const answers = CHECK_QUESTIONS.filter((question) => question.step === step).map(({ answer }) => answer);
      expect(answers).toHaveLength(3);
      expect(new Set(answers).size).toBe(2);
    }
    expect(new Set(CHECK_QUESTIONS.map(({ statement }) => statement)).size).toBe(21);
  });

  it('모든 문제에 부가설명이 있고, 근거 주소에는 추적 값이 없다', () => {
    for (const { statement, more } of CHECK_QUESTIONS) expect(more.length, statement).toBeGreaterThanOrEqual(2);
    for (const { href } of Object.values(CHECK_SOURCES)) expect(href).toMatch(/^https:\/\/(?!.*utm_)/);
  });

  it.each([[0, 0], [10, 0], [11, 1], [16, 1], [17, 2], [21, 2]])('%i개를 맞히면 이해 정도는 %i번째 칸이다', (knownCount, level) => {
    const result = getCheckResult(CHECK_QUESTIONS.map(({ answer }, index) => (index < knownCount ? answer : 'unsure')));
    expect(result.level).toBe(level);
    expect(result.known).toHaveLength(knownCount);
    expect(result.review).toHaveLength(21 - knownCount);
  });

  it('가장 많이 헷갈린 STEP으로 가고, 그다음 많은 STEP을 두 개까지 보여준다', () => {
    const { first, next } = getCheckResult(answersFor({ 1: { wrong: 1 }, 3: { wrong: 1, unsure: 1 }, 5: { unsure: 3 }, 6: { unsure: 1 } }));
    expect(first).toEqual({ step: 5, count: 3 });
    expect(next).toEqual([{ step: 3, count: 2 }, { step: 1, count: 1 }]);
  });

  it('개수가 같으면 틀린 문제가 많은 STEP이, 그래도 같으면 앞 STEP이 먼저다', () => {
    expect(getCheckResult(answersFor({ 2: { unsure: 2 }, 5: { wrong: 1, unsure: 1 } })).first.step).toBe(5);
    expect(getCheckResult(answersFor({ 3: { wrong: 1 }, 6: { wrong: 1 } })).first.step).toBe(3);
  });

  it('다 맞히면 STEP 7로 가고, 한 답만 계속 누르면 STEP 7로 가지 않는다', () => {
    expect(getCheckResult(answersFor({}))).toMatchObject({ first: { step: 7, count: 0 }, next: [], review: [] });
    for (const answer of ['yes', 'no', 'unsure'] as const) {
      expect(getCheckResult(CHECK_QUESTIONS.map(() => answer)).first.step).toBeLessThan(7);
    }
  });

  it.each([1, 2, 3, 4, 5, 6, 7])('STEP %i 문제만 틀리면 그 STEP으로 간다', (step) => {
    expect(getCheckResult(answersFor({ [step]: { wrong: 1 } }))).toMatchObject({ first: { step, count: 1 }, next: [] });
  });

  it('칼럼은 제목 번호로 찾고, #1과 #10을 섞지 않고, 없는 칼럼은 뺀다', () => {
    const contents = ['#10 초콜릿', '#1 고지', '#9 운동', '번호 없는 글'].map((title) => ({ title }));
    expect(pickStepColumns(contents, JOURNEY_STEPS[5].columns)).toEqual([{ title: '#1 고지' }]);
    expect(pickStepColumns(contents, JOURNEY_STEPS[3].columns)).toEqual([{ title: '#9 운동' }, { title: '#10 초콜릿' }]);
    expect(pickStepColumns(contents, JOURNEY_STEPS[4].columns)).toEqual([]);
  });

  it('재발 칼럼 #4는 재발을 다루는 STEP 3에서만 보여준다', () => {
    expect(JOURNEY_STEPS.map(({ columns }) => columns.includes(4))).toEqual([false, false, true, false, false, false, false]);
  });

  it.each([['1', 1], ['7', 7], ['0', null], ['8', null], ['12', null], ['', null], [undefined, null], [['1', '2'], null]])('주소의 단계 %j는 %j로 읽는다', (value, step) => {
    expect(parseStep(value)).toBe(step);
  });
});
