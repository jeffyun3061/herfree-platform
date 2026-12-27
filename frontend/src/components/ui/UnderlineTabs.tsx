'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { cn } from '@/lib/cn';

/** 가로로 넘치는 버튼 줄. 고른 버튼을 가운데로 옮기고, 좌우로 더 있는지 알려 준다. */
export function useTabScroller(selectedKey: string | number | null, tabs: readonly unknown[]) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const selectedTabRef = useRef<HTMLButtonElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const hasOverflow = canScrollLeft || canScrollRight;

  const update = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    setCanScrollLeft(scroller.scrollLeft > 2);
    setCanScrollRight(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || typeof ResizeObserver === 'undefined') return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    // 글꼴이 늦게 적용되면 탭 폭이 바뀌므로 한 번 더 잰다.
    let active = true;
    void document.fonts?.ready.then(() => {
      if (active) update();
    });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [tabs, update]);

  useLayoutEffect(() => {
    const selected = selectedTabRef.current;
    const scroller = scrollerRef.current;
    if (!selected || !scroller) return;

    // Position the active tab before paint, including on route changes.
    const offset = selected.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    scroller.scrollTo?.({
      left: scroller.scrollLeft + offset - (scroller.clientWidth - selected.offsetWidth) / 2,
      behavior: 'instant',
    });
    update();
  }, [selectedKey, tabs, update, hasOverflow]);

  const scrollTabs = (direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({
      left: direction * Math.max(scroller.clientWidth * 0.7, 160),
      behavior: 'instant',
    });
  };

  return { scrollerRef, selectedTabRef, canScrollLeft, canScrollRight, hasOverflow, update, scrollTabs };
}

export type UnderlineTab = { key: string | number | null; label: string; count?: number };

type UnderlineTabsProps = {
  /** 렌더마다 새로 만들지 않은 배열을 넘긴다. */
  tabs: readonly UnderlineTab[];
  selectedKey: string | number | null;
  onSelect: (key: string | number | null) => void;
  label: string;
  /** 화살표 이름에 쓰는 말. '게시판' → '다음 게시판 보기' */
  itemName: string;
  disabled?: boolean;
  /** PC에서는 옆 칸에 세로로 늘어놓는다. */
  sideOnDesktop?: boolean;
};

/** 밑줄 탭. 좁은 화면에서는 끝을 흐리고 작은 화살표를 겹친다. */
export function UnderlineTabs({ tabs, selectedKey, onSelect, label, itemName, disabled = false, sideOnDesktop = false }: UnderlineTabsProps) {
  const scrollerId = useId();
  const { scrollerRef, selectedTabRef, canScrollLeft, canScrollRight, update, scrollTabs } = useTabScroller(selectedKey, tabs);

  const renderEdgeArrow = (direction: -1 | 1) => (
    // 누르는 폭은 44px. 바깥쪽만 바탕색이고 안쪽은 흐려져 아래 탭이 비친다.
    <button
      type="button"
      aria-controls={scrollerId}
      aria-label={direction < 0 ? `이전 ${itemName} 보기` : `다음 ${itemName} 보기`}
      onClick={() => scrollTabs(direction)}
      className={cn(
        'absolute inset-y-0 flex w-11 items-center from-hf-page from-60% to-transparent text-[#0B3B36] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
        direction < 0 ? 'left-0 justify-start bg-gradient-to-r' : 'right-0 justify-end bg-gradient-to-l',
      )}
    >
      <ChevronRightIcon className={cn('h-4 w-4', direction < 0 && 'rotate-180')} />
    </button>
  );

  return (
    <div className={cn('relative min-w-0 border-b border-[#DDD4C3]', sideOnDesktop && 'lg:border-b-0')}>
      <div
        id={scrollerId}
        ref={scrollerRef}
        onScroll={update}
        className={cn(
          'community-tabs-scroll flex gap-5 overflow-x-auto pr-2 [scroll-padding-inline:3rem]',
          sideOnDesktop && 'lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pr-0',
        )}
        role="group"
        aria-label={label}
      >
        {tabs.map((tab) => {
          const active = tab.key === selectedKey;
          return (
            <button
              key={tab.key ?? 'all'}
              ref={active ? selectedTabRef : undefined}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onSelect(tab.key)}
              className={cn(
                'min-h-11 shrink-0 whitespace-nowrap border-b-[3px] border-t-[3px] border-t-transparent text-[14px] leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-default',
                active ? 'border-b-[#0B3B36] font-bold text-[#0B3B36]' : 'border-b-transparent font-medium text-[#5C645A] hover:text-[#1E2621]',
                sideOnDesktop && 'lg:flex lg:items-center lg:justify-between lg:rounded-hf-m lg:border-0 lg:px-3.5 lg:text-[16px]',
                sideOnDesktop && (active ? 'lg:bg-[#EDE6D8]' : 'lg:hover:bg-[#F4EEE3]'),
              )}
            >
              {tab.label}
              {tab.count === undefined ? null : <span className="text-[12px] font-medium text-[#666D64]">{` ${tab.count}`}</span>}
            </button>
          );
        })}
      </div>
      {canScrollLeft ? renderEdgeArrow(-1) : null}
      {canScrollRight ? renderEdgeArrow(1) : null}
    </div>
  );
}
