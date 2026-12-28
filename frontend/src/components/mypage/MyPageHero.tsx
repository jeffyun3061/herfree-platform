import { MoonCardBackdrop } from '@/components/journal/MoonCardBackdrop';

type MyPageHeroProps = {
  avatar: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  /** 달 아래 면. 회원은 숫자, 비회원은 가입·로그인 */
  children: React.ReactNode;
};

/** 마이페이지 달 카드. 회원·비회원이 같이 쓴다. */
export function MyPageHero({ avatar, title, subtitle, children }: MyPageHeroProps) {
  return (
    <section className="overflow-hidden hf-lift rounded-hf-l bg-[#0B3B36] text-white lg:flex lg:flex-col">
      <div className="relative lg:flex lg:flex-1 lg:flex-col">
        <MoonCardBackdrop className="-right-9 -top-[76px] w-[172px]" />
        <div className="relative flex items-center gap-3.5 px-5 pb-5 pt-6 lg:flex-1">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/[0.92] text-[24px] text-[#1D7A5E]">
            {avatar}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="hf-display line-clamp-2 break-keep [text-shadow:0_0_10px_rgba(7,37,31,0.75)] text-[20px] font-bold leading-[1.35] tracking-[-0.01em] [overflow-wrap:anywhere]">{title}</h2>
            <p className="mt-0.5 truncate text-[14px] text-white/90">{subtitle}</p>
          </div>
        </div>
      </div>
      <div className="px-5 pb-5 pt-1">{children}</div>
    </section>
  );
}
