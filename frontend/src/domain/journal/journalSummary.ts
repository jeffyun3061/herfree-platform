/**
 * 개인일지 요약 탭 계산.
 *
 * - 재발은 이어진 증상일을 한 번으로 묶은 에피소드로 센다(홈 카드와 같은 셈법).
 * - 기록이 없는 값은 0이 아니라 null로 두고, 비율은 그 값을 적은 날만 분모로 쓴다.
 */
import { TRIGGER_OPTIONS, type JournalRecord } from '@/domain/journal/types';
import { avgSleepToHours } from '@/domain/journal/routine';
import { daysBetween, type RelapseEpisode } from '@/domain/journal/homeSummary';

export const SUMMARY_HABIT_DAYS = 90;
export const PRECURSOR_EPISODES = 5;
export const PRECURSOR_MIN_EPISODES = 3;
export const PRECURSOR_WINDOW_DAYS = 3;
const ENOUGH_SLEEP_HOURS = 7;

export const INTERVAL_PERIODS = [
  { id: '3m', label: '3개월', days: 90 },
  { id: '6m', label: '6개월', days: 180 },
  { id: '1y', label: '1년', days: 365 },
] as const;
export type IntervalPeriodId = (typeof INTERVAL_PERIODS)[number]['id'];

export function addDays(isoDate: string, amount: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return date.toISOString().slice(0, 10);
}

function recordSleepHours(record: JournalRecord): number | null {
  return record.sleepHours ?? avgSleepToHours(record.avgSleep);
}

export type RelapseIntervalBar = { date: string; days: number };
export type RelapseIntervals = {
  bars: RelapseIntervalBar[];
  averageDays: number | null;
  longestDays: number | null;
};

/** 기간 안에 시작한 재발과 그 바로 앞 재발 사이 일수(시작일 기준). */
export function buildRelapseIntervals(episodes: RelapseEpisode[], today: string, periodDays: number): RelapseIntervals {
  const sorted = [...episodes].sort((a, b) => a.start.localeCompare(b.start));
  const bars: RelapseIntervalBar[] = [];
  for (let index = 1; index < sorted.length; index += 1) {
    const age = daysBetween(sorted[index].start, today);
    if (age < 0 || age >= periodDays) continue;
    bars.push({ date: sorted[index].start, days: daysBetween(sorted[index - 1].start, sorted[index].start) });
  }
  if (bars.length === 0) return { bars, averageDays: null, longestDays: null };
  return {
    bars,
    averageDays: Math.round(bars.reduce((sum, bar) => sum + bar.days, 0) / bars.length),
    longestDays: Math.max(...bars.map((bar) => bar.days)),
  };
}

export type PrecursorItem = { code: string; label: string; count: number };
export type RelapsePrecursors = {
  /** 계기를 골랐거나 직전 3일 기록이 있는 재발 수 */
  analyzed: number;
  items: PrecursorItem[];
};

const TRIGGER_LABELS = new Map(TRIGGER_OPTIONS.map((option) => [option.value, option.label]));

/** 최근 재발들의 직전 3일 기록 날짜. 이 날짜가 든 달만 따로 불러온다. */
export function precursorWindowDates(episodes: RelapseEpisode[]): string[] {
  return recentEpisodes(episodes).flatMap((episode) =>
    Array.from({ length: PRECURSOR_WINDOW_DAYS }, (_, index) => addDays(episode.start, -(index + 1))),
  );
}

function recentEpisodes(episodes: RelapseEpisode[]): RelapseEpisode[] {
  return [...episodes].sort((a, b) => b.start.localeCompare(a.start)).slice(0, PRECURSOR_EPISODES);
}

/**
 * 재발 무렵의 공통점.
 * 수면부족·스트레스는 재발 첫날 고른 계기나 직전 3일 기록(수면 7시간 미만, 스트레스 높음)에서,
 * 나머지 계기는 재발 첫날 고른 것만 센다. 모르겠음은 세지 않는다.
 */
export function buildRelapsePrecursors(
  episodes: RelapseEpisode[],
  symptomRecords: JournalRecord[],
  windowRecords: JournalRecord[],
): RelapsePrecursors {
  const byDate = new Map<string, JournalRecord>();
  for (const record of [...windowRecords, ...symptomRecords]) byDate.set(record.recordDate, record);
  const counts = new Map<string, number>();
  let analyzed = 0;

  for (const episode of recentEpisodes(episodes)) {
    // 재발 첫날 고른 계기만 센다. 이어진 날의 계기까지 합치면 재발 무렵이 아니라 재발 중의 일이 섞인다.
    const triggers = new Set(byDate.get(episode.start)?.triggers ?? []);
    triggers.delete('UNKNOWN');
    const before = Array.from({ length: PRECURSOR_WINDOW_DAYS }, (_, index) => byDate.get(addDays(episode.start, -(index + 1))))
      .filter((record): record is JournalRecord => record != null);
    if (triggers.size === 0 && before.length === 0) continue;
    analyzed += 1;

    const factors = new Set(triggers);
    if (before.some((record) => {
      const hours = recordSleepHours(record);
      return hours != null && hours < ENOUGH_SLEEP_HOURS;
    })) factors.add('SLEEP_DEFICIT');
    if (before.some((record) => record.stressLevel === 'HIGH')) factors.add('STRESS');
    for (const factor of factors) counts.set(factor, (counts.get(factor) ?? 0) + 1);
  }

  const items = Array.from(counts, ([code, count]) => ({ code, label: TRIGGER_LABELS.get(code) ?? code, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko'))
    .slice(0, 4);
  return { analyzed, items };
}

export type LifestyleSummary = {
  supplementRate: number | null;
  enoughSleepRate: number | null;
  highStressRate: number | null;
  maxSeverity: number | null;
  symptomDays: number;
  recordedDays: number;
};

function rate(part: number, whole: number): number | null {
  return whole > 0 ? Math.round((part / whole) * 100) : null;
}

export function summarizeLifestyle(records: JournalRecord[], today: string, periodDays = SUMMARY_HABIT_DAYS): LifestyleSummary {
  const inPeriod = records.filter((record) => {
    const age = daysBetween(record.recordDate, today);
    return age >= 0 && age < periodDays;
  });
  const sleeps = inPeriod.map(recordSleepHours).filter((hours): hours is number => hours != null);
  const stresses = inPeriod.filter((record) => record.stressLevel != null);
  const severities = inPeriod
    .filter((record) => record.hadSymptoms && record.severity != null)
    .map((record) => record.severity as number);
  return {
    supplementRate: rate(inPeriod.filter((record) => record.supplementTaken).length, inPeriod.length),
    enoughSleepRate: rate(sleeps.filter((hours) => hours >= ENOUGH_SLEEP_HOURS).length, sleeps.length),
    highStressRate: rate(stresses.filter((record) => record.stressLevel === 'HIGH').length, stresses.length),
    maxSeverity: severities.length > 0 ? Math.max(...severities) : null,
    symptomDays: inPeriod.filter((record) => record.hadSymptoms).length,
    recordedDays: inPeriod.length,
  };
}

export function severityWord(severity: number | null): string {
  if (severity == null) return '없음';
  if (severity <= 2) return '경미';
  if (severity === 3) return '보통';
  return '심함';
}

/** 조회 창을 꽉 채운 연속 기록은 그 이상일 수 있으므로 하한으로 표시한다. */
export function formatRecordStreak(streak: number, windowDays = SUMMARY_HABIT_DAYS): string {
  return streak >= windowDays ? `${windowDays}일 이상` : `${streak}일`;
}

/** 낱말 뒤에 이/가를 붙인다. */
export function withSubjectParticle(word: string): string {
  const last = word.charCodeAt(word.length - 1);
  if (last < 0xac00 || last > 0xd7a3) return `${word}이(가)`;
  return (last - 0xac00) % 28 === 0 ? `${word}가` : `${word}이`;
}
