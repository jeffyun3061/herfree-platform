import { describe, expect, it } from 'vitest';
import type { JournalRecord } from '@/domain/journal/types';
import { groupRelapseEpisodes } from '@/domain/journal/homeSummary';
import {
  addDays,
  buildRelapseIntervals,
  buildRelapsePrecursors,
  formatRecordStreak,
  precursorWindowDates,
  summarizeLifestyle,
} from '@/domain/journal/journalSummary';

function record(recordDate: string, patch: Partial<JournalRecord> = {}): JournalRecord {
  return {
    id: Number(recordDate.replace(/-/g, '')), recordDate, medicationStatus: null, avgSleep: null, stressLevel: null,
    hadSymptoms: false, prodromalSymptoms: [], severity: null, triggers: [], memo: null, mood: null,
    sleepHours: null, supplementTaken: false, exerciseDone: false, createdAt: '', updatedAt: '', ...patch,
  };
}

describe('buildRelapseIntervals', () => {
  const episodes = groupRelapseEpisodes(['2026-01-01', '2026-01-02', '2026-03-01', '2026-10-01', '2026-11-05']);

  it('measures start-to-start gaps for relapses that began inside the period', () => {
    const sixMonths = buildRelapseIntervals(episodes, '2026-12-20', 180);
    expect(sixMonths.bars).toEqual([
      { date: '2026-10-01', days: 214 },
      { date: '2026-11-05', days: 35 },
    ]);
    expect(sixMonths.averageDays).toBe(125);
    expect(sixMonths.longestDays).toBe(214);
  });

  it('has nothing to show with fewer than two relapses in range', () => {
    expect(buildRelapseIntervals(episodes, '2026-12-20', 30)).toEqual({ bars: [], averageDays: null, longestDays: null });
  });
});

describe('buildRelapsePrecursors', () => {
  it('counts each factor once per relapse and only analyses relapses with data', () => {
    const symptoms = [
      record('2026-03-10', { hadSymptoms: true, triggers: ['ALCOHOL', 'UNKNOWN'] }),
      record('2026-03-11', { hadSymptoms: true, triggers: ['ALCOHOL', 'MENSTRUATION'] }),
      record('2026-06-10', { hadSymptoms: true }),
      record('2026-09-10', { hadSymptoms: true, triggers: ['OVERWORK'] }),
      record('2026-12-10', { hadSymptoms: true }),
    ];
    const windows = [
      record('2026-06-08', { sleepHours: 5, stressLevel: 'HIGH' }),
      record('2026-09-09', { avgSleep: 'UNDER_5' }),
      record('2026-03-01', { sleepHours: 4 }),
    ];
    const episodes = groupRelapseEpisodes(symptoms.map((item) => item.recordDate));
    const result = buildRelapsePrecursors(episodes, symptoms, windows);
    expect(result.analyzed).toBe(3);
    expect(result.items).toEqual([
      { code: 'SLEEP_DEFICIT', label: '수면부족', count: 2 },
      { code: 'OVERWORK', label: '과로', count: 1 },
      { code: 'STRESS', label: '스트레스', count: 1 },
      { code: 'ALCOHOL', label: '음주', count: 1 },
    ].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko')));
  });

  it('lists the three days before each of the latest five relapses', () => {
    const episodes = groupRelapseEpisodes(['2026-01-05', '2026-02-05', '2026-03-05', '2026-04-05', '2026-05-05', '2026-06-05']);
    const dates = precursorWindowDates(episodes);
    expect(dates).toHaveLength(15);
    expect(dates).toContain('2026-06-02');
    expect(dates).not.toContain('2026-01-04');
  });
});

describe('summarizeLifestyle', () => {
  it('uses only days that have the value as the denominator', () => {
    const today = '2026-12-20';
    const result = summarizeLifestyle([
      record(today, { supplementTaken: true, sleepHours: 8, stressLevel: 'HIGH' }),
      record(addDays(today, -1), { supplementTaken: false, sleepHours: 6 }),
      record(addDays(today, -2), { supplementTaken: true, hadSymptoms: true, severity: 4 }),
      record(addDays(today, -95), { supplementTaken: true, hadSymptoms: true, severity: 5 }),
    ], today);
    expect(result).toEqual({
      supplementRate: 67, enoughSleepRate: 50, highStressRate: 100, maxSeverity: 4, symptomDays: 1, recordedDays: 3,
    });
  });
});

describe('formatRecordStreak', () => {
  it('shows a lower bound only when the streak fills the whole window', () => {
    expect(formatRecordStreak(12)).toBe('12일');
    expect(formatRecordStreak(90)).toBe('90일 이상');
  });
});

describe('withSubjectParticle', () => {
  it('picks 이 or 가 from the final syllable', async () => {
    const { withSubjectParticle } = await import('@/domain/journal/journalSummary');
    expect(withSubjectParticle('수면부족')).toBe('수면부족이');
    expect(withSubjectParticle('과로')).toBe('과로가');
  });
});
