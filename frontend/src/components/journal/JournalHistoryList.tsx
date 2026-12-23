'use client';

import { useEffect, useMemo, useState } from 'react';
import { PRODROMAL_OPTIONS, formatTriggerLabels, type JournalRecord } from '@/domain/journal/types';
import {
  addJournalMonths,
  buildJournalMonthCalendar,
  buildJournalMonthDays,
  formatJournalDateTitle,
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

function severityColor(severity: number | null | undefined): string {
  if (!severity || severity <= 2) return '#6FC2A6';
  if (severity === 3) return '#E0A93D';
  return '#CF5B36';
}

/** 전조증상 코드(ITCHING 등) → 한글 라벨. 직접 입력 값은 그대로 표시. */
function prodromeLabel(value: string): string {
  return PRODROMAL_OPTIONS.find((option) => option.value === value)?.label ?? value;
}


function RoutineBadge({ record }: { record: JournalRecord }) {
  const routineDone = countRoutineCompleted(record);
  const full = routineDone >= ROUTINE_TASK_TOTAL;
  return (
    <span
      className={cn(
        'shrink-0 rounded-[7px] px-2 py-[3px] text-[10.5px] font-bold',
        full ? 'bg-[#DCEFE4] text-[#1D7A5E]' : 'bg-[#F1E7D2] text-[#9A6B1E]',
      )}
    >
      루틴 {routineDone}/{ROUTINE_TASK_TOTAL}
    </span>
  );
}

/** 디자이너 개선판 "기록 상세" 전체화면. */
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
  const prodromes = record.prodromalSymptoms ?? [];

  useEffect(() => {
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-hf-page"
      role="dialog"
      aria-modal="true"
      aria-label="기록 상세"
    >
      <div className="mx-auto flex w-full max-w-app flex-col gap-3.5 px-4 pb-10 pt-[56px]">
        <div className="flex items-center gap-2 px-1">
          <button
            type="button"
            onClick={onClose}
            className="text-[22px] leading-none text-[#5C645A]"
            aria-label="기록 상세 닫기"
          >
            ‹
          </button>
          <span className="text-[16px] font-bold text-[#1E2621]">기록 상세</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-1">
          <span className="text-[17px] font-bold text-[#1E2621]">
            {formatJournalDateTitle(record.recordDate)}
          </span>
          <span className="text-[12px] text-[#B4B2A6]">{formatJournalWeekday(record.recordDate)}</span>
          <RoutineBadge record={record} />
          {record.hadSymptoms && (
            <span className="rounded-[7px] bg-[#F6E0D2] px-2 py-[3px] text-[10.5px] font-bold text-[#8A3D1E]">
              재발
            </span>
          )}
        </div>

        <div className="rounded-[20px] bg-hf-card p-5 shadow-[0_1px_2px_rgba(20,30,25,.04),0_14px_32px_-24px_rgba(20,30,25,.2)]">
          <h3 className="mb-1.5 text-[14px] font-bold text-[#1E2621]">기본 컨디션</h3>
          <div className="flex items-center justify-between py-[11px]">
            <span className="text-[13px] text-[#5C645A]">😴 수면</span>
            <span className="text-[13.5px] font-semibold text-[#1E2621]">
              {formatSleepLabel(record)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t-[0.5px] border-[#F2ECE1] py-[11px]">
            <span className="text-[13px] text-[#5C645A]">💊 영양제</span>
            <span
              className={cn(
                'text-[13.5px] font-semibold',
                record.supplementTaken ? 'text-[#1D7A5E]' : 'text-[#C0512F]',
              )}
            >
              {record.supplementTaken ? '복용' : '빠뜨림'}
            </span>
          </div>
          <div className="flex items-center justify-between border-t-[0.5px] border-[#F2ECE1] py-[11px]">
            <span className="text-[13px] text-[#5C645A]">🧠 스트레스</span>
            <span className="text-[13.5px] font-semibold text-[#1E2621]">
              {formatStressLabel(record.stressLevel)}
            </span>
          </div>
        </div>

        <div className="rounded-[20px] bg-hf-card p-5 shadow-[0_1px_2px_rgba(20,30,25,.04),0_14px_32px_-24px_rgba(20,30,25,.2)]">
          <h3 className="mb-3 text-[14px] font-bold text-[#1E2621]">전조증상</h3>
          {prodromes.length > 0 ? (
            <div className="flex flex-wrap gap-[7px]">
              {prodromes.map((value) => (
                <span
                  key={value}
                  className="rounded-[9px] border border-[#1D9E75] bg-[#E3F1EA] px-[13px] py-[7px] text-[12px] font-medium text-[#04342C]"
                >
                  {prodromeLabel(value)}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-[#9A9F94]">없었어요</p>
          )}
        </div>

        <div className="rounded-[20px] bg-hf-card p-5 shadow-[0_1px_2px_rgba(20,30,25,.04),0_14px_32px_-24px_rgba(20,30,25,.2)]">
          <h3 className="mb-3 text-[14px] font-bold text-[#1E2621]">증상</h3>
          {record.hadSymptoms && (record.severity ?? 0) > 0 ? (
            <div className="flex items-center gap-2.5">
              <span
                className="rounded-[8px] px-[11px] py-1 text-[11.5px] font-bold text-white"
                style={{ background: severityColor(record.severity) }}
              >
                심각도 {record.severity}
              </span>
              <span className="text-[13.5px] font-semibold text-[#1E2621]">
                {severityLabel(record.severity)}
              </span>
            </div>
          ) : (
            <p className="text-[13px] text-[#9A9F94]">없었어요</p>
          )}
        </div>

        <div className="rounded-[20px] bg-hf-card p-5 shadow-[0_1px_2px_rgba(20,30,25,.04),0_14px_32px_-24px_rgba(20,30,25,.2)]">
          <h3 className="mb-3 text-[14px] font-bold text-[#1E2621]">메모</h3>
          <div
            className={cn(
              'min-h-[60px] whitespace-pre-line rounded-[12px] border-[0.5px] border-[#ECE5D8] bg-[#F8F4EC] px-[13px] py-[13px] text-[13px] leading-[1.6]',
              record.memo ? 'text-[#3C443E]' : 'text-[#B4B2A6]',
            )}
          >
            {record.memo || '메모 없음'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            onEdit(record);
          }}
          className="w-full rounded-[14px] bg-[#0B3B36] px-4 py-[15px] text-center text-[14.5px] font-bold text-white"
        >
          수정하기
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onDelete(record.id);
          }}
          className="w-full rounded-[14px] border border-[#E7C9BC] px-4 py-[13px] text-center text-[13.5px] font-semibold text-[#C0512F]"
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

/** 달력 점: 재발 > 전조증상 > 기록 */
function dayDotColor(record: JournalRecord | undefined): string | null {
  if (!record) return null;
  if (record.hadSymptoms) return '#CF5B36';
  if (hasProdrome(record)) return '#E0936B';
  return '#6FC2A6';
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
    <section className="mx-auto w-full max-w-app space-y-3">
      <div className="hf-card px-4 pb-4 pt-4">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onCalendarMonthChange(addJournalMonths(calendarMonth, -1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[18px] text-[#5C645A] hover:bg-[#F4EEE3]"
            aria-label="이전 달"
          >
            ‹
          </button>
          <h2 className="text-[16px] font-bold text-[#1E2621]" aria-live="polite">
            {formatJournalMonthTitle(calendarMonth)}
          </h2>
          <button
            type="button"
            onClick={() => onCalendarMonthChange(addJournalMonths(calendarMonth, 1))}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[18px] text-[#5C645A] hover:bg-[#F4EEE3]"
            aria-label="다음 달"
          >
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {['일', '월', '화', '수', '목', '금', '토'].map((weekday) => (
            <span key={weekday} className="pb-1 text-center text-[11px] text-[#A6ABA0]">
              {weekday}
            </span>
          ))}
          {calendarCells.map((cell, index) => {
            if (!cell.date) return <span key={`empty-${index}`} aria-hidden="true" />;
            const date = cell.date;
            const record = recordsByDate.get(date);
            const isToday = date === todayIso;
            const isFuture = date > todayIso;
            const dot = dayDotColor(record);
            return (
              <button
                key={date}
                type="button"
                disabled={isLoading || hasError || (!record && isFuture)}
                onClick={() => (record ? setSelectedRecordId(record.id) : onCreateForDate(date))}
                className={cn(
                  'mx-auto flex h-11 w-full max-w-11 flex-col items-center justify-center gap-1 rounded-[12px] transition-colors disabled:cursor-default',
                  isToday ? 'bg-[#0B3B36]' : 'hover:bg-[#F4EEE3] disabled:hover:bg-transparent',
                )}
                aria-label={`${monthDayTitle(date)} ${record ? (record.hadSymptoms ? '재발 기록 보기' : hasProdrome(record) ? '전조증상 기록 보기' : '기록 보기') : '기록하기'}`}
              >
                <span
                  className={cn(
                    'text-[13px] leading-none',
                    isToday ? 'font-bold text-white' : isFuture ? 'text-[#C4C1B6]' : 'font-medium text-[#3C443E]',
                  )}
                >
                  {formatJournalDayNumber(date)}
                </span>
                <span
                  className="h-[5px] w-[5px] rounded-full"
                  style={{ background: dot ?? 'transparent', boxShadow: isToday && dot ? '0 0 0 1.5px #0B3B36' : undefined }}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>
        <p className="mt-3 flex items-center justify-center gap-3.5 text-[11.5px] text-[#5C645A]">
          {[
            ['#6FC2A6', '기록한 날'],
            ['#E0936B', '전조증상'],
            ['#CF5B36', '재발'],
          ].map(([color, label]) => (
            <span key={label} className="flex items-center gap-[5px]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} aria-hidden />
              {label}
            </span>
          ))}
        </p>
      </div>

      <div className="flex items-center justify-between px-0.5 pt-1">
        <div className="flex gap-1.5" role="group" aria-label="기록 필터">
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
                'min-h-9 rounded-full border px-4 text-[12.5px] font-semibold transition-colors',
                filter === key ? 'border-[#0B3B36] bg-[#0B3B36] text-white' : 'border-[#E5DDCF] text-[#5C645A]',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-[#8A8F86]">
          {monthNumber}월 기록 {recordedCount}일
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2" role="status" aria-label="기록 불러오는 중">
          {[1, 2, 3].map((i) => (
            <div key={i} className="hf-card h-[72px] animate-pulse" />
          ))}
        </div>
      ) : hasError ? (
        <div className="hf-card px-5 py-8 text-center">
          <p className="text-[13.5px] text-[#5C645A]">기록을 불러오지 못했어요.</p>
          {onRetry ? (
            <button type="button" onClick={onRetry} className="mt-3 min-h-10 rounded-xl border border-[#E2DACB] px-4 text-[13px] font-semibold text-[#44534B]">
              다시 불러오기
            </button>
          ) : null}
        </div>
      ) : listRecords.length === 0 ? (
        <div className="hf-card px-5 py-8 text-center">
          <p className="text-[14px] font-bold text-[#1E2621]">
            {filter === 'relapse' ? '이 달엔 재발 기록이 없어요' : '이 달엔 아직 기록이 없어요'}
          </p>
          <p className="mt-1.5 text-[12.5px] text-[#757C73]">달력에서 날짜를 누르면 그날 기록을 남길 수 있어요.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {listRecords.map((record) => (
            <li key={record.id}>
              <button
                type="button"
                onClick={() => setSelectedRecordId(record.id)}
                className="hf-card block w-full px-4 py-3.5 text-left transition-colors hover:bg-[#FBF7EE]"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-baseline gap-1.5">
                    <span className="text-[14.5px] font-bold text-[#1E2621]">{monthDayTitle(record.recordDate)}</span>
                    <span className="text-[11.5px] text-[#9A9F94]">
                      {formatJournalWeekday(record.recordDate)}
                      {record.recordDate === todayIso ? ' · 오늘' : ''}
                    </span>
                  </span>
                  {record.hadSymptoms ? (
                    <span className="shrink-0 rounded-[7px] bg-[#F9E2DA] px-2 py-[3px] text-[10.5px] font-bold text-[#A23E22]">재발</span>
                  ) : hasProdrome(record) ? (
                    <span className="shrink-0 rounded-[7px] bg-[#FBEBD9] px-2 py-[3px] text-[10.5px] font-bold text-[#9A5B1E]">전조증상</span>
                  ) : null}
                </span>
                <span className="mt-1.5 block truncate text-[12.5px] text-[#5C645A]">{cardLine(record)}</span>
                {record.memo?.trim() ? (
                  <span className="mt-1 block truncate text-[12.5px] italic text-[#8A9089]">“{record.memo.trim()}”</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}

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
