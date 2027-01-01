import Link from 'next/link';
import type { RefObject } from 'react';
import { CheckShare } from '@/components/check/CheckShare';
import { StepPhotoCard, StepThumb } from '@/components/check/StepPhoto';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { PhraseTitle } from '@/components/ui/PhraseTitle';
import { CHECK_LEVELS, CHECK_QUESTIONS, JOURNEY_STEPS, getCheckResult, stepHref, type CheckAnswer, type CheckQuestion } from '@/domain/check/herfreeCheck';
import { captureEvent } from '@/lib/analytics';
import { cn } from '@/lib/cn';

const TITLE = 'hf-display text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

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

const QUIZ_PER_STEP = CHECK_QUESTIONS.length / JOURNEY_STEPS.length;
/** 다시 볼 문제는 이만큼만 먼저 보여 주고 나머지는 접어 둔다. */
const REVIEW_OPEN = 3;
const ROW = cn('flex min-h-14 items-center gap-4 py-3.5 transition-colors hover:bg-[#F4EEE3]', FOCUS);

/** 어느 단계 글인지는 보내지 않고 열었다는 것만 센다. */
const countGuide = () => captureEvent('recovery_guide_click');

type CheckResultProps = {
  answers: readonly (CheckAnswer | undefined)[];
  titleRef: RefObject<HTMLHeadingElement>;
  onRestart: () => void;
};

/** 퀴즈 결과로 지금 갈 STEP을 먼저 알려주고, 그 이유와 다시 볼 문제를 보여준다. */
export function CheckResult({ answers, titleRef, onRestart }: CheckResultProps) {
  const { known, review, level, first, next } = getCheckResult(answers);
  const step = JOURNEY_STEPS[first.step - 1];
  // 지금 갈 단계의 문제를 먼저 보여준다.
  const reviewFirst = [...review.filter((question) => question.step === first.step), ...review.filter((question) => question.step !== first.step)];

  return (
    <div className="hf-page-x flex flex-col gap-11 pb-8 pt-4 lg:mx-auto lg:max-w-[640px] lg:py-10">
      <section aria-label="지금 갈 단계">
        <p className="text-[14px] font-bold text-[#8A6B2A]">퀴즈 결과</p>
        <h1 ref={titleRef} tabIndex={-1} className="hf-display mt-2 break-keep text-[26px] font-bold leading-[1.4] tracking-[-0.02em] text-[#1E2621] outline-none [text-wrap:balance]">
          지금은 <span className="whitespace-nowrap">STEP {first.step}부터</span> 보면 돼요
        </h1>
        <p className="mt-2 break-keep text-[16px] leading-[1.7] text-[#4A514B] [text-wrap:pretty]">
          {first.count > 0
            ? `이 단계 퀴즈 ${QUIZ_PER_STEP}개 중 ${first.count}개가 헷갈렸어요.`
            : '퀴즈를 모두 맞혔어요. 다른 단계에 더 마음이 가면 아래에서 골라도 돼요.'}
        </p>
        <StepPhotoCard step={first.step} className="mt-5 min-h-[300px] items-start pb-[22px] pt-6">
          <p className="text-[14px] font-bold text-[#FFE3A1]">STEP {first.step}</p>
          <h2 className="hf-display mt-1.5 break-keep text-[26px] font-bold leading-[1.4] tracking-[-0.02em] [text-wrap:balance]"><PhraseTitle title={step.title} /></h2>
          <p className="mb-6 mt-2 break-keep text-[16px] leading-[1.7] [text-wrap:balance]">{step.goal}</p>
          <Link href={stepHref(first.step)} onClick={countGuide} className={cn('hf-btn mt-auto flex h-[50px] items-center gap-1.5 rounded-[14px] bg-[#FFCF5E] pl-[22px] pr-[18px] text-[16px] font-bold text-[#2A2205]', FOCUS, 'focus-visible:outline-white')}>
            글 읽기
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-5 w-5"><path d="M7 17 17 7M8.500 7H17v8.500" /></svg>
          </Link>
        </StepPhotoCard>
      </section>

      {next.length > 0 ? (
        <section aria-label="그다음 볼 단계">
          <h2 className={TITLE}>그다음에 보면 좋아요</h2>
          <ul className="mt-3 border-t border-[#CCC3B2]">
            {next.map(({ step: number, count }) => (
              <li key={number} className="border-b border-[#E2DACB]">
                <Link href={stepHref(number)} onClick={countGuide} className={ROW}>
                  <StepThumb step={number} />
                  <span className="min-w-0 flex-1 break-keep">
                    <span className="block text-[14px] font-bold text-[#8A6B2A]">STEP {number}</span>
                    <span className="mt-0.5 block text-[18px] font-bold leading-[1.5] text-[#1E2621]">{JOURNEY_STEPS[number - 1].title}</span>
                    <span className="mt-0.5 block text-[14px] leading-[1.6] text-[#5C645A]">퀴즈 {QUIZ_PER_STEP}개 중 {count}개가 헷갈렸어요.</span>
                  </span>
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="이해한 정도">
        <h2 className={TITLE}>
          {CHECK_QUESTIONS.length}개 중 {known.length}개를 맞혔어요
        </h2>
        <ol className="mt-4 grid grid-cols-3 gap-1.5">
          {CHECK_LEVELS.map((label, index) => (
            <li key={label} aria-current={index === level ? 'true' : undefined}>
              <span aria-hidden className={cn('block h-2 rounded-full', index <= level ? 'bg-primary' : 'bg-[#E9E1D0]')} />
              <span className={cn('mt-2 block break-keep text-[12px] leading-[1.5]', index === level ? 'font-bold text-[#15695E]' : 'text-[#666D64]')}>{label}</span>
            </li>
          ))}
        </ol>
        <CheckShare />
      </section>

      <section aria-label="언제쯤 괜찮아질까" className="hf-lift rounded-hf-l bg-[#F3ECDD] p-5">
        <h2 className={TITLE}>언제쯤 괜찮아질까?</h2>
        <p className="mt-2 break-keep text-[16px] leading-[1.75] text-[#1E2621]">
          재발은 보통 첫해에 가장 잦고, 많은 분이 시간이 지나면서 줄어요. 마음이 편해지는 때는 사람마다 달라요. 서두르지 않아도 괜찮아요.
        </p>
        <p className="mt-3 break-keep text-[14px] leading-[1.7] text-[#4A514B]">
          혼자 견디기 힘든 날에는{' '}
          <a href="tel:109" className={cn('font-bold text-primary underline underline-offset-4', FOCUS)}>
            상담전화 109
          </a>
          에 언제든 이야기할 수 있어요. 24시간 열려 있어요.
        </p>
      </section>

      {review.length > 0 ? (
        <section aria-label="다시 보면 좋은 것">
          <h2 className={cn(TITLE, 'border-b border-[#CCC3B2] pb-3')}>다시 보면 좋은 것 {review.length}개</h2>
          <FactList questions={reviewFirst.slice(0, REVIEW_OPEN)} />
          {review.length > REVIEW_OPEN ? (
            <details className="group">
              <summary className={cn('hf-btn hf-btn-light mt-4 flex min-h-12 cursor-pointer list-none items-center justify-center gap-1.5 rounded-hf-m text-[16px] font-bold text-primary [&::-webkit-details-marker]:hidden', FOCUS)}>
                <span className="group-open:hidden">나머지 {review.length - REVIEW_OPEN}개 보기</span>
                <span className="hidden group-open:inline">접기</span>
                <ChevronRightIcon className="h-4 w-4 rotate-90 group-open:-rotate-90" />
              </summary>
              <FactList questions={reviewFirst.slice(REVIEW_OPEN)} />
            </details>
          ) : null}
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

      <section id="steps" aria-label="7단계 모두 보기" className="scroll-mt-20">
        <h2 className={cn(TITLE, 'border-b border-[#CCC3B2] pb-3')}>7단계 모두 보기</h2>
        <ol>
          {JOURNEY_STEPS.map((item, index) => (
            <li key={item.title} className="border-b border-[#E2DACB]">
              <Link href={stepHref(index + 1)} onClick={countGuide} className={ROW}>
                <StepThumb step={index + 1} />
                <span className="min-w-0 flex-1">
                  <span className="block break-keep text-[16px] font-bold leading-[1.5] text-[#1E2621]">{item.title}</span>
                  <span className="mt-0.5 block break-keep text-[14px] leading-[1.6] text-[#5C645A] [text-wrap:balance]">{item.goal}</span>
                </span>
                <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <div>
        <button type="button" onClick={onRestart} className={cn('hf-btn hf-btn-light flex min-h-12 w-full items-center justify-center rounded-hf-m border border-primary px-4 text-[16px] font-bold text-primary hover:bg-[#F4EEE3]', FOCUS)}>
          다시 해보기
        </button>
        <p className="mt-5 break-keep text-center text-[12px] leading-[1.7] text-[#666D64] [text-wrap:balance]">
          진단이 아니라 이해를 돕는 퀴즈예요. 증상과 약은 의료진과 상의해 주세요.
          <br />
          설명은 미국 질병통제예방센터(CDC), 세계보건기구(WHO), 영국 국가보건서비스(NHS), 질병관리청 자료와 연구 논문을 참고했어요.
        </p>
      </div>
    </div>
  );
}
