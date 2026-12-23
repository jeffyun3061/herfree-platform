'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

type QnaDeepLinkSyncProps = {
  onFaq: (key: string) => void;
  onCategory: (category: string) => void;
};

/** useSearchParams를 여기로 격리해 FAQ 본문은 서버에서 그대로 렌더링되게 한다. */
export function QnaDeepLinkSync({ onFaq, onCategory }: QnaDeepLinkSyncProps) {
  const searchParams = useSearchParams();
  const faq = searchParams.get('faq');
  const category = searchParams.get('category');

  useEffect(() => {
    if (faq) onFaq(faq);
    else if (category) onCategory(category);
  }, [faq, category, onFaq, onCategory]);

  return null;
}
