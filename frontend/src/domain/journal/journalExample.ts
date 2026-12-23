/**
 * 비회원 개인일지에 보여줄 가상의 예시 요약. 실제 기록과 섞이지 않도록 따로 둔다.
 */
import { addDays, type LifestyleSummary, type RelapsePrecursors } from '@/domain/journal/journalSummary';
import type { RelapseEpisode, RelapseProgress } from '@/domain/journal/homeSummary';

const EXAMPLE_GAPS = [29, 41, 34, 31, 32];
const EXAMPLE_FREE_DAYS = 23;

export function buildJournalExample(today: string) {
  const lastStart = addDays(today, -EXAMPLE_FREE_DAYS);
  const starts = [lastStart];
  for (const gap of [...EXAMPLE_GAPS].reverse()) starts.unshift(addDays(starts[0], -gap));
  const episodes: RelapseEpisode[] = starts.map((start) => ({ start, end: start }));
  const [, month, day] = lastStart.split('-').map(Number);

  const progress: RelapseProgress = {
    title: `무재발 ${EXAMPLE_FREE_DAYS}일째`,
    note: '내 최장 기록 41일',
    percent: Math.round((EXAMPLE_FREE_DAYS / 41) * 100),
    startLabel: `지난 재발 ${month}월 ${day}일`,
    endLabel: `최장 기록까지 ${41 - EXAMPLE_FREE_DAYS}일`,
  };
  const precursors: RelapsePrecursors = {
    analyzed: 5,
    items: [
      { code: 'SLEEP_DEFICIT', label: '수면부족', count: 4 },
      { code: 'OVERWORK', label: '과로', count: 3 },
      { code: 'ALCOHOL', label: '음주', count: 2 },
      { code: 'STRESS', label: '스트레스', count: 1 },
    ],
  };
  const lifestyle: LifestyleSummary = {
    supplementRate: 82,
    enoughSleepRate: 70,
    highStressRate: 30,
    maxSeverity: 3,
    symptomDays: 9,
    recordedDays: 76,
  };
  return { episodes, progress, lastRelapseDate: lastStart, recordStreak: '12일', precursors, lifestyle };
}
