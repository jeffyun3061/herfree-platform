import Link from 'next/link';

type HomeSectionHeadingProps = {
  title: string;
  description?: string;
  note?: string;
  href?: string;
  /** 제목과 다른 곳으로 가는 '전체보기'의 이름 */
  linkLabel?: string;
};

/** 홈 구역 제목. 아래 선이 목록의 시작을 알린다. */
export function HomeSectionHeading({ title, description, note, href, linkLabel = `${title} 전체보기` }: HomeSectionHeadingProps) {
  return (
    <div className="border-b border-[#CCC3B2] pb-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="hf-display text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">{title}</h2>
        {href ? (
          <Link
            href={href}
            aria-label={linkLabel}
            className="-my-2 flex min-h-11 shrink-0 items-center pl-3 text-[14px] font-medium text-[#15695E] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            전체보기
          </Link>
        ) : note ? (
          <span className="shrink-0 text-[12px] text-[#666D64]">{note}</span>
        ) : null}
      </div>
      {description ? <p className="mt-1 text-[14px] leading-[1.6] text-[#5C645A]">{description}</p> : null}
    </div>
  );
}
