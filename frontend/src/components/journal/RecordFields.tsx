'use client';

import { JournalIcon } from '@/components/journal/JournalIcon';
import type { JournalIconName } from '@/domain/assets/static';
import { cn } from '@/lib/cn';

/** 기록 양식 공통 조각 — 홈 체험 양식과 기록 화면이 같이 쓴다. 누르는 자리는 모두 44px 이상. */

/** 직접 입력 칸·메모 칸. 16px보다 작으면 아이폰이 화면을 확대한다. */
export const RECORD_INPUT_CLASS =
  'break-keep rounded-hf-m border border-[#CCC3B2] bg-hf-card px-3.5 text-[16px] text-[#1E2621] outline-none placeholder:text-[#757C73] focus:border-primary';

const choiceTone = (selected: boolean) =>
  selected
    ? 'border-primary bg-primary font-bold text-white'
    : 'border-[#CCC3B2] bg-transparent text-[#1E2621] hover:border-primary';

const FOCUS_CLASS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

type ChoiceProps = {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

/** 얇은 선으로 나눈 양식 한 구역 */
export function RecordSection({ title, note, action, first = false, children }: {
  title: React.ReactNode;
  note?: string;
  /** 제목 오른쪽 스위치 */
  action?: React.ReactNode;
  first?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className={cn('py-5', !first && 'border-t border-[#E2DACB]')}>
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="text-[16px] font-bold leading-[1.5] text-[#1E2621]">{title}</h2>
        {action ?? (note ? <span className="shrink-0 text-[12px] text-[#666D64]">{note}</span> : null)}
      </div>
      {children}
    </section>
  );
}

export function FieldLabel({ children, icon, className }: { children: React.ReactNode; icon?: JournalIconName; className?: string }) {
  return (
    <p className={cn('mb-2 flex items-center gap-2 text-[14px] leading-[1.5] text-[#5C645A]', className)}>
      {icon ? <JournalIcon name={icon} size={20} /> : null}
      <span>{children}</span>
    </p>
  );
}

const MAX_SLEEP_HOURS = 12;

export function SleepSlider({ hours, onChange }: { hours: number; onChange: (hours: number) => void }) {
  const percent = (hours / MAX_SLEEP_HOURS) * 100;
  return (
    <div className="mt-3">
      <FieldLabel icon="moon" className="!mb-0">
        수면 시간 <strong className="font-bold text-[#1E2621]">{hours}시간</strong>
      </FieldLabel>
      <input
        type="range"
        min={0}
        max={MAX_SLEEP_HOURS}
        value={hours}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label="수면 시간"
        aria-valuetext={`${hours}시간`}
        className="hf-range"
        style={{ ['--hf-range-fill' as string]: `linear-gradient(to right, #0B3B36 ${percent}%, #E9E2D4 ${percent}%)` }}
      />
    </div>
  );
}

export function SegmentButton({ selected, onClick, children }: ChoiceProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex min-h-12 flex-1 items-center justify-center rounded-hf-m border px-3 text-[14px] transition-colors',
        FOCUS_CLASS,
        choiceTone(selected),
        selected && 'hf-btn',
      )}
    >
      {children}
    </button>
  );
}

export function ChipButton({ selected, onClick, children }: ChoiceProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn('min-h-11 rounded-hf-m border px-4 text-[14px] transition-colors', FOCUS_CLASS, choiceTone(selected), selected && 'hf-btn')}
    >
      {children}
    </button>
  );
}

export function ToggleSwitch({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full transition-colors before:absolute before:-inset-2',
        FOCUS_CLASS,
        on ? 'bg-primary' : 'bg-[#CFC8B8]',
      )}
    >
      <span
        className={cn(
          'absolute left-[3px] top-[3px] h-[22px] w-[22px] rounded-full bg-hf-card shadow-[0_1px_3px_rgba(20,30,25,.25)] transition-transform',
          on && 'translate-x-5',
        )}
      />
    </button>
  );
}

const SEVERITY_CELLS: Array<[string, string]> = [
  ['#FBE3DA', '#7A2E12'],
  ['#F4C3B1', '#7A2E12'],
  ['#EA9C7F', '#4A1B0C'],
  ['#DD6E48', '#FFFFFF'],
  ['#CF5B36', '#FFFFFF'],
];

export function SeverityScale({ value, onSelect }: { value: number | null | undefined; onSelect: (severity: number) => void }) {
  return (
    <div className="flex gap-1.5" role="group" aria-label="심각도">
      {SEVERITY_CELLS.map(([background, color], index) => {
        const severity = index + 1;
        const active = value === severity;
        return (
          <button
            key={severity}
            type="button"
            onClick={() => onSelect(severity)}
            aria-pressed={active}
            className={cn(
              'flex h-12 flex-1 items-center justify-center rounded-hf-m text-[14px] transition-shadow',
              FOCUS_CLASS,
              active ? 'font-extrabold shadow-[inset_0_0_0_2px_#1E2621]' : 'font-medium',
            )}
            style={{ background, color }}
          >
            {severity}
          </button>
        );
      })}
    </div>
  );
}
