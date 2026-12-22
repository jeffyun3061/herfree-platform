import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AVAILABILITY_ERROR_MESSAGE, useAvailabilityCheck } from '@/hooks/useAvailabilityCheck';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function setup(check: (value: string) => Promise<{ available: boolean }>) {
  return renderHook(() =>
    useAvailabilityCheck({
      normalize: (value) => value.trim().toLowerCase(),
      validate: (value) => (value.trim().length < 2 ? '짧아요' : null),
      check,
      availableMessage: 'ok',
      unavailableMessage: 'taken',
    }),
  );
}

describe('useAvailabilityCheck', () => {
  it('does not call the server for invalid input', async () => {
    const check = vi.fn();
    const { result } = setup(check);
    let status;
    await act(async () => {
      status = await result.current.ensure('a');
    });
    expect(status).toBe('invalid');
    expect(check).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({ status: 'invalid', message: '짧아요' });
  });

  it('shares one request for the same value and caches the result', async () => {
    const pending = deferred<{ available: boolean }>();
    const check = vi.fn().mockReturnValue(pending.promise);
    const { result } = setup(check);
    let first!: Promise<string>;
    let second!: Promise<string>;
    act(() => {
      first = result.current.ensure('Abc');
      second = result.current.ensure(' abc ');
    });
    expect(check).toHaveBeenCalledTimes(1);
    expect(check).toHaveBeenCalledWith('Abc');
    await act(async () => {
      pending.resolve({ available: true });
      await first;
    });
    expect(await second).toBe('available');
    expect(result.current.isAvailableFor('ABC')).toBe(true);
    await act(async () => {
      await result.current.ensure('abc');
    });
    expect(check).toHaveBeenCalledTimes(1);
  });

  it('ignores a late answer for a value the user already changed', async () => {
    const a = deferred<{ available: boolean }>();
    const b = deferred<{ available: boolean }>();
    const check = vi.fn().mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise);
    const { result } = setup(check);
    act(() => {
      void result.current.ensure('first');
    });
    act(() => result.current.change('second'));
    expect(result.current.state.status).toBe('idle');
    act(() => {
      void result.current.ensure('second');
    });
    await act(async () => {
      b.resolve({ available: false });
      await b.promise;
    });
    await act(async () => {
      a.resolve({ available: true });
      await a.promise;
    });
    expect(result.current.state).toMatchObject({ key: 'second', status: 'unavailable', message: 'taken' });
    expect(result.current.isAvailableFor('first')).toBe(false);
  });

  it('treats a failed request as retryable, not as taken', async () => {
    const check = vi.fn().mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ available: true });
    const { result } = setup(check);
    await act(async () => {
      expect(await result.current.ensure('value')).toBe('error');
    });
    expect(result.current.state.message).toBe(AVAILABILITY_ERROR_MESSAGE);
    await act(async () => {
      expect(await result.current.ensure('value')).toBe('available');
    });
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('clears the previous result as soon as the value changes', async () => {
    const check = vi.fn().mockResolvedValue({ available: true });
    const { result } = setup(check);
    await act(async () => {
      await result.current.ensure('value');
    });
    expect(result.current.isAvailableFor('value')).toBe(true);
    act(() => result.current.change('value2'));
    expect(result.current.isAvailableFor('value2')).toBe(false);
    expect(result.current.state.status).toBe('idle');
  });

  it('reuses the first request when the user goes A → B → A and applies only the answer for A', async () => {
    const a = deferred<{ available: boolean }>();
    const b = deferred<{ available: boolean }>();
    const check = vi.fn().mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise);
    const { result } = setup(check);
    act(() => {
      void result.current.ensure('alpha');
    });
    act(() => result.current.change('bravo'));
    act(() => {
      void result.current.ensure('bravo');
    });
    act(() => result.current.change('alpha'));
    let again!: Promise<string>;
    act(() => {
      again = result.current.ensure('alpha');
    });
    expect(check).toHaveBeenCalledTimes(2);
    expect(result.current.state).toMatchObject({ key: 'alpha', status: 'checking' });
    await act(async () => {
      b.resolve({ available: true });
      await b.promise;
    });
    expect(result.current.state.status).toBe('checking');
    await act(async () => {
      a.resolve({ available: false });
      await again;
    });
    expect(result.current.state).toMatchObject({ key: 'alpha', status: 'unavailable' });
    expect(result.current.isUnavailableFor('alpha')).toBe(true);
  });
});
