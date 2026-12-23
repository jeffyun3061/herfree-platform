import Link from 'next/link';

type HomeSectionHeadingProps = {
  title: string;
  description?: string;
  note?: string;
  href?: string;
};

export function HomeSectionHeading({ title, description, note, href }: HomeSectionHeadingProps) {
  return (
    <div className="mb-3 px-1.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="hf-display text-[20px] font-extrabold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">
          {title}
        </h2>
        {href ? (
          <Link
            href={href}
            aria-label={`${title} 전체보기`}
            className="-my-2 -mr-1.5 flex min-h-11 shrink-0 items-center px-1.5 text-[13px] font-medium text-[#15695E]"
          >
            전체보기 ›
          </Link>
        ) : note ? (
          <span className="shrink-0 text-[12px] text-[#757C73]">{note}</span>
        ) : null}
      </div>
      {description ? <p className="mt-1 text-[13px] leading-[1.6] text-[#5C645A]">{description}</p> : null}
    </div>
  );
}
