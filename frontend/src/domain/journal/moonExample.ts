/** 비회원 달력에 보이는 예시 기록. 달력 아래에 '예시'라고 적는다. */
import { addJournalMonths, buildJournalMonthDays } from '@/domain/journal/calendar';
import type { JournalRecord, StressLevel } from '@/domain/journal/types';

export type MoonDayRecord = Pick<
  JournalRecord,
  'recordDate' | 'sleepHours' | 'avgSleep' | 'supplementTaken' | 'stressLevel' | 'prodromalSymptoms' | 'hadSymptoms' | 'severity' | 'triggers' | 'memo'
>;

/** 비회원 첫 화면에 보이는 '증상 없이 N일째'. */
export const EXAMPLE_SYMPTOM_FREE_DAYS = 23;

const SKIPPED_DAYS = new Set([4, 9, 16, 26]);
const DAYS: Array<[number, boolean, StressLevel, string]> = [
  [6.5, true, 'MEDIUM', '오랜만에 적어 봤다.'],
  [7, true, 'LOW', '저녁에 한 바퀴 걸었다.'],
  [6, false, 'HIGH', '일이 늦게 끝났다.'],
  [8, true, 'LOW', '푹 쉬었다.'],
  [8.5, true, 'LOW', '집에서 밥을 해 먹었다.'],
  [7, true, 'MEDIUM', '평소 같은 하루.'],
  [7.5, true, 'LOW', '저녁에 산책을 했다.\n달이 밝았다.'],
];
/** 며칠 전에 증상이 있었는지와 그 세기. 마지막 날은 첫 화면의 '증상 없이 23일째'와 맞춘다. */
const SYMPTOM_DAYS = new Map<number, [severity: number, memo: string]>([
  [26, [2, '몸이 무거워서 일찍 누웠다.']],
  [25, [4, '하루 푹 쉬었다.']],
  [EXAMPLE_SYMPTOM_FREE_DAYS, [1, '많이 편해졌다.']],
]);
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
/** 달 초에는 이번 달이 거의 비어 있어 지난달을 보여준다. */
const FULL_ENOUGH_DAY = 8;

export function buildExampleMonth(today: string): { month: string; records: MoonDayRecord[] } {
  const month = Number(today.slice(8)) >= FULL_ENOUGH_DAY ? today : addJournalMonths(today, -1);
  const records = buildJournalMonthDays(month)
    .filter((date) => date < today && (SYMPTOM_DAYS.has(daysBetween(date, today)) || !SKIPPED_DAYS.has(Number(date.slice(8)))))
    .map((recordDate, index) => {
      const [sleepHours, supplementTaken, stressLevel, memo] = DAYS[index % DAYS.length];
      const symptom = SYMPTOM_DAYS.get(daysBetween(recordDate, today));
      return { recordDate, sleepHours, supplementTaken, stressLevel, memo: symptom?.[1] ?? memo, avgSleep: null, prodromalSymptoms: [], hadSymptoms: symptom !== undefined, severity: symptom?.[0] ?? null, triggers: [] };
    });
  return { month, records };
}
