import { describe, expect, it } from 'vitest';
import { JOURNEY_STEPS, parseStep } from '@/domain/check/herfreeCheck';
import { STEP_ARTICLES, parseStepArticle } from '@/domain/check/stepArticle';
import { FAQ_CATEGORIES } from '@/domain/faq/explore';

const paths = STEP_ARTICLES.flatMap(({ blocks }, index) =>
  blocks.flatMap((block) => (block.type === 'paths' ? block.items.map(({ href }) => ({ href, step: index + 1 })) : [])),
);

describe('stepArticle', () => {
  it('원고 표시를 화면 조각으로 나눈다', () => {
    expect(parseStepArticle('첫 줄.\n둘째 줄\n\n## 제목\n\n**묶음**\n- 하나\n- **이름**: 설명\n\n1. 순서\n\n> 대표 문장\n\n? 할 일 | 예시\n\n-> 상태 | 갈 곳 | /check\n-> 상태 | 안내만')).toEqual([
      { type: 'paragraph', text: '첫 줄.\n둘째 줄' },
      { type: 'heading', text: '제목' },
      { type: 'subheading', text: '묶음' },
      { type: 'list', ordered: false, items: [{ label: null, text: '하나' }, { label: '이름', text: '설명' }] },
      { type: 'list', ordered: true, items: [{ label: null, text: '순서' }] },
      { type: 'quote', text: '대표 문장' },
      { type: 'blanks', items: [{ label: '할 일', example: '예시' }] },
      { type: 'paths', items: [{ state: '상태', label: '갈 곳', href: '/check' }, { state: '상태', label: '안내만', href: null }] },
    ]);
  });

  it('문장이 끝난 줄에서만 줄을 바꾼다', () => {
    expect(parseStepArticle('오늘은 아무것도\n정하지 않아도 돼요.\n"정말요?"\n그렇게 추정해요. (2024)\n네.')).toEqual([
      { type: 'paragraph', text: '오늘은 아무것도 정하지 않아도 돼요.\n"정말요?"\n그렇게 추정해요. (2024)\n네.' },
    ]);
  });

  it('글 7편이 있고, 단계마다 기획서의 대표 문장이 한 번 들어 있다', () => {
    expect(STEP_ARTICLES).toHaveLength(JOURNEY_STEPS.length);
    STEP_ARTICLES.forEach(({ blocks }, index) => {
      expect(blocks.filter(({ type }) => type === 'quote')).toEqual([{ type: 'quote', text: JOURNEY_STEPS[index].quote }]);
    });
  });

  it('원고 기호가 화면에 그대로 남지 않는다', () => {
    const text = JSON.stringify(STEP_ARTICLES.map(({ blocks }) => blocks)).replace(/\*\*[^*]+\*\*/g, '');
    expect(text).not.toMatch(/\*\*|__|→|"(?:text|label)":"(?:[-#>?]|\d+\.) /);
  });

  it('다음 길은 있는 단계, 실제 FAQ 분류, 칼럼이 있는 글에서만 칼럼으로 이어진다', () => {
    for (const { href, step } of paths) {
      if (!href) continue;
      const url = new URL(href, 'https://example.invalid');
      if (url.pathname === '/check/read') expect(parseStep(url.searchParams.get('step') ?? '')).not.toBeNull();
      if (url.pathname === '/qna') expect(FAQ_CATEGORIES).toContain(url.searchParams.get('category'));
      if (href === '#more') expect(JOURNEY_STEPS[step - 1].columns.length).toBeGreaterThan(0);
    }
    expect(paths.length).toBeGreaterThan(0);
  });
});
