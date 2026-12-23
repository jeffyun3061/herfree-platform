/**
 * 칼럼 본문 표시 규칙(관리자가 쓰기 쉽게 줄 앞 기호만 쓴다).
 * - "## " 로 시작하는 줄 → 소제목
 * - "> " 로 시작하는 줄 → 인용(이어진 줄은 한 상자)
 * - 빈 줄 → 문단 구분, 그 밖의 줄바꿈은 문단 안 줄바꿈
 * 화면은 이 결과를 텍스트로만 그린다(HTML로 해석하지 않음).
 */
export type ColumnBlock =
  | { type: 'heading'; text: string }
  | { type: 'quote'; lines: string[] }
  | { type: 'paragraph'; lines: string[] };

const HEADING = /^##\s+(.+)$/;
const QUOTE = /^>\s?(.*)$/;

export function parseColumnBody(raw: string): ColumnBlock[] {
  const blocks: ColumnBlock[] = [];
  let current: ColumnBlock | null = null;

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
    const heading = HEADING.exec(line.trimStart());
    if (heading) {
      close();
      blocks.push({ type: 'heading', text: heading[1].trim() });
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
  return blocks.filter((block) => block.type !== 'quote' || block.lines.some((line) => line.trim() !== ''));
}

/** 목록 미리보기용: 표시 기호를 지운 평문 */
export function columnPlainText(raw: string): string {
  return parseColumnBody(raw)
    .map((block) => (block.type === 'heading' ? block.text : block.lines.join(' ')))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}
