'use client';

import Link from 'next/link';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { BrandMark } from '@/components/brand/BrandMark';

type AuthScreenShellProps = {
  backHref?: string;
  title: string;
  subtitle: string;
  /** false면 큰 로고를 숨겨 화면을 짧게(회원가입). */
  showBrand?: boolean;
  /** 로고 위 맨 윗줄 안내(다른 화면에서 넘어온 이유 등). */
  notice?: React.ReactNode;
  children: React.ReactNode;
};

export function AuthScreenShell({
  backHref = '/',
  title,
  subtitle,
  showBrand = true,
  notice,
  children,
}: AuthScreenShellProps) {
  return (
    <div className="min-h-[100dvh] bg-hf-page lg:min-h-[min(844px,calc(100vh-4rem))]">
      <div className="mx-auto flex min-h-[100dvh] w-full flex-col px-0 lg:max-w-[460px] pb-[max(2.75rem,calc(1rem+env(safe-area-inset-bottom)))] pt-[max(12px,env(safe-area-inset-top))] lg:min-h-[min(844px,calc(100vh-4rem))] lg:pb-11 lg:pt-6">
        <div className="px-5">
          <Link
            href={backHref}
            className="-ml-3 flex h-11 w-11 items-center justify-center rounded-full text-[#1E2621] transition-colors hover:bg-[#F4EEE3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            aria-label="이전 화면으로"
          >
            <ChevronRightIcon className="h-5 w-5 rotate-180" />
          </Link>
        </div>

        {notice ? <div className="px-5 pt-3">{notice}</div> : null}

        <div className={`flex flex-col items-center px-6 text-center ${notice ? 'pt-6' : 'pt-1'}`}>
          {showBrand ? <BrandMark variant="auth" size="sm" /> : null}
          <h1 className="hf-display mt-4 break-keep text-[26px] font-bold leading-[1.35] tracking-[-0.01em] text-[#1E2621]">
            {title}
          </h1>
          <p className="mt-2 whitespace-pre-line break-keep text-[14px] leading-[1.7] text-[#5C645A]">{subtitle}</p>
        </div>

        <div className="px-6">{children}</div>
      </div>
    </div>
  );
}
