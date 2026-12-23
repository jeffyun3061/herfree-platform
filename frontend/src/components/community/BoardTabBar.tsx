'use client';

import { useCallback, useEffect, useLayoutEffect, useId, useMemo, useRef, useState } from 'react';
import type { Board } from '@/domain/board/types';
import { COMMUNITY_ALL_TAB_LABEL, getCommunityBoardTabLabel } from '@/domain/board/privateBoard';
import { cn } from '@/lib/cn';

type BoardTabBarProps = {
  boards: Board[];
  selectedBoardId: number | null;
  onSelect: (boardId: number | null) => void;
  showAllTab?: boolean;
  disabled?: boolean;
};

function normalizeBoardLabel(board: Board) {
  return getCommunityBoardTabLabel(board.boardType) ?? board.name.replace(/게시판|방/g, '').trim();
}

export function BoardTabBar({ boards, selectedBoardId, onSelect, showAllTab = false, disabled = false }: BoardTabBarProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrollerId = useId();
  const selectedTabRef = useRef<HTMLButtonElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const hasOverflow = canScrollLeft || canScrollRight;
  const tabs = useMemo(() => [
    ...(showAllTab ? [{ boardId: null, label: COMMUNITY_ALL_TAB_LABEL }] : []),
    ...boards.map((board) => ({ boardId: board.id, label: normalizeBoardLabel(board) })),
  ], [boards, showAllTab]);

  const updateScrollButtons = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    setCanScrollLeft(scroller.scrollLeft > 2);
    setCanScrollRight(scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    updateScrollButtons();
    const observer = new ResizeObserver(updateScrollButtons);
    observer.observe(scroller);
    // 글꼴이 늦게 적용되면 탭 폭이 바뀌므로 한 번 더 잰다.
    let active = true;
    void document.fonts?.ready.then(() => {
      if (active) updateScrollButtons();
    });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [tabs, updateScrollButtons]);

  useLayoutEffect(() => {
    const selected = selectedTabRef.current;
    const scroller = scrollerRef.current;
    if (!selected || !scroller) return;

    // Position the active tab before paint, including on route changes.
    const offset = selected.getBoundingClientRect().left - scroller.getBoundingClientRect().left;
    scroller.scrollTo({
      left: scroller.scrollLeft + offset - (scroller.clientWidth - selected.offsetWidth) / 2,
      behavior: 'instant',
    });
    updateScrollButtons();
  }, [selectedBoardId, tabs, updateScrollButtons, hasOverflow]);

  const scrollTabs = (direction: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({
      left: direction * Math.max(scroller.clientWidth * 0.7, 160),
      behavior: 'instant',
    });
  };

  const renderArrow = (direction: -1 | 1, available: boolean) => available ? (
    <button
      type="button"
      aria-controls={scrollerId}
      aria-label={direction < 0 ? '이전 게시판 보기' : '다음 게시판 보기'}
      onClick={() => scrollTabs(direction)}
      className="flex h-10 w-9 shrink-0 items-center justify-center self-center rounded-full border border-[#DEDCD5] bg-hf-card text-[#0B3B36] shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B3B36]"
    >
      <span aria-hidden="true" className="text-xl leading-none">{direction < 0 ? '‹' : '›'}</span>
    </button>
  ) : hasOverflow ? <span aria-hidden="true" className="w-9 shrink-0" /> : null;

  return (
    <div className="flex min-w-0 items-center gap-1">
      {renderArrow(-1, canScrollLeft)}
      <div
        id={scrollerId}
        ref={scrollerRef}
        onScroll={updateScrollButtons}
        className="community-tabs-scroll flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-2 py-1"
        role="group"
        aria-label="게시판 카테고리"
      >
        {tabs.map((tab) => {
          const active = tab.boardId === selectedBoardId;
          return (
            <button
              key={tab.boardId ?? 'all'}
              ref={active ? selectedTabRef : undefined}
              type="button"
              aria-pressed={active}
              disabled={disabled}
              onClick={() => onSelect(tab.boardId)}
              className={cn(
                'min-h-11 shrink-0 whitespace-nowrap rounded-full border px-3 py-2 text-[12px] font-semibold leading-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-default',
                active
                  ? 'border-[#0B3B36] bg-[#0B3B36] text-white'
                  : 'border-[#E5DDCF] bg-transparent text-[#44534B] hover:border-primary/40',
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {renderArrow(1, canScrollRight)}
    </div>
  );
}
