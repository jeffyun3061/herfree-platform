import { PUBLIC_IMAGES } from '@/domain/assets/static';
import type { RelapseProgress } from '@/domain/journal/homeSummary';
import { cn } from '@/lib/cn';

/** 사진 배경 일지 카드의 틀 — 비회원 예시 카드와 회원 카드가 같이 쓴다. */

export type JournalCardTone = 'calm' | 'prodrome' | 'symptom';

const TONE: Record<JournalCardTone, { dot: string; overlay: string }> = {
  calm: {
    dot: '#8AD4B8',
    overlay: 'linear-gradient(180deg, rgba(7,37,31,.62) 0%, rgba(7,37,31,.42) 42%, rgba(7,37,31,.76) 78%, #07251F 100%)',
  },
  prodrome: {
    dot: '#F0B27A',
    overlay: 'linear-gradient(180deg, rgba(46,34,14,.62) 0%, rgba(46,34,14,.42) 42%, rgba(40,34,20,.74) 78%, #07251F 100%)',
  },
  symptom: {
    dot: '#EF8C6B',
    overlay: 'linear-gradient(180deg, rgba(50,20,14,.62) 0%, rgba(50,20,14,.42) 42%, rgba(50,26,20,.76) 78%, #07251F 100%)',
  },
};

type JournalPhotoCardProps = {
  tone?: JournalCardTone;
  top: React.ReactNode;
  statusTitle: string;
  statusTitleAs?: 'h2' | 'p';
  statusDetail: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function JournalPhotoCard({
  tone = 'calm',
  top,
  statusTitle,
  statusTitleAs: StatusTitle = 'p',
  statusDetail,
  children,
  className,
}: JournalPhotoCardProps) {
  return (
    <section
      className={cn(
        'w-full min-w-0 overflow-hidden rounded-[24px] bg-[#07251F] text-white shadow-[0_26px_52px_-30px_rgba(7,37,31,.65)]',
        className,
      )}
    >
      <div className="relative">
        <img
          src={PUBLIC_IMAGES.journalDashboardCard}
          srcSet={`${PUBLIC_IMAGES.journalDashboardCardSmall} 750w, ${PUBLIC_IMAGES.journalDashboardCard} 1125w`}
          sizes="(min-width: 430px) 398px, 100vw"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_38%]"
        />
        <div className="absolute inset-x-0 -bottom-px top-0" style={{ background: TONE[tone].overlay }} aria-hidden />
        <div className="relative flex min-h-[196px] flex-col justify-between gap-6 px-5 pb-3.5 pt-[18px]">
          {top}
          <div>
            <p className="flex items-center gap-2 text-[12.5px] font-semibold">
              <span className="h-2 w-2 rounded-full" style={{ background: TONE[tone].dot }} aria-hidden />
              오늘 상태
            </p>
            <StatusTitle className="hf-display mt-1 text-[28px] font-bold leading-[1.35]">{statusTitle}</StatusTitle>
            <p className="mt-1 break-keep text-[13px] leading-[1.5] text-white/90">{statusDetail}</p>
          </div>
        </div>
      </div>
      <div className="px-5 pb-5 pt-3">{children}</div>
    </section>
  );
}

export function RelapseProgressBar({ progress }: { progress: RelapseProgress }) {
  const { title, note, percent, startLabel, endLabel } = progress;
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-bold">{title}</span>
        {note ? <span className="text-right text-[12px] text-white/75">{note}</span> : null}
      </p>
      {percent != null ? (
        <div className="mt-2 flex items-center" aria-hidden>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#8AD4B8]" style={{ width: `${percent}%` }} />
          </div>
          <span className="-ml-0.5 h-[18px] w-[2px] rounded-full bg-[#F0C778]" />
        </div>
      ) : null}
      {startLabel || endLabel ? (
        <p className="mt-2 flex justify-between gap-3 text-[12px] text-white/75">
          <span>{startLabel}</span>
          <span className="text-right">{endLabel}</span>
        </p>
      ) : null}
    </div>
  );
}

export type JournalMetric = { label: string; value: string; unit: string };

export function JournalMetricRow({ metrics }: { metrics: JournalMetric[] }) {
  return (
    <dl className="grid grid-cols-4 gap-1 text-center">
      {metrics.map((metric) => (
        <div key={metric.label} className="flex flex-col-reverse">
          <dt className="mt-1.5 whitespace-nowrap text-[11px] text-white/75">{metric.label}</dt>
          <dd className="text-[20px] font-extrabold leading-none">
            {metric.value}
            {metric.value === '-' ? null : (
              <span className="ml-0.5 text-[12px] font-medium text-white/75">{metric.unit}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
