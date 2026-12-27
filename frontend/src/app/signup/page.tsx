'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SIGNUP_LOGIN_FAILED, useAuth } from '@/hooks/useAuth';
import { safeInternalReturnPath } from '@/domain/auth/returnPath';
import { authHrefWithFrom } from '@/domain/auth/loginReason';
import {
  SIGNUP_CONSENT_INITIAL,
  firstMissingRequiredConsent,
  toSignupAgreementPayload,
  type SignupConsentState,
} from '@/domain/auth/signupConsent';
import {
  PASSWORD_MAX_LENGTH,
  validateEmail,
  validatePassword,
} from '@/domain/auth/validate';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { AuthScreenShell } from '@/components/auth/AuthScreenShell';
import { AUTH_SUBMIT_CLASS } from '@/components/auth/AuthScreenParts';
import { AuthField } from '@/components/auth/AuthField';
import { PasswordChecklist } from '@/components/auth/PasswordChecklist';
import { SIGNUP_CONSENT_INPUT_IDS, SignupAgreementFields } from '@/components/auth/SignupAgreementFields';
import { SocialLoginSection } from '@/components/auth/SocialLoginButtons';
import {
  NICKNAME_HELPER,
  REQUIRED_CONSENT_ERROR,
  SignupNicknameField,
  availabilityNote,
  focusField,
  useEmailAvailability,
  useNicknameAvailability,
} from '@/components/auth/signupFields';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { getErrorMessage, isApiError } from '@/lib/api/client';

const IDS = {
  email: 'signup-email',
  password: 'signup-password',
  passwordConfirm: 'signup-password-confirm',
  nickname: 'signup-nickname',
} as const;

type FieldKey = keyof typeof IDS;
type FieldErrors = Partial<Record<FieldKey | 'consent', string>>;

const PASSWORD_MISMATCH = '비밀번호가 일치하지 않아요.';

function resolveReturnUrl(from: string | null): string {
  return safeInternalReturnPath(from, '/journal');
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromParam = searchParams.get('from');
  const returnUrl = resolveReturnUrl(fromParam);
  const { signup } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [confirmTouched, setConfirmTouched] = useState(false);
  const [nickname, setNickname] = useState('');
  const [consents, setConsents] = useState<SignupConsentState>(SIGNUP_CONSENT_INITIAL);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 제출 중에는 양식을 잠그므로(fieldset disabled), 오류 칸 포커스는 잠금이 풀린 뒤에 옮긴다.
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);

  useEffect(() => {
    if (isSubmitting || !pendingFocus) return;
    focusField(pendingFocus);
    setPendingFocus(null);
  }, [isSubmitting, pendingFocus]);

  const emailCheck = useEmailAvailability();
  const nicknameCheck = useNicknameAvailability();

  const clearFieldError = (key: FieldKey | 'consent') => {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const confirmMatches = passwordConfirm !== '' && passwordConfirm === password;
  const confirmError =
    fieldErrors.passwordConfirm ??
    (confirmTouched && passwordConfirm !== '' && passwordConfirm !== password ? PASSWORD_MISMATCH : undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    const trimmedEmail = email.trim();
    const errors: FieldErrors = {};
    const emailError = validateEmail(trimmedEmail);
    if (emailError) errors.email = emailError;
    const passwordError = validatePassword(password);
    if (passwordError) errors.password = passwordError;
    else if (password !== passwordConfirm) {
      errors.passwordConfirm = passwordConfirm ? PASSWORD_MISMATCH : '비밀번호를 한 번 더 입력해 주세요.';
    }
    const missingConsent = firstMissingRequiredConsent(consents);
    if (missingConsent) errors.consent = REQUIRED_CONSENT_ERROR;
    setFieldErrors(errors);

    // 닉네임 형식 오류는 확인 훅이 칸 아래에 바로 표시한다.
    const nicknameFormatOk = nicknameCheck.validateNow(nickname);

    // 화면 순서대로 첫 문제 칸: 형식 오류 → 이미 '사용할 수 없음'으로 확인된 값 → 필수 동의.
    if (errors.email) return focusField(IDS.email);
    if (emailCheck.isUnavailableFor(email)) return focusField(IDS.email);
    if (errors.password) return focusField(IDS.password);
    if (errors.passwordConfirm) return focusField(IDS.passwordConfirm);
    if (!nicknameFormatOk || nicknameCheck.isUnavailableFor(nickname)) return focusField(IDS.nickname);
    if (missingConsent) return focusField(SIGNUP_CONSENT_INPUT_IDS[missingConsent]);

    setIsSubmitting(true);
    try {
      const [emailStatus, nicknameStatus] = await Promise.all([
        emailCheck.ensure(email),
        nicknameCheck.ensure(nickname),
      ]);
      if (emailStatus !== 'available') return setPendingFocus(IDS.email);
      if (nicknameStatus !== 'available') return setPendingFocus(IDS.nickname);

      await signup({
        email: trimmedEmail,
        password,
        nickname: nickname.trim(),
        ...toSignupAgreementPayload(consents),
      });
      router.replace(returnUrl);
    } catch (err) {
      if (isApiError(err) && err.code === SIGNUP_LOGIN_FAILED) {
        const reason = err.status === 429 ? 'signup_done_wait' : 'signup_done';
        router.replace(`/login?from=${encodeURIComponent(returnUrl)}&reason=${reason}`);
        return;
      }
      if (isApiError(err) && err.status === 409) {
        if (err.message.includes('닉네임')) {
          nicknameCheck.markUnavailable(nickname, '이미 사용 중인 닉네임이에요. 다른 별명을 입력해 주세요.');
          return setPendingFocus(IDS.nickname);
        }
        emailCheck.markUnavailable(email, '이미 가입된 이메일이에요. 로그인하거나 비밀번호 찾기를 이용해 주세요.');
        return setPendingFocus(IDS.email);
      }
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const emailNote = fieldErrors.email
    ? ({ tone: 'error', text: fieldErrors.email } as const)
    : availabilityNote(emailCheck.state, email, emailCheck.normalize);

  return (
    <AuthScreenShell
      backHref="/"
      title="헤르프리 시작하기"
      subtitle={'이메일과 닉네임만 있으면 돼요.\n실명·전화번호는 묻지 않아요.'}
      showBrand={false}
    >
      <SocialLoginSection
        returnUrl={returnUrl}
        mode="signup"
        order="social-first"
        dividerLabel="또는 이메일로 가입"
        className="mt-6"
      />

      <form noValidate onSubmit={(e) => void handleSubmit(e)}>
        {/* 확인·가입 요청 중에는 입력과 동의를 바꾸지 못하게 잠근다(보낸 값과 화면 값이 달라지지 않도록). */}
        <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col gap-5">
        <AuthField
          id={IDS.email}
          label="이메일"
          required
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="이메일을 입력해 주세요"
          maxLength={254}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            emailCheck.change(e.target.value);
            clearFieldError('email');
            setError(null);
          }}
          onBlur={() => {
            if (email.trim()) void emailCheck.ensure(email);
          }}
          ok={emailCheck.isAvailableFor(email)}
          note={emailNote}
          reserveNote
        />

        <AuthField
          id={IDS.password}
          label="비밀번호"
          required
          type="password"
          autoComplete="new-password"
          placeholder="비밀번호를 입력해 주세요"
          maxLength={PASSWORD_MAX_LENGTH}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearFieldError('password');
            clearFieldError('passwordConfirm');
            setError(null);
          }}
          note={fieldErrors.password ? { tone: 'error', text: fieldErrors.password } : null}
          helper={<PasswordChecklist password={password} />}
        />

        <AuthField
          id={IDS.passwordConfirm}
          label="비밀번호 확인"
          required
          type="password"
          autoComplete="new-password"
          placeholder="비밀번호를 한 번 더 입력해 주세요"
          maxLength={PASSWORD_MAX_LENGTH}
          value={passwordConfirm}
          onChange={(e) => {
            setPasswordConfirm(e.target.value);
            clearFieldError('passwordConfirm');
            setError(null);
          }}
          onBlur={() => setConfirmTouched(true)}
          ok={confirmMatches && !confirmError}
          note={confirmError ? { tone: 'error', text: confirmError } : null}
          reserveNote
        />

        <SignupNicknameField
          id={IDS.nickname}
          value={nickname}
          check={nicknameCheck}
          onChange={(value) => {
            setNickname(value);
            setError(null);
          }}
          helper={NICKNAME_HELPER}
        />

        <SignupAgreementFields
          value={consents}
          onChange={(next) => {
            setConsents(next);
            clearFieldError('consent');
          }}
          error={fieldErrors.consent}
        />

        {error && <ErrorMessage message={error} className="!rounded-hf-m" />}

        <Button type="submit" fullWidth size="lg" className={AUTH_SUBMIT_CLASS} disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
          {isSubmitting ? '가입 중…' : '가입하기'}
        </Button>
        <p className="text-center text-[14px] text-[#5C645A]">
          이미 계정이 있나요?{' '}
          <AuthEntryLink href={authHrefWithFrom('/login', fromParam)} className="inline-flex min-h-11 items-center px-1 font-bold text-[#0B3B36] underline underline-offset-4">
            로그인
          </AuthEntryLink>
        </p>
        </fieldset>
      </form>
    </AuthScreenShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
