'use client';

import { useState } from 'react';
import { CHECK_SHARE_TEXT, checkShareUrl, shareCheck } from '@/domain/check/share';
import { cn } from '@/lib/cn';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** 테스트 첫 화면 주소만 나눈다. 고른 답과 결과는 주소에도 문구에도 넣지 않는다. */
export function CheckShare() {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');

  const share = async () => {
    const result = await shareCheck(checkShareUrl(window.location.origin));
    setState(result === 'copied' || result === 'manual' ? result : 'idle');
  };

  return (
    <div className="mt-6">
      <button type="button" onClick={share} className={cn('hf-btn hf-btn-dark flex min-h-[52px] w-full items-center justify-center gap-2 rounded-hf-m bg-primary px-4 text-[16px] font-bold text-white hover:bg-primary-light', FOCUS)}>
        <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 15V4M8 7.5 12 3.5l4 4M6 11.5H5.5A1.5 1.5 0 0 0 4 13v6a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-6a1.5 1.5 0 0 0-1.5-1.5H18" />
        </svg>
        테스트 공유하기
      </button>
      <p role="status" className="mt-2 break-keep text-center text-[14px] leading-[1.6] text-[#5C645A]">
        {state === 'copied' ? '링크를 복사했어요. 보낼 곳에 붙여넣으세요.' : state === 'manual' ? '아래 주소를 길게 눌러 복사해 주세요.' : CHECK_SHARE_TEXT.note}
      </p>
      {state === 'manual' ? (
        <p className="mt-1 select-all break-all text-center text-[14px] text-[#15695E]">{checkShareUrl(window.location.origin)}</p>
      ) : null}
    </div>
  );
}
