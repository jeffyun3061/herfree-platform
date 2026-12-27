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

  it('reads a short numbered line on its own as a heading, but not a sentence or a numbered paragraph', () => {
    expect(parseColumnBody('1. 전조는 생각보다 흔하다\n\n2. 그래서 병원에 갔다.\n\n3. 물 마시기\n4. 일찍 자기')).toEqual([
      { type: 'heading', text: '1. 전조는 생각보다 흔하다' },
      { type: 'paragraph', lines: ['2. 그래서 병원에 갔다.'] },
      { type: 'paragraph', lines: ['3. 물 마시기', '4. 일찍 자기'] },
    ]);
  });

  it('turns "### ", "---" and "- " lines into small headings, dividers and lists', () => {
    expect(parseColumnBody('---\n### A사\n- 재발한 날\n- 잠잔 시간\n\n- 하나\n설명')).toEqual([
      { type: 'divider' },
      { type: 'subheading', text: 'A사' },
      { type: 'list', items: ['재발한 날', '잠잔 시간'] },
      { type: 'paragraph', lines: ['- 하나', '설명'] },
    ]);
  });

  it('gathers numbered references under their title, even a single one, and leaves other text alone', () => {
    expect(parseColumnBody('참고한 자료\n\n1. Sacks SL. 1984')).toEqual([{ type: 'sources', title: '참고한 자료', items: ['Sacks SL. 1984'] }]);
    expect(parseColumnBody('참고한 자료\n\n1. 자료 A\n\n2. 자료 B\n\n맺음말')).toEqual([
      { type: 'sources', title: '참고한 자료', items: ['자료 A', '자료 B'] },
      { type: 'paragraph', lines: ['맺음말'] },
    ]);
    expect(parseColumnBody('출처\n\n기억나지 않는다')).toEqual([
      { type: 'paragraph', lines: ['출처'] },
      { type: 'paragraph', lines: ['기억나지 않는다'] },
    ]);
  });
});

describe('columnPlainText', () => {
  it('removes the markers for previews', () => {
    expect(columnPlainText('## 소제목\n> 인용\n\n본문')).toBe('소제목 인용 본문');
    expect(columnPlainText('본문\n\n---\n\n- 하나\n- 둘\n\n참고한 자료\n\n1. Sacks SL. 1984')).toBe('본문 하나 둘');
  });
});
