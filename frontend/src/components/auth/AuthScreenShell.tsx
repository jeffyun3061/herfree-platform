'use client';

import Link from 'next/link';
import { BrandMark } from '@/components/brand/BrandMark';

type AuthScreenShellProps = {
  backHref?: string;
  title: string;
  subtitle: string;
  brandSize?: 'md' | 'lg';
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
  brandSize = 'lg',
  showBrand = true,
  notice,
  children,
}: AuthScreenShellProps) {
  return (
    <div className="min-h-[100dvh] bg-hf-page lg:min-h-[min(844px,calc(100vh-4rem))]">
      <div className="mx-auto flex min-h-[100dvh] w-full flex-col px-0 lg:max-w-[460px] pb-[max(2.75rem,calc(1rem+env(safe-area-inset-bottom)))] pt-[max(18px,env(safe-area-inset-top))] lg:min-h-[min(844px,calc(100vh-4rem))] lg:pb-11 lg:pt-6">
        <div className="px-5">
          <Link
            href={backHref}
            className="hf-auth-back relative inline-flex text-[24px] leading-none text-[#5C645A] transition-opacity hover:opacity-80"
            aria-label="이전 화면으로"
          >
            ‹
          </Link>
        </div>

        {notice ? <div className="px-5 pt-3">{notice}</div> : null}

        <div className={`flex flex-col items-center px-6 text-center ${showBrand ? 'pt-3 lg:pt-4' : 'pt-1'}`}>
          {showBrand ? <BrandMark variant="auth" size={brandSize} /> : null}
          <h1 className="hf-display mt-[18px] text-[23px] font-extrabold leading-tight tracking-[-0.01em] text-[#1E2621]">
            {title}
          </h1>
          <p className="mt-2 whitespace-pre-line text-[13px] leading-[1.7] text-[#6B7268]">{subtitle}</p>
        </div>

        <div className="px-6">{children}</div>
      </div>
    </div>
  );
}
