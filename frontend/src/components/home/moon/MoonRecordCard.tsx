'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { MoonImage, moonRed } from '@/components/home/moon/MoonImage';
import { ChipGroup, Fold, LineIcon, SlidingOptions, SwitchRow } from '@/components/home/moon/MoonControls';
import { RecordFacts } from '@/components/home/moon/RecordFacts';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { SOFT_DIALOG_CLASS } from '@/components/ui/Modal';
import { todayJournalDate } from '@/domain/journal/calendar';
import {
  DEFAULT_SLEEP_HOURS,
  addCustomProdromal,
  findHomeRecordProblem,
  hasHomeRecordChanges,
  homeFormFromRecord,
  lacksProdromalFeeling,
  recordSleepHours,
  toHomeRecordInput,
  toTryDraft,
  type HomeRecordForm,
} from '@/domain/journal/homeRecord';
import {
  JOURNAL_DETAIL_PRODROMAL_OPTIONS,
  JOURNAL_DETAIL_PRODROMAL_VALUES,
  JOURNAL_DETAIL_TRIGGER_OPTIONS,
  JOURNAL_TRY_TRIGGER_OPTIONS,
} from '@/domain/journal/options';
import type { JournalRecord, StressLevel } from '@/domain/journal/types';
import { useHomeJournalRecord, useJournalMutation } from '@/hooks/useJournal';
import { holdJournalTryDraft } from '@/lib/journalTryDraft';
import styles from './moon.module.css';

const MAX_SLEEP_HOURS = 12;
const SUPPLEMENT_OPTIONS = [{ value: true, label: '먹었어요' }, { value: false, label: '안 먹었어요' }];
const STRESS_OPTIONS: Array<{ value: StressLevel; label: string }> = [
  { value: 'LOW', label: '낮아요' },
  { value: 'MEDIUM', label: '보통' },
  { value: 'HIGH', label: '높아요' },
];
const SEVERITY_OPTIONS = [1, 2, 3, 4, 5].map((value) => ({ value, label: String(value), spoken: `심한 정도 ${value}` }));
const PROBLEM_TEXT = {
  supplement: '영양제를 먹었는지 골라 주세요.',
  prodromal: '어떤 느낌이었는지 골라 주세요.',
  severity: '증상이 얼마나 심했는지 골라 주세요.',
} as const;

/** guest: 로그인하러 간다. consent: 동의 화면으로 간다. member: 홈에서 바로 저장한다. waiting: 회원 정보를 확인하는 중. */
export type RecordCardMode = 'guest' | 'consent' | 'member' | 'waiting';

export function monthDay(date: string): string {
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
}

function toggle(values: string[], value: string): string[] {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

type MoonRecordCardProps = {
  mode: RecordCardMode;
  /** 고른 날짜. 서버에서 미리 그릴 때는 오늘을 몰라 비어 있다. */
  date: string;
  onDateChange: (date: string) => void;
  /** 고른 항목 수. 큰 달이 그만큼 떠오른다. */
  onProgress: (count: number) => void;
  onSaved?: (record: JournalRecord) => void;
};

export function MoonRecordCard({ mode, date, onDateChange, onProgress, onSaved }: MoonRecordCardProps) {
  const router = useRouter();
  const foldId = useId();
  const memoId = useId();
  const isMember = mode === 'member';
  const lookup = useHomeJournalRecord(date, isMember && date !== '');
  const { save, isSubmitting, error: saveError } = useJournalMutation();
  const [form, setForm] = useState<HomeRecordForm>(() => homeFormFromRecord(null));
  const [original, setOriginal] = useState<JournalRecord | null>(null);
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const [showsSummary, setShowsSummary] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [customText, setCustomText] = useState<string | null>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  const found = lookup.data;
  const openRecord = useCallback((next: { date: string; record: JournalRecord | null }) => {
    setOriginal(next.record);
    setForm(homeFormFromRecord(next.record));
    setLoadedDate(next.date);
    setShowsSummary(next.record !== null);
    setJustSaved(false);
    setMessage(null);
    setCustomText(null);
    setExpanded(false);
  }, []);

  // 날짜를 바꿔 새 답이 왔을 때만 연다. 적던 내용은 말없이 지우지 않는다.
  const arrived = isMember && !lookup.isLoading && found?.date === date && loadedDate !== date ? found : null;
  const isDirty = hasHomeRecordChanges(form, original) || Boolean(customText?.trim());
  const canCarry = isDirty && original === null && arrived?.record === null;
  const mustAsk = arrived !== null && isDirty && !canCarry;
  useEffect(() => {
    if (!arrived || mustAsk) return;
    if (!canCarry) return openRecord(arrived);
    setLoadedDate(arrived.date);
    setMessage(null);
  }, [arrived, canCarry, mustAsk, openRecord]);
  const goBack = useCallback(() => loadedDate && onDateChange(loadedDate), [loadedDate, onDateChange]);

  const failed = isMember && !lookup.isLoading && lookup.error !== null;
  // 고른 날짜의 기록을 확인하기 전에는 저장하지 못하게 막는다. 모르고 덮어쓰는 일을 피한다.
  const ready = date !== '' && mode !== 'waiting' && (!isMember || (loadedDate === date && !failed));
  const update = (patch: Partial<HomeRecordForm>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setMessage(null);
  };

  const progress = Number(form.sleepHours != null) + Number(form.supplementTaken != null) + Number(form.stressLevel != null);
  useEffect(() => onProgress(progress), [onProgress, progress]);

  const sleepHours = form.sleepHours ?? recordSleepHours(original) ?? DEFAULT_SLEEP_HOURS;
  const customProdromal = form.prodromalSymptoms.filter((value) => !JOURNAL_DETAIL_PRODROMAL_VALUES.has(value));
  /** 직접 입력 칸에 쓰던 글자까지 넣은 값. 확인·저장·로그인 넘김이 모두 이 값을 쓴다. */
  const takeForm = () => {
    const whole = addCustomProdromal(form, customText);
    setForm(whole);
    setCustomText(null);
    return whole;
  };
  const addCustom = () => {
    takeForm();
    setMessage(null);
  };

  const submit = async () => {
    if (!ready || isSubmitting) return;
    const whole = takeForm();
    // 비회원에게는 전조증상만 먼저 묻는다. 나머지 빈칸은 이어지는 기록 화면이 묻는다.
    const problem = isMember ? findHomeRecordProblem(whole) : lacksProdromalFeeling(whole) ? 'prodromal' : null;
    if (problem) {
      if (problem !== 'supplement') setExpanded(true);
      setMessage(PROBLEM_TEXT[problem]);
      return;
    }
    if (!isMember) {
      holdJournalTryDraft(toTryDraft(date, whole), { keepEmpty: true });
      const target = `/record?date=${date}`;
      router.push(mode === 'consent' ? target : `/login?from=${encodeURIComponent(target)}`);
      return;
    }
    setMessage(null);
    try {
      const record = await save(toHomeRecordInput(date, whole, original));
      setOriginal(record);
      setForm(homeFormFromRecord(record));
      setJustSaved(true);
      setShowsSummary(true);
      onSaved?.(record);
      window.requestAnimationFrame(() => summaryRef.current?.focus({ preventScroll: true }));
    } catch {
      setMessage('저장하지 못했어요. 적은 내용은 그대로 있어요.');
    }
  };

  const failedToSave = message !== null && saveError !== null;
  const label = {
    guest: '로그인하고 저장하기',
    consent: '동의하고 저장하기',
    waiting: '불러오고 있어요',
    member: failedToSave ? '다시 저장하기' : original ? '고친 내용 저장하기' : '저장하기',
  }[mode];

  return (
    <div id="home-record" role="group" aria-label="바로 기록하기" className={styles.pad}>
      <div className={styles.cardTop}>
        <h2>바로 기록하기</h2>
        <label className={styles.date}>
          <span>{date ? monthDay(date) : '오늘'}</span>
          <LineIcon path="m6 9 6 6 6-6" className="h-[18px] w-[18px]" />
          <input
            type="date"
            aria-label="기록 날짜 고르기"
            value={date}
            max={todayJournalDate()}
            disabled={isSubmitting}
            suppressHydrationWarning
            onChange={(event) => event.target.value && onDateChange(event.target.value)}
            onClick={(event) => {
              try {
                event.currentTarget.showPicker?.();
              } catch {
                // 날짜 창을 직접 열 수 없는 브라우저는 기본 동작에 맡긴다.
              }
            }}
          />
        </label>
      </div>

      {failed ? (
        <div className="pt-3">
          <p role="alert" className={styles.alert}>이 날의 기록을 불러오지 못했어요.</p>
          <button type="button" className={styles.cta} onClick={() => void lookup.refetch()}>다시 불러오기</button>
        </div>
      ) : ready && showsSummary && original ? (
        <div className={styles.done}>
          <MoonImage date={date} red={moonRed(original)} small />
          <h2 ref={summaryRef} tabIndex={-1} className="outline-none">
            {justSaved ? (date === todayJournalDate() ? '오늘 달이 떴어요' : `${monthDay(date)} 달이 떴어요`) : `${monthDay(date)}에 적었어요`}
          </h2>
          <p>저장한 기록은 나만 볼 수 있어요</p>
          <RecordFacts record={original} />
          <button type="button" className={styles.white} onClick={() => { setShowsSummary(false); setJustSaved(false); }}>고치기</button>
        </div>
      ) : (
        <>
          <fieldset className={styles.fields} disabled={mode === 'waiting' || (isMember && !ready) || isSubmitting}>
            <div className={styles.row}>
              <b>잠</b>
              <input
                type="range"
                min={0}
                max={MAX_SLEEP_HOURS}
                step={0.5}
                value={sleepHours}
                aria-label="잠잔 시간"
                aria-valuetext={`${sleepHours}시간`}
                className={styles.range}
                style={{ ['--p' as string]: `${(sleepHours / MAX_SLEEP_HOURS) * 100}%` }}
                onChange={(event) => update({ sleepHours: Number(event.target.value) })}
              />
              <output>{sleepHours}시간</output>
            </div>
            <div className={styles.row}>
              <b>영양제</b>
              <SlidingOptions label="영양제" options={SUPPLEMENT_OPTIONS} value={form.supplementTaken} onChange={(supplementTaken) => update({ supplementTaken })} />
            </div>
            <div className={styles.row}>
              <b>스트레스</b>
              <SlidingOptions label="스트레스" options={STRESS_OPTIONS} value={form.stressLevel} onChange={(stressLevel) => update({ stressLevel })} />
            </div>

            <button type="button" className={styles.more} aria-expanded={expanded} aria-controls={foldId} onClick={() => setExpanded(!expanded)}>
              증상과 메모도 적기
              <LineIcon path="M12 5v14M5 12h14" />
            </button>
            <Fold open={expanded} id={foldId}>
              <SwitchRow
                label="전조증상이 있었어요"
                on={form.hasProdromal}
                onChange={(hasProdromal) => {
                  update({ hasProdromal, prodromalSymptoms: hasProdromal ? form.prodromalSymptoms : [] });
                  if (!hasProdromal) setCustomText(null);
                }}
              />
              <Fold open={form.hasProdromal}>
                <div className={styles.inner}>
                  <p className={styles.ask}>어떤 느낌이었나요?</p>
                  <ChipGroup
                    label="전조증상 느낌"
                    options={[...JOURNAL_DETAIL_PRODROMAL_OPTIONS, ...customProdromal.map((value) => ({ value, label: `${value} ×` }))]}
                    values={form.prodromalSymptoms}
                    onToggle={(value) => update({ prodromalSymptoms: toggle(form.prodromalSymptoms, value) })}
                  >
                    {customText === null ? <button type="button" onClick={() => setCustomText('')}>+ 직접 입력</button> : null}
                  </ChipGroup>
                  {customText !== null ? (
                    <div className={styles.custom}>
                      <input
                        type="text"
                        autoFocus
                        maxLength={20}
                        value={customText}
                        aria-label="전조증상 직접 입력"
                        placeholder="예: 다리 저림"
                        onChange={(event) => setCustomText(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                          event.preventDefault();
                          addCustom();
                        }}
                      />
                      <button type="button" onClick={addCustom}>추가</button>
                    </div>
                  ) : null}
                </div>
              </Fold>
              <div className={styles.line}>
                <SwitchRow
                  label="증상이 있었어요"
                  on={form.hadSymptoms}
                  onChange={(hadSymptoms) => update(hadSymptoms ? { hadSymptoms } : { hadSymptoms, severity: null, triggers: [] })}
                />
              </div>
              <Fold open={form.hadSymptoms}>
                <div className={styles.inner}>
                  <p className={styles.ask}>얼마나 심했나요?</p>
                  <SlidingOptions label="심한 정도" options={SEVERITY_OPTIONS} value={form.severity} onChange={(severity) => update({ severity })} />
                  <p className={styles.ends}><span>약해요</span><span>심해요</span></p>
                  <p className={styles.ask}>짐작 가는 이유가 있나요?</p>
                  <ChipGroup
                    label="짐작 가는 이유"
                    options={mode === 'guest' ? JOURNAL_TRY_TRIGGER_OPTIONS : JOURNAL_DETAIL_TRIGGER_OPTIONS}
                    values={form.triggers}
                    onToggle={(value) => update({ triggers: toggle(form.triggers, value) })}
                  />
                </div>
              </Fold>
              <div className={styles.line}>
                <label htmlFor={memoId}>메모</label>
                <textarea
                  id={memoId}
                  maxLength={200}
                  value={form.memo}
                  placeholder="예: 회식 다음 날이라 피곤했어요"
                  className={styles.memo}
                  onChange={(event) => update({ memo: event.target.value })}
                />
              </div>
            </Fold>
          </fieldset>

          {message ? <p role="alert" className={styles.alert}>{message}</p> : null}
          <button type="button" className={styles.cta} disabled={isSubmitting || !ready} onClick={() => void submit()}>
            {isSubmitting ? <span><i className={styles.spin} aria-hidden />저장하고 있어요</span> : label}
          </button>
          <p className={styles.note}>
            저장한 기록은 나만 볼 수 있어요
            {mode === 'guest' ? (
              <small>
                이메일로 로그인하면 고른 내용이 이어져요.
                <br />
                소셜 로그인이나 새로고침을 하면 다시 골라야 해요.
              </small>
            ) : null}
          </p>
        </>
      )}

      {/* 첫 화면 칸 안에 두면 아래 구간에 가려져서 문서 맨 위에 띄운다. */}
      {mustAsk ? createPortal(
        <ConfirmModal
          open
          className={SOFT_DIALOG_CLASS}
          title={original ? '고친 내용이 있어요' : `${monthDay(date)}에는 이미 기록이 있어요`}
          message={`${monthDay(date)}로 옮기면 아직 저장하지 않은 내용은 지워져요.`}
          cancelLabel="돌아가기"
          confirmLabel="지우고 옮기기"
          onConfirm={() => openRecord(arrived)}
          onClose={goBack}
        />,
        document.body,
      ) : null}
    </div>
  );
}
