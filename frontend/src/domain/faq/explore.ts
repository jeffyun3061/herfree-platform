import { FAQ_GROUPS, type FaqItem } from '@/domain/faq/content';

/** `/qna?faq=1-0` 딥링크와 통합검색이 쓰는 원본 순번 키. 화면 순서가 바뀌어도 유지한다. */
export type FaqEntry = FaqItem & {
  key: string;
  category: string;
};

export type FaqShortcut = 'journal' | 'relationshipBoard' | 'askAnonymously';

export const FAQ_ENTRIES: FaqEntry[] = FAQ_GROUPS.flatMap((group, groupIndex) =>
  group.items.map((item, itemIndex) => ({
    ...item,
    key: `${groupIndex}-${itemIndex}`,
    category: group.category,
  })),
);

/** 확진 직후 들어온 사람이 먼저 볼 순서. 목록에 없는 새 분류는 뒤에 붙는다. */
const CATEGORY_ORDER = [
  '확진초기',
  '기초정보',
  '연애고지',
  '재발관리',
  '치료정보',
  '검사·진단',
  '마음건강',
  '서비스 이용',
];

export const FAQ_CATEGORIES: string[] = [
  ...CATEGORY_ORDER.filter((category) => FAQ_GROUPS.some((group) => group.category === category)),
  ...FAQ_GROUPS.map((group) => group.category).filter((category) => !CATEGORY_ORDER.includes(category)),
];

/** 가장 많이 찾는 질문 — 확진 직후 / 완치 / 무증상 전염 / 고지 / 항바이러스제 복용 */
const POPULAR_KEYS = ['1-0', '0-3', '0-2', '2-0', '4-1'];

export const POPULAR_FAQS: FaqEntry[] = POPULAR_KEYS.flatMap((key) =>
  FAQ_ENTRIES.filter((entry) => entry.key === key),
);

export function getFaqsByCategory(category: string): FaqEntry[] {
  return FAQ_ENTRIES.filter((entry) => entry.category === category);
}

export function isPopularFaq(entry: FaqEntry): boolean {
  return POPULAR_KEYS.includes(entry.key);
}

/** 띄어쓴 단어가 질문·답변에 모두 들어 있는 항목을 찾는다. */
export function searchFaqs(query: string): FaqEntry[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  return FAQ_ENTRIES.filter((entry) => {
    const text = `${entry.question} ${entry.answer}`.toLowerCase();
    const compact = text.replace(/\s+/g, '');
    return words.every((word) => text.includes(word) || compact.includes(word));
  });
}

const CATEGORY_SHORTCUT: Record<string, FaqShortcut> = {
  재발관리: 'journal',
  연애고지: 'relationshipBoard',
  마음건강: 'askAnonymously',
};

export function getFaqShortcut(entry: FaqEntry): FaqShortcut | null {
  return CATEGORY_SHORTCUT[entry.category] ?? null;
}
