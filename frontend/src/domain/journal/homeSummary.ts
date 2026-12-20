/**
 * 홈 일지 카드에 보여줄 숫자 계산.
 *
 * - 이어진 증상일은 재발 한 번으로 묶는다.
 * - 무재발 일수는 서버의 relapseFreeDays(마지막 증상일부터 지난 일수)와 같은 셈법을 쓴다.
 * - 확보하지 못한 값은 0이 아니라 null로 둔다.
 */
import type { JournalRecord } from '@/domain/journal/types';
import { avgSleepToHours } from '@/domain/journal/routine';

export const HOME_SUMMARY_DAYS = 90;

const DAY_MS = 86_400_000;

function toDayNumber(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / DAY_MS);
}

/** from에서 to까지 지난 일수. 같은 날이면 0. */
export function daysBetween(from: string, to: string): number {
  return toDayNumber(to) - toDayNumber(from);
}

export type RelapseEpisode = { start: string; end: string };

export function groupRelapseEpisodes(symptomDates: string[]): RelapseEpisode[] {
  const dates = Array.from(new Set(symptomDates)).sort();
  const episodes: RelapseEpisode[] = [];
  for (const date of dates) {
    const last = episodes[episodes.length - 1];
    if (last && daysBetween(last.end, date) === 1) last.end = date;
    else episodes.push({ start: date, end: date });
  }
  return episodes;
}

export type RelapseSummary = {
  /** 재발 시작일 사이 평균 일수. 재발이 2번 미만이면 null */
  averageGapDays: number | null;
  /** 지금 기간을 뺀, 이전에 가장 오래 무재발이었던 일수. 재발이 2번 미만이면 null */
  longestPastFreeDays: number | null;
  /** 올해 시작된 재발 횟수 */
  yearEpisodes: number;
  /** 오늘 증상이 있으면 이번 재발의 며칠째인지, 아니면 null */
  currentEpisodeDay: number | null;
  /** 가장 최근 재발이 시작된 날 */
  lastEpisodeStart: string | null;
};

export function summarizeRelapses(symptomDates: string[], today: string): RelapseSummary {
  const episodes = groupRelapseEpisodes(symptomDates.filter((date) => date <= today));
  const last = episodes[episodes.length - 1] ?? null;
  const startGaps: number[] = [];
  const freeDays: number[] = [];
  for (let index = 1; index < episodes.length; index += 1) {
    startGaps.push(daysBetween(episodes[index - 1].start, episodes[index].start));
    freeDays.push(daysBetween(episodes[index - 1].end, episodes[index].start) - 1);
  }

  return {
    averageGapDays:
      startGaps.length > 0
        ? Math.round(startGaps.reduce((sum, gap) => sum + gap, 0) / startGaps.length)
        : null,
    longestPastFreeDays: freeDays.length > 0 ? Math.max(...freeDays) : null,
    yearEpisodes: episodes.filter((episode) => episode.start.slice(0, 4) === today.slice(0, 4)).length,
    currentEpisodeDay: last?.end === today ? daysBetween(last.start, today) + 1 : null,
    lastEpisodeStart: last?.start ?? null,
  };
}

export type HabitSummary = {
  /** 기록한 날 중 영양제를 먹은 날의 비율(%) */
  supplementRate: number | null;
  averageSleepHours: number | null;
  /** 이어서 기록한 일수. 오늘 아직 안 썼으면 어제까지 센다. */
  recordStreak: number;
};

export function summarizeHabits(
  records: JournalRecord[],
  today: string,
  periodDays = HOME_SUMMARY_DAYS,
): HabitSummary {
  const inPeriod = records.filter((record) => {
    const age = daysBetween(record.recordDate, today);
    return age >= 0 && age < periodDays;
  });
  const sleeps = inPeriod
    .map((record) => record.sleepHours ?? avgSleepToHours(record.avgSleep))
    .filter((hours): hours is number => hours != null);

  const ages = new Set(inPeriod.map((record) => daysBetween(record.recordDate, today)));
  const firstAge = ages.has(0) ? 0 : 1;
  let recordStreak = 0;
  while (ages.has(firstAge + recordStreak)) recordStreak += 1;

  return {
    supplementRate:
      inPeriod.length > 0
        ? Math.round((inPeriod.filter((record) => record.supplementTaken).length / inPeriod.length) * 100)
        : null,
    averageSleepHours:
      sleeps.length > 0
        ? Math.round((sleeps.reduce((sum, hours) => sum + hours, 0) / sleeps.length) * 10) / 10
        : null,
    recordStreak,
  };
}

export type JournalHomeSummary = { relapse: RelapseSummary | null; habit: HabitSummary };

export type RelapseProgress = {
  title: string;
  /** 오른쪽 위 문구 */
  note: string | null;
  /** 진행바 채움(0~100). 비교할 기록이 없으면 null이고 막대를 그리지 않는다. */
  percent: number | null;
  startLabel: string | null;
  endLabel: string | null;
};

export function formatMonthDayKo(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number);
  return `${month}월 ${day}일`;
}

export function buildRelapseProgress(input: {
  relapseFreeDays: number;
  lastRelapseDate: string | null;
  hasSymptomsToday: boolean;
  relapse: RelapseSummary | null;
}): RelapseProgress {
  const { relapseFreeDays, lastRelapseDate, hasSymptomsToday, relapse } = input;
  const past = relapse?.longestPastFreeDays ?? null;

  if (hasSymptomsToday) {
    return {
      title: relapse?.currentEpisodeDay != null ? `재발 ${relapse.currentEpisodeDay}일째` : '오늘 재발 기록',
      note: past != null ? `내 최장 기록 ${past}일` : null,
      percent: past != null ? 0 : null,
      startLabel: '오늘은 몸을 아껴 주세요',
      endLabel: null,
    };
  }

  if (!lastRelapseDate) {
    return {
      title: `기록 시작 후 ${relapseFreeDays + 1}일째`,
      note: null,
      percent: null,
      startLabel: '아직 재발 기록이 없어요',
      endLabel: null,
    };
  }

  const base = {
    title: `무재발 ${relapseFreeDays}일째`,
    startLabel: `지난 재발 ${formatMonthDayKo(lastRelapseDate)}`,
  };
  if (past == null) return { ...base, note: null, percent: null, endLabel: null };
  if (relapseFreeDays >= past) {
    return { ...base, note: '지금이 내 최장 기록이에요', percent: 100, endLabel: null };
  }
  return {
    ...base,
    note: `내 최장 기록 ${past}일`,
    percent: Math.round((relapseFreeDays / past) * 100),
    endLabel: `최장 기록까지 ${past - relapseFreeDays}일`,
  };
}
