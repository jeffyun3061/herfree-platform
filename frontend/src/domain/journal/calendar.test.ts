import { describe, expect, it } from 'vitest';
import {
  addJournalMonths,
  buildJournalMonthCalendar,
  buildJournalMonthDays,
  buildJournalWeekDays,
  formatJournalDateTitle,
  formatJournalWeekday,
} from '@/domain/journal/calendar';

describe('journal calendar', () => {
  it('builds leap-year February without parsing a date-only value as UTC', () => {
    const days = buildJournalMonthDays('2024-02-01');

    expect(days).toHaveLength(29);
    expect(days[0]).toBe('2024-02-01');
    expect(days.at(-1)).toBe('2024-02-29');
  });

  it('pads a calendar to complete weeks and advances months safely', () => {
    const calendar = buildJournalMonthCalendar('2026-08-01');

    expect(calendar).toHaveLength(42);
    expect(calendar.filter((cell) => cell.date !== null)).toHaveLength(31);
    expect(addJournalMonths('2026-01-01', -1)).toBe('2025-12-01');
  });

  it('builds a Monday-to-Sunday week across month and year ends', () => {
    expect(buildJournalWeekDays('2026-12-31')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
    expect(buildJournalWeekDays('2026-12-27')[0]).toBe('2026-12-21');
    expect(buildJournalWeekDays('2026-12-28')[0]).toBe('2026-12-28');
  });

  it('formats an ISO date by calendar parts', () => {
    expect(formatJournalDateTitle('2026-07-28')).toBe('2026년 7월 28일');
    expect(formatJournalWeekday('2026-07-28')).toBe('화');
  });
});
