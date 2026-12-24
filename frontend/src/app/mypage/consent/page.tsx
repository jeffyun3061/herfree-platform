'use client';

import { LoggedOutFeaturePrompt } from '@/components/auth/LoggedOutFeaturePrompt';
import { HealthDataConsentCard } from '@/components/mypage/HealthDataConsentCard';
import { HealthStatisticsConsentCard } from '@/components/mypage/HealthStatisticsConsentCard';
import { MyPageSubpage } from '@/components/mypage/MyPageSubpage';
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
        backHref="/mypage"
      />
    );
  }

  return (
    <MyPageSubpage title="개인정보 · 동의 관리" description="동의는 언제든 바꿀 수 있어요.">
      <div className="space-y-10 pt-7 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:space-y-0">
        <HealthDataConsentCard />
        <HealthStatisticsConsentCard />
      </div>
    </MyPageSubpage>
  );
}
