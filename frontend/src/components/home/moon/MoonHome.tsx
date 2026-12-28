'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { BrandMark } from '@/components/brand/BrandMark';
import type { CommunityAudience } from '@/components/community/CommunityPostRow';
import { MoonImage } from '@/components/home/moon/MoonImage';
import { MoonRecordCard, type RecordCardMode } from '@/components/home/moon/MoonRecordCard';
import { MoonCheckAndNotice, MoonColumns, MoonCommunity, MoonFooter, MoonQuote, MoonVideos } from '@/components/home/moon/MoonSections';
import { InlineTopActions } from '@/components/layout/InlineTopActions';
import type { JournalRecord } from '@/domain/journal/types';
import styles from './moon.module.css';

/** 항목을 하나 고를 때마다 큰 달이 이만큼 떠오른다. */
const RISE_PX = 13;
const RISE_STEPS = 3;

type MoonHomeProps = {
  audience: CommunityAudience;
  today: string;
  title: React.ReactNode;
  stat: React.ReactNode;
  cardMode: RecordCardMode;
  onSaved?: (record: JournalRecord) => void;
  calendar: React.ReactNode;
};

/** 비회원과 회원이 함께 쓰는 달 테마 홈의 틀. 순서는 진이 정했다. */
export function MoonHome({ audience, today, title, stat, cardMode, onSaved, calendar }: MoonHomeProps) {
  const [picked, setPicked] = useState('');
  const [progress, setProgress] = useState(0);
  const onProgress = useCallback((count: number) => setProgress(count), []);
  const date = picked || today;

  return (
    <div className={styles.home}>
      <div className={styles.hero}>
        <div className={styles.top}>
          <Link href="/" aria-label="헤르프리 홈" className={styles.logo}><BrandMark variant="glyph" /></Link>
          <InlineTopActions variant="onDark" />
        </div>
        <div className={styles.lead}>
          <h1>{title}</h1>
          <p className={styles.stat}>{stat}</p>
        </div>
        <div className={styles.big} style={{ transform: `translateY(${(RISE_STEPS - progress) * RISE_PX}px)` }}>
          <MoonImage date={date || null} />
        </div>
        <MoonRecordCard mode={cardMode} date={date} onDateChange={setPicked} onProgress={onProgress} onSaved={onSaved} />
      </div>
      {calendar}
      <MoonCheckAndNotice />
      <MoonCommunity audience={audience} />
      <MoonQuote today={today} />
      <MoonColumns />
      <MoonVideos />
      <MoonFooter />
    </div>
  );
}
