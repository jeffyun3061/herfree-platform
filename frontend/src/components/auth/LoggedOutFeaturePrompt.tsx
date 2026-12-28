'use client';

import Link from 'next/link';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { SubpageTitleRow } from '@/components/mypage/MyPageSubpage';

function LockIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F0C778" strokeWidth="2" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

type LoggedOutFeaturePromptProps = {
  title: string;
  subtitle: string;
  body: string;
  signupFrom: string;
  headerActions?: React.ReactNode;
  showHeaderActions?: boolean;
  /** 안쪽 화면이면 뒤로 갈 곳. 공용 머리줄 대신 뒤로 가기 + 제목 한 줄을 보인다. */
  backHref?: string;
};

export function LoggedOutFeaturePrompt({
  title,
  subtitle,
  body,
  signupFrom,
  headerActions,
  showHeaderActions = false,
  backHref,
}: LoggedOutFeaturePromptProps) {
  return (
    <div className="flex min-h-[calc(100dvh-5rem)] flex-col pb-10">
      {backHref ? (
        <div className="hf-page-top hf-page-x">
          <SubpageTitleRow title={title} backHref={backHref} />
          <p className="break-keep pt-4 text-[14px] leading-[1.6] text-[#5C645A]">{subtitle}</p>
        </div>
      ) : (
        <ScreenHeader
          title={title}
          subtitle={subtitle}
          titleAs="h2"
          actions={showHeaderActions ? (headerActions ?? undefined) : false}
        />
      )}

      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="mb-[18px] flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#0B3B36]">
          <LockIcon />
        </div>
        <p className="text-[16px] font-bold text-[#15201D]">회원만 이용할 수 있어요</p>
        <p className="mt-2 max-w-[280px] break-keep text-[14px] leading-[1.6] text-[#5C645A]">{body}</p>
        <Link
          href={`/login?from=${encodeURIComponent(signupFrom)}`}
          className="hf-btn hf-btn-dark mt-6 whitespace-nowrap rounded-hf-m bg-primary px-8 py-3.5 text-[16px] font-bold text-white"
        >
          로그인하기
        </Link>
        <Link href="/" className="mt-2 flex min-h-11 items-center px-3 text-[14px] text-[#5C645A]">
          ← 처음으로
        </Link>
      </div>
    </div>
  );
}
