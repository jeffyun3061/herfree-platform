'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { cn } from '@/lib/cn';

type CommunityGuestPostPanelProps = {
  boardLabel?: string;
  loginFrom?: string;
  className?: string;
  unavailable?: boolean;
};

export function CommunityGuestPostPanel({
  boardLabel,
  loginFrom: loginFromProp,
  className,
  unavailable = false,
}: CommunityGuestPostPanelProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const loginFrom =
    loginFromProp ??
    encodeURIComponent(pathname + (searchParams.toString() ? `?${searchParams.toString()}` : ''));

  const boardPhrase = boardLabel ? `${boardLabel}은` : '커뮤니티 글은';

  return (
    <section
      className={cn('rounded-hf-l bg-[#0B3B36] px-5 pb-5 pt-6 text-white', className)}
      aria-labelledby="community-guest-post-lock-title"
    >
      <h2
        id="community-guest-post-lock-title"
        className="hf-display break-keep text-[20px] font-bold leading-[1.4] tracking-[-0.01em]"
      >
        {unavailable ? <>로그인이 필요하거나 <br />글을 볼 수 없습니다</> : <>{boardPhrase} <br />로그인한 회원만 볼 수 있어요</>}
      </h2>

      <div className="mt-2 break-keep text-[14px] leading-[1.6] text-white/80">
        {unavailable ? (
          <>
            <p>로그인 후 다시 확인해 주세요.</p>
            <p>삭제되었거나 권한이 없는 글은 볼 수 없습니다.</p>
          </>
        ) : (
          <>
            <p>익명으로 안전하게 이야기를 나눌 수 있어요.</p>
            <p>로그인 후 게시판을 둘러보세요.</p>
          </>
        )}
      </div>

      <Link
        href={`/login?from=${loginFrom}`}
        className="mt-4 flex h-12 items-center justify-center rounded-hf-m bg-[#FFFDF8] text-[14px] font-bold text-[#0B3B36] transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFDF8]"
      >
        로그인하고 보기
      </Link>
    </section>
  );
}
