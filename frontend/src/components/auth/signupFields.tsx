'use client';

import { AuthField, type AuthFieldNote } from '@/components/auth/AuthField';
import {
  useAvailabilityCheck,
  type AvailabilityState,
} from '@/hooks/useAvailabilityCheck';
import { checkEmailAvailability, checkNicknameAvailability } from '@/lib/api/auth';
import { NICKNAME_MAX_LENGTH, validateEmail, validateSignupNickname } from '@/domain/auth/validate';

export const NICKNAME_HELPER = '커뮤니티에 보이는 이름이에요. 실명 대신 별명을 추천해요.';
export const REQUIRED_CONSENT_ERROR = '필수 항목에 모두 동의해 주세요.';

export function useEmailAvailability() {
  return useAvailabilityCheck({
    normalize: (value) => value.trim().toLowerCase(),
    validate: (value) => validateEmail(value.trim()),
    check: checkEmailAvailability,
    availableMessage: '사용할 수 있는 이메일이에요',
    unavailableMessage: '이미 가입된 이메일이에요. 로그인하거나 비밀번호 찾기를 이용해 주세요.',
  });
}

export function useNicknameAvailability() {
  return useAvailabilityCheck({
    normalize: (value) => value.trim(),
    validate: validateSignupNickname,
    check: checkNicknameAvailability,
    availableMessage: '사용할 수 있는 닉네임이에요',
    unavailableMessage: '사용할 수 없는 닉네임이에요. 다른 별명을 입력해 주세요.',
  });
}

export type AvailabilityCheck = ReturnType<typeof useAvailabilityCheck>;

/** 확인 결과를 칸 아래 문구로. 결과가 지금 입력값의 것이 아니면 아무것도 안 보인다. */
export function availabilityNote(
  state: AvailabilityState,
  value: string,
  normalize: (value: string) => string,
): AuthFieldNote {
  if (state.status === 'idle' || state.key !== normalize(value)) return null;
  if (state.status === 'checking') return { tone: 'muted', text: '확인하고 있어요…' };
  if (!state.message) return null;
  if (state.status === 'available') return { tone: 'ok', text: state.message };
  if (state.status === 'error') return { tone: 'muted', text: state.message };
  return { tone: 'error', text: state.message };
}

/** 빠진 칸으로 화면을 옮기고 포커스한다. */
export function focusField(id: string): void {
  if (typeof document === 'undefined') return;
  const element = document.getElementById(id);
  if (!element) return;
  element.scrollIntoView({ block: 'center', behavior: 'smooth' });
  element.focus({ preventScroll: true });
}

type SignupNicknameFieldProps = {
  id: string;
  value: string;
  check: AvailabilityCheck;
  onChange: (value: string) => void;
  helper?: React.ReactNode;
};

export function SignupNicknameField({ id, value, check, onChange, helper }: SignupNicknameFieldProps) {
  return (
    <AuthField
      id={id}
      label="닉네임"
      required
      type="text"
      autoComplete="nickname"
      placeholder="커뮤니티에 보일 별명"
      maxLength={NICKNAME_MAX_LENGTH}
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
        check.change(e.target.value);
      }}
      onBlur={() => {
        if (value.trim()) void check.ensure(value);
      }}
      ok={check.isAvailableFor(value)}
      note={availabilityNote(check.state, value, check.normalize)}
      reserveNote
      helperFirst
      helper={helper}
    />
  );
}
