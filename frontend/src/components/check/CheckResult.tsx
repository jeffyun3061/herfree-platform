import Link from 'next/link';
import type { RefObject } from 'react';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { CHECK_LEVELS, JOURNEY_STEPS, getCheckResult, type CheckAnswer, type CheckQuestion } from '@/domain/check/herfreeCheck';
import { cn } from '@/lib/cn';

const TITLE = 'hf-display text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
/** 마음이 가장 힘든 두 고민(충격·자기 비하)에는 바로 말할 곳을 함께 보여준다. */
const HEAVY_STEPS = [0, 4];

function FactList({ questions }: { questions: CheckQuestion[] }) {
  return (
    <ul>
      {questions.map((question) => (
        <li key={question.statement} className="border-b border-[#E2DACB] py-4">
          <p className="break-keep text-[16px] font-bold leading-[1.5] text-[#1E2621] [text-wrap:balance]">{question.statement}</p>
          <p className="mt-1.5 break-keep text-[14px] leading-[1.7] text-[#4A514B]">
            <strong className="font-bold text-[#15695E]">{question.answer === 'yes' ? '맞아요.' : '아니에요.'}</strong> {question.fact}
          </p>
        </li>
      ))}
    </ul>
  );
}

type CheckResultProps = {
  answers: readonly (CheckAnswer | undefined)[];
  stepIndex: number;
  titleRef: RefObject<HTMLHeadingElement>;
  onRestart: () => void;
};

/** 점수나 등급을 매기지 않는다. 아는 것과 다시 볼 것, 먼저 볼 단계를 알려준다. */
export function CheckResult({ answers, stepIndex, titleRef, onRestart }: CheckResultProps) {
  const { known, review, level } = getCheckResult(answers);
  const result = CHECK_LEVELS[level];
  const step = JOURNEY_STEPS[stepIndex];

  return (
    <div className="hf-page-x flex flex-col gap-11 pb-8 pt-4 lg:mx-auto lg:max-w-[640px] lg:py-10">
      <section aria-label="이해한 정도">
        <p className="text-[14px] font-bold text-[#8A6B2A]">테스트 결과</p>
        <h1 ref={titleRef} tabIndex={-1} className="hf-display mt-2 break-keep text-[26px] font-bold leading-[1.4] tracking-[-0.02em] text-[#1E2621] outline-none [text-wrap:balance]">
          {result.title}
        </h1>
        <p className="mt-2 break-keep text-[16px] leading-[1.7] text-[#4A514B] [text-wrap:pretty]">{result.body}</p>
        <ol className="mt-5 grid grid-cols-3 gap-1.5">
          {CHECK_LEVELS.map(({ label }, index) => (
            <li key={label} aria-current={index === level ? 'true' : undefined}>
              <span aria-hidden className={cn('block h-2 rounded-full', index <= level ? 'bg-primary' : 'bg-[#E9E1D0]')} />
              <span className={cn('mt-2 block break-keep text-[12px] leading-[1.5]', index === level ? 'font-bold text-[#15695E]' : 'text-[#666D64]')}>{label}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[14px] text-[#4A514B]">
          알고 있는 것 <strong className="font-bold text-[#1E2621]">{known.length}개</strong> · 다시 볼 것 <strong className="font-bold text-[#1E2621]">{review.length}개</strong>
        </p>
      </section>

      <section aria-label="언제쯤 괜찮아질까" className="rounded-hf-l bg-[#F3ECDD] p-5">
        <h2 className={TITLE}>언제쯤 괜찮아질까?</h2>
        <p className="mt-2 break-keep text-[16px] leading-[1.75] text-[#1E2621]">
          재발은 보통 첫해에 가장 잦고, 많은 분이 시간이 지나면서 줄어요. 마음이 편해지는 때는 사람마다 달라요. 서두르지 않아도 괜찮아요.
        </p>
      </section>

      <section aria-label="먼저 볼 단계">
        <h2 className={TITLE}>여기부터 보면 좋아요</h2>
        <div className="mt-3 rounded-hf-l bg-[#0B3B36] p-6 text-white">
          <p className="text-[14px] font-bold text-[#E7C77E]">STEP {stepIndex + 1}</p>
          <h3 className="mt-1 break-keep text-[20px] font-bold leading-[1.5]">{step.title}</h3>
          <p className="mt-2 break-keep text-[16px] leading-[1.7] text-white/90 [text-wrap:balance]">{step.goal}</p>
          <p className="mt-4 break-keep border-t border-white/20 pt-4 text-[14px] leading-[1.7] text-white/90">“{step.quote}”</p>
          <Link href={step.link.href} className={cn('mt-5 flex min-h-12 items-center justify-center gap-1 rounded-hf-m bg-[#FFFDF8] px-4 text-[16px] font-bold text-[#0B3B36] transition-opacity hover:opacity-90', FOCUS)}>
            {step.link.label}
            <ChevronRightIcon className="h-4 w-4" />
          </Link>
        </div>
        {HEAVY_STEPS.includes(stepIndex) ? (
          <p className="mt-3 break-keep text-[14px] leading-[1.7] text-[#4A514B]">
            혼자 견디기 힘든 날에는{' '}
            <a href="tel:109" className={cn('font-bold text-primary underline underline-offset-4', FOCUS)}>
              상담전화 109
            </a>
            에 언제든 이야기할 수 있어요. 24시간 열려 있어요.
          </p>
        ) : null}
      </section>

      {review.length > 0 ? (
        <section aria-label="다시 보면 좋은 것">
          <h2 className={cn(TITLE, 'border-b border-[#CCC3B2] pb-3')}>다시 보면 좋은 것</h2>
          <FactList questions={review} />
        </section>
      ) : null}

      {known.length > 0 ? (
        <details className="group border-y border-[#E2DACB]">
          <summary className={cn('flex min-h-14 cursor-pointer list-none items-center justify-between text-[16px] font-bold text-[#1E2621] [&::-webkit-details-marker]:hidden', FOCUS)}>
            이미 알고 있는 것 {known.length}개
            <ChevronRightIcon className="h-4 w-4 rotate-90 text-[#8D8877] group-open:-rotate-90" />
          </summary>
          <div className="border-t border-[#E2DACB] [&_li:last-child]:border-0">
            <FactList questions={known} />
          </div>
        </details>
      ) : null}

      <section aria-label="7단계 모두 보기">
        <h2 className={cn(TITLE, 'border-b border-[#CCC3B2] pb-3')}>원하는 단계로 바로 가기</h2>
        <ol>
          {JOURNEY_STEPS.map(({ title, goal, link }, index) => (
            <li key={title} className="border-b border-[#E2DACB]">
              <Link href={link.href} className={cn('flex min-h-14 items-center gap-4 py-3.5 transition-colors hover:bg-[#F4EEE3]', FOCUS)}>
                <span aria-hidden className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[14px] font-bold', index === stepIndex ? 'bg-primary text-white' : 'bg-[#F3ECDD] text-[#8A6B2A]')}>
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block break-keep text-[16px] font-bold leading-[1.5] text-[#1E2621]">{title}</span>
                  <span className="mt-0.5 block break-keep text-[14px] leading-[1.6] text-[#5C645A] [text-wrap:balance]">{goal}</span>
                </span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <div>
        <button type="button" onClick={onRestart} className={cn('flex min-h-12 w-full items-center justify-center rounded-hf-m border border-primary px-4 text-[16px] font-bold text-primary transition-colors hover:bg-[#F4EEE3]', FOCUS)}>
          다시 해보기
        </button>
        <p className="mt-5 break-keep text-center text-[12px] leading-[1.7] text-[#666D64] [text-wrap:balance]">
          진단이 아니라 이해를 돕는 테스트예요. 증상과 약은 의료진과 상의해 주세요.
          <br />
          설명은 미국 질병통제예방센터(CDC), 세계보건기구(WHO), 미국산부인과학회 자료를 참고했어요.
        </p>
      </div>
    </div>
  );
}
