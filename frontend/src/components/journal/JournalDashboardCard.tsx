'use client';

import Link from 'next/link';
import { PencilIcon } from '@/components/home/HomeIcons';
import {
  JournalMetricRow,
  JournalPhotoCard,
  RelapseProgressBar,
  type JournalCardTone,
} from '@/components/journal/JournalPhotoCard';
import {
  formatJournalDateTitle,
  formatJournalWeekday,
  todayJournalDate,
} from '@/domain/journal/calendar';
import {
  buildRelapseProgress,
  HOME_SUMMARY_DAYS,
  type JournalHomeSummary,
} from '@/domain/journal/homeSummary';
import { PRODROMAL_OPTIONS, type JournalDashboard, type JournalRecord } from '@/domain/journal/types';
import { formatSleepLabel, formatStressLabel } from '@/domain/journal/routine';

type JournalDashboardCardProps = {
  dashboard: JournalDashboard;
  /** 아직 못 불러왔거나 실패하면 null. 이때 숫자는 0이 아니라 '-'로 보인다. */
  summary: JournalHomeSummary | null;
  onRecordDaily: () => void;
  onRecordRelapse: () => void;
};

type TodayStatus = { tone: JournalCardTone; title: string; detail: string };

function prodromalLabel(code: string): string {
  return PRODROMAL_OPTIONS.find((option) => option.value === code)?.label ?? code;
}

function describeRecord(record: JournalRecord): string {
  const sleep = record.sleepHours != null ? `${record.sleepHours}h` : formatSleepLabel(record);
  const parts = [
    sleep === '—' ? null : `수면 ${sleep}`,
    record.stressLevel ? `스트레스 ${formatStressLabel(record.stressLevel)}` : null,
  ];
  return parts.filter(Boolean).join(' · ') || '오늘 기록을 남겼어요';
}

function describeToday(record: JournalRecord | null): TodayStatus {
  if (!record) return { tone: 'calm', title: '아직 기록 전', detail: '오늘 컨디션을 1분만 남겨 보세요' };
  if (record.hadSymptoms) {
    const severity = record.severity != null ? `심각도 ${record.severity} · ` : '';
    return { tone: 'symptom', title: '증상 있음', detail: `${severity}${describeRecord(record)}` };
  }
  const prodromal = record.prodromalSymptoms.filter((code) => code !== 'NONE').map(prodromalLabel);
  if (prodromal.length > 0) {
    return {
      tone: 'prodrome',
      title: '전조증상',
      detail: `${prodromal.slice(0, 3).join('·')} · ${describeRecord(record)}`,
    };
  }
  return { tone: 'calm', title: '증상 없음', detail: describeRecord(record) };
}

function metricValue(value: number | null | undefined): string {
  return value == null ? '-' : String(value);
}

export function JournalTodayLabel() {
  const today = todayJournalDate();
  return (
    <p className="text-[13px] font-semibold" suppressHydrationWarning>
      {formatJournalDateTitle(today).replace(/^\d+년 /, '')} {formatJournalWeekday(today)}요일
    </p>
  );
}

export function JournalDashboardCard({
  dashboard,
  summary,
  onRecordDaily,
  onRecordRelapse,
}: JournalDashboardCardProps) {
  const { todayRecord } = dashboard;
  const status = describeToday(todayRecord);
  const progress = buildRelapseProgress({
    relapseFreeDays: dashboard.relapseFreeDays,
    lastRelapseDate: dashboard.lastRelapseDate,
    hasSymptomsToday: todayRecord?.hadSymptoms ?? false,
    relapse: summary?.relapse ?? null,
  });
  const habit = summary?.habit;
  const streak = habit?.recordStreak ?? 0;
  const metrics = [
    { label: '평균 재발 간격', value: metricValue(summary?.relapse?.averageGapDays), unit: '일' },
    { label: '영양제', value: metricValue(habit?.supplementRate), unit: '%' },
    { label: '평균 수면', value: metricValue(habit?.averageSleepHours), unit: 'h' },
    { label: '올해 재발', value: metricValue(summary?.relapse?.yearEpisodes), unit: '회' },
  ];

  return (
    <JournalPhotoCard
      tone={status.tone}
      top={<JournalTodayLabel />}
      statusTitle={status.title}
      statusTitleAs="h2"
      statusDetail={status.detail}
    >
      <RelapseProgressBar progress={progress} />

      <div className="mt-4 border-t border-white/[0.14] pt-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-[12px] text-white/75">개인일지 요약 · 습관은 최근 {HOME_SUMMARY_DAYS}일</p>
          <Link
            href="/journal?tab=insights"
            className="-my-3 -mr-2 flex min-h-11 items-center px-2 text-[12.5px] font-semibold text-[#F0C778]"
          >
            자세히 ›
          </Link>
        </div>
        <JournalMetricRow metrics={metrics} />
      </div>

      {streak > 0 ? (
        <p className="mt-4 text-center text-[13px] font-semibold text-[#F0C778]">
          🔥 {streak >= HOME_SUMMARY_DAYS ? `${HOME_SUMMARY_DAYS}일 넘게` : `${streak}일`} 연속 기록 중
        </p>
      ) : null}

      <RecordButtons
        className="mt-4"
        dailyLabel={todayRecord ? '오늘 기록 완료 · 수정' : '오늘 기록하기'}
        onRecordDaily={onRecordDaily}
        onRecordRelapse={onRecordRelapse}
      />
    </JournalPhotoCard>
  );
}

function RecordButtons({
  dailyLabel,
  onRecordDaily,
  onRecordRelapse,
  className = '',
}: {
  dailyLabel: string;
  onRecordDaily: () => void;
  onRecordRelapse: () => void;
  className?: string;
}) {
  return (
    <div className={`flex gap-2 ${className}`}>
      <button
        type="button"
        onClick={onRecordDaily}
        className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] bg-hf-page px-2 text-[15px] font-bold max-[359px]:text-[13.5px] text-primary transition-opacity hover:opacity-90"
      >
        <PencilIcon className="h-[17px] w-[17px] shrink-0 max-[359px]:hidden" />
        {dailyLabel}
      </button>
      <button
        type="button"
        onClick={onRecordRelapse}
        className="min-h-12 shrink-0 rounded-[14px] border border-white/30 px-4 text-[13.5px] max-[359px]:px-3 font-semibold text-white transition-colors hover:bg-white/10"
      >
        재발 기록
      </button>
    </div>
  );
}

/** 건강정보 동의 전이거나 첫 기록 전인 회원에게 보여주는 카드 */
export function JournalStartCard({ needsConsent, onStart }: { needsConsent: boolean; onStart: () => void }) {
  return (
    <JournalPhotoCard
      top={<JournalTodayLabel />}
      statusTitle={needsConsent ? '개인일지를 시작해 보세요' : '첫 기록을 남겨 보세요'}
      statusTitleAs="h2"
      statusDetail="기록이 쌓이면 무재발 일수와 재발 간격이 여기에 보여요"
    >
      <button
        type="button"
        onClick={onStart}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-[14px] bg-hf-page text-[15px] font-bold text-primary transition-opacity hover:opacity-90"
      >
        <PencilIcon className="h-[17px] w-[17px]" />
        {needsConsent ? '동의하고 시작하기' : '오늘 기록하기'}
      </button>
      <p className="mt-3 text-center text-[12px] text-white/75">{needsConsent ? '건강정보 이용 동의를 먼저 확인해요 · 나만 볼 수 있어요' : '개인일지는 본인 계정에서만 보여요'}
      </p>
    </JournalPhotoCard>
  );
}
