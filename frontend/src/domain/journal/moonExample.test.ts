import { describe, expect, it } from 'vitest';
import { buildExampleMonth, EXAMPLE_SYMPTOM_FREE_DAYS } from './moonExample';

describe('buildExampleMonth', () => {
  it.each(['2026-12-28', '2027-01-01', '2027-03-26'])('%s: 마지막 증상 날이 첫 화면의 일수와 맞는다', (today) => {
    const last = buildExampleMonth(today).records.filter(({ hadSymptoms }) => hadSymptoms).at(-1);
    expect((Date.parse(today) - Date.parse(last?.recordDate ?? '')) / 86_400_000).toBe(EXAMPLE_SYMPTOM_FREE_DAYS);
  });

  it('이번 달에 증상 날이 없으면 모두 증상 없는 기록이다', () => {
    expect(buildExampleMonth('2026-12-15').records.every(({ hadSymptoms, severity }) => !hadSymptoms && severity === null)).toBe(true);
  });
});
