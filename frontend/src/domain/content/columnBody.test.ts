import { describe, expect, it } from 'vitest';
import { columnPlainText, parseColumnBody } from '@/domain/content/columnBody';

describe('parseColumnBody', () => {
  it('splits paragraphs on blank lines and keeps single line breaks inside a paragraph', () => {
    expect(parseColumnBody('첫 줄\n둘째 줄\n\n\n새 문단')).toEqual([
      { type: 'paragraph', lines: ['첫 줄', '둘째 줄'] },
      { type: 'paragraph', lines: ['새 문단'] },
    ]);
  });

  it('handles CRLF and whitespace-only lines', () => {
    expect(parseColumnBody('가\r\n   \r\n나')).toEqual([
      { type: 'paragraph', lines: ['가'] },
      { type: 'paragraph', lines: ['나'] },
    ]);
  });

  it('turns "## " lines into headings even without surrounding blank lines', () => {
    expect(parseColumnBody('본문\n## 바이러스는 어디에\n이어지는 본문')).toEqual([
      { type: 'paragraph', lines: ['본문'] },
      { type: 'heading', text: '바이러스는 어디에' },
      { type: 'paragraph', lines: ['이어지는 본문'] },
    ]);
  });

  it('groups consecutive "> " lines into one quote and closes it on a plain line', () => {
    expect(parseColumnBody('> "왜 또 재발하는 거지?"\n> 나도 물었다\n좌절감이 밀려왔다')).toEqual([
      { type: 'quote', lines: ['"왜 또 재발하는 거지?"', '나도 물었다'] },
      { type: 'paragraph', lines: ['좌절감이 밀려왔다'] },
    ]);
  });

  it('leaves "#", "##" alone and "#소제목" without a space as plain text', () => {
    expect(parseColumnBody('# 하나\n##\n##붙임')).toEqual([{ type: 'paragraph', lines: ['# 하나', '##', '##붙임'] }]);
  });

  it('drops an empty quote marker', () => {
    expect(parseColumnBody('>\n본문')).toEqual([{ type: 'paragraph', lines: ['본문'] }]);
  });
});

describe('columnPlainText', () => {
  it('removes the markers for previews', () => {
    expect(columnPlainText('## 소제목\n> 인용\n\n본문')).toBe('소제목 인용 본문');
  });
});
