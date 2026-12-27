import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkShareUrl, shareCheck } from '@/domain/check/share';

const URL_TO_SHARE = checkShareUrl('https://www.herpfree.co.kr');
afterEach(() => vi.unstubAllGlobals());

describe('shareCheck', () => {
  it('테스트 첫 화면 주소만 나눈다', () => {
    expect(URL_TO_SHARE).toBe('https://www.herpfree.co.kr/check');
  });

  it('공유 창이 있으면 제목과 주소만 넘긴다', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { share });
    expect(await shareCheck(URL_TO_SHARE)).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: '헤르페스, 얼마나 알고 있나요?', url: URL_TO_SHARE });
  });

  it('공유 창을 닫으면 복사하지 않는다', async () => {
    const writeText = vi.fn();
    vi.stubGlobal('navigator', { share: vi.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError')), clipboard: { writeText } });
    expect(await shareCheck(URL_TO_SHARE)).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('공유 창이 없으면 복사하고, 복사도 안 되면 직접 복사하게 한다', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await shareCheck(URL_TO_SHARE)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(URL_TO_SHARE);
    vi.stubGlobal('navigator', {});
    expect(await shareCheck(URL_TO_SHARE)).toBe('manual');
  });
});
