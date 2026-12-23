'use client';

import { useEffect } from 'react';
import type { JournalRecord, JournalRecordInput } from '@/domain/journal/types';
import type { JournalTryDraft } from '@/domain/journal/tryDraft';
import type { WizardEntryMode } from '@/domain/journal/wizard';
import { JournalRecordForm } from '@/components/journal/JournalRecordForm';
import { todayJournalDate } from '@/domain/journal/calendar';
import { lockBodyScroll, unlockBodyScroll } from '@/lib/body-scroll-lock';

type JournalRecordSheetProps = {
  open: boolean;
  targetDate: string;
  initialRecord?: JournalRecord | null;
  entryMode?: WizardEntryMode;
  /** 로그인 전 홈에서 고른 값. 해당 날짜에 기록이 없을 때만 쓴다. */
  tryDraft?: JournalTryDraft | null;
  isSubmitting: boolean;
  /** Containers that navigate after a save own their close action to avoid a second route transition. */
  closeOnSave?: boolean;
  /** 날짜를 바꾸면 그 날짜 기록을 새로 조회해야 한다. 양식 안에서만 날짜를 바꾸면 다른 날 기록을 덮어쓸 수 있다. */
  onDateChange: (date: string) => void;
  onClose: () => void;
  onSave: (input: JournalRecordInput) => Promise<void>;
};

/** 기록 전체 화면(/record와 일지 달력에서 연다). 양식은 JournalRecordForm과 같다. */
export function JournalRecordSheet({
  open,
  targetDate,
  initialRecord,
  entryMode = 'edit',
  tryDraft = null,
  isSubmitting,
  closeOnSave = true,
  onDateChange,
  onClose,
  onSave,
}: JournalRecordSheetProps) {
  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, [open]);

  if (!open) return null;

  return (
    <div className="journal-record-screen bg-hf-page">
      <div className="hf-page-top hf-page-x mx-auto flex min-h-screen w-full max-w-app flex-col gap-3.5 pb-10">
        <JournalRecordForm
          targetDate={targetDate}
          initialRecord={initialRecord}
          entryMode={entryMode}
          tryDraft={tryDraft}
          isSubmitting={isSubmitting}
          onSave={async (input) => {
            await onSave(input);
            if (closeOnSave) onClose();
          }}
          renderHeader={({ recordDate, isEditMode }) => (
            <header className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={onClose}
                className="flex items-center gap-2 text-[#5C645A]"
                aria-label="기록 화면 닫기"
              >
                <span className="text-[24px] leading-none">‹</span>
                <span className="text-[16px] font-bold text-[#1E2621]">
                  {isEditMode ? '기록 수정하기' : '기록하기'}
                </span>
              </button>

              <label className="relative flex shrink-0 items-center gap-1.5 rounded-full border border-[#E1D8C8] bg-hf-card px-3 py-2 shadow-[0_8px_20px_-18px_rgba(20,30,25,.35)]">
                <span className="text-[10px] font-semibold text-[#9A9F94]">날짜</span>
                <input
                  type="date"
                  value={recordDate}
                  max={todayJournalDate()}
                  onChange={(event) => {
                    if (event.target.value && event.target.value !== recordDate) onDateChange(event.target.value);
                  }}
                  className="w-[116px] border-0 bg-transparent text-right text-[12px] font-semibold text-[#5C645A] outline-none"
                  aria-label="기록 날짜 선택"
                />
              </label>
            </header>

          )}
        />
      </div>
    </div>
  );
}
