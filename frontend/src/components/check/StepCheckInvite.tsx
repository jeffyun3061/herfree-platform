'use client';

import Link from 'next/link';
import { CHECK_QUESTIONS } from '@/domain/check/herfreeCheck';
import { isCheckFinished } from '@/domain/check/progress';
import { useCheckProgress } from '@/hooks/useCheckProgress';
import { cn } from '@/lib/cn';

const BUTTON = 'hf-btn flex min-h-12 items-center justify-center rounded-hf-m px-4 text-[16px] font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** 글을 먼저 읽은 사람에게 테스트를 권한다. 테스트를 마치고 온 사람에게는 보이지 않는다. */
export function StepCheckInvite() {
  const finished = isCheckFinished(useCheckProgress());
  if (finished) return null;
  return (
    <section aria-labelledby="check-invite" className="mb-7 mt-10 rounded-hf-m border border-[#E2DACB] bg-[#F1EADC] px-5 pb-5 pt-6">
      <h2 id="check-invite" className="hf-display break-keep text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">나에게 필요한 글은 무엇일까요?</h2>
      <p className="mt-2.5 break-keep text-[16px] leading-[1.7] text-[#2C342E] [text-wrap:pretty]">
        <span className="block">헤르페스에 대해 얼마나 알고 있는지 가볍게 테스트해 보세요. </span>
        <span className="block">먼저 읽으면 좋은 글을 골라 드려요.</span>
      </p>
      <Link href="/check" className={cn(BUTTON, 'mt-[18px] bg-[#3C443E] text-white')}>
        테스트 해보기
      </Link>
      <p className="mt-2.5 text-center text-[14px] leading-[1.6] text-[#5C645A]">{CHECK_QUESTIONS.length}문제 · 약 3분 · 로그인 없이</p>
    </section>
  );
}

/** 테스트 결과에서 온 사람만 결과로 돌아간다. */
export function StepCheckReturn() {
  const finished = isCheckFinished(useCheckProgress());
  if (!finished) return null;
  return (
    <Link href="/check" className={cn(BUTTON, 'hf-btn-light mt-6 border border-primary text-primary hover:bg-[#F4EEE3]')}>
      테스트로 돌아가기
    </Link>
  );
}
