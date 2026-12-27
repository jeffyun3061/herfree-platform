import { PUBLIC_IMAGES } from '@/domain/assets/static';

type MyPageHeroProps = {
  avatar: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  /** 사진 아래 진한 면. 회원은 숫자, 비회원은 가입·로그인 */
  children: React.ReactNode;
};

/** 마이페이지 사진 카드. 회원·비회원이 같이 쓴다. PC에서는 옆 구역 높이에 맞춰 사진이 늘어난다. */
export function MyPageHero({ avatar, title, subtitle, children }: MyPageHeroProps) {
  return (
    <section className="overflow-hidden rounded-hf-l bg-[#07251F] text-white lg:flex lg:flex-col">
      <div className="relative lg:flex lg:flex-1 lg:flex-col">
        <img
          src={PUBLIC_IMAGES.journalDashboardCard}
          srcSet={`${PUBLIC_IMAGES.journalDashboardCardSmall} 750w, ${PUBLIC_IMAGES.journalDashboardCard} 1125w`}
          sizes="(min-width: 1024px) 480px, (min-width: 430px) 390px, 100vw"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
        />
        <div
          className="absolute inset-x-0 -bottom-px top-0"
          style={{ background: 'linear-gradient(180deg, rgba(7,37,31,.5) 0%, rgba(7,37,31,.56) 50%, #07251F 100%)' }}
          aria-hidden
        />
        <div className="relative flex min-h-[148px] items-end gap-3.5 px-5 pb-4 pt-5 lg:flex-1">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/[0.92] text-[24px] text-[#1D7A5E]">
            {avatar}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="hf-display line-clamp-2 break-keep text-[20px] font-bold leading-[1.35] tracking-[-0.01em] [overflow-wrap:anywhere]">{title}</h2>
            <p className="mt-0.5 truncate text-[14px] text-white/90">{subtitle}</p>
          </div>
        </div>
      </div>
      <div className="px-5 pb-5 pt-1">{children}</div>
    </section>
  );
}
