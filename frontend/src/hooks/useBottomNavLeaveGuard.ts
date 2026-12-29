'use client';

import { useCallback, useEffect, useState } from 'react';

/** 쓰던 내용이 있을 때 아래 메뉴를 누르면 바로 옮기지 않고, 어디로 가려 했는지 알려 준다. */
export function useBottomNavLeaveGuard(isDirty: boolean) {
  const [leaveHref, setLeaveHref] = useState<string | null>(null);

  useEffect(() => {
    if (!isDirty) return;
    const holdLeave = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('.hf-bottom-nav a') : null;
      const href = link?.getAttribute('href');
      if (!href) return;
      event.preventDefault();
      event.stopPropagation();
      setLeaveHref(href);
    };
    document.addEventListener('click', holdLeave, true);
    return () => document.removeEventListener('click', holdLeave, true);
  }, [isDirty]);

  return { leaveHref, stay: useCallback(() => setLeaveHref(null), []) };
}
