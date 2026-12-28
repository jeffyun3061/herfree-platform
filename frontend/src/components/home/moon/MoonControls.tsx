'use client';

import { cn } from '@/lib/cn';
import styles from './moon.module.css';

type Option<T> = { value: T; label: string; spoken?: string };

export function LineIcon({ path, className }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={path} />
    </svg>
  );
}
export const CHEVRON_LEFT = 'm15 6-6 6 6 6';
export const CHEVRON_RIGHT = 'm9 6 6 6-6 6';

/** 흰 칸이 미끄러지는 선택 버튼. 고르기 전에는 흰 칸이 없다. */
export function SlidingOptions<T extends string | number | boolean>({ label, options, value, onChange }: {
  label: string;
  options: Array<Option<T>>;
  value: T | null;
  onChange: (value: T) => void;
}) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div role="group" aria-label={label} className={styles.seg} style={{ ['--n' as string]: options.length, ['--i' as string]: Math.max(0, index) }}>
      {options.map((option) => (
        <button key={String(option.value)} type="button" aria-label={option.spoken} aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
      <i className={styles.thumb} data-empty={index < 0} aria-hidden />
    </div>
  );
}

export function SwitchRow({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className={styles.switch} onClick={() => onChange(!on)}>
      {label}
      <i aria-hidden />
    </button>
  );
}

/** 접었다 펴는 자리. 접힌 동안에는 안쪽 버튼에 초점이 가지 않는다. */
export function Fold({ open, id, children }: { open: boolean; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className={styles.fold} data-open={open}>
      <div>{children}</div>
    </div>
  );
}

export function ChipGroup({ label, options, values, onToggle, children }: {
  label: string;
  options: Array<Option<string>>;
  values: string[];
  onToggle: (value: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className={styles.chips}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={values.includes(option.value)} onClick={() => onToggle(option.value)}>
          {option.label}
        </button>
      ))}
      {children}
    </div>
  );
}

export function RoundArrow({ direction, label, disabled, onClick, className }: {
  direction: -1 | 1;
  label: string;
  disabled?: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className={cn(styles.arrow, className)}>
      <LineIcon path={direction < 0 ? CHEVRON_LEFT : CHEVRON_RIGHT} />
    </button>
  );
}
