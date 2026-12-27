import type { ReactNode } from 'react';
import { FaqPicture } from '@/components/faq/FaqPicture';
import type { FaqEntry } from '@/domain/faq/explore';

type FaqListProps = {
  title: string;
  note?: string;
  entries: FaqEntry[];
  renderShortcut: (entry: FaqEntry) => ReactNode;
};

/** 질문 묶음. 상자 대신 제목 아래 선과 줄로 나눈다. */
export function FaqList({ title, note, entries, renderShortcut }: FaqListProps) {
  return (
    <section aria-label={title}>
      <div className="flex items-end justify-between gap-3 border-b border-[#CCC3B2] pb-2.5">
        <h2 className="hf-display break-keep text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">{title}</h2>
        {note ? <span className="shrink-0 text-[12px] text-[#666D64]">{note}</span> : <FaqPicture name={title} />}
      </div>
      {entries.map((entry) => (
        <details key={entry.key} id={`faq-${entry.key}`} className="group scroll-mt-24 border-b border-[#E2DACB]">
          <summary className="flex min-h-14 cursor-pointer list-none items-start gap-3 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
            <span className="hf-display w-4 shrink-0 text-[16px] font-bold leading-[1.5] text-[#8A6B2A]" aria-hidden>
              Q
            </span>
            <span className="min-w-0 flex-1 break-keep text-[16px] font-bold leading-[1.5] tracking-[-0.01em] text-[#1E2621] decoration-1 underline-offset-4 group-open:text-primary lg:[summary:hover_&]:underline">
              {entry.question}
            </span>
            <svg
              viewBox="0 0 24 24"
              className="mt-[3px] h-[18px] w-[18px] shrink-0 text-[#8D8877] transition-transform group-open:rotate-180 group-open:text-primary motion-reduce:transition-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>
          <div className="pb-6 pl-7">
            <p className="break-keep text-[16px] leading-[1.75] text-[#44534B] [overflow-wrap:anywhere]">{entry.answer}</p>
            {renderShortcut(entry)}
          </div>
        </details>
      ))}
    </section>
  );
}
