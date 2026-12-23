import type { ReactNode } from 'react';
import type { FaqEntry } from '@/domain/faq/explore';

type FaqListProps = {
  title: string;
  note?: string;
  entries: FaqEntry[];
  renderShortcut: (entry: FaqEntry) => ReactNode;
};

export function FaqList({ title, note, entries, renderShortcut }: FaqListProps) {
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 px-1.5 pb-2.5">
        <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#1E2621]">{title}</h2>
        {note ? <span className="shrink-0 text-[12px] hf-text-muted">{note}</span> : null}
      </div>
      <div className="hf-card overflow-hidden">
        {entries.map((entry) => (
          <details
            key={entry.key}
            id={`faq-${entry.key}`}
            className="group scroll-mt-24 border-t border-[#F2ECE1] first:border-t-0"
          >
            <summary className="flex min-h-[52px] cursor-pointer list-none items-center gap-3 px-4 py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
              <span className="hf-display shrink-0 text-[16px] font-extrabold leading-none text-[#B98A3C]" aria-hidden>
                Q
              </span>
              <span className="flex-1 break-keep text-[14px] font-semibold leading-[1.5] tracking-[-0.01em] text-[#1E2621]">
                {entry.question}
              </span>
              <svg
                viewBox="0 0 24 24"
                className="h-[18px] w-[18px] shrink-0 text-[#9A9F94] transition-transform group-open:rotate-180 group-open:text-primary"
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
            <div className="pb-4 pl-[43px] pr-4">
              <p className="break-keep text-[13.5px] leading-[1.75] text-[#5C645A]">{entry.answer}</p>
              {renderShortcut(entry)}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
