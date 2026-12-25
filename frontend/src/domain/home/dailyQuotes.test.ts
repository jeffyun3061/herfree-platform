import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DAILY_QUOTES } from '@/domain/home/dailyQuotes';

it('명언마다 서로 다른 사진이 실제로 있다', () => {
  const images = DAILY_QUOTES.map(({ image }) => image);
  expect(new Set(images).size).toBe(DAILY_QUOTES.length);
  for (const image of images) expect(existsSync(`public${image}`)).toBe(true);
});
