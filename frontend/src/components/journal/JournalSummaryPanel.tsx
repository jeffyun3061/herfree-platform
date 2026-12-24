'use client';

import { useEffect, useRef, useState } from 'react';
import { JournalIcon } from '@/components/journal/JournalIcon';
import { PUBLIC_IMAGES, type JournalIconName } from '@/domain/assets/static';
import { formatMonthDayKo, type RelapseEpisode, type RelapseProgress } from '@/domain/journal/homeSummary';
import {
  buildRelapseIntervals,
  INTERVAL_PERIODS,
  PRECURSOR_MIN_EPISODES,
  severityWord,
  SUMMARY_HABIT_DAYS,
  type IntervalPeriodId,
  type LifestyleSummary,
  type RelapsePrecursors,
  withSubjectParticle,
} from '@/domain/journal/journalSummary';
import { cn } from '@/lib/cn';

export type PrecursorState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'unavailable' }
  | { status: 'ready'; data: RelapsePrecursors };

export type JournalSummaryPanelProps = {
  today: string;
  progress: RelapseProgress;
  lastRelapseDate: string | null;
  /** 이어서 기록한 일수 문구. 모르면 null */
  recordStreak: string | null;
  /** 증상 기록이 너무 많아 읽지 못했으면 null */
  episodes: RelapseEpisode[] | null;
  precursors: PrecursorState;
  lifestyle: LifestyleSummary;
  /** 비회원 예시 화면이면 카드마다 "예시"를 붙인다 */
  example?: boolean;
};

function ExampleTag({ show, dark = false }: { show?: boolean; dark?: boolean }) {
  if (!show) return null;
  return <span className={cn('shrink-0 text-[12px] font-bold', dark ? 'text-[#F0C778]' : 'text-[#8A6420]')}>예시</span>;
}

/** 상자 대신 제목 아래 선으로 구역을 나눈다. */
function SummarySection({ title, aside, example, children }: { title: string; aside?: React.ReactNode; example?: boolean; children: React.ReactNode }) {
  return (
    <section className="pt-9">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#CCC3B2] pb-2.5">
        <h2 className="hf-display text-[20px] font-bold leading-[1.4] tracking-[-0.01em] text-[#1E2621]">{title}</h2>
        <span className="flex shrink-0 items-center gap-2 text-right text-[12px] text-[#666D64]">
          {aside}
          <ExampleTag show={example} />
        </span>
      </div>
      {children}
    </section>
  );
}

function SectionNote({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-[14px] leading-[1.7] text-[#5C645A]">{children}</p>;
}

function RelapseFreeCard({ progress, lastRelapseDate, recordStreak, example }: Pick<JournalSummaryPanelProps, 'progress' | 'lastRelapseDate' | 'recordStreak' | 'example'>) {
  return (
    <section className="overflow-hidden rounded-hf-l bg-[#07251F] text-white lg:flex lg:flex-col">
      <div className="relative lg:flex-1">
        <img
          src={PUBLIC_IMAGES.journalDashboardCard}
          srcSet={`${PUBLIC_IMAGES.journalDashboardCardSmall} 750w, ${PUBLIC_IMAGES.journalDashboardCard} 1125w`}
          sizes="(min-width: 1024px) 480px, (min-width: 430px) 398px, 100vw"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_38%]"
        />
        <div
          className="absolute inset-x-0 -bottom-px top-0"
          style={{ background: 'linear-gradient(180deg, rgba(7,37,31,.66) 0%, rgba(7,37,31,.6) 50%, #07251F 100%)' }}
          aria-hidden
        />
        <div className="relative px-5 pb-4 pt-[18px]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[14px] font-medium text-white/90">
              {lastRelapseDate ? `마지막 재발 ${formatMonthDayKo(lastRelapseDate)} 이후` : '재발 기록 전'}
            </p>
            <ExampleTag show={example} dark />
          </div>
          <h2 className="hf-display mt-1.5 text-[28px] font-bold leading-[1.3]">{progress.title}</h2>
        </div>
      </div>
      <div className="px-5 pb-4 pt-1">
        {progress.percent != null ? (
          <div className="flex items-center" aria-hidden>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#8AD4B8]" style={{ width: `${progress.percent}%` }} />
            </div>
            <span className="-ml-0.5 h-4 w-[2px] rounded-full bg-[#F0C778]" />
          </div>
        ) : null}
        <p className="mt-2 flex justify-between gap-3 text-[12px] text-white/75">
          <span>{progress.note ?? progress.startLabel}</span>
          <span className="text-right">{progress.endLabel}</span>
        </p>
        {recordStreak ? (
          <p className="mt-3.5 flex items-center justify-between gap-3 border-t border-white/[0.14] pt-3.5 text-[14px]">
            <span className="font-bold">
              <span aria-hidden>🔥 </span>
              <span className="text-[#F0C778]">{recordStreak}</span> 연속 기록 중
            </span>
            <span className="text-right text-[12px] text-white/75 max-[359px]:hidden">꾸준할수록 흐름이 보여요</span>
          </p>
        ) : null}
      </div>
    </section>
  );
}

function SegmentTabs<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly { id: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-hf-m bg-[#EBE2D1] p-1" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
          className={cn(
            'min-h-11 rounded-hf-s text-[14px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
            value === option.id ? 'bg-hf-card font-bold text-primary' : 'text-[#5C645A] hover:text-[#1E2621]',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function shortDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number);
  return `${month}.${day}`;
}

function IntervalsCard({ today, episodes, example }: Pick<JournalSummaryPanelProps, 'today' | 'episodes' | 'example'>) {
  const [period, setPeriod] = useState<IntervalPeriodId>('6m');
  const days = INTERVAL_PERIODS.find((option) => option.id === period)?.days ?? 180;
  const intervals = episodes ? buildRelapseIntervals(episodes, today, days) : null;
  const max = intervals?.longestDays ?? 0;
  const barsRef = useRef<HTMLOListElement>(null);
  const barCount = intervals?.bars.length ?? 0;

  // 막대가 많으면 가로로 넘기고, 처음엔 가장 최근 쪽을 보여 준다.
  useEffect(() => {
    const list = barsRef.current;
    if (list) list.scrollLeft = list.scrollWidth;
  }, [barCount, period]);

  return (
    <SummarySection title="재발 간격" aside="재발과 재발 사이" example={example}>
      <SegmentTabs value={period} options={INTERVAL_PERIODS} onChange={setPeriod} label="재발 간격 기간" />
      {!intervals ? (
        <SectionNote>기록이 많아 간격을 계산하지 못했어요.</SectionNote>
      ) : intervals.bars.length === 0 ? (
        <SectionNote>
          이 기간에 재발이 두 번 이상 기록되면
          <br />
          재발 사이 간격이 보여요.
        </SectionNote>
      ) : (
        <>
          <ol
            ref={barsRef}
            className="mt-5 flex h-[150px] items-end gap-2 overflow-x-auto"
            aria-label={`재발 간격 막대 ${intervals.bars.length}개`}
          >
            {intervals.bars.map((bar, index, list) => (
              <li key={bar.date} className="flex h-full min-w-[42px] flex-1 flex-col items-center justify-end">
                <span className="mb-1.5 text-[14px] font-bold text-[#1E2621]">{bar.days}일</span>
                <span
                  className={cn('w-full max-w-14 rounded-hf-s', index === list.length - 1 ? 'bg-[#15695E]' : 'bg-[#BFDDD0]')}
                  style={{ height: `${Math.max(12, Math.round((bar.days / max) * 100))}px` }}
                  aria-hidden
                />
                <span className="mt-2 text-[12px] text-[#666D64]">{shortDate(bar.date)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 flex justify-between border-t border-[#E2DACB] pt-3.5 text-[14px] text-[#5C645A]">
            <span>
              평균 <strong className="font-bold text-[#1E2621]">{intervals.averageDays}일</strong>
            </span>
            <span>
              가장 길었던 간격 <strong className="font-bold text-[#1E2621]">{intervals.longestDays}일</strong>
            </span>
          </p>
        </>
      )}
    </SummarySection>
  );
}

function PrecursorsCard({ precursors, example }: Pick<JournalSummaryPanelProps, 'precursors' | 'example'>) {
  const ready = precursors.status === 'ready' ? precursors.data : null;
  const enough = ready != null && ready.analyzed >= PRECURSOR_MIN_EPISODES;
  const top = enough ? (ready.items[0] ?? null) : null;

  return (
    <SummarySection title="재발 무렵, 공통점" aside={enough ? `분석한 재발 ${ready.analyzed}번` : undefined} example={example}>
      <p className="-mt-1.5 mb-4 text-[12px] text-[#666D64]">재발 때 고른 계기 · 직전 3일 기록</p>
      {precursors.status === 'loading' ? (
        <div className="space-y-3" role="status" aria-label="공통점 불러오는 중">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-4 animate-pulse rounded bg-[#F1EBDF]" />
          ))}
        </div>
      ) : precursors.status === 'unavailable' ? (
        <SectionNote>재발 기록이 많아 공통점을 계산하지 못했어요.</SectionNote>
      ) : precursors.status === 'error' ? (
        <SectionNote>공통점을 불러오지 못했어요. 잠시 후 다시 열어 주세요.</SectionNote>
      ) : !enough || !ready ? (
        <SectionNote>분석할 기록이 있는 재발이 3번 이상이면 보여요.</SectionNote>
      ) : !top ? (
        <SectionNote>
          분석한 재발 {ready.analyzed}번에서
          <br />
          겹치는 계기나 수면·스트레스 신호는 없었어요.
        </SectionNote>
      ) : (
        <>
          <ul className="space-y-3">
            {ready.items.map((item) => (
              <li key={item.code} className="grid grid-cols-[72px_1fr_40px] items-center gap-3 text-[14px]">
                <span className="text-[#44534B]">{item.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-[#F4EEE3]" aria-hidden>
                  <span className="block h-full rounded-full bg-[#E0A93D]" style={{ width: `${Math.round((item.count / ready.analyzed) * 100)}%` }} />
                </span>
                <span className="text-right text-[12px] text-[#666D64]">
                  {item.count}/{ready.analyzed}번
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-hf-m bg-[#F6EDD8] px-4 py-3 text-[14px] leading-[1.6] text-[#6B5220]">
            분석한 재발 {ready.analyzed}번 중 {top.count}번에 {withSubjectParticle(top.label)} 기록됐어요.
          </p>
        </>
      )}
    </SummarySection>
  );
}

function HabitBar({ icon, label, value, percent, color }: { icon: JournalIconName; label: string; value: string; percent: number | null; color: string }) {
  return (
    <div>
      <p className="flex items-center justify-between text-[14px]">
        <span className="flex items-center gap-2 text-[#5C645A]">
          <JournalIcon name={icon} size={20} />
          {label}
        </span>
        <strong className="font-bold text-[#1E2621]">
          {value}
        </strong>
      </p>
      <span className="mt-2 block h-2 overflow-hidden rounded-full bg-[#F1EBDF]" aria-hidden>
        <span className="block h-full rounded-full" style={{ width: `${percent ?? 0}%`, background: color }} />
      </span>
    </div>
  );
}

function percentText(value: number | null): string {
  return value == null ? '기록 전' : `${value}%`;
}

function LifestyleCard({ lifestyle, example }: Pick<JournalSummaryPanelProps, 'lifestyle' | 'example'>) {
  const stress = lifestyle.highStressRate;
  return (
    <SummarySection title="생활 습관" aside={`최근 ${SUMMARY_HABIT_DAYS}일`} example={example}>
      <div className="space-y-4">
        <HabitBar icon="pill" label="영양제 복용률" value={percentText(lifestyle.supplementRate)} percent={lifestyle.supplementRate} color="#15695E" />
        <HabitBar icon="moon" label="수면 7시간 이상" value={percentText(lifestyle.enoughSleepRate)} percent={lifestyle.enoughSleepRate} color="#15695E" />
        <HabitBar icon="brain" label="스트레스 높은 날" value={percentText(stress)} percent={stress} color="#E0A93D" />
      </div>
      <dl className="mt-5 grid grid-cols-3 border-t border-[#E2DACB] pt-4 text-center">
        <div className="flex flex-col-reverse">
          <dt className="mt-1 text-[12px] text-[#666D64]">가장 심했던 정도</dt>
          <dd className="text-[18px] font-bold text-[#1E2621]">{severityWord(lifestyle.maxSeverity)}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="mt-1 text-[12px] text-[#666D64]">증상 있던 날</dt>
          <dd className="text-[18px] font-bold text-[#1E2621]">{lifestyle.symptomDays}일</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="mt-1 text-[12px] text-[#666D64]">기록한 날</dt>
          <dd className="text-[18px] font-bold text-[#1E2621]">{lifestyle.recordedDays}일</dd>
        </div>
      </dl>
    </SummarySection>
  );
}

/** 개인일지 요약 탭. 회원 기록과 비회원 예시가 같은 화면을 쓴다. */
export function JournalSummaryPanel(props: JournalSummaryPanelProps) {
  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-x-14 lg:pt-4 lg:[&>section:nth-child(2)]:pt-0">
      <RelapseFreeCard {...props} />
      <IntervalsCard {...props} />
      <PrecursorsCard {...props} />
      <LifestyleCard {...props} />
    </div>
  );
}
