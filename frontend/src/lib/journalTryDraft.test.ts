import { afterEach, describe, expect, it, vi } from 'vitest';
import { recordToSheetForm } from '@/domain/journal/recordForm';
import { applyTryDraft, createEmptyTryDraft } from '@/domain/journal/tryDraft';
import { clearJournalTryDraft, holdJournalTryDraft, peekJournalTryDraft } from '@/lib/journalTryDraft';

const DATE = '2026-12-09';

afterEach(() => {
  clearJournalTryDraft();
  vi.useRealTimers();
});

describe('체험 양식 값 넘기기', () => {
  it('고른 값만 옮기고, 고르지 않은 답은 비워 둔다', () => {
    const form = recordToSheetForm(null, DATE, 'daily');
    const next = applyTryDraft(form, { ...createEmptyTryDraft(DATE), triggers: ['OVERWORK'], memo: ' 피곤 ' });
    expect(next).toMatchObject({
      hadSymptoms: true, severity: null, triggers: ['OVERWORK'], memo: '피곤', sleepHours: 7, stressLevel: null,
    });
    expect(applyTryDraft(form, createEmptyTryDraft(DATE))).toMatchObject({ hadSymptoms: false, severity: null });
  });

  it('아무것도 고르지 않았거나 다른 날짜면 넘기지 않는다', () => {
    holdJournalTryDraft(createEmptyTryDraft(DATE));
    expect(peekJournalTryDraft(DATE)).toBeNull();
    holdJournalTryDraft(createEmptyTryDraft(DATE), { keepEmpty: true });
    expect(peekJournalTryDraft(DATE)).not.toBeNull();
    holdJournalTryDraft({ ...createEmptyTryDraft(DATE), memo: '메모' });
    expect(peekJournalTryDraft('2026-12-08')).toBeNull();
    expect(peekJournalTryDraft(DATE)?.memo).toBe('메모');
  });

  it('30분이 지나면 버리고, 브라우저 저장소에는 남기지 않는다', () => {
    vi.useFakeTimers();
    holdJournalTryDraft({ ...createEmptyTryDraft(DATE), memo: '메모' });
    expect(sessionStorage.length + localStorage.length).toBe(0);
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(peekJournalTryDraft(DATE)).toBeNull();
  });
});
