'use client';

import Link from 'next/link';
import {
  isAllSignupConsentChecked,
  setAllSignupConsent,
  type SignupConsentState,
} from '@/domain/auth/signupConsent';
import { cn } from '@/lib/cn';

type SignupAgreementFieldsProps = {
  value: SignupConsentState;
  onChange: (next: SignupConsentState) => void;
  /** 필수 동의가 빠졌을 때 카드 아래 빨간 문구 */
  error?: string | null;
};

/** 체크박스 id — 가입하기를 눌렀을 때 빠진 필수 항목으로 포커스를 옮기는 데 쓴다. */
export const SIGNUP_CONSENT_INPUT_IDS: Record<keyof SignupConsentState, string> = {
  agreeTerms: 'signup-agree-terms',
  agreePrivacy: 'signup-agree-privacy',
  agreeAge: 'signup-agree-age',
  agreeMarketing: 'signup-agree-marketing',
};

const ROWS: Array<{
  key: keyof SignupConsentState;
  required: boolean;
  label: string;
  href?: string;
  viewLabel?: string;
}> = [
  { key: 'agreeTerms', required: true, label: '이용약관', href: '/terms', viewLabel: '이용약관 보기' },
  { key: 'agreePrivacy', required: true, label: '개인정보처리방침', href: '/privacy', viewLabel: '개인정보처리방침 보기' },
  { key: 'agreeAge', required: true, label: '만 14세 이상이에요' },
  { key: 'agreeMarketing', required: false, label: '마케팅 정보 받기' },
];

const CHECKBOX_CLASS = 'h-5 w-5 shrink-0 cursor-pointer accent-[#0B3B36]';

export function SignupAgreementFields({ value, onChange, error }: SignupAgreementFieldsProps) {
  const allAgreed = isAllSignupConsentChecked(value);
  const errorId = error ? 'signup-agree-error' : undefined;

  return (
    <div>
      <fieldset
        className={cn(
          'rounded-[16px] border bg-hf-card px-4 py-1 shadow-card',
          error ? 'border-red-300' : 'border-[#ECE5D8]',
        )}
        aria-describedby={errorId}
      >
        <legend className="sr-only">약관 동의</legend>
        <label className="flex min-h-[52px] items-center gap-3 border-b border-[#ECE5D8] text-[15px] font-bold text-[#15201D]">
          <input
            type="checkbox"
            checked={allAgreed}
            onChange={(e) => onChange(setAllSignupConsent(e.target.checked))}
            className={CHECKBOX_CLASS}
          />
          전체 동의하기
        </label>
        <ul>
          {ROWS.map((row, index) => (
            <li
              key={row.key}
              className={cn('flex min-h-[48px] items-center gap-3', index > 0 && 'border-t border-[#F1ECE2]')}
            >
              <label className="flex min-w-0 flex-1 items-center gap-3 py-2 text-[14px] text-[#1E2621]">
                <input
                  id={SIGNUP_CONSENT_INPUT_IDS[row.key]}
                  type="checkbox"
                  checked={value[row.key]}
                  onChange={(e) => onChange({ ...value, [row.key]: e.target.checked })}
                  aria-invalid={Boolean(error) && row.required && !value[row.key] ? true : undefined}
                  className={CHECKBOX_CLASS}
                />
                <span
                  className={cn(
                    'w-7 shrink-0 text-[12.5px] font-bold',
                    row.required ? 'text-[#0B3B36]' : 'text-[#8A9088]',
                  )}
                >
                  {row.required ? '필수' : '선택'}
                </span>
                <span className="min-w-0">{row.label}</span>
              </label>
              {row.href ? (
                <Link
                  href={row.href}
                  target="_blank"
                  rel="noopener"
                  aria-label={`${row.viewLabel} (새 창)`}
                  className="shrink-0 py-2 pl-2 text-[12.5px] text-[#6B7268] underline underline-offset-2"
                >
                  보기
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      </fieldset>
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-[12.5px] text-red-600">
          {error}
        </p>
      ) : null}
      <p className="mt-2.5 flex items-start gap-1.5 break-keep text-[12px] leading-[1.55] text-[#6B7268]">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-[2px] shrink-0" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" strokeLinecap="round" />
        </svg>
        건강정보 처리·통계 활용 동의는 개인일지를 처음 쓸 때 따로 여쭤봐요.
      </p>
    </div>
  );
}
