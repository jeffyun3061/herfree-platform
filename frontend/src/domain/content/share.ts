export function contentUrl(contentId: number, origin = 'https://www.herpfree.co.kr'): string {
  return new URL(`/contents/${contentId}`, origin).toString();
}

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/** 휴대폰 공유창 → 안 되면 링크 복사. 복사도 안 되면 실패를 알려 성공처럼 보이지 않게 한다. */
export async function shareContent(input: { title: string; url: string }): Promise<ShareResult> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: input.title, url: input.url });
      return 'shared';
    } catch (error) {
      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    if (!navigator.clipboard?.writeText) return 'failed';
    await navigator.clipboard.writeText(input.url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
