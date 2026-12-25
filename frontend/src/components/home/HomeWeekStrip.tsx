import Link from 'next/link';
import { buildJournalWeekDays, formatJournalDateTitle, formatJournalDayNumber, formatJournalWeekday, todayJournalDate } from '@/domain/journal/calendar';
import type { JournalTimelineDay } from '@/domain/journal/types';
import { cn } from '@/lib/cn';

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5.5 12.5l4.2 4.2 8.8-9.2" />
    </svg>
  );
}

/** 색만으로 구분하지 않도록 증상 있던 날은 체크 대신 점을 찍는다. */
function SymptomDot() {
  return <span className="h-2.5 w-2.5 rounded-full bg-[#A23E22]" aria-hidden />;
}

const CIRCLE_CLASS = 'flex h-9 w-9 max-[359px]:h-8 max-[359px]:w-8 items-center justify-center rounded-full text-[14px] font-medium transition-colors';

/** 이번 주 월~일 기록. 지난 날과 오늘을 누르면 그날 기록 화면으로 간다. */
export function HomeWeekStrip({ days }: { days: JournalTimelineDay[] }) {
  if (days.length === 0) return null;
  const today = todayJournalDate();
  const byDate = new Map(days.map((day) => [day.date, day]));
  const week = buildJournalWeekDays(today);
  const recordedCount = week.filter((date) => byDate.get(date)?.recorded).length;
  const hasSymptomDay = week.some((date) => byDate.get(date)?.hadSymptoms);

  return (
    <section aria-label="이번 주 기록">
      <div className="flex items-center justify-between gap-3 text-[14px] text-[#5C645A]">
        <p>
          {recordedCount > 0 ? (
            <>
              이번 주 <strong className="font-bold text-[#15695E]">{recordedCount}일</strong> 기록했어요
            </>
          ) : (
            '이번 주 첫 기록을 남겨 보세요'
          )}
        </p>
        {hasSymptomDay ? (
          <p className="flex items-center gap-1.5 text-[12px]">
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#F0C6B4]" aria-hidden>
              <span className="h-1.5 w-1.5 rounded-full bg-[#A23E22]" />
            </span>
            증상 있던 날
          </p>
        ) : null}
      </div>
      <ol className="mt-1.5 grid grid-cols-7 max-[359px]:-mx-3.5">
        {week.map((date) => {
          const day = byDate.get(date);
          const isToday = date === today;
          const isFuture = date > today;
          const weekday = formatJournalWeekday(date);
          const state = day?.hadSymptoms ? '증상 기록함' : day?.recorded ? '기록함' : '기록 없음';
          const label = `${formatJournalDateTitle(date).replace(/^\d+년 /, '')} ${weekday}요일${isToday ? ' 오늘' : ''}, ${state}`;
          const content = (
            <>
              <span className={cn('text-[12px] leading-[1.5]', isToday ? 'font-bold text-[#1E2621]' : 'text-[#666D64]')}>{weekday}</span>
              <span
                className={cn(
                  CIRCLE_CLASS,
                  day?.hadSymptoms
                    ? 'bg-[#F0C6B4]'
                    : day?.recorded
                      ? 'bg-[#CFE5DC] text-[#15695E]'
                      : isFuture
                        ? 'text-[#666D64]'
                        : 'bg-[#F1EADC] text-[#4A514B] group-hover:bg-[#E9DFCC] lg:bg-[#E2D8C5] lg:group-hover:bg-[#D9CDB6]',
                  isToday && 'ring-2 ring-primary ring-offset-2 ring-offset-hf-page lg:ring-offset-[#F0E9DD]',
                )}
              >
                {day?.hadSymptoms ? <SymptomDot /> : day?.recorded ? <CheckIcon /> : formatJournalDayNumber(date)}
              </span>
            </>
          );
          return (
            <li key={date}>
              {isFuture ? (
                <span className="flex flex-col items-center gap-1.5 py-1.5">{content}</span>
              ) : (
                <Link
                  href={`/record?date=${date}`}
                  aria-label={label}
                  aria-current={isToday ? 'date' : undefined}
                  className="group flex flex-col items-center gap-1.5 rounded-hf-m py-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
