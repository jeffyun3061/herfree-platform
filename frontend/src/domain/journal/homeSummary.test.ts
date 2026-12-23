import { describe, expect, it } from 'vitest';
import {
  buildRelapseProgress,
  groupRelapseEpisodes,
  summarizeHabits,
  summarizeRelapses,
} from '@/domain/journal/homeSummary';
import type { JournalRecord } from '@/domain/journal/types';

function record(recordDate: string, patch: Partial<JournalRecord> = {}): JournalRecord {
  return {
    id: 1, recordDate, medicationStatus: 'NORMAL', avgSleep: null, stressLevel: null, hadSymptoms: false,
    prodromalSymptoms: [], severity: null, triggers: [], memo: null, mood: null, sleepHours: null,
    supplementTaken: false, exerciseDone: false, createdAt: '', updatedAt: '', ...patch,
  };
}

describe('재발 묶기', () => {
  it('이어진 증상일은 달이 바뀌어도 한 번으로 센다', () => {
    expect(groupRelapseEpisodes(['2026-11-01', '2026-10-31', '2026-10-30', '2026-11-20'])).toEqual([
      { start: '2026-10-30', end: '2026-11-01' },
      { start: '2026-11-20', end: '2026-11-20' },
    ]);
  });

  it('평균 간격은 시작일끼리, 최장 무재발은 증상이 없던 날만 센다', () => {
    const summary = summarizeRelapses(['2026-10-01', '2026-10-02', '2026-10-31', '2026-11-20'], '2026-12-09');
    expect(summary.averageGapDays).toBe(25);
    expect(summary.longestPastFreeDays).toBe(28);
    expect(summary.yearEpisodes).toBe(3);
    expect(summary.currentEpisodeDay).toBeNull();
  });

  it('해를 넘긴 재발은 시작한 해에 세고, 오늘 증상이 있으면 며칠째인지 알려준다', () => {
    const summary = summarizeRelapses(['2025-12-31', '2026-01-01'], '2026-01-01');
    expect(summary.yearEpisodes).toBe(0);
    expect(summary.currentEpisodeDay).toBe(2);
    expect(summary.averageGapDays).toBeNull();
    expect(summary.longestPastFreeDays).toBeNull();
  });
});

describe('생활 습관 요약', () => {
  it('기간 밖 기록과 비어 있는 수면값은 빼고 계산한다', () => {
    const summary = summarizeHabits(
      [
        record('2026-12-08', { supplementTaken: true, sleepHours: 7 }),
        record('2026-12-07', { avgSleep: 'H6_7' }),
        record('2026-12-06', { supplementTaken: true }),
        record('2026-12-01', { supplementTaken: true, sleepHours: 8 }),
        record('2026-01-01', { sleepHours: 1 }),
      ],
      '2026-12-09',
    );
    expect(summary).toEqual({ supplementRate: 75, averageSleepHours: 7.2, recordStreak: 3 });
  });

  it('기록이 없으면 0%가 아니라 빈 값이다', () => {
    expect(summarizeHabits([], '2026-12-09')).toEqual({
      supplementRate: null, averageSleepHours: null, recordStreak: 0,
    });
  });
});

describe('무재발 진행바', () => {
  const relapse = summarizeRelapses(['2026-10-05', '2026-11-16'], '2026-12-09');

  it('이전 최장 기록과 비교한다', () => {
    expect(
      buildRelapseProgress({ relapseFreeDays: 23, lastRelapseDate: '2026-11-16', hasSymptomsToday: false, relapse }),
    ).toEqual({
      title: '무재발 23일째', note: '내 최장 기록 41일', percent: 56,
      startLabel: '지난 재발 11월 16일', endLabel: '최장 기록까지 18일',
    });
  });

  it('최장 기록을 넘으면 막대를 가득 채운다', () => {
    const progress = buildRelapseProgress({
      relapseFreeDays: 41, lastRelapseDate: '2026-11-16', hasSymptomsToday: false, relapse,
    });
    expect(progress.percent).toBe(100);
    expect(progress.endLabel).toBeNull();
  });

  it('재발 기록이 없으면 무재발이라고 단정하지 않고 첫날을 1일째로 센다', () => {
    const progress = buildRelapseProgress({
      relapseFreeDays: 0, lastRelapseDate: null, hasSymptomsToday: false, relapse: summarizeRelapses([], '2026-12-09'),
    });
    expect(progress.title).toBe('기록 시작 후 1일째');
    expect(progress.percent).toBeNull();
  });

  it('재발한 날은 며칠째인지 보여주고, 확인하지 못하면 며칠째라고 단정하지 않는다', () => {
    expect(
      buildRelapseProgress({ relapseFreeDays: 0, lastRelapseDate: '2026-12-09', hasSymptomsToday: true, relapse: null }).title,
    ).toBe('오늘 재발 기록');
    expect(
      buildRelapseProgress({
        relapseFreeDays: 0, lastRelapseDate: '2026-12-09', hasSymptomsToday: true,
        relapse: summarizeRelapses(['2026-12-08', '2026-12-09'], '2026-12-09'),
      }).title,
    ).toBe('재발 2일째');
  });
});
