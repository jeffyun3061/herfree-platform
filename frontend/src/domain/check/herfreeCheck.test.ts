import { describe, expect, it } from 'vitest';
import { FAQ_CATEGORIES } from '@/domain/faq/explore';
import { CHECK_QUESTIONS, JOURNEY_STEPS, getCheckResult, type CheckAnswer } from '@/domain/check/herfreeCheck';

const answersWith = (knownCount: number): CheckAnswer[] =>
  CHECK_QUESTIONS.map((question, index) => (index < knownCount ? question.answer : 'unsure'));

describe('herfreeCheck', () => {
  it.each([[0, 0], [4, 0], [5, 1], [7, 1], [8, 2], [10, 2]])('아는 것이 %i개면 %i단계다', (knownCount, level) => {
    const result = getCheckResult(answersWith(knownCount));
    expect(result.level).toBe(level);
    expect(result.known).toHaveLength(knownCount);
    expect(result.review).toHaveLength(CHECK_QUESTIONS.length - knownCount);
  });

  it('반대로 답한 것도 다시 볼 것에 들어간다', () => {
    const wrong = CHECK_QUESTIONS.map((question): CheckAnswer => (question.answer === 'yes' ? 'no' : 'yes'));
    expect(getCheckResult(wrong).review).toEqual(CHECK_QUESTIONS);
  });

  it('7단계가 있고, FAQ로 가는 길은 실제 분류를 가리킨다', () => {
    expect(JOURNEY_STEPS).toHaveLength(7);
    for (const { link } of JOURNEY_STEPS) {
      const category = new URL(link.href, 'https://example.invalid').searchParams.get('category');
      if (link.href.startsWith('/qna')) expect(FAQ_CATEGORIES).toContain(category);
    }
  });
});
