'use client';

import { useState } from 'react';
import { MoonCalendar } from '@/components/home/moon/MoonCalendar';
import { MoonHome } from '@/components/home/moon/MoonHome';
import type { RecordCardMode } from '@/components/home/moon/MoonRecordCard';
import { todayJournalDate } from '@/domain/journal/calendar';
import type { JournalRecord } from '@/domain/journal/types';
import { useHealthDataConsent, useJournalDashboard, useJournalMonthlyRecords } from '@/hooks/useJournal';

const NO_RECORDS: JournalRecord[] = [];

export function MemberHomePage() {
  const [today] = useState(todayJournalDate);
  const [year, month] = today.split('-').map(Number);
  const consent = useHealthDataConsent();
  const agreed = consent.data?.agreed === true;
  const dashboard = useJournalDashboard(agreed);
  const monthly = useJournalMonthlyRecords(year, month, agreed);
  const [savedDate, setSavedDate] = useState<string | null>(null);

  const records = monthly.data ?? NO_RECORDS;
  const summary = dashboard.data;
  const error = consent.error ?? (agreed ? dashboard.error ?? monthly.error : null);
  const isWaiting = !error && (!consent.data || (agreed && (!summary || !monthly.data)));
  const isNew = agreed ? Boolean(summary && !summary.todayRecord && !summary.lastRelapseDate && summary.relapseFreeDays === 0 && records.length === 0) : Boolean(consent.data);

  const cardMode: RecordCardMode = !consent.data ? 'waiting' : agreed ? 'member' : 'consent';
  const refresh = () => {
    if (consent.error) void consent.refetch();
    if (dashboard.error) void dashboard.refetch();
    if (monthly.error) void monthly.refetch();
  };

  const title = (() => {
    if (summary?.todayRecord?.hadSymptoms) return <>오늘은<br />푹 쉬어 가요</>;
    if (isNew) return <>오늘 첫 달을<br />띄워 볼까요?</>;
    if (summary && summary.relapseFreeDays > 0) return <>증상 없이<br />{summary.relapseFreeDays.toLocaleString('ko-KR')}일째예요</>;
    if (summary?.todayRecord) return <>오늘 달이<br />떴어요</>;
    return <>오늘 하루를<br />적어 볼까요?</>;
  })();

  const stat = error ? (
    <>
      <span role="alert">기록을 불러오지 못했어요</span>
      <button type="button" onClick={refresh} className="min-h-11 font-bold text-white underline underline-offset-4">다시 불러오기</button>
    </>
  ) : isNew ? (
    <span>하루를 적으면 그날 밤의 달이 떠요</span>
  ) : monthly.data ? (
    <><span>{month}월에 뜬 달</span><strong>{records.length}개</strong></>
  ) : (
    <span>&nbsp;</span>
  );

  return (
    <MoonHome
      audience="member"
      today={today}
      title={<span style={{ opacity: isWaiting ? 0 : 1, transition: 'opacity .3s' }}>{title}</span>}
      stat={stat}
      cardMode={cardMode}
      onSaved={(record) => {
        setSavedDate(record.recordDate);
        void dashboard.refetch();
        void monthly.refetch();
      }}
      calendar={
        <MoonCalendar
          month={today}
          today={today}
          records={records}
          focusDate={savedDate}
          journalHref="/journal"
          hint={records.length > 0 ? '날을 누르면 그날 기록이 보여요.' : monthly.isLoading && agreed ? '기록을 불러오고 있어요.' : error ? '기록을 불러오면 여기에 보여요.' : '아직 비어 있어요. 오늘부터 채워 봐요.'}
        />
      }
    />
  );
}
