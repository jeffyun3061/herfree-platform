'use client';

import { LoggedOutFeaturePrompt } from '@/components/auth/LoggedOutFeaturePrompt';
import { PageHeader } from '@/components/layout/PageHeader';
import { HealthDataConsentCard } from '@/components/mypage/HealthDataConsentCard';
import { HealthStatisticsConsentCard } from '@/components/mypage/HealthStatisticsConsentCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { useAuth } from '@/hooks/useAuth';

/** 개인정보·동의 관리. 마이페이지 첫 화면에 있던 동의 카드 2개를 그대로 옮겼다. */
export default function MyConsentPage() {
  const { isReady, isLoggedIn } = useAuth();

  if (!isReady) {
    return (
      <div className="flex min-h-[50dvh] items-center justify-center">
        <LoadingSpinner label="동의 정보 불러오는 중…" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoggedOutFeaturePrompt
        title="개인정보 · 동의 관리"
        subtitle="건강정보 처리와 통계 활용 동의를 관리해요"
        body="로그인하면 내 동의 상태를 확인하고 바꿀 수 있어요"
        signupFrom="/mypage/consent"
      />
    );
  }

  return (
    <>
      <PageHeader title="개인정보 · 동의 관리" showBack backHref="/mypage" />
      <main className="page-container mypage-subpage mx-auto w-full max-w-app hf-scroll-pad-nav lg:pb-12">
        <header className="mb-4 px-0.5">
          <h1 className="hf-display text-[24px] font-extrabold text-[#1E2621] lg:hidden">개인정보 · 동의 관리</h1>
          <p className="mt-1 text-[12.5px] leading-[1.65] text-[#6B7268]">동의는 언제든 바꿀 수 있어요.</p>
        </header>

        <section aria-labelledby="consent-journal">
          <h2 id="consent-journal" className="mb-2 px-0.5 text-[12px] font-semibold text-[#6B7268]">
            개인일지
          </h2>
          <HealthDataConsentCard />
        </section>

        <section className="mt-5" aria-labelledby="consent-statistics">
          <h2 id="consent-statistics" className="mb-2 px-0.5 text-[12px] font-semibold text-[#6B7268]">
            선택 동의
          </h2>
          <HealthStatisticsConsentCard />
        </section>
      </main>
    </>
  );
}
