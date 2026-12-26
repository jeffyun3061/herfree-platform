import { STEP_1_BODY, STEP_1_REFERENCES } from '@/domain/check/steps/step1';
import { STEP_2_BODY, STEP_2_REFERENCES } from '@/domain/check/steps/step2';
import { STEP_3_BODY, STEP_3_REFERENCES } from '@/domain/check/steps/step3';
import { STEP_4_BODY, STEP_4_REFERENCES } from '@/domain/check/steps/step4';
import { STEP_5_BODY } from '@/domain/check/steps/step5';
import { STEP_6_BODY, STEP_6_REFERENCES } from '@/domain/check/steps/step6';
import { STEP_7_BODY, STEP_7_REFERENCES } from '@/domain/check/steps/step7';

/**
 * 테스트 결과에서만 여는 단계별 글. 칼럼 목록·검색·사이트맵에는 올리지 않는다.
 * 원고 표시 규칙: "## " 소제목, "> " 대표 문장, "- "·"1. " 목록, "**…**" 굵게,
 * "? 적을 것 | 예시" 적어 볼 칸, "-> 내 상태 | 갈 곳 | 주소" 다음 길(주소가 없으면 안내만, #more는 글 아래 칼럼).
 */
export type ArticleBlock =
  | { type: 'heading' | 'subheading' | 'quote' | 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: { label: string | null; text: string }[] }
  | { type: 'blanks'; items: { label: string; example: string }[] }
  | { type: 'paths'; items: { state: string; label: string; href: string | null }[] };

export type StepArticle = { blocks: ArticleBlock[]; references: string[] };

const LINES: [ArticleBlock['type'] | 'ordered', RegExp][] = [
  ['heading', /^## (.+)$/],
  ['quote', /^> (.+)$/],
  ['list', /^- (.+)$/],
  ['ordered', /^\d+\. (.+)$/],
  ['blanks', /^\? (.+)$/],
  ['paths', /^-> (.+)$/],
  ['subheading', /^\*\*([^*]+)\*\*$/],
];

const SENTENCE_END = /[.?!]["')]*(?: \([^)]*\))?$/;

export function parseStepArticle(raw: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let open: ArticleBlock | null = null;

  for (const line of raw.split('\n')) {
    if (!line.trim()) {
      open = null;
      continue;
    }
    const [kind, pattern] = LINES.find(([, candidate]) => candidate.test(line)) ?? ['paragraph', /^(.+)$/];
    const text = pattern.exec(line)?.[1] ?? line;
    const cells = text.split(' | ');

    if (kind === 'list' || kind === 'ordered') {
      const labeled = /^\*\*([^*]+)\*\*: (.+)$/.exec(text);
      const item = labeled ? { label: labeled[1], text: labeled[2] } : { label: null, text };
      if (open?.type === 'list') open.items.push(item);
      else blocks.push((open = { type: 'list', ordered: kind === 'ordered', items: [item] }));
    } else if (kind === 'blanks') {
      const item = { label: cells[0], example: cells[1] };
      if (open?.type === 'blanks') open.items.push(item);
      else blocks.push((open = { type: 'blanks', items: [item] }));
    } else if (kind === 'paths') {
      const item = { state: cells[0], label: cells[1], href: cells[2] ?? null };
      if (open?.type === 'paths') open.items.push(item);
      else blocks.push((open = { type: 'paths', items: [item] }));
    } else if (kind === 'paragraph' && open?.type === 'paragraph') {
      // 문장이 끝난 줄만 줄을 바꾼다. 문장 중간의 줄바꿈은 좁은 화면에서 어색하게 끊겨 이어 붙인다.
      open.text += `${SENTENCE_END.test(open.text) ? '\n' : ' '}${text}`;
    } else {
      blocks.push((open = { type: kind, text }));
    }
  }
  return blocks;
}

const SOURCES: [body: string, references: string[]][] = [
  [STEP_1_BODY, STEP_1_REFERENCES],
  [STEP_2_BODY, STEP_2_REFERENCES],
  [STEP_3_BODY, STEP_3_REFERENCES],
  [STEP_4_BODY, STEP_4_REFERENCES],
  [STEP_5_BODY, []],
  [STEP_6_BODY, STEP_6_REFERENCES],
  [STEP_7_BODY, STEP_7_REFERENCES],
];

/** JOURNEY_STEPS와 같은 순서(0 = STEP 1). */
export const STEP_ARTICLES: StepArticle[] = SOURCES.map(([body, references]) => ({ blocks: parseStepArticle(body), references }));
