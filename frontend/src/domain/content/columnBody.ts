/**
 * 칼럼 본문 표시 규칙(관리자가 쓰기 쉽게 줄 앞 기호만 쓴다).
 * - "## " 로 시작하는 줄 → 소제목, "### " → 작은 소제목
 * - "1. 제목" 처럼 한 줄만 있는 짧은 문단 → 소제목
 * - "> " 로 시작하는 줄 → 인용(이어진 줄은 한 상자)
 * - 모든 줄이 "- " 로 시작하는 문단 → 목록
 * - "---" 만 있는 줄 → 구분선
 * - "참고한 자료" 아래 번호 붙은 문단 → 접어 두는 출처
 * - 빈 줄 → 문단 구분, 그 밖의 줄바꿈은 문단 안 줄바꿈
 * 화면은 이 결과를 텍스트로만 그린다(HTML로 해석하지 않음).
 */
export type ColumnBlock =
  | { type: 'heading'; text: string }
  | { type: 'subheading'; text: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'list'; items: string[] }
  | { type: 'divider' }
  | { type: 'sources'; title: string; items: string[] }
  | { type: 'paragraph'; lines: string[] };

const HEADING = /^(##|###)\s+(.+)$/;
const QUOTE = /^>\s?(.*)$/;
const DIVIDER = /^-{3,}$/;
const LIST_ITEM = /^[-•]\s+(.+)$/;
const NUMBERED = /^\d{1,2}\.\s+(.+)$/;
const SOURCES_TITLE = /^(참고한 자료|참고 자료|참고문헌|출처)$/;
/** 번호 붙은 한 줄이 이보다 길면 소제목이 아니라 문장으로 본다. */
const NUMBERED_HEADING_MAX = 45;

/** 기호 없이 쓴 문단에서 번호 소제목과 목록을 알아본다. */
function refineParagraph(lines: string[]): ColumnBlock {
  const [first] = lines;
  if (lines.length === 1 && NUMBERED.test(first) && first.length <= NUMBERED_HEADING_MAX && !first.endsWith('.')) {
    return { type: 'heading', text: first };
  }
  const items = lines.map((line) => LIST_ITEM.exec(line)?.[1]);
  if (items.every((item) => item !== undefined)) return { type: 'list', items: items as string[] };
  return { type: 'paragraph', lines };
}

function refineBlocks(blocks: ColumnBlock[]): ColumnBlock[] {
  const result: ColumnBlock[] = [];
  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    if (block.type === 'quote') {
      if (block.lines.some((line) => line.trim() !== '')) result.push(block);
      continue;
    }
    if (block.type !== 'paragraph' && block.type !== 'heading') {
      result.push(block);
      continue;
    }
    const title = block.type === 'heading' ? block.text : block.lines.length === 1 ? block.lines[0].trim() : '';
    if (SOURCES_TITLE.test(title)) {
      const items: string[] = [];
      // 출처를 하나씩 띄어 써도 이어지는 번호 문단은 모두 모은다.
      for (let next = blocks[index + 1]; next?.type === 'paragraph' && next.lines.every((line) => NUMBERED.test(line)); next = blocks[index + 1]) {
        items.push(...next.lines.map((line) => NUMBERED.exec(line)![1]));
        index += 1;
      }
      if (items.length > 0) {
        result.push({ type: 'sources', title, items });
        continue;
      }
    }
    result.push(block.type === 'paragraph' ? refineParagraph(block.lines) : block);
  }
  return result;
}

export function parseColumnBody(raw: string): ColumnBlock[] {
  const blocks: ColumnBlock[] = [];
  let current: Extract<ColumnBlock, { type: 'quote' | 'paragraph' }> | null = null;

  const close = () => {
    if (current) blocks.push(current);
    current = null;
  };

  for (const rawLine of raw.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trimEnd();
    if (line.trim() === '') {
      close();
      continue;
    }
    if (DIVIDER.test(line.trim())) {
      close();
      blocks.push({ type: 'divider' });
      continue;
    }
    const heading = HEADING.exec(line.trimStart());
    if (heading) {
      close();
      blocks.push({ type: heading[1] === '##' ? 'heading' : 'subheading', text: heading[2].trim() });
      continue;
    }
    const quote = QUOTE.exec(line.trimStart());
    if (quote) {
      if (current?.type !== 'quote') {
        close();
        current = { type: 'quote', lines: [] };
      }
      current.lines.push(quote[1]);
      continue;
    }
    if (current?.type !== 'paragraph') {
      close();
      current = { type: 'paragraph', lines: [] };
    }
    current.lines.push(line);
  }
  close();
  return refineBlocks(blocks);
}

function blockText(block: ColumnBlock): string {
  switch (block.type) {
    case 'heading':
    case 'subheading':
      return block.text;
    case 'list':
      return block.items.join(' ');
    case 'quote':
    case 'paragraph':
      return block.lines.join(' ');
    default:
      return '';
  }
}

/** 목록 미리보기용: 표시 기호와 출처를 지운 평문 */
export function columnPlainText(raw: string): string {
  return parseColumnBody(raw).map(blockText).join(' ').replace(/\s+/g, ' ').trim();
}
