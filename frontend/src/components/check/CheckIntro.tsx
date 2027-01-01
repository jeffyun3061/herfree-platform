'use client';

import { useEffect, useRef } from 'react';
import { buildPublicPath } from '@/domain/assets/static';
import { CHECK_QUESTIONS } from '@/domain/check/herfreeCheck';
import { CHECK_STORAGE_KEY, getCheckProgress } from '@/domain/check/progress';
import { captureEvent } from '@/lib/analytics';

const LETTER = [
  '헤르페스를 처음 알게 됐을 때 저도 참 많이 힘들었어요.',
  '그런데 시간이 지나고 하나씩 알아가면서, 예전에는 걱정했던 일들이 지금은 별일 아니게 느껴지기도 해요.',
  '지금 여러분은 어떤 부분이 가장 걱정되나요?',
  `${CHECK_QUESTIONS.length}개의 질문에 답하면서 내가 헤르페스에 대해 얼마나 알고 있는지, 앞으로 어떤 이야기가 필요한지 함께 알아봐요.`,
];
const NOTES = ['약 3분 소요', `총 ${CHECK_QUESTIONS.length}문항`, '로그인 없이 참여 가능'];

// 하던 테스트를 새로 고치면 서버가 그린 이 화면이 번쩍 보였다가 문제로 넘어간다. 그리기 전에 감춰 둔다.
const HIDE_WHILE_RESUMING = `try{if(sessionStorage.getItem('${CHECK_STORAGE_KEY}'))document.currentScript.previousElementSibling.style.visibility='hidden'}catch(e){}`;

/** 첫 문제 앞에 두는 안내 화면. 왜 하는 테스트인지 이야기하듯 전한다. */
export function CheckIntro({ onStart }: { onStart: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const countedRef = useRef(false);
  useEffect(() => {
    if (getCheckProgress().started) return;
    if (sectionRef.current) sectionRef.current.style.visibility = '';
    if (countedRef.current) return;
    countedRef.current = true;
    captureEvent('test_intro_view');
  }, []);

  return (
    <>
      <section ref={sectionRef} suppressHydrationWarning aria-labelledby="check-intro" className="hf-page-x pt-2">
        <img src={buildPublicPath('images/check/intro.webp')} alt="" width={1440} height={1080} className="hf-lift h-[168px] w-full rounded-[22px] object-cover object-[0_35%]" />
        <h1 id="check-intro" className="hf-display mt-6 text-[30px] font-bold leading-[1.4] tracking-[-0.02em] text-[#1E2621]">
          <span className="block">헤르페스,</span> <span className="block">언제쯤 괜찮아질까?</span>
        </h1>
        <div className="mt-4 flex flex-col gap-3.5">
          {LETTER.map((paragraph) => (
            <p key={paragraph} className="break-keep text-[16px] leading-[1.75] text-[#2C342E] [text-wrap:pretty]">{paragraph}</p>
          ))}
        </div>
        <ul className="mt-5 flex flex-wrap gap-x-3 gap-y-1 text-[14px] leading-[1.6] text-[#5C645A]">
          {NOTES.map((note) => (
            <li key={note} className="whitespace-nowrap [&+&]:border-l [&+&]:border-[#CCC3B2] [&+&]:pl-3">{note}</li>
          ))}
        </ul>
        {/* 작은 화면에서도 버튼이 늘 보이게 아래 메뉴 바로 위에 붙인다. */}
        <div className="sticky bottom-[var(--hf-bottom-nav-h)] z-10 -mx-[var(--hf-page-px)] bg-gradient-to-t from-hf-page from-75% to-transparent px-[var(--hf-page-px)] pb-3 pt-5 max-[700px]:fixed max-[700px]:inset-x-0 max-[700px]:mx-0">
          <button
            type="button"
            onClick={onStart}
            className="hf-btn hf-btn-dark flex min-h-[56px] w-full items-center justify-center rounded-hf-m bg-primary px-4 text-[18px] font-bold text-white hover:bg-[#15504A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            테스트 시작하기
          </button>
        </div>
      </section>
      <script dangerouslySetInnerHTML={{ __html: HIDE_WHILE_RESUMING }} />
    </>
  );
}
