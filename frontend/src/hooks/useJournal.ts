'use client';

import { useCallback, useState } from 'react';
import type { JournalRecord, JournalRecordInput } from '@/domain/journal/types';
import { todayJournalDate } from '@/domain/journal/calendar';
import {
  daysBetween,
  groupRelapseEpisodes,
  HOME_SUMMARY_DAYS,
  summarizeHabits,
  summarizeRelapses,
  type HabitSummary,
  type JournalHomeSummary,
  type RelapseEpisode,
  type RelapseSummary,
} from '@/domain/journal/homeSummary';
import {
  buildRelapsePrecursors,
  precursorWindowDates,
  PRECURSOR_MIN_EPISODES,
  summarizeLifestyle,
  type LifestyleSummary,
  type RelapsePrecursors,
} from '@/domain/journal/journalSummary';
import { useApiQuery } from '@/hooks/useApiQuery';
import { getErrorMessage } from '@/lib/api/client';
import * as usersApi from '@/lib/api/users';
import * as journalApi from '@/features/journal/api';

export function useJournalDashboard(enabled = true) {
  return useApiQuery<import('@/domain/journal/types').JournalDashboard>(
    () => journalApi.fetchJournalDashboard(),
    [],
    { enabled },
  );
}

/** 서버가 한 번에 주는 기록은 최대 50개다 (application.yml max-page-size). */
const SUMMARY_PAGE_SIZE = 50;
const RELAPSE_MAX_PAGES = 6;

async function fetchSummaryRecords(today: string): Promise<JournalRecord[]> {
  const first = await journalApi.fetchJournalRecords(0, SUMMARY_PAGE_SIZE);
  const oldest = first.content[first.content.length - 1];
  const needsMore =
    first.totalPages > 1 && oldest != null && daysBetween(oldest.recordDate, today) < HOME_SUMMARY_DAYS - 1;
  if (!needsMore) return first.content;
  const second = await journalApi.fetchJournalRecords(1, SUMMARY_PAGE_SIZE);
  return [...first.content, ...second.content];
}

/** 증상 있던 기록 전체. 너무 많아 다 읽지 못하면 일부만으로 계산하지 않도록 null을 준다. */
async function fetchAllSymptomRecords(): Promise<JournalRecord[] | null> {
  const first = await journalApi.fetchJournalRecords(0, SUMMARY_PAGE_SIZE, true);
  if (first.totalPages > RELAPSE_MAX_PAGES) return null;
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
      journalApi.fetchJournalRecords(index + 1, SUMMARY_PAGE_SIZE, true),
    ),
  );
  return [first, ...rest].flatMap((page) => page.content);
}

/** 홈 일지 카드의 숫자. 건강정보 이용에 동의한 회원만 조회한다. */
export function useJournalHomeSummary(enabled = true) {
  return useApiQuery<JournalHomeSummary>(
    async () => {
      const today = todayJournalDate();
      const [records, symptomRecords] = await Promise.all([fetchSummaryRecords(today), fetchAllSymptomRecords()]);
      return {
        habit: summarizeHabits(records, today),
        relapse: symptomRecords ? summarizeRelapses(symptomRecords.map((record) => record.recordDate), today) : null,
      };
    },
    [],
    { enabled },
  );
}

export type JournalSummaryData = {
  today: string;
  /** 최근 90일을 덮는 기록 */
  records: JournalRecord[];
  /** 증상 기록 전체. 너무 많으면 null */
  symptomRecords: JournalRecord[] | null;
  episodes: RelapseEpisode[] | null;
  relapse: RelapseSummary | null;
  habit: HabitSummary;
  lifestyle: LifestyleSummary;
};

/** 개인일지 요약 탭: 무재발·재발 간격·생활 습관. */
export function useJournalSummary(enabled = true) {
  return useApiQuery<JournalSummaryData>(
    async () => {
      const today = todayJournalDate();
      const [records, symptomRecords] = await Promise.all([fetchSummaryRecords(today), fetchAllSymptomRecords()]);
      const symptomDates = symptomRecords?.map((record) => record.recordDate).filter((date) => date <= today) ?? null;
      return {
        today,
        records,
        symptomRecords,
        episodes: symptomDates ? groupRelapseEpisodes(symptomDates) : null,
        relapse: symptomDates ? summarizeRelapses(symptomDates, today) : null,
        habit: summarizeHabits(records, today),
        lifestyle: summarizeLifestyle(records, today),
      };
    },
    [],
    { enabled },
  );
}

/** 재발 무렵 공통점: 최근 재발 직전 3일이 든 달만 따로 읽는다(달 중복 제거). */
export function useRelapsePrecursors(summary: JournalSummaryData | null | undefined) {
  const episodes = summary?.episodes ?? null;
  const symptomRecords = summary?.symptomRecords ?? null;
  const months = episodes
    ? Array.from(new Set(precursorWindowDates(episodes).map((date) => date.slice(0, 7)))).sort()
    : [];
  return useApiQuery<RelapsePrecursors>(
    async () => {
      const pages = await Promise.all(
        months.map((month) => journalApi.fetchJournalRecordsByMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)))),
      );
      return buildRelapsePrecursors(episodes ?? [], symptomRecords ?? [], pages.flat());
    },
    [months.join(','), episodes?.length ?? -1, symptomRecords?.length ?? -1],
    { enabled: episodes != null && symptomRecords != null && episodes.length >= PRECURSOR_MIN_EPISODES },
  );
}

export function useJournalReviewSummary(enabled = true) {
  return useApiQuery<import('@/domain/journal/types').JournalReviewSummary>(
    () => journalApi.fetchJournalReviewSummary(),
    [],
    { enabled },
  );
}

export function useJournalInsights(enabled = true) {
  return useApiQuery(() => journalApi.fetchJournalInsights(), [], { enabled });
}

export function useJournalPublicHomeStats() {
  return useApiQuery(() => journalApi.fetchJournalPublicHomeStats(), []);
}

export function useHealthDataConsent(enabled = true) {
  const query = useApiQuery(() => usersApi.fetchHealthDataConsent(), [], { enabled });
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [statisticsError, setStatisticsError] = useState<string | null>(null);

  /**
   * 개인일지 이용 동의. options.statistics가 true면 동의 저장에 성공한 뒤 건강정보 통계 활용 동의도 저장한다.
   * 통계 저장이 실패해도 일지는 쓸 수 있게 두고 statisticsError로 따로 알린다(체크하지 않았으면 통계 API는 부르지 않는다).
   */
  const update = async (agreed: boolean, options: { statistics?: boolean } = {}) => {
    setIsUpdating(true);
    setUpdateError(null);
    setStatisticsError(null);
    try {
      const result = await usersApi.updateHealthDataConsent(agreed);
      if (agreed && options.statistics) {
        try {
          await usersApi.updateHealthStatisticsConsent(true);
        } catch {
          setStatisticsError('통계 활용 동의는 저장하지 못했어요. 마이페이지의 개인정보 · 동의 관리에서 다시 설정할 수 있어요.');
        }
      }
      await query.refetch();
      return result;
    } catch (error) {
      const message = getErrorMessage(error);
      setUpdateError(message);
      throw error;
    } finally {
      setIsUpdating(false);
    }
  };

  const clearStatisticsError = () => setStatisticsError(null);

  return { ...query, update, isUpdating, updateError, statisticsError, clearStatisticsError };
}

/** data가 null이면 아직 확인 전이고, `{ record: null }`이면 그 날짜에 기록이 없다고 확인된 것이다. */
export function useJournalRecordByDate(date: string, enabled = true) {
  return useApiQuery(
    async () => ({ record: (await journalApi.fetchJournalRecordByDate(date)) ?? null }),
    [date],
    { enabled },
  );
}

/** 홈 기록 카드용. 어느 날짜의 답인지 함께 담아, 날짜를 바꾼 직후 옛 기록 위에 저장하는 일을 막는다. */
export function useHomeJournalRecord(date: string, enabled = true) {
  return useApiQuery(
    async () => ({ date, record: (await journalApi.fetchJournalRecordByDate(date)) ?? null }),
    [date],
    { enabled },
  );
}

/**
 * Imperative date lookup for calendar/timeline actions.
 * `null` means no record exists; transport and authorization errors remain errors so a blank form is not opened.
 */
export function useJournalRecordLookup() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (date: string) => {
    setIsLoading(true);
    setError(null);
    try {
      return await journalApi.fetchJournalRecordByDate(date);
    } catch (cause) {
      setError(getErrorMessage(cause));
      throw cause;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { lookup, isLoading, error };
}

export function useJournalRecords(
  page: number,
  size = 20,
  enabled = true,
  hadSymptoms?: boolean,
) {
  return useApiQuery(
    () => journalApi.fetchJournalRecords(page, size, hadSymptoms),
    [page, size, hadSymptoms],
    { enabled },
  );
}

export function useJournalMonthlyRecords(
  year: number,
  month: number,
  enabled = true,
  hadSymptoms?: boolean,
) {
  return useApiQuery(
    () => journalApi.fetchJournalRecordsByMonth(year, month, hadSymptoms),
    [year, month, hadSymptoms],
    { enabled },
  );
}

export function useJournalMutation() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (input: JournalRecordInput) => {
    setIsSubmitting(true);
    setError(null);
    try {
      return await journalApi.upsertJournalRecord(input);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const quickToggle = async (
    current: JournalRecordInput,
    field: 'supplementTaken' | 'exerciseDone',
  ) => {
    return save({
      ...current,
      [field]: !current[field],
    });
  };

  return { save, quickToggle, isSubmitting, error };
}

export function useJournalDelete() {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async (recordId: number) => {
    setIsDeleting(true);
    setError(null);
    try {
      await journalApi.deleteJournalRecord(recordId);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      throw err;
    } finally {
      setIsDeleting(false);
    }
  };

  return { remove, isDeleting, error };
}
