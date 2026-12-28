'use client';

import { useEffect, useState } from 'react';
import { buildPublicPath } from '@/domain/assets/static';
import { moonAge, moonLight } from '@/domain/journal/moonPhase';
import { cn } from '@/lib/cn';
import styles from './moon.module.css';

const SHADE_SIZE = 128;
/** 빛이 없는 쪽. 달 표면이 그대로 보이게 얇은 그림자만 얹는다. */
const NIGHT = [72, 36, 34];
const NIGHT_COVER = 150;
const shades = new Map<string, string>();

/** 보름달 사진 위에 얹을 그날의 그늘. 사진을 날짜마다 만들어 두지 않아도 된다. */
function drawShade(date: string): string {
  const ready = shades.get(date);
  if (ready !== undefined) return ready;
  const canvas = document.createElement('canvas');
  canvas.width = SHADE_SIZE;
  canvas.height = SHADE_SIZE;
  const context = canvas.getContext('2d');
  if (!context) return '';
  const pixels = context.createImageData(SHADE_SIZE, SHADE_SIZE);
  const age = moonAge(date);
  const half = SHADE_SIZE / 2;
  for (let row = 0; row < SHADE_SIZE; row += 1) {
    for (let column = 0; column < SHADE_SIZE; column += 1) {
      const light = moonLight((column + 0.5) / half - 1, (row + 0.5) / half - 1, age);
      pixels.data.set([...NIGHT, Math.round((1 - light) * NIGHT_COVER)], (row * SHADE_SIZE + column) * 4);
    }
  }
  context.putImageData(pixels, 0, 0);
  const url = canvas.toDataURL();
  shades.set(date, url);
  return url;
}

type MoonImageProps = {
  date: string | null;
  /** 증상이 있던 날 달 둘레에 번지는 붉은빛의 세기(1~5). 0이면 없음. */
  red?: number;
  small?: boolean;
  className?: string;
};

/** 증상 기록을 붉은빛의 세기로 바꾼다. 점수를 안 적은 날은 가장 옅게 두고, 숫자는 보여주지 않는다. */
export function moonRed({ hadSymptoms, severity }: { hadSymptoms: boolean; severity: number | null }): number {
  return hadSymptoms ? Math.min(5, Math.max(1, Math.round(severity ?? 1))) : 0;
}

/** 그날 밤의 달. date가 없으면(날짜를 아직 모르는 첫 순간) 보름달로 둔다. */
export function MoonImage({ date, red = 0, small = false, className }: MoonImageProps) {
  const [shade, setShade] = useState('');
  useEffect(() => setShade(date ? drawShade(date) : ''), [date]);

  return (
    <span className={cn(styles.moon, className)} aria-hidden>
      {red ? <span className={styles.red} data-red={red} /> : null}
      <img src={buildPublicPath(`images/home/${small ? 'moon-small' : 'moon'}.webp`)} alt="" />
      {shade ? <img src={shade} alt="" /> : null}
    </span>
  );
}
