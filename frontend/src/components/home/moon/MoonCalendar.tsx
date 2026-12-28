'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MoonImage, moonRed } from '@/components/home/moon/MoonImage';
import { monthDay } from '@/components/home/moon/MoonRecordCard';
import { RecordFacts } from '@/components/home/moon/RecordFacts';
import { buildJournalMonthCalendar } from '@/domain/journal/calendar';
import type { MoonDayRecord } from '@/domain/journal/moonExample';
import { cn } from '@/lib/cn';
import styles from './moon.module.css';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

type MoonCalendarProps = {
  /** 보여줄 달에 든 아무 날짜. 비어 있으면 자리만 잡는다. */
  month: string;
  today: string;
  records: MoonDayRecord[];
  hint: React.ReactNode;
  /** 막 저장한 날. 그날 카드를 연다. */
  focusDate?: string | null;
  journalHref?: string;
};

/** 한 달 달력. 적은 날에만 그날 밤의 달이 뜨고, 누르면 아래에 그날 기록이 보인다. */
export function MoonCalendar({ month, today, records, hint, focusDate = null, journalHref }: MoonCalendarProps) {
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    if (focusDate) setPicked(focusDate);
  }, [focusDate, records]);

  const byDate = new Map(records.map((record) => [record.recordDate, record]));
  const latest = records.reduce<string | null>((last, record) => (last === null || record.recordDate > last ? record.recordDate : last), null);
  const selected = (picked && byDate.get(picked)) || (latest ? byDate.get(latest) : undefined);

  return (
    <section aria-label="달 달력" className={cn(styles.section, styles.calendar)}>
      <div className={styles.head}>
        <h2>
          적은 날마다
          <br />
          그날 밤의 달이 떠요
        </h2>
      </div>
      <div className="flex items-center justify-between">
        <p className={styles.hint}>{hint}</p>
        {journalHref ? <Link href={journalHref} className={styles.all}>일지 보기</Link> : null}
      </div>
      <div className={styles.week} aria-hidden>
        {WEEKDAYS.map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className={styles.days}>
        {(month ? buildJournalMonthCalendar(month) : []).map(({ date }, index) => {
          if (!date) return <span key={`blank-${index}`} />;
          const day = Number(date.slice(8));
          const record = byDate.get(date);
          if (record) {
            const symptom = record.hadSymptoms ? `, 증상 ${record.severity ? `5 중 ${record.severity}` : '있었어요'}` : '';
            return (
              <button key={date} type="button" aria-label={`${monthDay(date)} 기록 보기${symptom}`} aria-pressed={selected?.recordDate === date} onClick={() => setPicked(date)}>
                <MoonImage date={date} red={moonRed(record)} small />
                {day}
              </button>
            );
          }
          return (
            <div key={date} className={date === today ? styles.today : undefined}>
              <i className={styles.slot} aria-hidden />
              {date === today ? '오늘' : day}
            </div>
          );
        })}
      </div>
      <p className={styles.redGuide}>
        <span aria-hidden>
          {[1, 2, 3, 4, 5].map((red) => <MoonImage key={red} date={null} red={red} small />)}
        </span>
        증상이 있던 날은 붉게 빛나요
      </p>
      {selected ? (
        <div className={styles.day} aria-live="polite">
          <MoonImage key={selected.recordDate} date={selected.recordDate} red={moonRed(selected)} />
          <div className="min-w-0">
            <h3>{monthDay(selected.recordDate)}</h3>
            <p>{selected.memo || '메모 없이 적었어요.'}</p>
          </div>
          <RecordFacts record={selected} />
        </div>
      ) : null}
    </section>
  );
}
