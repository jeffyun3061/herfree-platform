import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentUrl, shareContent } from '@/domain/content/share';

const input = { title: '칼럼', url: contentUrl(5, 'https://example.test') };

function stubNavigator(value: Partial<Navigator>) {
  vi.stubGlobal('navigator', value);
}

afterEach(() => vi.unstubAllGlobals());

describe('shareContent', () => {
  it('uses the share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ share });
    expect(await shareContent(input)).toBe('shared');
    expect(share).toHaveBeenCalledWith({ title: '칼럼', url: 'https://example.test/contents/5' });
  });

  it('stays quiet when the user cancels the share sheet', async () => {
    const writeText = vi.fn();
    stubNavigator({ share: vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' })), clipboard: { writeText } as unknown as Clipboard });
    expect(await shareContent(input)).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('falls back to copying the link', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ clipboard: { writeText } as unknown as Clipboard });
    expect(await shareContent(input)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith('https://example.test/contents/5');
  });

  it('reports failure when copying is refused or unsupported', async () => {
    stubNavigator({ clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } as unknown as Clipboard });
    expect(await shareContent(input)).toBe('failed');
    stubNavigator({});
    expect(await shareContent(input)).toBe('failed');
  });
});
