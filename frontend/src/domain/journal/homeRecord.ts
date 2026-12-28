/** 홈 기록 카드의 값과 저장 형식 사이의 변환. 사용자가 만지지 않은 칸은 원래 기록을 그대로 둔다. */
import { avgSleepToHours } from '@/domain/journal/routine';
import { hoursToSleepRange } from '@/domain/journal/recordForm';
import type { JournalTryDraft } from '@/domain/journal/tryDraft';
import type { JournalRecord, JournalRecordInput, StressLevel } from '@/domain/journal/types';

export const DEFAULT_SLEEP_HOURS = 7;

export type HomeRecordForm = {
  /** null이면 아직 막대를 만지지 않았다. */
  sleepHours: number | null;
  supplementTaken: boolean | null;
  stressLevel: StressLevel | null;
  hasProdromal: boolean;
  prodromalSymptoms: string[];
  hadSymptoms: boolean;
  severity: number | null;
  triggers: string[];
  memo: string;
};

export type HomeRecordProblem = 'supplement' | 'severity';

function realProdromal(record: JournalRecord | null): string[] {
  return (record?.prodromalSymptoms ?? []).filter((value) => value !== 'NONE');
}

export function homeFormFromRecord(record: JournalRecord | null): HomeRecordForm {
  const prodromalSymptoms = realProdromal(record);
  return {
    sleepHours: null,
    supplementTaken: record ? record.supplementTaken : null,
    stressLevel: record?.stressLevel ?? null,
    hasProdromal: prodromalSymptoms.length > 0,
    prodromalSymptoms,
    hadSymptoms: record?.hadSymptoms ?? false,
    severity: record?.severity ?? null,
    triggers: record?.triggers ?? [],
    memo: record?.memo ?? '',
  };
}

export function recordSleepHours(record: Pick<JournalRecord, 'sleepHours' | 'avgSleep'> | null): number | null {
  return record?.sleepHours ?? avgSleepToHours(record?.avgSleep ?? null);
}

/** 서버는 영양제를 비워 둘 수 없어 '안 먹음'으로 저장한다. 고르지 않은 채 저장하면 거짓 기록이 되므로 먼저 묻는다. */
export function findHomeRecordProblem(form: HomeRecordForm): HomeRecordProblem | null {
  if (form.supplementTaken == null) return 'supplement';
  if (form.hadSymptoms && form.severity == null) return 'severity';
  return null;
}

export function toHomeRecordInput(date: string, form: HomeRecordForm, original: JournalRecord | null): JournalRecordInput {
  const sleepHours = form.sleepHours ?? (original ? original.sleepHours : DEFAULT_SLEEP_HOURS);
  const keepsSleep = original != null && form.sleepHours == null;
  const memo = form.memo === (original?.memo ?? '') ? (original?.memo ?? null) : form.memo.trim() || null;
  const prodromal = form.hasProdromal ? form.prodromalSymptoms : [];
  const keepsNone = prodromal.length === 0 && realProdromal(original).length === 0;
  return {
    recordDate: date,
    medicationStatus: original ? original.medicationStatus : 'NORMAL',
    mood: original?.mood ?? null,
    exerciseDone: original?.exerciseDone ?? false,
    sleepHours,
    avgSleep: keepsSleep || sleepHours == null ? (original?.avgSleep ?? null) : hoursToSleepRange(sleepHours),
    supplementTaken: form.supplementTaken ?? false,
    stressLevel: form.stressLevel,
    prodromalSymptoms: keepsNone ? (original?.prodromalSymptoms ?? []) : prodromal,
    hadSymptoms: form.hadSymptoms,
    severity: form.hadSymptoms ? form.severity : null,
    triggers: form.hadSymptoms ? form.triggers : [],
    memo,
  };
}

export function toTryDraft(recordDate: string, form: HomeRecordForm): JournalTryDraft {
  return {
    recordDate,
    sleepHours: form.sleepHours,
    supplementTaken: form.supplementTaken,
    stressLevel: form.stressLevel,
    prodromalSymptoms: form.hasProdromal ? form.prodromalSymptoms : [],
    hadSymptoms: form.hadSymptoms,
    severity: form.hadSymptoms ? form.severity : null,
    triggers: form.hadSymptoms ? form.triggers : [],
    memo: form.memo,
  };
}
