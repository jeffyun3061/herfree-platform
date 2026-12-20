'use client';

import { cn } from '@/lib/cn';

/** 기록 양식 공통 조각 — 홈 체험 양식과 기록 화면이 같이 쓴다. */

const choiceTone = (selected: boolean) =>
  selected
    ? 'border-primary bg-primary font-semibold text-white'
    : 'border-[#E5DDCF] bg-transparent text-[#5C645A] hover:border-[#B9C4BC]';

type ChoiceProps = {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
};

export function SegmentButton({ selected, onClick, children }: ChoiceProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex min-h-11 flex-1 items-center justify-center rounded-[12px] border px-3 text-[13px] transition-colors',
        choiceTone(selected),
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
      className={cn(
        'min-h-10 rounded-[12px] border px-3.5 text-[13px] transition-colors',
        choiceTone(selected),
      )}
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
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-primary' : 'bg-[#DCD6C8]')}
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

export function SeverityScale({
  value,
  onSelect,
  disabled = false,
}: {
  value: number | null | undefined;
  onSelect: (severity: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex gap-1.5" role="group" aria-label="심각도">
      {SEVERITY_CELLS.map(([background, color], index) => {
        const severity = index + 1;
        const active = value === severity;
        return (
          <button
            key={severity}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(severity)}
            aria-pressed={active}
            className={cn(
              'flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] transition-shadow',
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
