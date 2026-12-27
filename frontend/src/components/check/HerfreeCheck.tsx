'use client';

import { useEffect, useRef, useState } from 'react';
import { CheckResult } from '@/components/check/CheckResult';
import { CHECK_ANSWERS, CHECK_QUESTIONS, JOURNEY_STEPS, type CheckAnswer } from '@/domain/check/herfreeCheck';
import { cn } from '@/lib/cn';

const TOTAL = CHECK_QUESTIONS.length + 1;
const OPTION =
  'flex min-h-14 w-full items-center rounded-hf-m border px-5 py-3 text-left text-[16px] font-medium leading-[1.5] break-keep transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** 맞아요·아니에요 10개와 지금 가장 걱정되는 것 1개. 답은 이 화면을 떠나면 사라진다. */
export function HerfreeCheck() {
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<(CheckAnswer | undefined)[]>([]);
  const [concern, setConcern] = useState<number | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);

  // 다음 질문으로 넘어가면 화면 맨 위와 새 질문에서 다시 시작한다.
  useEffect(() => {
    if (!movedRef.current) return;
    window.scrollTo({ top: 0 });
    titleRef.current?.focus({ preventScroll: true });
  }, [position]);

  const move = (next: number) => {
    movedRef.current = true;
    setPosition(next);
  };
  const answer = (value: CheckAnswer) => {
    setAnswers((current) => CHECK_QUESTIONS.map((_, index) => (index === position ? value : current[index])));
    move(position + 1);
  };
  const restart = () => {
    setAnswers([]);
    setConcern(null);
    move(0);
  };

  if (position >= TOTAL && concern !== null) {
    return <CheckResult answers={answers} stepIndex={concern} titleRef={titleRef} onRestart={restart} />;
  }

  const question = CHECK_QUESTIONS[position];
  const options = question
    ? CHECK_ANSWERS.map(({ key, label }) => ({ key, label, selected: answers[position] === key, choose: () => answer(key) }))
    : JOURNEY_STEPS.map((step, index) => ({
        key: step.concern,
        label: step.concern,
        selected: concern === index,
        choose: () => {
          setConcern(index);
          move(TOTAL);
        },
      }));

  return (
    <div className="hf-page-x pb-8 pt-4 lg:mx-auto lg:max-w-[560px] lg:py-10">
      <div className="flex min-h-11 items-center justify-between">
        {position > 0 ? (
          <button type="button" onClick={() => move(position - 1)} className="-ml-2 min-h-11 px-2 text-[14px] font-medium text-[#5C645A] hover:text-[#1E2621] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            이전
          </button>
        ) : (
          <span className="text-[14px] text-[#5C645A]">로그인 없이 · 3분</span>
        )}
        <span className="text-[14px] tabular-nums text-[#5C645A]">
          <span className="sr-only">{`${TOTAL}개 중 ${position + 1}번째`}</span>
          <span aria-hidden>{`${position + 1} / ${TOTAL}`}</span>
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E9E1D0]" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((position + 1) / TOTAL) * 100}%` }} />
      </div>

      <p className="mt-9 text-[14px] font-bold text-[#8A6B2A]">{question ? '이 말, 맞을까요?' : '마지막 질문이에요'}</p>
      <h1 ref={titleRef} tabIndex={-1} className={cn('hf-display mt-2 break-keep text-[26px] font-bold leading-[1.45] tracking-[-0.02em] text-[#1E2621] outline-none [text-wrap:balance]', question && 'min-h-[114px]')}>
        {question ? question.statement : '지금 가장 마음에 걸리는 건 무엇인가요?'}
      </h1>
      <ul className="mt-6 flex flex-col gap-2.5">
        {options.map(({ key, label, selected, choose }) => (
          <li key={`${position}-${key}`}>
            <button
              type="button"
              aria-pressed={selected}
              onClick={choose}
              className={cn(OPTION, selected ? 'border-primary bg-[#E3EFEA] text-[#0B3B36]' : 'border-[#CCC3B2] bg-hf-card text-[#1E2621] hover:bg-[#F4EEE3]')}
            >
              {label}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-6 break-keep text-[12px] leading-[1.6] text-[#666D64]">고른 답은 저장하지 않아요.</p>
    </div>
  );
}
