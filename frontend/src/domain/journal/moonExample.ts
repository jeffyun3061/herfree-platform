/** 비회원 달력에 보이는 예시 기록. 화면에는 늘 '예시'라고 적는다. */
import { addJournalMonths, buildJournalMonthDays } from '@/domain/journal/calendar';
import type { JournalRecord, StressLevel } from '@/domain/journal/types';

export type MoonDayRecord = Pick<
  JournalRecord,
  'recordDate' | 'sleepHours' | 'avgSleep' | 'supplementTaken' | 'stressLevel' | 'prodromalSymptoms' | 'hadSymptoms' | 'severity' | 'triggers' | 'memo'
>;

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
/** 달 초에는 이번 달이 거의 비어 있어 지난달을 보여준다. */
const FULL_ENOUGH_DAY = 8;

export function buildExampleMonth(today: string): { month: string; records: MoonDayRecord[] } {
  const month = Number(today.slice(8)) >= FULL_ENOUGH_DAY ? today : addJournalMonths(today, -1);
  const records = buildJournalMonthDays(month)
    .filter((date) => date < today && !SKIPPED_DAYS.has(Number(date.slice(8))))
    .map((recordDate, index) => {
      const [sleepHours, supplementTaken, stressLevel, memo] = DAYS[index % DAYS.length];
      return { recordDate, sleepHours, supplementTaken, stressLevel, memo, avgSleep: null, prodromalSymptoms: [], hadSymptoms: false, severity: null, triggers: [] };
    });
  return { month, records };
}
