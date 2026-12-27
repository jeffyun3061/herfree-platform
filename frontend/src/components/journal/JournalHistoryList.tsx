'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { PRODROMAL_OPTIONS, formatTriggerLabels, type JournalRecord } from '@/domain/journal/types';
import {
  addJournalMonths,
  buildJournalMonthCalendar,
  buildJournalMonthDays,
  formatJournalDayNumber,
  formatJournalMonthTitle,
  formatJournalWeekday,
  todayJournalDate,
} from '@/domain/journal/calendar';
import {
  formatSleepLabel,
  formatStressLabel,
  countRoutineCompleted,
  ROUTINE_TASK_TOTAL,
} from '@/domain/journal/routine';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { JournalIcon } from '@/components/journal/JournalIcon';
import { RecordSection } from '@/components/journal/RecordFields';
import type { JournalIconName } from '@/domain/assets/static';
import { cn } from '@/lib/cn';
import { lockBodyScroll, unlockBodyScroll } from '@/lib/body-scroll-lock';

type JournalHistoryListProps = {
  /** 달력에 보이는 달의 기록 전체. 필터와 관계없이 달력 점에 쓴다. */
  monthRecords: JournalRecord[];
  calendarMonth: string;
  isLoading: boolean;
  hasError?: boolean;
  filter: 'relapse' | 'all';
  onFilterChange: (filter: 'relapse' | 'all') => void;
  onCalendarMonthChange: (month: string) => void;
  onRetry?: () => void;
  /** 달력 아래 오늘 기록 버튼 */
  todayAction?: React.ReactNode;
  onCreateForDate: (date: string) => void;
  onEdit: (record: JournalRecord) => void;
  onDelete: (recordId: number) => void;
};


/** 개선판 심각도 라벨: 안정 / 경미 / 보통 / 심함. */
function severityLabel(severity: number | null | undefined): string {
  if (!severity) return '안정';
  if (severity <= 2) return '경미';
  if (severity === 3) return '보통';
  return '심함';
}

/** 전조증상 코드(ITCHING 등) → 한글 라벨. 직접 입력 값은 그대로 표시. */
function prodromeLabel(value: string): string {
  return PRODROMAL_OPTIONS.find((option) => option.value === value)?.label ?? value;
}


/** 날짜 옆에 붙는 상태 글자. 색만으로 구분하지 않도록 글자를 함께 쓴다. */
function StatusText({ record }: { record: JournalRecord }) {
  if (record.hadSymptoms) return <span className="shrink-0 text-[12px] font-bold text-[#A23E22]">재발</span>;
  if (hasProdrome(record)) return <span className="shrink-0 text-[12px] font-bold text-[#8A5216]">전조증상</span>;
  return null;
}

function ConditionRow({ icon, label, value }: { icon: JournalIconName; label: string; value: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3 border-b border-[#EFE8DA] last:border-b-0">
      <dt className="flex items-center gap-2 text-[14px] text-[#5C645A]">
        <JournalIcon name={icon} size={20} />
        {label}
      </dt>
      <dd className="text-[14px] font-bold text-[#1E2621]">{value}</dd>
    </div>
  );
}

/** 기록 상세 전체 화면. 기록 작성 화면과 같은 머리와 구역 모양을 쓴다. */
function JournalRecordDetailScreen({
  record,
  onClose,
  onEdit,
  onDelete,
}: {
  record: JournalRecord;
  onClose: () => void;
  onEdit: (record: JournalRecord) => void;
  onDelete: (recordId: number) => void;
}) {
  const prodromes = (record.prodromalSymptoms ?? []).filter((value) => value !== 'NONE');
  const hasSeverity = record.hadSymptoms && (record.severity ?? 0) > 0;

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lockBodyScroll();
    dialogRef.current?.querySelector('button')?.focus({ preventScroll: true });
    return () => {
      unlockBodyScroll();
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key !== 'Tab') return;
      // 뒤에 깔린 달력으로 초점이 새지 않게 상세 화면 안에서만 돈다.
      const buttons = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
      const edge = event.shiftKey ? buttons[0] : buttons[buttons.length - 1];
      if (document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? buttons[buttons.length - 1] : buttons[0])?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 overflow-y-auto bg-hf-page lg:bg-[#1E2621]/45 lg:py-12"
      onClick={(event) => {
        // PC에서만 가운데 창으로 뜬다. 화면을 꽉 채우는 폭에서는 옆 여백을 눌러도 닫지 않는다.
        if (event.target === event.currentTarget && window.matchMedia('(min-width: 1024px)').matches) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="기록 상세"
    >
      <div className="hf-page-top hf-page-x mx-auto w-full max-w-app pb-10 lg:max-w-[520px] lg:rounded-hf-l lg:bg-hf-page lg:px-8 lg:pb-8 lg:pt-5">
        <header className="flex min-h-11 items-center border-b border-[#CCC3B2] pb-2">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 flex min-h-11 items-center gap-1 pr-2 text-[#1E2621]"
            aria-label="기록 상세 닫기"
          >
            <ChevronRightIcon className="h-6 w-6 rotate-180" />
            <span className="text-[18px] font-bold">기록 상세</span>
          </button>
        </header>

        <div className="pt-5">
          <h2 className="hf-display text-[24px] font-bold leading-[1.4] text-[#1E2621]">
            {monthDayTitle(record.recordDate)} {formatJournalWeekday(record.recordDate)}요일
          </h2>
          <p className="mt-1 flex items-center gap-2 text-[12px] text-[#666D64]">
            <span>{record.recordDate.slice(0, 4)}년</span>
            <span>
              루틴 {countRoutineCompleted(record)}/{ROUTINE_TASK_TOTAL}
            </span>
            <StatusText record={record} />
          </p>
        </div>

        <RecordSection first title="기본 컨디션">
          <dl className="mt-1">
            <ConditionRow icon="moon" label="수면" value={formatSleepLabel(record)} />
            <ConditionRow icon="pill" label="영양제" value={record.supplementTaken ? '복용' : '빠뜨림'} />
            <ConditionRow icon="brain" label="스트레스" value={formatStressLabel(record.stressLevel)} />
          </dl>
        </RecordSection>

        <RecordSection title="전조증상">
          <p className={cn('mt-2 text-[14px] leading-[1.6]', prodromes.length > 0 ? 'text-[#1E2621]' : 'text-[#666D64]')}>
            {prodromes.length > 0 ? prodromes.map(prodromeLabel).join(' · ') : '없었어요'}
          </p>
        </RecordSection>

        <RecordSection title="증상">
          <p className={cn('mt-2 text-[14px] leading-[1.6]', hasSeverity ? 'font-bold text-[#A23E22]' : 'text-[#666D64]')}>
            {hasSeverity ? `심각도 ${record.severity} · ${severityLabel(record.severity)}` : '없었어요'}
          </p>
        </RecordSection>

        <RecordSection title="메모">
          <p className={cn('mt-2 whitespace-pre-line break-words text-[16px] leading-[1.7]', record.memo ? 'text-[#1E2621]' : 'text-[#666D64]')}>
            {record.memo || '메모 없음'}
          </p>
        </RecordSection>

        <button
          type="button"
          onClick={() => {
            onClose();
            onEdit(record);
          }}
          className="mt-2 h-[52px] w-full rounded-hf-m bg-primary text-[16px] font-bold text-white transition-colors hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          수정하기
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onDelete(record.id);
          }}
          className="mt-2 min-h-11 w-full rounded-hf-m text-[14px] font-medium text-[#A23E22] underline-offset-4 hover:underline"
        >
          이 기록 삭제
        </button>
      </div>
    </div>
  );
}

function hasProdrome(record: JournalRecord): boolean {
  return (record.prodromalSymptoms ?? []).some((value) => value !== 'NONE');
}

type DayMark = 'record' | 'prodrome' | 'relapse';

/** 달력 표시: 재발 > 전조증상 > 기록 */
function dayMark(record: JournalRecord | undefined): DayMark | null {
  if (!record) return null;
  if (record.hadSymptoms) return 'relapse';
  return hasProdrome(record) ? 'prodrome' : 'record';
}

/** 색을 구별하기 어려워도 알 수 있게 모양도 다르게: 점 / 빈 동그라미 / 긴 막대 */
const DAY_MARK_CLASS: Record<DayMark, string> = {
  record: 'w-1.5 bg-[#6FC2A6]',
  prodrome: 'w-1.5 shadow-[inset_0_0_0_1.5px_#D9793F]',
  relapse: 'w-3.5 bg-[#CF5B36]',
};

function DayMarkIcon({ mark }: { mark: DayMark | null }) {
  return <span className={cn('h-1.5 rounded-full', mark && DAY_MARK_CLASS[mark])} aria-hidden />;
}

function sleepShort(record: JournalRecord): string | null {
  if (record.sleepHours != null) return `${record.sleepHours}h`;
  const label = formatSleepLabel(record);
  return label === '—' ? null : label.replace('시간', 'h');
}

function cardLine(record: JournalRecord): string {
  if (record.hadSymptoms) {
    const triggers = (record.triggers ?? []).filter((value) => value !== 'UNKNOWN');
    return [`심각도 ${record.severity ?? '-'}`, triggers.length > 0 ? formatTriggerLabels(triggers) : null].filter(Boolean).join(' · ');
  }
  const sleep = sleepShort(record);
  return [
    hasProdrome(record) ? (record.prodromalSymptoms ?? []).filter((value) => value !== 'NONE').map(prodromeLabel).join('·') : null,
    sleep ? `수면 ${sleep}` : null,
    record.supplementTaken ? '영양제 복용' : '영양제 빠뜨림',
    record.stressLevel ? `스트레스 ${formatStressLabel(record.stressLevel)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function monthDayTitle(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
}

export function JournalHistoryList({
  monthRecords,
  calendarMonth,
  isLoading,
  hasError = false,
  filter,
  onFilterChange,
  onCalendarMonthChange,
  onRetry,
  todayAction,
  onCreateForDate,
  onEdit,
  onDelete,
}: JournalHistoryListProps) {
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const todayIso = todayJournalDate();
  const recordsByDate = useMemo(() => new Map(monthRecords.map((record) => [record.recordDate, record])), [monthRecords]);
  const listRecords = useMemo(
    () =>
      monthRecords
        .filter((record) => filter === 'all' || record.hadSymptoms)
        .sort((a, b) => b.recordDate.localeCompare(a.recordDate)),
    [monthRecords, filter],
  );
  const selectedRecord = monthRecords.find((record) => record.id === selectedRecordId) ?? null;
  const calendarCells = buildJournalMonthCalendar(calendarMonth);
  const monthDays = buildJournalMonthDays(calendarMonth);
  const recordedCount = monthDays.filter((date) => recordsByDate.has(date)).length;
  const [, monthNumber] = calendarMonth.split('-').map(Number);

  return (
    <section className="mx-auto w-full max-w-app lg:grid lg:max-w-none lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-x-14 lg:pt-4">
      <div className="lg:sticky lg:top-24">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onCalendarMonthChange(addJournalMonths(calendarMonth, -1))}
            className="flex h-11 w-11 items-center justify-center rounded-hf-m text-[#1E2621] hover:bg-[#F4EEE3]"
            aria-label="이전 달"
          >
            <ChevronRightIcon className="h-5 w-5 rotate-180" />
          </button>
          <h2 className="hf-display text-[20px] font-bold text-[#1E2621]" aria-live="polite">
            {formatJournalMonthTitle(calendarMonth)}
          </h2>
          <button
            type="button"
            onClick={() => onCalendarMonthChange(addJournalMonths(calendarMonth, 1))}
            className="flex h-11 w-11 items-center justify-center rounded-hf-m text-[#1E2621] hover:bg-[#F4EEE3]"
            aria-label="다음 달"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {['일', '월', '화', '수', '목', '금', '토'].map((weekday) => (
            <span key={weekday} className="pb-1 text-center text-[12px] text-[#666D64]">
              {weekday}
            </span>
          ))}
          {calendarCells.map((cell, index) => {
            if (!cell.date) return <span key={`empty-${index}`} aria-hidden="true" />;
            const date = cell.date;
            const record = recordsByDate.get(date);
            const isToday = date === todayIso;
            const isFuture = date > todayIso;
            return (
              <button
                key={date}
                type="button"
                disabled={isLoading || hasError || (!record && isFuture)}
                onClick={() => (record ? setSelectedRecordId(record.id) : onCreateForDate(date))}
                className={cn(
                  'mx-auto flex h-11 w-full max-w-11 flex-col items-center justify-center gap-1 rounded-hf-m transition-colors disabled:cursor-default',
                  isToday ? 'bg-primary' : 'hover:bg-[#F4EEE3] disabled:hover:bg-transparent',
                )}
                aria-label={`${monthDayTitle(date)} ${record ? (record.hadSymptoms ? '재발 기록 보기' : hasProdrome(record) ? '전조증상 기록 보기' : '기록 보기') : '기록하기'}`}
              >
                <span
                  className={cn(
                    'text-[14px] leading-none',
                    isToday ? 'font-bold text-white' : isFuture ? 'text-[#B4B2A6]' : 'font-medium text-[#1E2621]',
                  )}
                >
                  {formatJournalDayNumber(date)}
                </span>
                <DayMarkIcon mark={dayMark(record)} />
              </button>
            );
          })}
        </div>
        <p className="mt-3 flex items-center justify-center gap-3.5 text-[12px] text-[#5C645A]">
          {(
            [
              ['record', '기록한 날'],
              ['prodrome', '전조증상'],
              ['relapse', '재발'],
            ] as const
          ).map(([mark, label]) => (
            <span key={label} className="flex items-center gap-1.5">
              <DayMarkIcon mark={mark} />
              {label}
            </span>
          ))}
        </p>
        {todayAction ? <div className="mt-5">{todayAction}</div> : null}
      </div>

      <div>
        <div className="mt-6 lg:mt-0 flex items-center justify-between gap-3 border-b border-[#CCC3B2]">
          <span className="text-[12px] text-[#666D64]">
            {monthNumber}월 기록 {recordedCount}일
          </span>
          <div className="-mr-2 flex" role="group" aria-label="기록 필터">
            {(
              [
                ['all', '전체'],
                ['relapse', '재발만'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => onFilterChange(key)}
                className={cn(
                  'min-h-11 min-w-11 px-2 text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
                  filter === key ? 'font-bold text-[#1E2621]' : 'text-[#666D64] hover:text-[#1E2621]',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div role="status" aria-label="기록 불러오는 중">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse border-b border-[#E2DACB] py-4">
                <div className="h-4 w-24 rounded bg-[#EFE8DB]" />
                <div className="mt-2 h-3.5 w-3/4 rounded bg-[#EFE8DB]" />
              </div>
            ))}
          </div>
        ) : hasError ? (
          <div className="py-10 text-center">
            <p className="text-[14px] text-[#5C645A]">기록을 불러오지 못했어요.</p>
            {onRetry ? (
              <button type="button" onClick={onRetry} className="mt-3 min-h-11 rounded-hf-m border border-primary px-4 text-[14px] font-bold text-primary">
                다시 불러오기
              </button>
            ) : null}
          </div>
        ) : listRecords.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-[16px] font-bold text-[#1E2621]">
              {filter === 'relapse' ? '이 달엔 재발 기록이 없어요' : '이 달엔 아직 기록이 없어요'}
            </p>
            <p className="mt-1.5 text-[14px] text-[#5C645A]">달력에서 날짜를 누르면 그날 기록을 남길 수 있어요.</p>
          </div>
        ) : (
          <ul>
            {listRecords.map((record) => (
              <li key={record.id} className="border-b border-[#E2DACB]">
                <button
                  type="button"
                  onClick={() => setSelectedRecordId(record.id)}
                  className="group block w-full py-4 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex items-baseline gap-1.5">
                      <span className="text-[16px] font-bold text-[#1E2621] decoration-1 underline-offset-4 group-hover:underline">{monthDayTitle(record.recordDate)}</span>
                      <span className="text-[12px] text-[#666D64]">
                        {formatJournalWeekday(record.recordDate)}
                        {record.recordDate === todayIso ? ' · 오늘' : ''}
                      </span>
                    </span>
                    <StatusText record={record} />
                  </span>
                  <span className="mt-1 block truncate text-[14px] leading-[1.5] text-[#5C645A]">{cardLine(record)}</span>
                  {record.memo?.trim() ? (
                    <span className="mt-1 block truncate text-[14px] leading-[1.5] text-[#666D64]">“{record.memo.trim()}”</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedRecord && (
        <JournalRecordDetailScreen
          record={selectedRecord}
          onClose={() => setSelectedRecordId(null)}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}
    </section>
  );
}
