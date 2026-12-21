import Link from 'next/link';
import { ChevronRightIcon } from '@/components/home/HomeIcons';

export function MyPageMenuGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mt-5" aria-label={label}>
      <h2 className="mb-2 px-1 text-[12px] font-semibold text-[#6B7268]">{label}</h2>
      <div className="mypage-menu-card">{children}</div>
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
    <Link href={href} className="mypage-menu-row transition-colors hover:bg-[#FBF7EE]">
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center text-[#1E2621]" aria-hidden>
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-semibold text-[#15201D]">{label}</span>
          {sub ? <span className="mt-0.5 block truncate text-[11.5px] text-[#6B7268]">{sub}</span> : null}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {count != null ? (
          <span className="text-[13px] font-bold text-[#15695E]">
            {count}
            <span className="sr-only">개</span>
          </span>
        ) : null}
        <ChevronRightIcon className="h-4 w-4 text-[#B4B8AE]" />
      </span>
    </Link>
  );
}
