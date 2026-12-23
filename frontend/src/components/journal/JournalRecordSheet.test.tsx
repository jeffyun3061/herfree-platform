import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { JournalRecord } from '@/domain/journal/types';
import { JournalRecordSheet } from '@/components/journal/JournalRecordSheet';

function renderSheet(closeOnSave = true) {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <JournalRecordSheet
      open
      targetDate="2026-07-28"
      entryMode="daily"
      isSubmitting={false}
      closeOnSave={closeOnSave}
      onSave={onSave}
      onClose={onClose}
      onDateChange={vi.fn()}
    />,
  );
  return { onSave, onClose };
}

describe('JournalRecordSheet', () => {
  it('leaves close/navigation to a route container when closeOnSave is false', async () => {
    const { onSave, onClose } = renderSheet(false);

    fireEvent.click(screen.getByRole('button', { name: '기록 저장하기' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('keeps the existing close-after-save behavior by default', async () => {
    const { onSave, onClose } = renderSheet();

    fireEvent.click(screen.getByRole('button', { name: '기록 저장하기' }));

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it('기존 기록에 재발을 더할 때 손대지 않은 수면·메모를 바꾸지 않는다', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const initialRecord: JournalRecord = {
      id: 1, recordDate: '2026-07-28', medicationStatus: 'NORMAL', avgSleep: 'H7_PLUS', stressLevel: 'LOW',
      hadSymptoms: false, prodromalSymptoms: [], severity: null, triggers: [], memo: '원래 메모', mood: null,
      sleepHours: 7.5, supplementTaken: true, exerciseDone: false, createdAt: '', updatedAt: '',
    };
    render(
      <JournalRecordSheet
        open targetDate="2026-07-28" entryMode="relapse" initialRecord={initialRecord}
        isSubmitting={false} onSave={onSave} onClose={vi.fn()} onDateChange={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '과로' }));
    fireEvent.click(screen.getByRole('button', { name: '수정 저장하기' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    expect(onSave.mock.calls[0][0]).toMatchObject({
      hadSymptoms: true, severity: 3, triggers: ['OVERWORK'], sleepHours: 7.5, avgSleep: 'H7_PLUS',
      memo: '원래 메모', stressLevel: 'LOW', supplementTaken: true,
    });
  });
});
