import { describe, expect, it } from 'vitest';
import { FAQ_GROUPS } from '@/domain/faq/content';
import { FAQ_CATEGORIES, FAQ_ENTRIES, POPULAR_FAQS, searchFaqs } from '@/domain/faq/explore';

describe('faq explore', () => {
  it('keeps deep link keys tied to the source order', () => {
    expect(FAQ_ENTRIES.find((entry) => entry.key === '0-0')?.question).toBe(FAQ_GROUPS[0].items[0].question);
    expect(new Set(FAQ_ENTRIES.map((entry) => entry.key)).size).toBe(FAQ_ENTRIES.length);
  });

  it('shows every category once, newly diagnosed first', () => {
    expect(FAQ_CATEGORIES[0]).toBe('확진초기');
    expect([...FAQ_CATEGORIES].sort()).toEqual(FAQ_GROUPS.map((group) => group.category).sort());
  });

  it('pins the five questions the owner chose', () => {
    expect(POPULAR_FAQS.map((entry) => entry.question)).toEqual([
      '확진 직후 너무 힘든데, 괜찮아질 수 있나요?',
      '완치가 가능한가요?',
      '무증상이어도 전염되나요?',
      '고지는 언제, 어떻게 하나요?',
      '항바이러스제는 어떻게 먹나요? 전조 때 바로 먹으면 되나요?',
    ]);
  });

  it('searches questions and answers with every word', () => {
    expect(searchFaqs('hsv-2').length).toBeGreaterThan(0);
    expect(searchFaqs('제왕절개').map((entry) => entry.key)).toEqual(['0-6']);
    expect(searchFaqs('스트레스 개인일지').map((entry) => entry.key)).toEqual(['3-3']);
    expect(searchFaqs('   ')).toEqual([]);
    expect(searchFaqs('없는단어입니다')).toEqual([]);
  });
});
