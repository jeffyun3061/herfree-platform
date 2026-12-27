import Link from 'next/link';
import { FaqPicture, POPULAR_FAQ_TITLE } from '@/components/faq/FaqPicture';
import { POPULAR_FAQS } from '@/domain/faq/explore';

const PILL_COUNT = 4;

/** 많이 찾는 질문을 알약 모양 버튼으로 보여준다. 누르면 FAQ에서 그 답이 펼쳐진다. */
export function HomeQuestionPills() {
  return (
    <section aria-label="많이 찾는 질문">
      <div className="flex items-center justify-between gap-3">
        <h2 className="hf-display text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">이런 질문을 많이 해요</h2>
        <FaqPicture name={POPULAR_FAQ_TITLE} />
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {POPULAR_FAQS.slice(0, PILL_COUNT).map((entry) => (
          <li key={entry.key}>
            <Link
              href={`/qna?faq=${entry.key}#faq-${entry.key}`}
              className="flex min-h-11 items-center break-keep rounded-full bg-[#F3ECDD] px-4 py-2 text-[14px] font-medium leading-[1.45] tracking-[-0.01em] text-[#1E2621] transition-colors hover:bg-[#EDE4D2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {entry.question}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
