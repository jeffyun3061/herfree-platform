import { hasTryDraftInput, type JournalTryDraft } from '@/domain/journal/tryDraft';

/**
 * 체험 양식 값은 건강정보라 브라우저 저장소에 남기지 않는다.
 * 같은 탭에서 화면을 옮기는 동안만 메모리에 두므로 새로고침이나 소셜 로그인(외부 이동) 뒤에는 사라진다.
 */
const MAX_AGE_MS = 30 * 60 * 1000;

let held: { draft: JournalTryDraft; savedAt: number } | null = null;

/** keepEmpty: 아무것도 고르지 않았어도 넘긴다. 기록 화면이 기본값을 대신 고르지 않고 직접 묻게 하려는 것이다. */
export function holdJournalTryDraft(draft: JournalTryDraft, { keepEmpty = false } = {}): void {
  held = keepEmpty || hasTryDraftInput(draft) ? { draft, savedAt: Date.now() } : null;
}

export function peekJournalTryDraft(recordDate: string): JournalTryDraft | null {
  if (!held || Date.now() - held.savedAt > MAX_AGE_MS) {
    held = null;
    return null;
  }
  return held.draft.recordDate === recordDate ? held.draft : null;
}

export function clearJournalTryDraft(): void {
  held = null;
}
