import { InlineTopActions } from '@/components/layout/InlineTopActions';
import { PUBLIC_IMAGES } from '@/domain/assets/static';

type MyPageHeroProps = {
  avatar: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  /** 회원 화면 상단 제목은 h1, 비회원도 h1 */
  titleId?: string;
};

/** 마이페이지 상단 사진 띠. 회원·비회원이 같이 쓴다. */
export function MyPageHero({ avatar, title, subtitle, titleId }: MyPageHeroProps) {
  return (
    <section className="relative h-[150px] overflow-hidden lg:mt-4 lg:rounded-[24px]">
      <img
        src={PUBLIC_IMAGES.journalDashboardCard}
        srcSet={`${PUBLIC_IMAGES.journalDashboardCardSmall} 750w, ${PUBLIC_IMAGES.journalDashboardCard} 1125w`}
        sizes="(min-width: 1024px) 760px, 100vw"
        alt=""
        className="absolute inset-0 h-full w-full object-cover object-[50%_40%]"
      />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(7,37,31,.55) 0%, rgba(7,37,31,.45) 45%, rgba(7,37,31,.82) 100%)' }}
        aria-hidden
      />
      <div className="absolute inset-x-0 top-0 z-10 hf-screen-header-block">
        <div className="hf-inner-top flex justify-end">
          <InlineTopActions variant="onDark" />
        </div>
      </div>
      <div className="absolute bottom-[18px] left-0 right-0 flex items-center gap-[13px] hf-page-x">
        <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-white/[0.92] text-[24px] text-[#1D7A5E] shadow-[0_8px_18px_-8px_rgba(0,0,0,.3)]">
          {avatar}
        </span>
        <div className="min-w-0 flex-1">
          <h1 id={titleId} className="hf-display truncate text-[19px] font-bold tracking-[-0.01em] text-white">
            {title}
          </h1>
          <p className="mt-0.5 truncate text-[12px] text-white/85">{subtitle}</p>
        </div>
      </div>
    </section>
  );
}
