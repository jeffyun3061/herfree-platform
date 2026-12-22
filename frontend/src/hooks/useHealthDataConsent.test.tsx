import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useHealthDataConsent } from '@/hooks/useJournal';
import * as usersApi from '@/lib/api/users';

vi.mock('@/lib/api/users', () => ({
  fetchHealthDataConsent: vi.fn(),
  updateHealthDataConsent: vi.fn(),
  updateHealthStatisticsConsent: vi.fn(),
}));

const api = vi.mocked(usersApi);

async function renderConsent() {
  const hook = renderHook(() => useHealthDataConsent(true));
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
}

describe('useHealthDataConsent with optional statistics consent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchHealthDataConsent.mockResolvedValueOnce({ agreed: false } as never).mockResolvedValue({ agreed: true } as never);
    api.updateHealthDataConsent.mockResolvedValue({ agreed: true } as never);
    api.updateHealthStatisticsConsent.mockResolvedValue({ agreed: true } as never);
  });

  it('does not touch statistics consent when unchecked', async () => {
    const { result } = await renderConsent();
    await act(async () => {
      await result.current.update(true, { statistics: false });
    });
    expect(api.updateHealthStatisticsConsent).not.toHaveBeenCalled();
    expect(result.current.data).toEqual({ agreed: true });
  });

  it('saves statistics only after the journal consent is saved', async () => {
    const { result } = await renderConsent();
    await act(async () => {
      await result.current.update(true, { statistics: true });
    });
    expect(api.updateHealthDataConsent).toHaveBeenCalledWith(true);
    expect(api.updateHealthStatisticsConsent).toHaveBeenCalledWith(true);
    expect(api.updateHealthDataConsent.mock.invocationCallOrder[0]).toBeLessThan(
      api.updateHealthStatisticsConsent.mock.invocationCallOrder[0],
    );
    expect(result.current.statisticsError).toBeNull();
  });

  it('skips statistics when the journal consent fails', async () => {
    api.updateHealthDataConsent.mockRejectedValueOnce(new Error('fail'));
    const { result } = await renderConsent();
    await act(async () => {
      await expect(result.current.update(true, { statistics: true })).rejects.toThrow('fail');
    });
    expect(api.updateHealthStatisticsConsent).not.toHaveBeenCalled();
    expect(result.current.updateError).toBe('fail');
  });

  it('keeps the journal open and reports when only statistics fails', async () => {
    api.updateHealthStatisticsConsent.mockRejectedValueOnce(new Error('stats down'));
    const { result } = await renderConsent();
    await act(async () => {
      await result.current.update(true, { statistics: true });
    });
    expect(result.current.data).toEqual({ agreed: true });
    expect(result.current.updateError).toBeNull();
    expect(result.current.statisticsError).toContain('통계 활용 동의는 저장하지 못했어요');
    act(() => result.current.clearStatisticsError());
    expect(result.current.statisticsError).toBeNull();
  });

  it('still saves statistics when the follow-up refetch fails', async () => {
    api.fetchHealthDataConsent.mockReset();
    api.fetchHealthDataConsent.mockResolvedValueOnce({ agreed: false } as never).mockRejectedValueOnce(new Error('refetch down'));
    const { result } = await renderConsent();
    await act(async () => {
      await result.current.update(true, { statistics: true });
    });
    expect(api.updateHealthStatisticsConsent).toHaveBeenCalledWith(true);
    expect(result.current.statisticsError).toBeNull();
    expect(result.current.error).toBe('refetch down');
    expect(result.current.isUpdating).toBe(false);
  });
});
