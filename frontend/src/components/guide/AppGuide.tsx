'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BackButton } from '@/components/ui/BackButton';
import { PublicStaticImage } from '@/components/ui/PublicStaticImage';
import { UnderlineTabs } from '@/components/ui/UnderlineTabs';
import { APP_GUIDE, APP_GUIDE_IMAGE_SIZE, APP_GUIDE_PHONES, APP_GUIDE_TITLE, type AppGuidePhone, type AppGuideSection, type AppGuideStep } from '@/domain/guide/appGuide';
import { cn } from '@/lib/cn';
import { canNavigateBackInApp } from '@/lib/navigateBack';

function StepText({ step, number }: { step: AppGuideStep; number?: number }) {
  return (
    <div className="flex gap-3">
      {number ? (
        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0B3B36] text-[14px] font-bold leading-none text-white">{number}</span>
      ) : null}
      <div className="min-w-0 break-keep [overflow-wrap:anywhere]">
        <p className="text-[16px] font-bold leading-7 text-[#1E2621]">{step.title}</p>
        {step.lines?.map((line) => <p key={line} className="text-[14px] leading-[1.7] text-[#5C645A]">{line}</p>)}
      </div>
    </div>
  );
}

function StepImage({ step }: { step: AppGuideStep }) {
  if (!step.image) return null;
  return (
    <PublicStaticImage
      src={step.image.src}
      alt={step.image.alt}
      {...APP_GUIDE_IMAGE_SIZE}
      className="h-auto w-full max-w-[320px] rounded-hf-l border border-[#E2DACB]"
    />
  );
}

function GuideSection({ section }: { section: AppGuideSection }) {
  const hasImages = section.steps.some((step) => step.image);
  return (
    <section className="mt-9">
      <h2 className="hf-display border-b border-[#CCC3B2] pb-3 text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">{section.name}</h2>
      {/* 넓은 화면에서는 두 칸으로 놓고, 글 길이가 달라도 옆 그림과 시작 줄을 맞춘다. */}
      <ol className={cn('mt-5 grid gap-x-10', hasImages ? 'gap-y-8 md:grid-cols-2' : 'gap-y-4')}>
        {section.steps.map((step, index) => (
          <li key={step.title} className={cn('grid gap-y-3', hasImages && 'md:row-span-2 md:grid-rows-subgrid')}>
            <StepText step={step} number={index + 1} />
            <StepImage step={step} />
          </li>
        ))}
      </ol>
      {section.tip ? (
        <div className="mt-9 grid gap-x-10 gap-y-3 border-t border-[#E2DACB] pt-6 md:grid-cols-2">
          <StepText step={section.tip} />
          <StepImage step={section.tip} />
        </div>
      ) : null}
    </section>
  );
}

export function AppGuide() {
  const router = useRouter();
  const [phone, setPhone] = useState<AppGuidePhone>('android');

  // 아이폰으로 열면 아이폰 설명부터 보여 준다.
  useEffect(() => {
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) setPhone('iphone');
  }, []);

  return (
    <div className="mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-[760px]">
      <div className="hf-page-top hf-page-x">
        <header className="flex min-h-11 items-center border-b border-[#CCC3B2] pb-2">
          <BackButton
            onClick={() => (canNavigateBackInApp() ? router.back() : router.replace('/notice'))}
            className="-ml-3 !h-11 !w-11 !text-[#1E2621] hover:!bg-[#F4EEE3]"
          />
          <h1 className="min-w-0 truncate text-[18px] font-bold text-[#1E2621]">{APP_GUIDE_TITLE}</h1>
        </header>

        <div className="space-y-3 break-keep pb-5 pt-5 text-[14px] leading-[1.7] text-[#2C342E]">
          <p>휴대폰 홈 화면에 아이콘을 만들어 두면 바로 열 수 있어요.</p>
          <div className="rounded-hf-m bg-[#F3EDE1] px-4 py-3.5">
            <p className="font-bold text-[#1E2621]">카카오톡이나 인스타그램에서 열었다면</p>
            <p>아래 메뉴가 안 보일 수 있어요.</p>
            <p>크롬이나 사파리에서 다시 열어 주세요.</p>
            <p className="mt-1 font-bold text-[#15695E]">www.herpfree.co.kr</p>
          </div>
        </div>

        <UnderlineTabs tabs={APP_GUIDE_PHONES} selectedKey={phone} onSelect={(key) => setPhone(key as AppGuidePhone)} label="휴대폰 종류" itemName="휴대폰" />

        {APP_GUIDE[phone].map((section) => <GuideSection key={section.name} section={section} />)}

        <div className="mt-10 border-t border-[#E2DACB] pt-5 text-[14px] leading-[1.7] text-[#5C645A]">
          <p>메뉴 이름은 휴대폰마다 조금 다를 수 있어요.</p>
          <p>처음 열 때 로그인을 한 번 더 할 수 있어요.</p>
        </div>
      </div>
    </div>
  );
}
