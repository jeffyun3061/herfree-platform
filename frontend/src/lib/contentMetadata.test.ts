import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import sitemap from '@/app/sitemap';
import { formatKstDate } from '@/domain/common/format';
import { contentJsonLd, loadPublicContent, loadPublicContents, publicContentMetadata } from './contentMetadata';

const column = {
  id: 14, authorId: 3, title: '#12 "이거 먹고 재발이 안 와요", 정말 그것 덕분일까요?', content: '첫 문장이에요.\n\n## 소제목\n\n둘째 문장이에요.',
  imageUrl: '/api/posts/images/object/a.jpg', category: '심리케어', contentType: 'ADMIN', status: 'ACTIVE' as const,
  createdAt: '2026-12-26T20:20:13Z', updatedAt: '2026-12-28T05:56:15Z',
};
const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => ({ success: true, data }) });

beforeEach(() => vi.stubEnv('API_REWRITE_TARGET', 'https://api.example.test'));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('public column metadata for search engines', () => {
  it('reads the public column without visitor credentials and uses its own title, text and address', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok(column));
    vi.stubGlobal('fetch', fetchMock);
    const metadata = publicContentMetadata('14', await loadPublicContent('14'));
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/api/contents/14', expect.objectContaining({ headers: { Accept: 'application/json' }, cache: 'no-store', redirect: 'error' }));
    expect(metadata).toMatchObject({
      title: '"이거 먹고 재발이 안 와요", 정말 그것 덕분일까요?', description: '첫 문장이에요. 소제목 둘째 문장이에요.',
      alternates: { canonical: 'https://www.herpfree.co.kr/contents/14' },
      openGraph: { type: 'article', images: [{ url: 'https://www.herpfree.co.kr/api/posts/images/object/a.jpg' }] },
    });
    expect(metadata.robots).toBeUndefined();
  });

  it('keeps missing columns out of search but not columns the server failed to return', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    expect(publicContentMetadata('9', await loadPublicContent('9')).robots).toEqual({ index: false, follow: true });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    const down = publicContentMetadata('9', await loadPublicContent('9'));
    expect(down.robots).toBeUndefined();
    expect(down.alternates).toEqual({ canonical: 'https://www.herpfree.co.kr/contents/9' });
  });

  it('never calls the server for a malformed id and refuses a hidden column', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ ...column, status: 'HIDDEN' }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await loadPublicContent('../admin')).toEqual({ status: 'missing' });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await loadPublicContent('14')).toEqual({ status: 'unavailable' });
  });

  it('cannot close the structured data script from the column text', () => {
    const json = contentJsonLd({ ...column, title: '</script><b>' });
    expect(json).not.toContain('<');
    expect(JSON.parse(json).headline).toBe('</script><b>');
  });

  it('lists every column page in the sitemap and falls back to fixed routes when the server is down', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ok({ content: [{ ...column, id: url.includes('page=0') ? 14 : 13 }], totalPages: 2 })));
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toEqual(expect.arrayContaining(['https://www.herpfree.co.kr/contents/14', 'https://www.herpfree.co.kr/contents/13', 'https://www.herpfree.co.kr/contents']));
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    expect(await loadPublicContents()).toBeNull();
    expect((await sitemap()).some((entry) => /contents\/\d/.test(entry.url))).toBe(false);
  });

  it('draws the same Korean date on the server and in the browser', () => {
    expect(formatKstDate('2026-12-26T20:20:13Z')).toBe('2026.12.27');
  });
});
