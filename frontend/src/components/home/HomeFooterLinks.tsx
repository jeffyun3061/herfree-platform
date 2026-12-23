import Link from 'next/link';
import { ConsultIcon, QuestionIcon, VideoIcon } from '@/components/home/HomeIcons';

const SHORTCUTS = [
  { href: '/qna', label: 'FAQ', Icon: QuestionIcon },
  { href: '/videos', label: '영상', Icon: VideoIcon },
  { href: '/consult', label: '상담문의', Icon: ConsultIcon },
] as const;

export function HomeFooterLinks() {
  return (
    <div>
      <nav aria-label="바로가기" className="grid grid-cols-3 gap-2">
        {SHORTCUTS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-[12px] border border-[#E5DDCF] text-[13px] font-medium text-[#3C443E] transition-colors hover:border-[#B9C4BC]"
          >
            <Icon className="h-[17px] w-[17px] text-primary" />
            {label}
          </Link>
        ))}
      </nav>
      <footer className="pb-2 pt-8 text-center">
        <p className="hf-display text-[15px] leading-[1.7] text-[#757C73]">오늘도, 담담하게</p>
        <p className="mt-1 text-[12px] text-[#757C73]">헤르프리 · 익명 고민과 회원 커뮤니티</p>
      </footer>
    </div>
  );
}
