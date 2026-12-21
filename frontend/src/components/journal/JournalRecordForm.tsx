'use client';

import { useEffect, useState } from 'react';
import {
  toDateInputValue,
  type JournalRecord,
  type JournalRecordInput,
} from '@/domain/journal/types';
import { recordToSheetForm, sheetFormToInput } from '@/domain/journal/recordForm';
import {
  JOURNAL_DETAIL_PRODROMAL_OPTIONS,
  JOURNAL_DETAIL_PRODROMAL_VALUES,
  JOURNAL_DETAIL_STRESS_OPTIONS,
  JOURNAL_DETAIL_TRIGGER_OPTIONS,
} from '@/domain/journal/options';
import { applyTryDraft, type JournalTryDraft } from '@/domain/journal/tryDraft';
import type { WizardEntryMode } from '@/domain/journal/wizard';
import { JournalIcon } from '@/components/journal/JournalIcon';
import { ChipButton, SegmentButton, SeverityScale, ToggleSwitch } from '@/components/journal/RecordFields';
import { cn } from '@/lib/cn';

export type JournalRecordFormHeaderProps = {
  recordDate: string;
  isEditMode: boolean;
  onDateChange: (date: string) => void;
};

export type JournalRecordFormProps = {
  targetDate: string;
  initialRecord?: JournalRecord | null;
  entryMode?: WizardEntryMode;
  /** 로그인 전 홈에서 고른 값. 해당 날짜에 기록이 없을 때만 쓴다. */
  tryDraft?: JournalTryDraft | null;
  isSubmitting: boolean;
  /** 양식 위 머리. 날짜를 바꿀 수 있게 할지는 쓰는 쪽이 정한다. */
  renderHeader?: (props: JournalRecordFormHeaderProps) => React.ReactNode;
  onSave: (input: JournalRecordInput) => Promise<void>;
};

function FieldCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-[20px] border border-[#ECE5D8] bg-hf-card p-5 shadow-[0_14px_32px_-24px_rgba(20,30,25,.2)]',
        className,
      )}
    >
      {children}
    </section>
  );
}

/** /record 화면과 개인일지 기록 탭이 함께 쓰는 하루 기록 양식 */
export function JournalRecordForm({
  targetDate,
  initialRecord,
  entryMode = 'edit',
  tryDraft = null,
  isSubmitting,
  renderHeader,
  onSave,
}: JournalRecordFormProps) {
  const [form, setForm] = useState<JournalRecordInput>(() =>
    recordToSheetForm(initialRecord, targetDate, entryMode),
  );
  const [sleepHours, setSleepHours] = useState(7);
  const [sleepTouched, setSleepTouched] = useState(false);
  const [customProdromeText, setCustomProdromeText] = useState('');

  useEffect(() => {
    const baseForm = recordToSheetForm(initialRecord, targetDate, entryMode);
    const nextForm = tryDraft && !initialRecord ? applyTryDraft(baseForm, tryDraft) : baseForm;
    setForm(nextForm);
    setSleepHours(nextForm.sleepHours ?? 7);
    setSleepTouched(false);
    setCustomProdromeText('');
  }, [initialRecord, targetDate, entryMode, tryDraft]);

  const currentRecordDate = form.recordDate || targetDate || toDateInputValue();
  const isEditMode = Boolean(initialRecord);
  const hasProdromal = (form.prodromalSymptoms ?? []).length > 0;
  const hasSymptoms = Boolean(form.hadSymptoms);
  const customProdromeValues = (form.prodromalSymptoms ?? []).filter(
    (value) => !JOURNAL_DETAIL_PRODROMAL_VALUES.has(value),
  );

  const toggleProdromal = () => {
    setForm((prev) => ({
      ...prev,
      prodromalSymptoms: hasProdromal ? [] : ['ITCHING'],
    }));
  };

  const toggleProdromalChip = (value: string) => {
    setForm((prev) => {
      const current = prev.prodromalSymptoms ?? [];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...prev, prodromalSymptoms: next };
    });
  };

  const addCustomProdrome = () => {
    const value = customProdromeText.trim();
    if (!value) return;
    setForm((prev) => {
      const current = prev.prodromalSymptoms ?? [];
      if (current.includes(value)) return prev;
      return { ...prev, prodromalSymptoms: [...current, value] };
    });
    setCustomProdromeText('');
  };

  const removeCustomProdrome = (value: string) => {
    setForm((prev) => ({
      ...prev,
      prodromalSymptoms: (prev.prodromalSymptoms ?? []).filter((item) => item !== value),
    }));
  };

  const toggleSymptoms = () => {
    setForm((prev) => ({
      ...prev,
      hadSymptoms: !prev.hadSymptoms,
      severity: prev.hadSymptoms ? null : prev.severity ?? 3,
      triggers: [],
    }));
  };

  const toggleTrigger = (value: string) => {
    setForm((prev) => {
      const current = prev.triggers ?? [];
      return {
        ...prev,
        triggers: current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
      };
    });
  };

  const handleSave = async () => {
    const payload = sheetFormToInput({ ...form, recordDate: currentRecordDate }, sleepHours);
    // 슬라이더는 한 시간 단위라, 손대지 않은 수면값(예: 7.5시간)은 원래 기록 그대로 보낸다.
    const keepSleep = initialRecord && !sleepTouched;
    await onSave(
      keepSleep
        ? { ...payload, sleepHours: initialRecord.sleepHours, avgSleep: initialRecord.avgSleep }
        : payload,
    );
  };

  return (
    <>
      {renderHeader?.({
        recordDate: currentRecordDate,
        isEditMode,
        onDateChange: (date) => setForm((prev) => ({ ...prev, recordDate: date })),
      })}

        <FieldCard>
          <h2 className="text-[14px] font-bold text-[#1E2621]">기본 컨디션</h2>
          <p className="mb-[18px] mt-1 text-[11.5px] text-[#9A9F94]">
            수면, 영양제, 스트레스를 가볍게 남겨두세요.
          </p>

          <div className="mb-[18px]">
            <div className="mb-2.5 flex items-center gap-2 text-[13px] text-[#5C645A]">
              <JournalIcon name="moon" size={20} />
              <span>
                수면 시간 - <strong className="font-bold text-[#1E2621]">{sleepHours}시간</strong>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              value={sleepHours}
              onChange={(event) => {
                setSleepHours(Number(event.target.value));
                setSleepTouched(true);
              }}
              className="h-2 w-full accent-[#15695E]"
              aria-label="수면 시간"
            />
          </div>

          <div className="mb-[18px]">
            <div className="mb-2.5 flex items-center gap-2 text-[13px] text-[#5C645A]">
              <JournalIcon name="pill" size={20} />
              <span>영양제 복용</span>
            </div>
            <div className="flex gap-2">
              <SegmentButton
                selected={form.supplementTaken === true}
                onClick={() => setForm((prev) => ({ ...prev, supplementTaken: true }))}
              >
                복용
              </SegmentButton>
              <SegmentButton
                selected={form.supplementTaken === false}
                onClick={() => setForm((prev) => ({ ...prev, supplementTaken: false }))}
              >
                빠뜨림
              </SegmentButton>
            </div>
          </div>

          <div>
            <div className="mb-2.5 flex items-center gap-2 text-[13px] text-[#5C645A]">
              <JournalIcon name="brain" size={20} />
              <span>스트레스</span>
            </div>
            <div className="flex gap-2">
            {JOURNAL_DETAIL_STRESS_OPTIONS.map((option) => (
                <SegmentButton
                  key={option.value}
                  selected={form.stressLevel === option.value}
                  onClick={() => setForm((prev) => ({ ...prev, stressLevel: option.value }))}
                >
                  {option.label}
                </SegmentButton>
              ))}
            </div>
          </div>
        </FieldCard>

        <FieldCard>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1E2621]">
              <span className="h-[9px] w-[9px] rounded-full bg-[#E0936B]" />
              전조증상이 있었어요
            </div>
            <ToggleSwitch label="전조증상이 있었어요" on={hasProdromal} onClick={toggleProdromal} />
          </div>

          {hasProdromal && (
            <div className="mt-4 border-t border-[#F2ECE1] pt-4">
              <p className="mb-2.5 text-[12.5px] text-[#5C645A]">어떤 느낌이었나요</p>
              <div className="flex flex-wrap gap-2">
              {JOURNAL_DETAIL_PRODROMAL_OPTIONS.map((option) => (
                  <ChipButton
                    key={option.value}
                    selected={(form.prodromalSymptoms ?? []).includes(option.value)}
                    onClick={() => toggleProdromalChip(option.value)}
                  >
                    {option.label}
                  </ChipButton>
                ))}
                {customProdromeValues.map((value) => (
                  <ChipButton key={value} selected onClick={() => removeCustomProdrome(value)}>
                    {value} ×
                  </ChipButton>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={customProdromeText}
                  onChange={(event) => setCustomProdromeText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addCustomProdrome();
                    }
                  }}
                  placeholder="직접 입력"
                  className="min-w-0 flex-1 rounded-[10px] border border-[#ECE5D8] bg-[#F8F4EC] px-3 py-2.5 text-[12px] text-[#1E2621] outline-none placeholder:text-[#B4B2A6] focus:border-[#1D9E75]"
                />
                <button
                  type="button"
                  onClick={addCustomProdrome}
                  className="shrink-0 rounded-[10px] border border-[#E5D9C2] bg-[#F6F1E8] px-4 text-[12px] font-bold text-[#0B3B36]"
                >
                  추가
                </button>
              </div>
            </div>
          )}
        </FieldCard>

        <FieldCard>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1E2621]">
              <span className="h-[9px] w-[9px] rounded-full bg-[#CF5B36]" />
              증상이 있었어요
            </div>
            <ToggleSwitch label="증상이 있었어요" on={hasSymptoms} onClick={toggleSymptoms} />
          </div>

          <div
            className={cn(
              'mt-4 border-t border-[#EADFCB] pt-4 transition-opacity',
              !hasSymptoms && 'pointer-events-none opacity-40',
            )}
          >
            <p className="mb-2.5 text-[12.5px] text-[#5C645A]">심각도</p>
            <SeverityScale
              value={form.severity}
              disabled={!hasSymptoms}
              onSelect={(severity) => setForm((prev) => ({ ...prev, severity }))}
            />
            {hasSymptoms ? (
              <>
                <p className="mb-2.5 mt-5 text-[12.5px] text-[#5C645A]">짐작 가는 계기</p>
                <div className="flex flex-wrap gap-2">
                  {JOURNAL_DETAIL_TRIGGER_OPTIONS.map((option) => (
                    <ChipButton
                      key={option.value}
                      selected={(form.triggers ?? []).includes(option.value)}
                      onClick={() => toggleTrigger(option.value)}
                    >
                      {option.label}
                    </ChipButton>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </FieldCard>

        <FieldCard>
          <h2 className="mb-3 text-[14px] font-bold text-[#1E2621]">메모</h2>
          <textarea
            rows={4}
            maxLength={200}
            value={form.memo ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, memo: event.target.value }))}
            placeholder="특이사항이 있다면 적어주세요"
            className="min-h-[74px] w-full resize-none rounded-[12px] border border-[#ECE5D8] bg-[#F8F4EC] px-3.5 py-3 text-[13px] text-[#1E2621] outline-none placeholder:text-[#B4B2A6] focus:border-[#1D9E75]"
          />
        </FieldCard>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleSave()}
          className="mt-0.5 rounded-[14px] bg-[#0B3B36] px-4 py-[15px] text-center text-[14.5px] font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
        >
          {isSubmitting ? '저장 중...' : isEditMode ? '수정 저장하기' : '기록 저장하기'}
        </button>
    </>
  );
}
