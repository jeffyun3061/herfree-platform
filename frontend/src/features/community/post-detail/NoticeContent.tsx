import Link from 'next/link';
import { ReadableContent } from '@/components/content/ReadableContent';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { splitNoticeLinks } from '@/domain/post/noticeLink';

/** 공지 본문. 우리 사이트 안내 화면 주소가 적힌 줄은 버튼으로 보인다. */
export function NoticeContent({ content }: { content: string }) {
  return (
    <div className="space-y-5">
      {splitNoticeLinks(content).map((part, index) => part.type === 'link' ? (
        <Link
          key={index}
          href={part.href}
          className="hf-btn hf-btn-dark flex min-h-12 items-center justify-between gap-3 rounded-hf-m bg-[#0B3B36] px-4 py-3 text-[16px] font-bold leading-[1.4] text-white hover:bg-[#15695E] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="min-w-0 break-keep [overflow-wrap:anywhere]">{part.label}</span>
          <ChevronRightIcon className="h-4 w-4 shrink-0" />
        </Link>
      ) : (
        <ReadableContent key={index} text={part.text} variant="community" className="text-[#2C342E]" />
      ))}
    </div>
  );
}
