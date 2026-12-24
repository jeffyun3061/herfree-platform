import { describe, expect, it } from 'vitest';
import { formatFeedTime } from './format';

const now = new Date('2026-12-24T12:00:00+09:00');

describe('formatFeedTime', () => {
  it.each([
    ['2026-12-24T11:59:40+09:00', '방금 전'],
    ['2026-12-24T11:30:00+09:00', '30분 전'],
    ['2026-12-24T09:00:00+09:00', '3시간 전'],
    ['2026-12-22T12:00:00+09:00', '2일 전'],
    ['2026-12-17T12:00:01+09:00', '6일 전'],
  ])('일주일 안의 %s은 %s로 보여 준다', (input, expected) => {
    expect(formatFeedTime(input, now)).toBe(expected);
  });

  it('일주일이 지나면 날짜로, 지난해 글은 연도까지 보여 준다', () => {
    expect(formatFeedTime('2026-12-06T12:00:00+09:00', now)).toBe('12.06');
    expect(formatFeedTime('2025-12-06T12:00:00+09:00', now)).toBe('25.12.06');
  });

  it('기기 시계가 조금 느려 미래로 보이는 글도 방금 전으로 보여 준다', () => {
    expect(formatFeedTime('2026-12-24T12:00:30+09:00', now)).toBe('방금 전');
  });
});
