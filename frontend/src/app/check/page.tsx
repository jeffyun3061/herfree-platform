import type { Metadata } from 'next';
import { HerfreeCheck } from '@/components/check/HerfreeCheck';
import { ScreenHeader } from '@/components/layout/ScreenHeader';

export const metadata: Metadata = {
  title: '헤르페스 이해 테스트',
  alternates: { canonical: '/check' },
  description: '헤르페스를 얼마나 알고 있는지 3분 만에 살펴보고, 먼저 보면 좋은 내용을 찾아보세요. 로그인 없이 할 수 있어요.',
};

export default function CheckPage() {
  return (
    <div className="content-screen mx-auto w-full max-w-app hf-scroll-pad-nav lg:max-w-none">
      <ScreenHeader className="lg:hidden" />
      <HerfreeCheck />
    </div>
  );
}
