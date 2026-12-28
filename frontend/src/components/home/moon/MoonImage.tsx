'use client';

import { useEffect, useState } from 'react';
import { buildPublicPath } from '@/domain/assets/static';
import { moonAge, moonLight } from '@/domain/journal/moonPhase';
import { cn } from '@/lib/cn';
import styles from './moon.module.css';

const SHADE_SIZE = 128;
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
      pixels.data.set([20, 73, 67, Math.round((1 - light) * 255)], (row * SHADE_SIZE + column) * 4);
    }
  }
  context.putImageData(pixels, 0, 0);
  const url = canvas.toDataURL();
  shades.set(date, url);
  return url;
}

/** 그날 밤의 달. date가 없으면(날짜를 아직 모르는 첫 순간) 보름달로 둔다. */
export function MoonImage({ date, small = false, className }: { date: string | null; small?: boolean; className?: string }) {
  const [shade, setShade] = useState('');
  useEffect(() => setShade(date ? drawShade(date) : ''), [date]);

  return (
    <span className={cn(styles.moon, className)} aria-hidden>
      <img src={buildPublicPath(`images/home/${small ? 'moon-small' : 'moon'}.webp`)} alt="" />
      {shade ? <img src={shade} alt="" className={styles.shade} /> : null}
    </span>
  );
}
