import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { StepArticle } from '@/components/check/StepArticle';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { parseStep } from '@/domain/check/herfreeCheck';

// 테스트 결과에서만 여는 글이라 검색에 올리지 않는다.
export const metadata: Metadata = {
  title: '단계별 글',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

/** 단계는 주소의 ?step= 에만 둔다. 방문 통계는 물음표 뒤를 버리고 Referer도 막아 두어 고른 고민이 남지 않는다. */
export default async function StepArticlePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const step = parseStep((await searchParams).step);
  if (step === null) redirect('/check');
  return (
    <div className="content-screen mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
      {/* 다른 요청의 Referer에 ?step= 이 실리지 않게 한다. metadata.referrer는 화면보다 늦게 붙을 때가 있어 직접 넣는다. */}
      <meta name="referrer" content="origin" />
      <ScreenHeader className="lg:hidden" />
      <StepArticle key={step} step={step} />
    </div>
  );
}
