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
import { applyTryDraft, hasTryDraftInput, type JournalTryDraft } from '@/domain/journal/tryDraft';
import type { WizardEntryMode } from '@/domain/journal/wizard';
import {
  ChipButton,
  FieldLabel,
  RECORD_INPUT_CLASS,
  RecordSection,
  SegmentButton,
  SeverityScale,
  SleepSlider,
  ToggleSwitch,
} from '@/components/journal/RecordFields';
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
  const [missing, setMissing] = useState<string | null>(null);

  useEffect(() => {
    const baseForm = recordToSheetForm(initialRecord, targetDate, entryMode);
    const nextForm = tryDraft && !initialRecord ? applyTryDraft(baseForm, tryDraft) : baseForm;
    setForm(nextForm);
    setSleepHours(nextForm.sleepHours ?? 7);
    setSleepTouched(false);
    setCustomProdromeText('');
    setMissing(null);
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
      // 홈에서 넘어온 기록은 강도도 직접 고르게 한다.
      severity: prev.hadSymptoms ? null : prev.severity ?? (tryDraft && !initialRecord ? null : 3),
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
    // 홈에서 넘어온 값에는 고르지 않은 답이 있을 수 있다. 비운 채 저장하면 '안 먹음'처럼 다른 뜻이 된다.
    if (form.supplementTaken == null) return setMissing('영양제를 복용했는지 골라 주세요.');
    if (form.hadSymptoms && form.severity == null) return setMissing('증상이 얼마나 심했는지 골라 주세요.');
    setMissing(null);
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

      {tryDraft && hasTryDraftInput(tryDraft) && initialRecord ? (
        <p role="status" className="mt-4 rounded-hf-m bg-[#F3ECDD] px-4 py-3 text-[14px] leading-[1.6] text-[#1E2621]">
          이 날은 이미 기록이 있어 홈에서 고른 내용은 넣지 않았어요.
        </p>
      ) : null}

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
        <RecordSection first title="기본 컨디션" note="매일">
          <SleepSlider
            hours={sleepHours}
            onChange={(hours) => {
              setSleepHours(hours);
              setSleepTouched(true);
            }}
          />

          <div className="mt-3" role="group" aria-label="영양제 복용">
            <FieldLabel icon="pill">영양제 복용</FieldLabel>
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

          <div className="mt-5" role="group" aria-label="스트레스">
            <FieldLabel icon="brain">스트레스</FieldLabel>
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
        </RecordSection>

        <div className="lg:[&>section:first-child]:border-t-0">
          <RecordSection
            title="전조증상이 있었어요"
            action={<ToggleSwitch label="전조증상이 있었어요" on={hasProdromal} onClick={toggleProdromal} />}
          >
            {hasProdromal ? (
              <div className="mt-3" role="group" aria-label="전조증상 느낌">
                <FieldLabel>어떤 느낌이었나요</FieldLabel>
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
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        addCustomProdrome();
                      }
                    }}
                    placeholder="직접 입력"
                    aria-label="전조증상 직접 입력"
                    className={cn(RECORD_INPUT_CLASS, 'min-h-11 min-w-0 flex-1')}
                  />
                  <button
                    type="button"
                    onClick={addCustomProdrome}
                    className="hf-btn hf-btn-light min-h-11 shrink-0 rounded-hf-m border border-primary px-4 text-[14px] font-bold text-primary"
                  >
                    추가
                  </button>
                </div>
              </div>
            ) : null}
          </RecordSection>

          <RecordSection
            title="증상이 있었어요"
            action={<ToggleSwitch label="증상이 있었어요" on={hasSymptoms} onClick={toggleSymptoms} />}
          >
            {hasSymptoms ? (
              <div className="mt-3">
                <FieldLabel>심각도</FieldLabel>
                <SeverityScale
                  value={form.severity}
                  onSelect={(severity) => setForm((prev) => ({ ...prev, severity }))}
                />
                <FieldLabel className="mt-5">짐작 가는 계기</FieldLabel>
                <div className="flex flex-wrap gap-2" role="group" aria-label="짐작 가는 계기">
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
              </div>
            ) : null}
          </RecordSection>

          <RecordSection title="메모" note="선택">
            <textarea
              rows={3}
              maxLength={200}
              value={form.memo ?? ''}
              onChange={(event) => setForm((prev) => ({ ...prev, memo: event.target.value }))}
              placeholder="특이사항이 있다면 적어주세요"
              aria-label="메모"
              className={cn(RECORD_INPUT_CLASS, 'mt-3 block min-h-[96px] w-full resize-none py-3 leading-[1.6]')}
            />
          </RecordSection>

          {missing ? <p role="alert" className="mb-3 rounded-hf-m bg-[#FDEEE9] px-4 py-3 text-[14px] text-[#9A2C12]">{missing}</p> : null}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSave()}
            className="hf-btn hf-btn-dark flex h-[52px] w-full items-center justify-center rounded-hf-m bg-primary text-[16px] font-bold text-white hover:bg-primary-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          >
            {isSubmitting ? '저장 중...' : isEditMode ? '수정 저장하기' : '기록 저장하기'}
          </button>
        </div>
      </div>
    </>
  );
}
