/**
 * 로그인 전 홈 체험 양식에서 고른 값.
 * 고르지 않은 항목은 비워 두고, 실제 기록 양식에는 고른 것만 옮긴다.
 */
import type { JournalRecordInput, StressLevel } from '@/domain/journal/types';

export type JournalTryDraft = {
  recordDate: string;
  sleepHours: number | null;
  supplementTaken: boolean | null;
  stressLevel: StressLevel | null;
  prodromalSymptoms: string[];
  /** '증상이 있었어요'를 켰는지. 자세한 내용을 고르지 않아도 기록 화면으로 이어진다. */
  hadSymptoms?: boolean;
  severity: number | null;
  triggers: string[];
  memo: string;
};

export function createEmptyTryDraft(recordDate: string): JournalTryDraft {
  return {
    recordDate,
    sleepHours: null,
    supplementTaken: null,
    stressLevel: null,
    prodromalSymptoms: [],
    severity: null,
    triggers: [],
    memo: '',
  };
}

export function hasTryDraftInput(draft: JournalTryDraft): boolean {
  return (
    draft.sleepHours != null ||
    draft.supplementTaken != null ||
    draft.stressLevel != null ||
    draft.prodromalSymptoms.length > 0 ||
    draft.hadSymptoms === true ||
    draft.severity != null ||
    draft.triggers.length > 0 ||
    draft.memo.trim() !== ''
  );
}

export function applyTryDraft(form: JournalRecordInput, draft: JournalTryDraft): JournalRecordInput {
  const hadSymptoms = draft.hadSymptoms === true || draft.severity != null || draft.triggers.length > 0;
  return {
    ...form,
    sleepHours: draft.sleepHours ?? form.sleepHours,
    // 고르지 않은 답은 기본값으로 채우지 않는다. 기록 화면에서 다시 고르게 한다.
    supplementTaken: draft.supplementTaken ?? undefined,
    stressLevel: draft.stressLevel,
    prodromalSymptoms: draft.prodromalSymptoms,
    hadSymptoms,
    severity: hadSymptoms ? draft.severity : null,
    triggers: draft.triggers,
    memo: draft.memo.trim() || null,
  };
}
