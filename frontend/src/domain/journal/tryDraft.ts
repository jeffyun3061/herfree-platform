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
    draft.severity != null ||
    draft.triggers.length > 0 ||
    draft.memo.trim() !== ''
  );
}

export function applyTryDraft(form: JournalRecordInput, draft: JournalTryDraft): JournalRecordInput {
  const hadSymptoms = draft.severity != null || draft.triggers.length > 0;
  return {
    ...form,
    sleepHours: draft.sleepHours ?? form.sleepHours,
    supplementTaken: draft.supplementTaken ?? form.supplementTaken,
    stressLevel: draft.stressLevel ?? form.stressLevel,
    prodromalSymptoms: draft.prodromalSymptoms,
    hadSymptoms,
    severity: hadSymptoms ? (draft.severity ?? 3) : null,
    triggers: draft.triggers,
    memo: draft.memo.trim() || null,
  };
}
