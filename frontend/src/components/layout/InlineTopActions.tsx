'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MobileMenu } from '@/components/layout/MobileMenu';
import { ShellMenuIcon, ShellSearchIcon, ShellUserIcon } from '@/components/layout/ShellTopIcons';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/cn';

const iconButtonBase = 'flex h-9 w-9 items-center justify-center';

export function InlineTopActions({
  className = '',
  variant = 'default',
}: {
  className?: string;
  variant?: 'default' | 'onDark';
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { isLoggedIn, isReady } = useAuth();
  const inkClass = variant === 'onDark' ? 'text-white' : 'text-[#3C443E]';
  const iconButtonClass = cn(iconButtonBase, inkClass, variant === 'default' && 'hf-btn hf-btn-light rounded-full');
  const loginClass = cn(
    'flex h-9 items-center rounded-full border px-4 text-[13px] font-semibold',
    variant === 'onDark' ? 'border-white/40 text-white' : 'hf-btn hf-btn-light text-[#1E2621]',
  );

  return (
    <>
      <div className={`flex h-9 shrink-0 items-center gap-2 ${inkClass} ${className}`}>
        {!isReady ? (
          <>
            <Link href="/community/search" aria-label="통합 검색" title="통합 검색" className={iconButtonClass}>
              <ShellSearchIcon />
            </Link>
            <Link
              href="/login"
              aria-label="로그인"
              title="로그인"
              className={loginClass}
            >
              로그인
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="메뉴"
              title="메뉴"
              className={iconButtonClass}
            >
              <ShellMenuIcon />
            </button>
          </>
        ) : (
          <>
            <Link href="/community/search" aria-label="통합 검색" title="통합 검색" className={iconButtonClass}>
              <ShellSearchIcon />
            </Link>
            {isLoggedIn ? (
              <Link href="/mypage" aria-label="마이페이지" title="마이페이지" className={iconButtonClass}>
                <ShellUserIcon />
              </Link>
            ) : (
              <Link
                href="/login"
                aria-label="로그인"
                title="로그인"
                className={loginClass}
              >
                로그인
              </Link>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="메뉴"
              title="메뉴"
              className={iconButtonClass}
            >
              <ShellMenuIcon />
            </button>
          </>
        )}
      </div>
      {isReady ? <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} /> : null}
    </>
  );
}
