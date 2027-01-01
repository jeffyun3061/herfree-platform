import Link from 'next/link';
import { FaqPicture } from '@/components/faq/FaqPicture';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { cn } from '@/lib/cn';

/** 테스트로 들어가는 카드. 문구는 진이 정했고, 색·제목·버튼은 홈의 다른 구역과 같다. */
export function HomeCheckCard({ className }: { className?: string }) {
  return (
    <section aria-label="헤르페스 이해 테스트" className={cn('pc-panel max-lg:rounded-hf-l max-lg:bg-[#F3ECDD]', className)}>
      <Link
        href="/check"
        className="group block rounded-hf-l p-5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:flex lg:items-center lg:justify-between lg:gap-8 lg:px-8 lg:py-6"
      >
        <span className="flex items-start justify-between gap-4 lg:flex-row-reverse lg:items-center">
          <span className="block">
            <span className="hf-display block break-keep text-[20px] font-bold leading-[1.45] tracking-[-0.01em] text-[#1E2621]">
              헤르페스,
              <br className="lg:hidden" /> 언제쯤 괜찮아질까?
            </span>
            <span className="mt-1.5 block whitespace-nowrap text-[14px] leading-[1.6] text-[#5C645A] lg:mt-0.5">마음이 힘들 때 · 약 3분이면 끝나요</span>
          </span>
          <FaqPicture name="마음건강" />
        </span>
        <span className="mt-5 flex min-h-[52px] items-center justify-center gap-1 rounded-hf-m bg-primary px-6 text-[16px] font-bold text-white transition-colors group-hover:bg-primary-light lg:mt-0 lg:min-h-12 lg:shrink-0">
          테스트 해보기
          <ChevronRightIcon className="h-4 w-4" />
        </span>
      </Link>
    </section>
  );
}
