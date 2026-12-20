'use client';

import { useCallback, useState } from 'react';
import type { JournalRecord, JournalRecordInput } from '@/domain/journal/types';
import { todayJournalDate } from '@/domain/journal/calendar';
import {
  daysBetween,
  HOME_SUMMARY_DAYS,
  summarizeHabits,
  summarizeRelapses,
  type JournalHomeSummary,
} from '@/domain/journal/homeSummary';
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

/** 재발 날짜 전체. 너무 많아 다 읽지 못하면 일부만으로 계산하지 않도록 null을 준다. */
async function fetchAllSymptomDates(): Promise<string[] | null> {
  const first = await journalApi.fetchJournalRecords(0, SUMMARY_PAGE_SIZE, true);
  if (first.totalPages > RELAPSE_MAX_PAGES) return null;
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, index) =>
      journalApi.fetchJournalRecords(index + 1, SUMMARY_PAGE_SIZE, true),
    ),
  );
  return [first, ...rest].flatMap((page) => page.content.map((record) => record.recordDate));
}

/** 홈 일지 카드의 숫자. 건강정보 이용에 동의한 회원만 조회한다. */
export function useJournalHomeSummary(enabled = true) {
  return useApiQuery<JournalHomeSummary>(
    async () => {
      const today = todayJournalDate();
      const [records, symptomDates] = await Promise.all([fetchSummaryRecords(today), fetchAllSymptomDates()]);
      return {
        habit: summarizeHabits(records, today),
        relapse: symptomDates ? summarizeRelapses(symptomDates, today) : null,
      };
    },
    [],
    { enabled },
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

  const update = async (agreed: boolean) => {
    setIsUpdating(true);
    setUpdateError(null);
    try {
      const result = await usersApi.updateHealthDataConsent(agreed);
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

  return { ...query, update, isUpdating, updateError };
}

/** data가 null이면 아직 확인 전이고, `{ record: null }`이면 그 날짜에 기록이 없다고 확인된 것이다. */
export function useJournalRecordByDate(date: string, enabled = true) {
  return useApiQuery(
    async () => ({ record: (await journalApi.fetchJournalRecordByDate(date)) ?? null }),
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
