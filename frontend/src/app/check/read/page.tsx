import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { StepArticle } from '@/components/check/StepArticle';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { JOURNEY_STEPS, parseStep, stepHref } from '@/domain/check/herfreeCheck';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** 테스트 결과와 답변 링크로 여는 글이라 검색에는 올리지 않는다. 링크 미리보기에는 그 글의 제목과 사진이 나온다. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const robots = { index: false, follow: false, googleBot: { index: false, follow: false } };
  const step = parseStep((await searchParams).step);
  if (step === null) return { title: '단계별 글', robots };
  const { title, goal: description } = JOURNEY_STEPS[step - 1];
  const image = { url: `/images/check/share-step-${step}.jpg`, width: 800, height: 420, alt: '' };
  return {
    title: '단계별 글',
    description,
    robots,
    openGraph: { type: 'article', locale: 'ko_KR', siteName: '헤르프리', url: stepHref(step), title, description, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  };
}

/** 단계는 주소의 ?step= 에만 둔다. 방문 통계는 물음표 뒤를 버리고 Referer도 막아 두어 고른 고민이 남지 않는다. */
export default async function StepArticlePage({ searchParams }: Props) {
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
