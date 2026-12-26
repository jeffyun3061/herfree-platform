'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { safeInternalReturnPath } from '@/domain/auth/returnPath';
import { authHrefWithFrom } from '@/domain/auth/loginReason';
import {
  SIGNUP_CONSENT_INITIAL,
  firstMissingRequiredConsent,
  toSignupAgreementPayload,
  type SignupConsentState,
} from '@/domain/auth/signupConsent';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { AuthScreenShell } from '@/components/auth/AuthScreenShell';
import { AUTH_SUBMIT_CLASS, AUTH_TEXT_LINK_CLASS } from '@/components/auth/AuthScreenParts';
import { SIGNUP_CONSENT_INPUT_IDS, SignupAgreementFields } from '@/components/auth/SignupAgreementFields';
import {
  NICKNAME_HELPER,
  REQUIRED_CONSENT_ERROR,
  SignupNicknameField,
  focusField,
  useNicknameAvailability,
} from '@/components/auth/signupFields';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { getErrorMessage, isApiError } from '@/lib/api/client';

const NICKNAME_ID = 'oauth-signup-nickname';

function resolveReturnUrl(from: string | null): string {
  return safeInternalReturnPath(from, '/journal');
}

function OAuthSignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { completeOAuthProfile } = useAuth();
  const profileCompletionToken = searchParams.get('token') ?? '';
  const fromParam = searchParams.get('from');
  const loginHref = authHrefWithFrom('/login', fromParam);
  const [nickname, setNickname] = useState('');
  const [consents, setConsents] = useState<SignupConsentState>(SIGNUP_CONSENT_INITIAL);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const nicknameCheck = useNicknameAvailability();

  useEffect(() => {
    if (isSubmitting || !pendingFocus) return;
    focusField(pendingFocus);
    setPendingFocus(null);
  }, [isSubmitting, pendingFocus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (!profileCompletionToken) {
      setError('소셜 가입을 이어서 진행할 수 없습니다. 다시 로그인해 주세요.');
      return;
    }

    const nicknameFormatOk = nicknameCheck.validateNow(nickname);
    const missingConsent = firstMissingRequiredConsent(consents);
    setConsentError(missingConsent ? REQUIRED_CONSENT_ERROR : null);
    if (!nicknameFormatOk || nicknameCheck.isUnavailableFor(nickname)) return focusField(NICKNAME_ID);
    if (missingConsent) return focusField(SIGNUP_CONSENT_INPUT_IDS[missingConsent]);

    setIsSubmitting(true);
    try {
      const status = await nicknameCheck.ensure(nickname);
      if (status !== 'available') return setPendingFocus(NICKNAME_ID);

      await completeOAuthProfile(profileCompletionToken, nickname.trim(), toSignupAgreementPayload(consents));
      router.replace(resolveReturnUrl(fromParam));
    } catch (err) {
      if (isApiError(err) && err.status === 409 && err.message.includes('닉네임')) {
        nicknameCheck.markUnavailable(nickname, '이미 사용 중인 닉네임이에요. 다른 별명을 입력해 주세요.');
        return setPendingFocus(NICKNAME_ID);
      }
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!profileCompletionToken) {
    return (
      <AuthScreenShell
        backHref={loginHref}
        title="프로필 설정"
        subtitle="소셜 가입을 이어서 진행할 수 없습니다."
        showBrand={false}
      >
        <div className="mt-8">
          <ErrorMessage message="소셜 가입을 이어서 진행할 수 없습니다. 다시 로그인해 주세요." className="!rounded-hf-m" />
          <AuthEntryLink href={loginHref} className={`mt-3 ${AUTH_TEXT_LINK_CLASS}`}>
            로그인 화면으로
          </AuthEntryLink>
        </div>
      </AuthScreenShell>
    );
  }

  return (
    <AuthScreenShell
      backHref={loginHref}
      title="거의 다 됐어요"
      subtitle="커뮤니티에 보일 닉네임과 약관 동의만 남았어요."
      showBrand={false}
    >
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="mt-7">
        <fieldset disabled={isSubmitting} className="flex min-w-0 flex-col gap-5">
        <SignupNicknameField
          id={NICKNAME_ID}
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
            setConsentError(null);
          }}
          error={consentError}
        />

        {error && <ErrorMessage message={error} className="!rounded-hf-m" />}
        <Button type="submit" fullWidth size="lg" className={AUTH_SUBMIT_CLASS} disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
          {isSubmitting ? '가입 중…' : '가입하기'}
        </Button>
        </fieldset>
      </form>
    </AuthScreenShell>
  );
}

export default function OAuthSignupPage() {
  return (
    <Suspense fallback={null}>
      <OAuthSignupForm />
    </Suspense>
  );
}
