import Link from 'next/link';
import { ConsultIcon, QuestionIcon, VideoIcon } from '@/components/home/HomeIcons';

const SHORTCUTS = [
  { href: '/qna', label: 'FAQ', Icon: QuestionIcon },
  { href: '/videos', label: '영상', Icon: VideoIcon },
  { href: '/consult', label: '상담문의', Icon: ConsultIcon },
] as const;

export function HomeFooterLinks() {
  return (
    <div className="mt-10 lg:mx-auto lg:max-w-[520px]">
      <nav aria-label="바로가기" className="grid grid-cols-3 gap-2.5 max-[359px]:gap-2">
        {SHORTCUTS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-hf-m border border-[#DDD4C3] text-[14px] font-medium text-[#1E2621] transition-colors hover:bg-[#F1EADC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Icon className="h-[18px] w-[18px] shrink-0 text-primary" />
            {label}
          </Link>
        ))}
      </nav>
      <footer className="pb-2 pt-8 text-center">
        <p className="hf-display text-[16px] leading-[1.7] text-[#666D64]">오늘도, 담담하게</p>
        <p className="mt-1 text-[12px] text-[#666D64]">헤르프리 · 익명 고민과 회원 커뮤니티</p>
      </footer>
    </div>
  );
}
