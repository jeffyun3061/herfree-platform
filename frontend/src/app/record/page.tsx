'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { JournalRecordSheet } from '@/components/journal/JournalRecordSheet';
import { HealthDataConsentGate, HealthStatisticsSaveNotice } from '@/components/journal/HealthDataConsentGate';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { todayJournalDate } from '@/domain/journal/calendar';
import type { JournalRecordInput } from '@/domain/journal/types';
import { clearJournalTryDraft, peekJournalTryDraft } from '@/lib/journalTryDraft';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useHealthDataConsent, useJournalMutation, useJournalRecordByDate } from '@/hooks/useJournal';

function normalizeDateParam(value: string | null): string {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return todayJournalDate();
}

function RecordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoggedIn, isReady } = useAuth();
  const targetDate = useMemo(() => normalizeDateParam(searchParams.get('date')), [searchParams]);
  const entryMode = searchParams.get('type') === 'relapse' ? 'relapse' : 'daily';
  const {
    data: healthDataConsent,
    isLoading: healthDataConsentLoading,
    error: healthDataConsentError,
    update: updateHealthDataConsent,
    isUpdating: isHealthDataConsentUpdating,
    updateError: healthDataConsentUpdateError,
    statisticsError: healthStatisticsError,
    clearStatisticsError: clearHealthStatisticsError,
  } = useHealthDataConsent(isReady && isLoggedIn);
  const {
    data: recordLookup,
    isLoading: recordLoading,
    error: loadError,
    refetch: refetchRecord,
  } = useJournalRecordByDate(targetDate, isReady && isLoggedIn && healthDataConsent?.agreed === true);
  const { save, isSubmitting, error: saveError } = useJournalMutation();

  useEffect(() => {
    if (!isReady || isLoggedIn) return;
    const type = entryMode === 'relapse' ? '&type=relapse' : '';
    router.replace(`/login?from=${encodeURIComponent(`/record?date=${targetDate}${type}`)}`);
  }, [isReady, isLoggedIn, router, targetDate, entryMode]);

  // 홈에서 로그인 전에 고른 값. 기록 양식을 실제로 연 뒤에는 바로 지운다.
  const [tryDraft] = useState(() => peekJournalTryDraft(targetDate));
  const formReady = isLoggedIn && healthDataConsent?.agreed === true && recordLookup !== null && !recordLoading;
  useEffect(() => {
    if (formReady) clearJournalTryDraft();
  }, [formReady]);

  const handleSave = async (input: JournalRecordInput) => {
    await save({
      ...input,
      recordDate: input.recordDate || targetDate,
      hadSymptoms: input.hadSymptoms ?? false,
      supplementTaken: input.supplementTaken ?? false,
      exerciseDone: input.exerciseDone ?? false,
    });
    router.push('/journal?tab=records');
  };

  // 통계 동의 저장만 실패한 경우 — 동의 재조회 실패·로딩·오류·기록 시트 어느 화면에서도 보이도록 화면 위에 띄운다.
  const statisticsNotice = healthStatisticsError ? (
    <div className="fixed left-1/2 top-4 z-[80] w-[calc(100%-2rem)] max-w-app -translate-x-1/2">
      <HealthStatisticsSaveNotice message={healthStatisticsError} onClose={clearHealthStatisticsError} />
    </div>
  ) : null;

  if (!isReady || (!isLoggedIn && isReady)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-hf-page">
        <LoadingSpinner label="불러오는 중..." />
      </div>
    );
  }

  if (healthDataConsentLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-hf-page">
        {statisticsNotice}
        <LoadingSpinner label="개인일지 권한을 확인하는 중..." />
      </div>
    );
  }

  if (!healthDataConsent?.agreed) {
    return (
      <div className="min-h-[50vh] bg-hf-page px-[var(--hf-page-px)] py-10">
        {statisticsNotice}
        <HealthDataConsentGate
          isUpdating={isHealthDataConsentUpdating}
          error={healthDataConsentUpdateError ?? healthDataConsentError}
          onAgree={(statistics) => updateHealthDataConsent(true, { statistics }).then(() => undefined)}
        />
      </div>
    );
  }

  if (!loadError && (recordLoading || !recordLookup)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-hf-page">
        {statisticsNotice}
        <LoadingSpinner label="기록을 확인하는 중..." />
      </div>
    );
  }

  // 조회에 실패한 날짜에 빈 양식을 열면 기존 기록을 덮어쓸 수 있다.
  if (loadError || !recordLookup) {
    return (
      <div className="min-h-[50vh] bg-hf-page px-[var(--hf-page-px)] py-10">
        {statisticsNotice}
        <div className="mx-auto max-w-app space-y-3">
          <ErrorMessage message={loadError ?? '기록을 불러오지 못했어요.'} className="!rounded-hf-m" />
          <Button type="button" fullWidth className="min-h-12 !rounded-hf-m !shadow-none" onClick={() => void refetchRecord()}>
            다시 불러오기
          </Button>
        </div>
      </div>
    );
  }

  const initialRecord = recordLookup.record;

  return (
    <>
      {statisticsNotice}
      {saveError && (
        <div className="fixed left-1/2 top-4 z-[70] w-[calc(100%-2rem)] max-w-app -translate-x-1/2">
          <ErrorMessage message={saveError} className="!rounded-hf-m" />
        </div>
      )}
      <JournalRecordSheet
        open
        targetDate={targetDate}
        initialRecord={initialRecord}
        entryMode={entryMode === 'relapse' ? 'relapse' : initialRecord ? 'edit' : 'daily'}
        tryDraft={tryDraft}
        isSubmitting={isSubmitting}
        closeOnSave={false}
        onDateChange={(date) => {
          const type = entryMode === 'relapse' ? '&type=relapse' : '';
          router.replace(`/record?date=${date}${type}`, { scroll: false });
        }}
        onClose={() => router.push('/journal')}
        onSave={handleSave}
      />
    </>
  );
}

export default function RecordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center bg-hf-page">
          <LoadingSpinner label="기록 화면을 준비하는 중..." />
        </div>
      }
    >
      <RecordPageContent />
    </Suspense>
  );
}
