import Link from 'next/link';
import { ChevronRightIcon } from '@/components/home/HomeIcons';

type MyPageSectionProps = {
  title: string;
  /** 제목 위 작은 구분 */
  eyebrow?: string;
  /** 제목 오른쪽 상태 */
  aside?: React.ReactNode;
  /** PC에서 두 칸을 다 쓰고 줄도 두 줄로 나눈다 */
  wide?: boolean;
  children: React.ReactNode;
};

/** 마이페이지 구역. 상자 대신 제목 아래 선으로 나눈다. */
export function MyPageSection({ title, eyebrow, aside, wide = false, children }: MyPageSectionProps) {
  return (
    <section aria-label={title} className={wide ? 'lg:col-span-2' : undefined}>
      {eyebrow ? <p className="mb-1 text-[12px] font-bold text-[#8A6420]">{eyebrow}</p> : null}
      <div className="flex items-center justify-between gap-3 border-b border-[#CCC3B2] pb-2.5">
        <h2 className="hf-display break-keep text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">{title}</h2>
        {aside}
      </div>
      {wide ? <div className="lg:grid lg:grid-cols-2 lg:gap-x-14">{children}</div> : children}
    </section>
  );
}

type MyPageMenuRowProps = {
  href: string;
  icon: React.ReactNode;
  label: string;
  sub?: string;
  /** 개수. 모르면(로딩·실패) 넘기지 않는다 */
  count?: number | null;
};

export function MyPageMenuRow({ href, icon, label, sub, count }: MyPageMenuRowProps) {
  return (
    <Link
      href={href}
      className="group flex min-h-14 items-center gap-3.5 border-b border-[#E2DACB] py-3.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[16px] text-[#15695E]" aria-hidden>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-bold leading-[1.45] text-[#1E2621] decoration-1 underline-offset-4 group-hover:underline">{label}</span>
        {sub ? <span className="mt-0.5 block truncate text-[14px] leading-[1.45] text-[#5C645A]">{sub}</span> : null}
      </span>
      {count != null ? (
        <span className="shrink-0 text-[14px] font-bold text-[#15695E]">
          {count.toLocaleString('ko-KR')}
          <span className="sr-only">개</span>
        </span>
      ) : null}
      <ChevronRightIcon className="h-4 w-4 shrink-0 text-[#8D8877]" />
    </Link>
  );
}
