'use client';

import { Fragment, useEffect, useRef } from 'react';
import { CheckIntro } from '@/components/check/CheckIntro';
import { CheckResult } from '@/components/check/CheckResult';
import { stepPhoto } from '@/components/check/StepPhoto';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { CHECK_ANSWERS, CHECK_QUESTIONS, CHECK_SOURCES, JOURNEY_STEPS, type CheckAnswer } from '@/domain/check/herfreeCheck';
import { isCheckFinished, keepCheckProgress, type CheckProgress } from '@/domain/check/progress';
import { useCheckProgress } from '@/hooks/useCheckProgress';
import { cn } from '@/lib/cn';
import { captureEvent } from '@/lib/analytics';

const TOTAL = CHECK_QUESTIONS.length;
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const OPTION = cn('flex items-center justify-center rounded-hf-m border px-4 text-[16px] font-bold leading-[1.5] text-[#1E2621] transition-colors', FOCUS);
const [YES, NO, UNSURE] = CHECK_ANSWERS;

function AnswerMark({ answer }: { answer: 'yes' | 'no' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round">
      {answer === 'yes' ? <circle cx="12" cy="12" r="8" /> : <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />}
    </svg>
  );
}

/** 한 줄에 다 안 들어가는 문장은 줄 중간에서 끊지 않고 다음 줄에서 시작한다. */
function Sentences({ text, wrap }: { text: string; wrap: string }) {
  return text.replace(/\. /g, '.\n').split('\n').map((sentence) => (
    <Fragment key={sentence}>
      <span className={cn('inline-block', wrap)}>{sentence}</span>{' '}
    </Fragment>
  ));
}

/** 오해 퀴즈. 안내 화면에서 시작하고, 고르면 바로 정답과 설명을 보여주고, 끝나면 먼저 볼 STEP을 알려준다. 답은 보내지 않는다. */
export function HerfreeCheck() {
  const progress = useCheckProgress();
  const { started, position, answers } = progress;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);
  const nextRef = useRef<HTMLButtonElement>(null);
  const factRef = useRef<HTMLDivElement>(null);

  // 이 주소로 바로 들어오거나 되돌아오면 공용 뒤로 가기 표시(herfreeBackGuard)가 붙고, 다른 화면에 다녀올 때
  // 그 표시 때문에 새로 고쳐져 답이 사라진다. 표시가 붙은 직후에 떼어 둔다.
  useEffect(() => {
    const timer = window.setTimeout(() => window.history.replaceState(null, '', window.location.href));
    return () => window.clearTimeout(timer);
  }, []);

  // 결과가 나온 뒤에 사진을 부르면 어느 단계가 나왔는지 접속 기록에 남는다. 답과 상관없이 일곱 장을 처음에 모두 받아 둔다.
  const photosRef = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    photosRef.current = JOURNEY_STEPS.map((_, index) => {
      const photo = new Image();
      photo.src = stepPhoto(index + 1);
      return photo;
    });
  }, []);

  // 다음 문제로 넘어가면 화면 맨 위와 새 문제에서 다시 시작한다.
  useEffect(() => {
    if (!movedRef.current) return;
    window.scrollTo({ top: 0 });
    titleRef.current?.focus({ preventScroll: true });
  }, [started, position]);

  // 작은 화면에서도 정답을 고르면 설명과 다음 버튼이 보이게 한다. 둘 다 안 들어가면 설명 첫 줄부터 보여준다. '잘 모르겠어요'는 누르면 사라지므로 포커스를 이어 준다.
  const picked = answers[position];
  useEffect(() => {
    if (!movedRef.current || !picked) return;
    nextRef.current?.scrollIntoView({ block: 'nearest' });
    const box = factRef.current;
    if (box && box.getBoundingClientRect().top < parseFloat(getComputedStyle(box).scrollMarginTop)) box.scrollIntoView({ block: 'start' });
    if (document.activeElement === document.body) nextRef.current?.focus({ preventScroll: true });
  }, [picked]);

  const update = (next: CheckProgress) => {
    movedRef.current = true;
    keepCheckProgress(next);
  };
  // 시작, 완료, 결과는 횟수만 센다. 고른 답, 맞힌 개수, 나온 STEP은 보내지 않는다.
  const start = () => {
    captureEvent('test_start');
    update({ started: true, position: 0, answers: [] });
  };
  const move = (to: number) => {
    if (to === TOTAL) captureEvent('test_result_view');
    update({ started, answers, position: to });
  };
  const choose = (value: CheckAnswer) => {
    if (picked) return;
    if (position === TOTAL - 1) captureEvent('test_complete');
    update({ started, position, answers: CHECK_QUESTIONS.map((_, index) => (index === position ? value : answers[index])) });
  };

  if (!started) return <CheckIntro onStart={start} />;
  if (isCheckFinished(progress)) return <CheckResult answers={answers} titleRef={titleRef} onRestart={start} />;

  const question = CHECK_QUESTIONS[position];
  const correct = question.answer === 'yes' ? YES : NO;

  return (
    <div className="hf-page-x pb-8 pt-4 lg:mx-auto lg:max-w-[560px] lg:py-10">
      <div className="flex min-h-11 items-center justify-between">
        {position > 0 ? (
          <button type="button" onClick={() => move(position - 1)} className={cn('-ml-2 min-h-11 px-2 text-[14px] font-medium text-[#5C645A] hover:text-[#1E2621]', FOCUS)}>
            이전
          </button>
        ) : (
          <span />
        )}
        <span className="text-[14px] tabular-nums text-[#5C645A]">
          <span className="sr-only">{`${TOTAL}개 중 ${position + 1}번째`}</span>
          <span aria-hidden>{`${position + 1} / ${TOTAL}`}</span>
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#E9E1D0]" aria-hidden>
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${((position + 1) / TOTAL) * 100}%` }} />
      </div>

      <p className="mt-7 text-[14px] font-bold text-[#8A6B2A]">이 말, 맞을까요?</p>
      <h1 ref={titleRef} tabIndex={-1} className="hf-display mt-2 min-h-[76px] break-keep lg:min-h-0 text-[26px] font-bold leading-[1.45] tracking-[-0.02em] text-[#1E2621] outline-none [text-wrap:balance]">
        {question.statement}
      </h1>
      <div className="mt-6 grid grid-cols-2 gap-2.5">
        {([YES, NO] as const).map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={picked === key}
            aria-disabled={picked ? true : undefined}
            onClick={() => choose(key)}
            className={cn(
              OPTION,
              'min-h-[104px] flex-col gap-2',
              !picked && 'hf-btn hf-btn-light border-[#CCC3B2] bg-hf-card hover:bg-[#F4EEE3]',
              picked && key === correct.key && 'cursor-default border-primary bg-[#E3EFEA] !text-[#0B3B36]',
              picked && key !== correct.key && cn('cursor-default bg-hf-card !text-[#5C645A]', picked === key ? 'border-[#8D8877]' : 'border-[#E2DACB]'),
            )}
          >
            <AnswerMark answer={key as 'yes' | 'no'} />
            {label}
          </button>
        ))}
      </div>
      {picked ? null : (
        <button type="button" onClick={() => choose(UNSURE.key)} className={cn(OPTION, 'hf-btn hf-btn-light mt-2.5 min-h-14 w-full border-[#CCC3B2] bg-hf-card hover:bg-[#F4EEE3]')}>
          {UNSURE.label}
        </button>
      )}
      <div ref={factRef} role="status" className="scroll-mt-4 lg:scroll-mt-20">
        {picked ? (
          <div className="hf-lift mt-2.5 rounded-hf-l bg-[#F3ECDD] p-5">
            <p className="text-[16px] font-bold leading-[1.5] text-[#15695E]">
              {picked === correct.key ? '맞았어요' : `${picked === UNSURE.key ? '모를 수 있어요' : '많이들 헷갈려요'}. 정답은 ‘${correct.label}’`}
            </p>
            <p className="mt-1.5 break-keep text-[16px] font-bold leading-[1.65] text-[#1E2621]"><Sentences text={question.fact} wrap="[text-wrap:balance]" /></p>
            <div className="mt-3 flex flex-col gap-2.5 border-t border-[#DDD2BC] pt-3">
              {question.more.map((paragraph) => (
                <p key={paragraph} className="break-keep text-[16px] leading-[1.75] text-[#3B433D]"><Sentences text={paragraph} wrap="[text-wrap:pretty]" /></p>
              ))}
            </div>
            {question.sources.length > 0 ? (
              <details key={position} className="group -mb-3 mt-3 border-t border-[#DDD2BC]">
                <summary className={cn('flex min-h-11 cursor-pointer list-none items-center gap-1 text-[14px] font-medium text-[#5C645A] [&::-webkit-details-marker]:hidden', FOCUS)}>
                  근거 보기
                  <ChevronRightIcon className="h-3.5 w-3.5 rotate-90 group-open:-rotate-90" />
                </summary>
                <ul className="pb-3">
                  {question.sources.map((key) => (
                    <li key={key}>
                      <a href={CHECK_SOURCES[key].href} target="_blank" rel="noopener noreferrer" className={cn('flex min-h-11 items-center break-keep py-1.5 text-[14px] leading-[1.6] text-[#15695E] underline underline-offset-4', FOCUS)}>
                        {CHECK_SOURCES[key].label}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
          </div>
        ) : null}
      </div>
      {picked ? (
        <button ref={nextRef} type="button" onClick={() => move(position + 1)} className={cn('hf-btn hf-btn-dark mt-4 flex min-h-14 w-full scroll-mb-28 items-center justify-center rounded-hf-m bg-primary px-4 text-[16px] font-bold text-white hover:opacity-90', FOCUS)}>
          {position + 1 < TOTAL ? '다음 문제' : '결과 보기'}
        </button>
      ) : null}
      <p className="mt-6 break-keep text-[12px] leading-[1.6] text-[#666D64]">고른 답은 보내지 않아요. 창을 닫으면 사라져요.</p>
    </div>
  );
}
