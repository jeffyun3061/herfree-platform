import { describe, expect, it } from 'vitest';
import { splitNoticeLinks } from '@/domain/post/noticeLink';

describe('splitNoticeLinks', () => {
  it('turns a labelled site address line into a button and keeps the text around it', () => {
    expect(splitNoticeLinks('첫 줄\n\n그림으로 보기 www.herpfree.co.kr/notice/app\n\n둘째\n셋째')).toEqual([
      { type: 'text', text: '첫 줄' },
      { type: 'link', label: '그림으로 보기', href: '/notice/app' },
      { type: 'text', text: '둘째\n셋째' },
    ]);
  });

  it.each([
    '주소는 www.herpfree.co.kr 이에요.',
    'www.herpfree.co.kr/notice/app',
    '여기 https://example.com/notice/app',
    '여기 www.herpfree.co.kr.example.com/a',
    '여기 www.herpfree.co.kr//example.com',
    '여기 www.herpfree.co.kr/notice?next=x',
  ])('keeps %s as text', (line) => {
    expect(splitNoticeLinks(line)).toEqual([{ type: 'text', text: line }]);
  });

  it('keeps blank lines and indentation inside the text', () => {
    expect(splitNoticeLinks('1. 하나\n    안쪽\n\n\n2. 둘')).toEqual([{ type: 'text', text: '1. 하나\n    안쪽\n\n\n2. 둘' }]);
  });
});
