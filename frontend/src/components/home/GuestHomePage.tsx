'use client';

import { useEffect, useMemo, useState } from 'react';
import { MoonCalendar } from '@/components/home/moon/MoonCalendar';
import { MoonHome } from '@/components/home/moon/MoonHome';
import { formatJournalMonthTitle, todayJournalDate } from '@/domain/journal/calendar';
import { buildExampleMonth, EXAMPLE_SYMPTOM_FREE_DAYS } from '@/domain/journal/moonExample';

/** isChecking: 로그인했는지 아직 모르는 첫 순간. 회원이 비회원용 저장 버튼을 누르지 않게 잠시 막는다. */
export function GuestHomePage({ isChecking = false }: { isChecking?: boolean }) {
  // 날짜는 브라우저에서 정한다. 미리 만들어 둔 화면에 어제 날짜가 박히는 일을 막는다.
  const [today, setToday] = useState('');
  useEffect(() => setToday(todayJournalDate()), []);
  const example = useMemo(() => (today ? buildExampleMonth(today) : { month: '', records: [] }), [today]);

  return (
    <MoonHome
      audience="guest"
      today={today}
      title={<>하루를 적으면<br />달이 하나 떠요</>}
      stat={<><span>증상 없이</span><strong>{EXAMPLE_SYMPTOM_FREE_DAYS}일째</strong></>}
      cardMode={isChecking ? 'waiting' : 'guest'}
      calendar={
        <MoonCalendar
          month={example.month}
          today={today}
          records={example.records}
          hint={example.month ? `${formatJournalMonthTitle(example.month)} 예시 기록이에요. 날을 눌러 보세요.` : '예시 기록이에요. 날을 눌러 보세요.'}
        />
      }
    />
  );
}
