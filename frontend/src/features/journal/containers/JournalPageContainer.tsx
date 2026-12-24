'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { PencilIcon } from '@/components/home/HomeIcons';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { HealthDataConsentGate, HealthStatisticsSaveNotice } from '@/components/journal/HealthDataConsentGate';
import { JournalHistoryList } from '@/components/journal/JournalHistoryList';
import { JournalRecordForm } from '@/components/journal/JournalRecordForm';
import { JournalRecordFromQuery } from '@/components/journal/JournalRecordFromQuery';
import { JournalSummaryPanel, type PrecursorState } from '@/components/journal/JournalSummaryPanel';
import { JournalTabBar, type JournalTabId } from '@/components/journal/JournalTabBar';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatJournalWeekday, todayJournalDate } from '@/domain/journal/calendar';
import { buildJournalExample } from '@/domain/journal/journalExample';
import { buildRelapseProgress, formatMonthDayKo } from '@/domain/journal/homeSummary';
import { formatRecordStreak } from '@/domain/journal/journalSummary';
import type { JournalRecord, JournalRecordInput } from '@/domain/journal/types';
import { useAuth } from '@/hooks/useAuth';
import {
  useHealthDataConsent,
  useJournalDashboard,
  useJournalDelete,
  useJournalMonthlyRecords,
  useJournalMutation,
  useJournalRecordByDate,
  useJournalSummary,
  useRelapsePrecursors,
} from '@/hooks/useJournal';

function JournalTabFromQuery({ onChange }: { onChange: (tab: JournalTabId) => void }) {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');

  useEffect(() => {
    if (tab === 'today' || tab === 'records' || tab === 'insights') onChange(tab);
  }, [tab, onChange]);

  return null;
}

/** 비회원: 가상의 예시 요약과 시작 버튼 */
function GuestJournalExample() {
  const router = useRouter();
  const [example] = useState(() => {
    const today = todayJournalDate();
    return { today, ...buildJournalExample(today) };
  });
  const loginFor = (tab: JournalTabId) => `/login?from=${encodeURIComponent(`/journal?tab=${tab}`)}`;

  return (
    <div className="pb-[calc(var(--hf-scroll-pad-nav)+5.5rem)]">
      <ScreenHeader
        title="개인일지"
        subtitle={
          <span className="flex items-center justify-between gap-3">
            <span>로그인하면 내 기록으로 바뀌어요</span>
            <span className="shrink-0 rounded-full bg-[#F6E7C8] px-2.5 py-1 text-[11px] font-bold text-[#8A6420]">예시 화면</span>
          </span>
        }
      />
      <div className="hf-page-x space-y-3">
        <JournalTabBar active="insights" onChange={(tab) => tab !== 'insights' && router.push(loginFor(tab))} />
        <p className="px-1 text-[12px] text-[#8A8F86]">가상 기록으로 만든 예시예요. 실제 회원의 기록이 아니에요.</p>
        <JournalSummaryPanel
          example
          today={example.today}
          progress={example.progress}
          lastRelapseDate={example.lastRelapseDate}
          recordStreak={example.recordStreak}
          episodes={example.episodes}
          precursors={{ status: 'ready', data: example.precursors }}
          lifestyle={example.lifestyle}
        />
      </div>
      <div
        className="fixed inset-x-0 z-30 mx-auto w-[min(calc(100vw-2rem),398px)]"
        style={{ bottom: 'calc(var(--hf-bottom-nav-shell-pad) + 0.75rem)' }}
      >
        <div className="flex items-center gap-3 rounded-[18px] bg-[#0B3B36] py-3.5 pl-5 pr-3.5 text-white shadow-[0_18px_36px_-18px_rgba(7,37,31,.8)]">
          <p className="min-w-0 flex-1">
            <span className="block text-[14.5px] font-bold">내 일지 무료로 시작하기</span>
            <span className="mt-0.5 block text-[12px] text-white/75">익명 가입 · 나만 볼 수 있어요</span>
          </p>
          <AuthEntryLink
            href={`/signup?from=${encodeURIComponent('/journal')}`}
            className="shrink-0 rounded-[12px] bg-[#FFFDF8] px-4 py-2.5 text-[13.5px] font-bold text-[#0B3B36]"
          >
            시작하기
          </AuthEntryLink>
        </div>
      </div>
    </div>
  );
}

function TodayRecordTab({ onSaved }: { onSaved: () => Promise<void> }) {
  const today = todayJournalDate();
  const lookup = useJournalRecordByDate(today);
  const { save, isSubmitting, error } = useJournalMutation();

  if (lookup.error) {
    return (
      <div className="hf-card px-5 py-8 text-center">
        <ErrorMessage message={lookup.error} />
        <button type="button" onClick={() => void lookup.refetch()} className="mt-3 min-h-10 rounded-xl border border-[#E2DACB] px-4 text-[13px] font-semibold text-[#44534B]">
          다시 불러오기
        </button>
      </div>
    );
  }
  if (lookup.isLoading || !lookup.data) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <LoadingSpinner label="오늘 기록을 확인하는 중…" />
      </div>
    );
  }

  const handleSave = async (input: JournalRecordInput) => {
    await save({
      ...input,
      recordDate: today,
      hadSymptoms: input.hadSymptoms ?? false,
      supplementTaken: input.supplementTaken ?? false,
      exerciseDone: input.exerciseDone ?? false,
    });
    await onSaved();
  };

  return (
    <div className="pt-2">
      {error ? <ErrorMessage message={error} /> : null}
      <JournalRecordForm
        targetDate={today}
        initialRecord={lookup.data.record}
        entryMode={lookup.data.record ? 'edit' : 'daily'}
        isSubmitting={isSubmitting}
        onSave={handleSave}
        renderHeader={({ isEditMode }) => (
          <p className="flex items-baseline justify-between gap-3 border-b border-[#CCC3B2] pb-3">
            <span className="text-[18px] font-bold text-[#1E2621]" suppressHydrationWarning>
              {formatMonthDayKo(today)} {formatJournalWeekday(today)}요일
            </span>
            <span className="text-[12px] text-[#666D64]">{isEditMode ? '오늘 기록 수정' : '하루 1분이면 충분해요'}</span>
          </p>
        )}
      />
    </div>
  );
}

function SummaryTab({ enabled }: { enabled: boolean }) {
  const dashboard = useJournalDashboard(enabled);
  const summary = useJournalSummary(enabled);
  const precursorQuery = useRelapsePrecursors(enabled ? summary.data : null);

  if (dashboard.error || summary.error) {
    return (
      <div className="hf-card px-5 py-8 text-center">
        <ErrorMessage message={dashboard.error ?? summary.error ?? ''} />
        <button
          type="button"
          onClick={() => void Promise.all([dashboard.refetch(), summary.refetch()])}
          className="mt-3 min-h-10 rounded-xl border border-[#E2DACB] px-4 text-[13px] font-semibold text-[#44534B]"
        >
          다시 불러오기
        </button>
      </div>
    );
  }
  if (!dashboard.data || !summary.data) {
    return (
      <div className="space-y-3" role="status" aria-label="요약 불러오는 중">
        <div className="h-[200px] animate-pulse rounded-[22px] bg-[#E8DFD2]" />
        <div className="hf-card h-[240px] animate-pulse" />
      </div>
    );
  }

  const data = summary.data;
  const episodes = data.episodes;
  const precursors: PrecursorState =
    episodes == null
      ? { status: 'unavailable' }
      : episodes.length < 3
        ? { status: 'ready', data: { analyzed: 0, items: [] } }
        : precursorQuery.error
          ? { status: 'error' }
          : precursorQuery.data
            ? { status: 'ready', data: precursorQuery.data }
            : { status: 'loading' };

  return (
    <JournalSummaryPanel
      today={data.today}
      progress={buildRelapseProgress({
        relapseFreeDays: dashboard.data.relapseFreeDays ?? 0,
        lastRelapseDate: dashboard.data.lastRelapseDate,
        hasSymptomsToday: dashboard.data.todayRecord?.hadSymptoms === true,
        relapse: data.relapse,
      })}
      lastRelapseDate={dashboard.data.lastRelapseDate}
      recordStreak={data.habit.recordStreak > 0 ? formatRecordStreak(data.habit.recordStreak) : null}
      episodes={episodes}
      precursors={precursors}
      lifestyle={data.lifestyle}
    />
  );
}

function MemberJournal() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<JournalTabId>('today');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'relapse' | 'all'>('all');
  const [calendarMonth, setCalendarMonth] = useState(() => `${todayJournalDate().slice(0, 7)}-01`);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [summaryKey, setSummaryKey] = useState(0);

  const consent = useHealthDataConsent(true);
  const journalEnabled = consent.data?.agreed === true;
  const recordsEnabled = journalEnabled && activeTab === 'records';

  const calendarYear = Number(calendarMonth.slice(0, 4));
  const calendarMonthNumber = Number(calendarMonth.slice(5, 7));
  const monthly = useJournalMonthlyRecords(calendarYear, calendarMonthNumber, recordsEnabled);
  const dashboard = useJournalDashboard(recordsEnabled);
  const hasTodayRecord = dashboard.data?.todayRecord != null;
  const { remove, isDeleting, error: deleteError } = useJournalDelete();

  const showSaved = (message: string) => {
    setSaveMessage(message);
    setTimeout(() => setSaveMessage(null), 3000);
  };

  const handleSaved = async () => {
    setSummaryKey((key) => key + 1);
    setActiveTab('records');
    await Promise.all([monthly.refetch(), dashboard.refetch()]);
    showSaved('기록이 저장됐어요.');
  };

  const handleDelete = async () => {
    if (deleteTargetId == null) return;
    await remove(deleteTargetId);
    setDeleteTargetId(null);
    setSummaryKey((key) => key + 1);
    await Promise.all([monthly.refetch(), dashboard.refetch()]);
    showSaved('기록을 삭제했어요.');
  };

  const handleEdit = (record: JournalRecord) => router.push(`/record?date=${record.recordDate}`);

  return (
    <>
      <ScreenHeader title="개인일지" subtitle="나만 볼 수 있는 기록이에요" />
      <div className={activeTab === 'records' ? 'hf-page-x space-y-3 pb-[4.5rem] pt-3' : 'hf-page-x space-y-3 pt-3'}>
        {consent.statisticsError ? (
          <HealthStatisticsSaveNotice message={consent.statisticsError} onClose={consent.clearStatisticsError} />
        ) : null}
        {consent.isLoading ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <LoadingSpinner label="개인일지 권한을 확인하는 중…" />
          </div>
        ) : !journalEnabled ? (
          <HealthDataConsentGate
            isUpdating={consent.isUpdating}
            error={consent.updateError ?? consent.error}
            onAgree={(statistics) => consent.update(true, { statistics }).then(() => undefined)}
          />
        ) : (
          <>
            <Suspense fallback={null}>
              <JournalTabFromQuery onChange={setActiveTab} />
              <JournalRecordFromQuery
                isReady
                isLoggedIn
                dashboardLoading={false}
                onOpenDaily={() => router.push('/record')}
                onOpenRelapse={() => router.push('/record?type=relapse')}
              />
            </Suspense>

            <JournalTabBar active={activeTab} onChange={setActiveTab} />

            {saveMessage ? (
              <p role="status" className="rounded-xl bg-journal-success/15 px-4 py-2.5 text-[12px] font-medium text-journal-success">
                {saveMessage}
              </p>
            ) : null}
            {deleteError ? <ErrorMessage message={deleteError} /> : null}

            {activeTab === 'today' && <TodayRecordTab onSaved={handleSaved} />}

            {activeTab === 'records' && (
              <JournalHistoryList
                monthRecords={monthly.data ?? []}
                calendarMonth={calendarMonth}
                isLoading={monthly.isLoading}
                hasError={Boolean(monthly.error)}
                filter={historyFilter}
                onFilterChange={setHistoryFilter}
                onCalendarMonthChange={setCalendarMonth}
                onRetry={() => void monthly.refetch()}
                onCreateForDate={(date) => router.push(`/record?date=${date}`)}
                onEdit={handleEdit}
                onDelete={setDeleteTargetId}
              />
            )}

            {activeTab === 'insights' && <SummaryTab key={summaryKey} enabled={journalEnabled} />}
          </>
        )}
      </div>

      {journalEnabled && activeTab === 'records' ? (
        <button
          type="button"
          onClick={() => router.push('/record')}
          className="fixed z-30 flex h-[50px] items-center gap-1.5 rounded-full bg-[#0B3B36] px-5 text-[14.5px] font-bold text-white shadow-[0_12px_26px_-10px_rgba(11,59,54,.65)] transition-transform hover:scale-[1.03] active:scale-95"
          style={{
            bottom: 'calc(var(--hf-bottom-nav-shell-pad) + 0.75rem)',
            right: 'max(1.25rem, calc((100vw - 430px) / 2 + 1.25rem))',
          }}
        >
          <PencilIcon className="h-4 w-4 text-[#F0C778]" />
          {hasTodayRecord ? '오늘 기록 수정' : '오늘 기록하기'}
        </button>
      ) : null}

      <ConfirmModal
        open={deleteTargetId !== null}
        title="기록 영구 삭제"
        message="이 날짜의 건강 기록을 서버에서 완전히 삭제할까요? 메모·증상 내용은 복구할 수 없으며, 본인 계정에서만 삭제됩니다."
        confirmLabel="삭제"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteTargetId(null)}
      />
    </>
  );
}

function JournalPageContent() {
  const { isLoggedIn, isReady } = useAuth();

  return (
    <div className="bg-hf-page pb-6 lg:pb-10">
      <div className="mx-auto max-w-app">
        {!isReady ? (
          <div className="flex min-h-[40vh] items-center justify-center">
            <LoadingSpinner label="불러오는 중…" />
          </div>
        ) : isLoggedIn ? (
          <MemberJournal />
        ) : (
          <GuestJournalExample />
        )}
      </div>
    </div>
  );
}

export function JournalPageContainer() {
  return <JournalPageContent />;
}
