import type { Metadata } from 'next';
import { HerfreeCheck } from '@/components/check/HerfreeCheck';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { CHECK_SHARE_TEXT } from '@/domain/check/share';

const { title: shareTitle, description: shareDescription } = CHECK_SHARE_TEXT;
const shareImage = { url: '/images/check/share.png', width: 1200, height: 630, alt: '헤르페스, 얼마나 알고 있나요? 맞아요, 아니에요로 푸는 21문제' };

export const metadata: Metadata = {
  title: '헤르페스 이해 테스트',
  alternates: { canonical: '/check' },
  description: '헤르페스를 얼마나 알고 있는지 21문제 퀴즈로 살펴보고, 먼저 보면 좋은 글을 찾아보세요. 로그인 없이 할 수 있어요.',
  openGraph: { type: 'website', locale: 'ko_KR', siteName: '헤르프리', url: '/check', title: shareTitle, description: shareDescription, images: [shareImage] },
  twitter: { card: 'summary_large_image', title: shareTitle, description: shareDescription, images: [shareImage.url] },
};

export default function CheckPage() {
  return (
    <div className="content-screen mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
      <ScreenHeader className="lg:hidden" />
      <HerfreeCheck />
    </div>
  );
}
