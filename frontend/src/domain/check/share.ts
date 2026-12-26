/** 받는 사람에게 보이는 문구. 보낸 사람이 보균자라고 짐작하게 하는 말은 넣지 않는다. */
export const CHECK_SHARE_TEXT = {
  title: '헤르페스, 얼마나 알고 있나요?',
  description: '많이들 헷갈리는 이야기 21개. 맞아요, 아니에요로 풀어보세요. 로그인 없이 할 수 있어요.',
  note: '내가 고른 답과 결과는 보내지 않아요.',
} as const;

export const checkShareUrl = (origin: string) => new URL('/check', origin).toString();

/** 휴대폰의 공유 창을 열고, 없으면 주소를 복사한다. 복사도 막힌 브라우저에서는 직접 복사하게 한다. */
export async function shareCheck(url: string): Promise<'shared' | 'cancelled' | 'copied' | 'manual'> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: CHECK_SHARE_TEXT.title, url });
      return 'shared';
    } catch (error) {
      if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'manual';
  }
}
