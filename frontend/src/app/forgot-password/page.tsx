'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthScreenShell } from '@/components/auth/AuthScreenShell';
import { AUTH_FIELD_CLASS, AUTH_SUBMIT_CLASS, AUTH_TEXT_LINK_CLASS } from '@/components/auth/AuthScreenParts';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { EMAIL_MAX_LENGTH, validateEmail } from '@/domain/auth/validate';
import { requestPasswordReset } from '@/lib/api/auth';
import { getErrorMessage } from '@/lib/api/client';
import { OPERATOR_CONTACT_EMAIL, operatorContactMailtoHref } from '@/domain/site/contact';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailError = validateEmail(email);
    if (emailError) {
      setFieldError(emailError);
      return;
    }
    setFieldError(null);
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);
    try {
      const message = await requestPasswordReset({ email: email.trim() });
      setSuccessMessage(message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      backHref="/login"
      title="비밀번호 재설정"
      subtitle="가입한 이메일로 재설정 링크를 보내 드려요."
      showBrand={false}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6">
          <Input
            label="이메일"
            type="email"
            required
            autoComplete="email"
            placeholder="이메일을 입력해 주세요"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={EMAIL_MAX_LENGTH}
            error={fieldError ?? undefined}
            className={AUTH_FIELD_CLASS}
          />

          {successMessage && (
            <div
              className="mt-4 break-keep rounded-hf-m bg-[#E6F1EC] px-4 py-3 text-[14px] leading-[1.6] text-[#0B3B36]"
              role="status"
            >
              {successMessage}
              <p className="mt-1.5 text-[12px] text-[#44534B]">
                재설정 링크는 일정 시간이 지나면 만료됩니다. 링크가 만료되면 다시 요청해 주세요.
              </p>
            </div>
          )}

          {error && (
            <div className="mt-4">
              <ErrorMessage message={error} className="!rounded-hf-m" />
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            size="lg"
            className={`mt-4 ${AUTH_SUBMIT_CLASS}`}
            disabled={!email.trim() || isSubmitting}
          >
            {isSubmitting ? '요청 중…' : '재설정 링크 받기'}
          </Button>
          <p className="mt-3 break-keep text-[12px] leading-[1.7] text-[#666D64]">
            보안을 위해 가입 여부는 화면에 표시하지 않아요. 메일이 오지 않으면 스팸함과 입력한 이메일을 확인해 주세요.
          </p>
      </form>

      <Link href="/login" className={`mt-4 ${AUTH_TEXT_LINK_CLASS}`}>
        로그인으로 돌아가기
      </Link>

      <div className="mt-6 border-t border-[#E2DACB] pt-5">
        <p className="text-[14px] font-bold text-[#1E2621]">가입 이메일이 기억나지 않나요?</p>
        <p className="mt-1 break-keep text-[14px] leading-[1.7] text-[#5C645A]">
          계정 보호를 위해 이메일을 바로 알려드리지는 않아요. 가입 경로와 예상 이메일을 정리해{' '}
          <a href={operatorContactMailtoHref()} className="font-medium text-[#15695E] underline underline-offset-2">
            {OPERATOR_CONTACT_EMAIL}
          </a>
          로 문의해 주세요.
        </p>
      </div>
    </AuthScreenShell>
  );
}
