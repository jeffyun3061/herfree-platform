'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarIcon, LockIcon } from '@/components/home/HomeIcons';
import { HomeSectionHeading } from '@/components/home/HomeSectionHeading';
import { JournalIcon } from '@/components/journal/JournalIcon';
import { ChipButton, SegmentButton, SeverityScale, ToggleSwitch } from '@/components/journal/RecordFields';
import { formatJournalDateTitle, formatJournalWeekday, todayJournalDate } from '@/domain/journal/calendar';
import {
  JOURNAL_DETAIL_PRODROMAL_OPTIONS,
  JOURNAL_DETAIL_PRODROMAL_VALUES,
  JOURNAL_DETAIL_STRESS_OPTIONS,
  JOURNAL_TRY_TRIGGER_OPTIONS,
} from '@/domain/journal/options';
import { createEmptyTryDraft, type JournalTryDraft } from '@/domain/journal/tryDraft';
import { holdJournalTryDraft } from '@/lib/journalTryDraft';

const DEFAULT_SLEEP_HOURS = 7;
const MAX_SLEEP_HOURS = 12;

function toggleValue(values: string[], value: string): string[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function FieldLabel({ icon, children }: { icon: 'moon' | 'pill' | 'brain'; children: React.ReactNode }) {
  return (
    <p className="mb-2.5 flex items-center gap-2 text-[13.5px] text-[#4A514B]">
      <JournalIcon name={icon} size={18} />
      <span>{children}</span>
    </p>
  );
}

export function GuestJournalTryForm() {
  const router = useRouter();
  const [draft, setDraft] = useState<JournalTryDraft>(() => createEmptyTryDraft(''));
  const [showProdromal, setShowProdromal] = useState(true);
  const [showSymptoms, setShowSymptoms] = useState(true);
  const [customText, setCustomText] = useState<string | null>(null);

  // 날짜는 브라우저에서 정한다. 미리 만들어 둔 화면에 어제 날짜가 박히는 일을 막는다.
  useEffect(() => {
    setDraft((prev) => (prev.recordDate ? prev : { ...prev, recordDate: todayJournalDate() }));
  }, []);

  const update = (patch: Partial<JournalTryDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const sleepHours = draft.sleepHours ?? DEFAULT_SLEEP_HOURS;
  const sleepPercent = (sleepHours / MAX_SLEEP_HOURS) * 100;
  const customProdromal = draft.prodromalSymptoms.filter((value) => !JOURNAL_DETAIL_PRODROMAL_VALUES.has(value));

  const addCustomProdromal = () => {
    const value = customText?.trim();
    if (value && !draft.prodromalSymptoms.includes(value)) {
      update({ prodromalSymptoms: [...draft.prodromalSymptoms, value] });
    }
    setCustomText(null);
  };

  const handleSave = () => {
    holdJournalTryDraft(draft);
    router.push(`/login?from=${encodeURIComponent(`/record?date=${draft.recordDate || todayJournalDate()}`)}`);
  };

  return (
    <section aria-label="개인일지 체험">
      <HomeSectionHeading title="지금 눌러보세요" note="실제 기록 항목" description="하루 기록은 이 한 장이면 끝나요." />

      <div className="hf-card px-[18px] py-5">
        <div className="flex min-h-6 items-center justify-between gap-3">
          <p className="text-[15px] font-bold text-[#1E2621]">
            {draft.recordDate
              ? `${formatJournalDateTitle(draft.recordDate).replace(/^\d+년 /, '')} ${formatJournalWeekday(draft.recordDate)}요일`
              : '오늘'}
          </p>
          <label className="relative -my-2 flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] px-1 text-[13px] text-[#5C645A] focus-within:outline focus-within:outline-2 focus-within:outline-primary">
            <CalendarIcon className="h-4 w-4" />
            날짜 변경
            <input
              type="date"
              aria-label="기록 날짜 선택"
              value={draft.recordDate}
              max={todayJournalDate()}
              onChange={(event) => event.target.value && update({ recordDate: event.target.value })}
              onClick={(event) => event.currentTarget.showPicker?.()}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>

        <div className="mt-4 border-t border-[#F2ECE1] pt-5">
          <p className="flex items-baseline justify-between text-[14.5px] font-bold text-[#1E2621]">
            기본 컨디션
            <span className="text-[12px] font-normal text-[#757C73]">매일</span>
          </p>

          <div className="mt-4">
            <FieldLabel icon="moon">
              수면 시간 — <strong className="font-bold text-[#1E2621]">{sleepHours}시간</strong>
            </FieldLabel>
            <input
              type="range"
              min={0}
              max={MAX_SLEEP_HOURS}
              value={sleepHours}
              onChange={(event) => update({ sleepHours: Number(event.target.value) })}
              aria-label="수면 시간"
              aria-valuetext={`${sleepHours}시간`}
              className="hf-range"
              style={{
                background: `linear-gradient(to right, #0B3B36 ${sleepPercent}%, #E9E2D4 ${sleepPercent}%)`,
              }}
            />
          </div>

          <div className="mt-5" role="group" aria-label="영양제 복용">
            <FieldLabel icon="pill">영양제 복용</FieldLabel>
            <div className="flex gap-2">
              <SegmentButton selected={draft.supplementTaken === true} onClick={() => update({ supplementTaken: true })}>
                복용
              </SegmentButton>
              <SegmentButton selected={draft.supplementTaken === false} onClick={() => update({ supplementTaken: false })}>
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
                  selected={draft.stressLevel === option.value}
                  onClick={() => update({ stressLevel: option.value })}
                >
                  {option.label}
                </SegmentButton>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-[#F2ECE1] pt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14.5px] font-bold text-[#1E2621]">전조증상이 있었어요</p>
            <ToggleSwitch
              label="전조증상이 있었어요"
              on={showProdromal}
              onClick={() => {
                if (showProdromal) update({ prodromalSymptoms: [] });
                setShowProdromal(!showProdromal);
              }}
            />
          </div>
          {showProdromal ? (
            <div className="mt-3" role="group" aria-label="전조증상 느낌">
              <p className="mb-2.5 text-[13px] text-[#5C645A]">어떤 느낌이었나요</p>
              <div className="flex flex-wrap gap-2">
                {JOURNAL_DETAIL_PRODROMAL_OPTIONS.map((option) => (
                  <ChipButton
                    key={option.value}
                    selected={draft.prodromalSymptoms.includes(option.value)}
                    onClick={() => update({ prodromalSymptoms: toggleValue(draft.prodromalSymptoms, option.value) })}
                  >
                    {option.label}
                  </ChipButton>
                ))}
                {customProdromal.map((value) => (
                  <ChipButton
                    key={value}
                    selected
                    onClick={() => update({ prodromalSymptoms: toggleValue(draft.prodromalSymptoms, value) })}
                  >
                    {value} ×
                  </ChipButton>
                ))}
                {customText == null ? (
                  <ChipButton selected={false} onClick={() => setCustomText('')}>
                    + 직접 입력
                  </ChipButton>
                ) : null}
              </div>
              {customText != null ? (
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    autoFocus
                    maxLength={20}
                    value={customText}
                    onChange={(event) => setCustomText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        addCustomProdromal();
                      }
                    }}
                    aria-label="전조증상 직접 입력"
                    placeholder="예: 다리 저림"
                    className="min-h-11 min-w-0 flex-1 rounded-[12px] border border-[#E5DDCF] bg-transparent px-3.5 text-[#1E2621] outline-none placeholder:text-[#8A9089] focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={addCustomProdromal}
                    className="min-h-11 shrink-0 rounded-[12px] border border-primary px-4 text-[13px] font-bold text-primary"
                  >
                    추가
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-6 border-t border-[#F2ECE1] pt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[14.5px] font-bold text-[#1E2621]">증상이 있었어요</p>
            <ToggleSwitch
              label="증상이 있었어요"
              on={showSymptoms}
              onClick={() => {
                if (showSymptoms) update({ severity: null, triggers: [] });
                setShowSymptoms(!showSymptoms);
              }}
            />
          </div>
          {showSymptoms ? (
            <>
              <p className="mb-2.5 mt-3 text-[13px] text-[#5C645A]">심각도</p>
              <SeverityScale
                value={draft.severity}
                onSelect={(severity) => update({ severity: draft.severity === severity ? null : severity })}
              />
              <p className="mb-2.5 mt-5 text-[13px] text-[#5C645A]">짐작 가는 계기</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="짐작 가는 계기">
                {JOURNAL_TRY_TRIGGER_OPTIONS.map((option) => (
                  <ChipButton
                    key={option.value}
                    selected={draft.triggers.includes(option.value)}
                    onClick={() => update({ triggers: toggleValue(draft.triggers, option.value) })}
                  >
                    {option.label}
                  </ChipButton>
                ))}
              </div>
            </>
          ) : null}
        </div>

        <div className="mt-6 border-t border-[#F2ECE1] pt-5">
          <label htmlFor="guest-try-memo" className="flex items-baseline justify-between text-[14.5px] font-bold text-[#1E2621]">
            메모
            <span className="text-[12px] font-normal text-[#757C73]">선택</span>
          </label>
          <textarea
            id="guest-try-memo"
            rows={2}
            maxLength={200}
            value={draft.memo}
            onChange={(event) => update({ memo: event.target.value })}
            placeholder="예: 회식 다음 날 입술이 간질거림. 오후에 연고 바름."
            className="mt-3 block min-h-[76px] w-full resize-none rounded-[14px] border border-[#E5DDCF] bg-transparent px-3.5 py-3 leading-[1.6] text-[#1E2621] outline-none placeholder:text-[14px] placeholder:text-[#8A9089] focus:border-primary lg:text-[14px]"
          />
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#757C73]">
            <LockIcon className="h-3.5 w-3.5" />
            저장한 메모는 암호화되어 나만 볼 수 있어요
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-[14px] bg-primary text-[15px] font-bold text-white transition-colors hover:bg-primary-light"
        >
          로그인하고 저장하기
        </button>
        <p className="mt-3 break-keep text-center text-[12px] leading-[1.65] text-[#757C73]">
          이메일로 로그인하면 고른 내용이 기록 화면으로 이어져요.
          <br />
          소셜 로그인이나 새로고침을 하면 다시 골라야 해요.
        </p>
      </div>
    </section>
  );
}
