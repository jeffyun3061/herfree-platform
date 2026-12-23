import { PRODROMAL_OPTIONS, STRESS_OPTIONS, TRIGGER_OPTIONS } from '@/domain/journal/types';

/**
 * Journal input vocabulary is defined once per frontend feature.
 * A screen can intentionally show a subset, but it must not copy labels or codes.
 */
export const JOURNAL_DETAIL_STRESS_OPTIONS = STRESS_OPTIONS;

// "없었음" is a summary value, not an answer shown after the user enables prodromal symptoms.
export const JOURNAL_DETAIL_PRODROMAL_OPTIONS = PRODROMAL_OPTIONS.filter(
  (option) => option.value !== 'NONE',
);

export const JOURNAL_DETAIL_PRODROMAL_VALUES = new Set(
  JOURNAL_DETAIL_PRODROMAL_OPTIONS.map((option) => option.value),
);

const TRIGGER_DISPLAY_ORDER = [
  'SLEEP_DEFICIT',
  'OVERWORK',
  'STRESS',
  'ALCOHOL',
  'HIGH_EXERCISE',
  'MENSTRUATION',
  'LOW_IMMUNITY',
  'SEXUAL_ACTIVITY',
  'UNKNOWN',
];

export const JOURNAL_DETAIL_TRIGGER_OPTIONS = TRIGGER_DISPLAY_ORDER.flatMap((value) =>
  TRIGGER_OPTIONS.filter((option) => option.value === value),
);

/** 로그인 전 홈 체험 양식 — 공개 화면이라 성관계 항목은 로그인 후에만 보여준다. */
export const JOURNAL_TRY_TRIGGER_OPTIONS = JOURNAL_DETAIL_TRIGGER_OPTIONS.filter(
  (option) => option.value !== 'SEXUAL_ACTIVITY',
);
