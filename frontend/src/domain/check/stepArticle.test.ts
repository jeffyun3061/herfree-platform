import { describe, expect, it } from 'vitest';
import { JOURNEY_STEPS, stepHref } from '@/domain/check/herfreeCheck';
import { STEP_ARTICLES, parseStepArticle } from '@/domain/check/stepArticle';

describe('stepArticle', () => {
  it('원고 표시를 화면 조각으로 나눈다', () => {
    expect(parseStepArticle('첫 줄.\n둘째 줄\n\n## 제목\n\n**묶음**\n- 하나\n- **이름**: 설명\n\n1. 순서\n\n> 대표 문장\n\n>> 할 말이 있어.\n>> 물어봐도 돼.\n\n? 할 일 | 예시\n? 예시 없는 칸\n\n-> 상태 | 갈 곳 | /check')).toEqual([
      { type: 'paragraph', text: '첫 줄.\n둘째 줄' },
      { type: 'heading', text: '제목' },
      { type: 'subheading', text: '묶음' },
      { type: 'list', ordered: false, items: [{ label: null, text: '하나' }, { label: '이름', text: '설명' }] },
      { type: 'list', ordered: true, items: [{ label: null, text: '순서' }] },
      { type: 'quote', text: '대표 문장' },
      { type: 'speech', lines: ['할 말이 있어.', '물어봐도 돼.'] },
      { type: 'blanks', items: [{ label: '할 일', example: '예시' }, { label: '예시 없는 칸', example: null }] },
      { type: 'paths', items: [{ state: '상태', label: '갈 곳', href: '/check' }] },
    ]);
  });

  it('문장이 끝난 줄에서만 줄을 바꾼다', () => {
    expect(parseStepArticle('오늘은 아무것도\n정하지 않아도 돼요.\n"정말요?"\n그렇게 추정해요. (2024)\n네.')).toEqual([
      { type: 'paragraph', text: '오늘은 아무것도 정하지 않아도 돼요.\n"정말요?"\n그렇게 추정해요. (2024)\n네.' },
    ]);
  });

  it('글 7편이 있고, 단계마다 대표 문장이 한 번 들어 있다', () => {
    expect(STEP_ARTICLES).toHaveLength(JOURNEY_STEPS.length);
    STEP_ARTICLES.forEach(({ blocks }, index) => {
      expect(blocks.filter(({ type }) => type === 'quote')).toEqual([{ type: 'quote', text: JOURNEY_STEPS[index].quote }]);
    });
  });

  it('원고 기호가 화면에 그대로 남지 않는다', () => {
    const text = JSON.stringify(STEP_ARTICLES.map(({ blocks }) => blocks)).replace(/\*\*[^*]+\*\*/g, '');
    expect(text).not.toMatch(/\*\*|__|→|"(?:text|label)":"(?:[-#>?]|\d+\.) /);
  });

  it('마지막 글을 빼고 모두 바로 다음 STEP으로 이어진다', () => {
    STEP_ARTICLES.forEach(({ blocks }, index) => {
      const hrefs = blocks.flatMap((block) => (block.type === 'paths' ? block.items.map(({ href }) => href) : []));
      if (index === STEP_ARTICLES.length - 1) expect(hrefs).toEqual([]);
      else expect(hrefs.at(-1)).toBe(stepHref(index + 2));
    });
  });
});
