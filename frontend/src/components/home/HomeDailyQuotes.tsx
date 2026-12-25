'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRightIcon } from '@/components/home/HomeIcons';
import { DAILY_QUOTES } from '@/domain/home/dailyQuotes';
import { cn } from '@/lib/cn';

const COUNT = DAILY_QUOTES.length;
const TURN_MS = 8000;
const SETTLE_MS = 140;
// 끝에서도 다음 카드가 보이도록 같은 카드를 한 벌 더 잇고, 넘어가면 몰래 앞 벌의 같은 자리로 돌아온다.
const CARDS = [...DAILY_QUOTES, ...DAILY_QUOTES];
const CARD_WIDTH = 'w-[84%] max-w-[520px]';
const ROUND_BUTTON =
  'pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** 사진 위 명언 카드. 저절로 넘어가고, 손으로 넘기거나 멈출 수 있다. */
export function HomeDailyQuotes({ className }: { className?: string }) {
  const listRef = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const heldRef = useRef({ mouse: false, touch: false, focus: false });
  const visibleRef = useRef(true);

  const step = () => {
    const [first, second] = Array.from(listRef.current?.children ?? []) as HTMLElement[];
    return first && second ? second.offsetLeft - first.offsetLeft : 0;
  };

  const turn = useCallback((direction: -1 | 1) => {
    const list = listRef.current;
    const width = step();
    if (!list || !width) return;
    let current = Math.round(list.scrollLeft / width);
    if (current + direction < 0) {
      current += COUNT;
      list.scrollTo({ left: current * width, behavior: 'instant' });
    }
    list.scrollTo({ left: (current + direction) * width, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }, []);

  useEffect(() => {
    setPlaying(!prefersReducedMotion());
    // 보는 중에 움직임 줄이기를 켜면 바로 멈춘다. 다시 켜는 것은 버튼으로만 한다.
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (query.matches) setPlaying(false);
    };
    query?.addEventListener('change', onChange);
    return () => query?.removeEventListener('change', onChange);
  }, []);

  // 움직임이 멈춘 뒤에 몇 번째 카드인지 읽는다.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let timer = 0;
    const settle = () => {
      const width = step();
      if (!width) return;
      const current = Math.round(list.scrollLeft / width);
      if (current >= COUNT) list.scrollTo({ left: (current - COUNT) * width, behavior: 'instant' });
      setIndex(current % COUNT);
    };
    const onScroll = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE_MS);
    };
    list.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      list.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
    });
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  // 손으로 넘기면 index가 바뀌어 시간을 처음부터 다시 잰다.
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const { mouse, touch, focus } = heldRef.current;
      if (!mouse && !touch && !focus && visibleRef.current && !document.hidden) turn(1);
    }, TURN_MS);
    return () => window.clearInterval(timer);
  }, [playing, index, turn]);

  const hold = (by: 'mouse' | 'touch' | 'focus', held: boolean) => {
    heldRef.current[by] = held;
  };

  const togglePlaying = () => {
    // 버튼에 포커스를 둔 채로 켜도 바로 넘어가게 한다.
    hold('focus', false);
    setPlaying((value) => !value);
  };

  return (
    <section
      aria-label="오늘의 한마디"
      // 폰에서 톡 누르면 마우스 올림과 포커스가 풀리지 않고 남으므로 진짜 마우스와 키보드만 센다.
      onPointerEnter={(event) => hold('mouse', event.pointerType === 'mouse')}
      onPointerLeave={() => hold('mouse', false)}
      onTouchStart={() => hold('touch', true)}
      onTouchEnd={() => hold('touch', false)}
      onTouchCancel={() => hold('touch', false)}
      onFocus={(event) => hold('focus', event.target.matches(':focus-visible'))}
      onBlur={() => hold('focus', false)}
      className={cn('relative min-w-0', className)}
    >
      <ul
        ref={listRef}
        tabIndex={0}
        aria-label="명언 카드"
        className="-mx-[var(--hf-page-px)] flex snap-x snap-mandatory gap-3 overflow-x-auto px-[var(--hf-page-px)] [scroll-padding-inline:var(--hf-page-px)] [scrollbar-width:none] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:mx-0 lg:gap-4 lg:rounded-hf-l lg:px-0 lg:[scroll-padding-inline:0] [&::-webkit-scrollbar]:hidden"
      >
        {CARDS.map((item, position) => (
          <li
            key={`${item.image}-${position}`}
            aria-hidden={position >= COUNT || undefined}
            className={cn('relative flex aspect-[6/5] shrink-0 snap-start overflow-hidden rounded-hf-l bg-[#2B3A44] max-[359px]:aspect-square lg:aspect-[3/2]', CARD_WIDTH)}
          >
            <img src={item.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0 bg-[rgba(16,20,22,.62)]" />
            <figure className="relative m-auto px-5 text-center text-white">
              <blockquote className="whitespace-pre-line break-keep text-[20px] font-bold leading-[1.55] tracking-[-0.01em] [overflow-wrap:anywhere] [text-wrap:balance] max-[359px]:text-[16px]">
                {item.text}
              </blockquote>
              <figcaption className="mt-2.5 break-keep text-[14px] leading-[1.5] text-white/90">
                {item.author} | {item.source}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>

      {/* 카드는 아래로 지나가고 이 줄은 맨 앞 카드 위에 머문다. */}
      <div className={cn('pointer-events-none absolute inset-y-0 left-0 flex flex-col justify-between p-3', CARD_WIDTH)}>
        <span aria-hidden className="mx-auto rounded-full bg-black/35 px-3.5 py-1.5 text-[12px] font-bold leading-[1.4] text-white">
          오늘의 한마디
        </span>
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-black/35 px-3 py-1.5 text-[12px] font-medium leading-[1.4] tabular-nums text-white">
            <span className="sr-only">{`${COUNT}개 중 ${index + 1}번째`}</span>
            <span aria-hidden>{`${index + 1} / ${COUNT}`}</span>
          </span>
          <div className="flex gap-2">
            <button type="button" aria-label="이전 명언" onClick={() => turn(-1)} className={cn(ROUND_BUTTON, 'max-lg:hidden')}>
              <ChevronRightIcon className="h-5 w-5 rotate-180" />
            </button>
            <button type="button" aria-label={playing ? '자동 넘김 멈추기' : '자동 넘김 켜기'} onClick={togglePlaying} className={ROUND_BUTTON}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                {playing ? <path d="M8 6h3v12H8zM13 6h3v12h-3z" /> : <path d="M9 6.2v11.6c0 .8.9 1.3 1.600.8l8.500-5.800c.6-.4.6-1.200 0-1.600L10.600 5.400C9.900 4.900 9 5.400 9 6.200z" />}
              </svg>
            </button>
            <button type="button" aria-label="다음 명언" onClick={() => turn(1)} className={cn(ROUND_BUTTON, 'max-lg:hidden')}>
              <ChevronRightIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
