'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AuthEntryLink } from '@/components/auth/AuthEntryLink';
import { communityBoardLabel, communityPostHref, type CommunityAudience } from '@/components/community/CommunityPostRow';
import { ColumnImage } from '@/components/content/ColumnListParts';
import { RoundArrow } from '@/components/home/moon/MoonControls';
import { buildPublicPath } from '@/domain/assets/static';
import { COMMUNITY_TAB_BOARD_TYPES, isAnonymousConcernBoard, isMaskedBoardType, isSecretStoryBoardType } from '@/domain/board/privateBoard';
import { formatFeedTime } from '@/domain/common/format';
import { DAILY_QUOTES } from '@/domain/home/dailyQuotes';
import { isAppGuideNotice, noticeHref } from '@/domain/post/noticeHref';
import type { Post } from '@/domain/post/types';
import { getVideoThumbnail } from '@/domain/video/types';
import { useBoards } from '@/hooks/useBoards';
import { useContentList } from '@/hooks/useContents';
import { useHomeCommunityPosts } from '@/hooks/useHomeCommunityPosts';
import { useMainNotice } from '@/hooks/useMainNotice';
import { useStaffAnswers } from '@/hooks/useStaffAnswers';
import { useVideos } from '@/hooks/useVideos';
import { cn } from '@/lib/cn';
import styles from './moon.module.css';

const RAIL_COUNT = 6;
const RAIL_GAP = 14;

/** 커뮤니티 맨 위와 같은 공지 한 건. 없거나 불러오지 못하면 자리를 차지하지 않는다. */
function MoonNotice() {
  const { boards, isLoading: boardsLoading } = useBoards();
  const { notice, isLoading } = useMainNotice(boards);
  if (!notice) return boardsLoading || isLoading ? <div className={cn(styles.notice, styles.noticeWait)} aria-hidden /> : null;
  return (
    <Link href={noticeHref(notice)} className={styles.notice}>
      <span><em>공지</em><b>{notice.title}</b></span>
      <small>{isAppGuideNotice(notice) ? '휴대폰 홈 화면에 추가하면 바로 열려요' : formatFeedTime(notice.createdAt)}</small>
    </Link>
  );
}

export function MoonCheckAndNotice() {
  return (
    <div className={cn(styles.section, styles.checkNotice)}>
      <section aria-label="헤르페스 이해 테스트" className={styles.check}>
        <img src={buildPublicPath('images/home/check-hills.webp')} alt="" loading="lazy" width={960} height={960} />
        <h2><span>헤르페스,</span> <span>언제쯤 괜찮아질까?</span></h2>
        <p><span>검색할수록 불안했다면,</span> <span>약 3분만 풀어봐요</span></p>
        <Link href="/check" className={styles.cta}>
          테스트 해보기
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8.500 7H17v8.500" /></svg>
        </Link>
      </section>
      <MoonNotice />
    </div>
  );
}

function PostRow({ post, audience, answer }: { post: Post; audience: CommunityAudience; answer?: string | null }) {
  const isGuest = audience === 'guest';
  const isSecretStory = isSecretStoryBoardType(post.boardType);
  if (post.readable === false && !isSecretStory) {
    return (
      <div>
        <small>{communityBoardLabel(post)}</small>
        <h3>{post.title}</h3>
        <p className={styles.preview}>다른 회원의 비공개 글이에요.</p>
      </div>
    );
  }
  // 비회원에게는 서버가 잘라 준 앞부분만 보인다. 전체 글은 로그인한 뒤에 연다.
  const preview = isSecretStory ? '' : (post.contentPreview ?? '').trim();
  const reply = isSecretStory ? undefined : isGuest ? post.staffReplyPreview?.trim() || undefined : answer;
  const waits = !post.staffReplied && reply === undefined && (isAnonymousConcernBoard(post.boardType) || isMaskedBoardType(post.boardType));
  const RowLink = isGuest ? AuthEntryLink : Link;
  return (
    <RowLink href={communityPostHref(post.id, audience)}>
      <small>{communityBoardLabel(post)}</small>
      <h3>{post.title}</h3>
      {preview ? <p className={cn(styles.preview, styles.one)}><span data-nosnippet="">{preview}</span></p> : null}
      {reply !== undefined ? (
        <p className={cn(styles.answer, styles.one)}><b>헤르프리</b><span data-nosnippet="">{reply ?? '답변을 불러오고 있어요'}</span></p>
      ) : post.staffReplied ? (
        <p className={cn(styles.answer, styles.one)}><b>헤르프리가 답했어요</b></p>
      ) : null}
      <p className={styles.meta}>
        <span>{formatFeedTime(post.createdAt)}{waits ? ', 답변 대기' : ''}</span>
        {post.reactionCount ? <span>공감 {post.reactionCount.toLocaleString('ko-KR')}</span> : null}
        {post.commentCount ? <span>댓글 {post.commentCount.toLocaleString('ko-KR')}</span> : null}
      </p>
    </RowLink>
  );
}

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function MoonCommunity({ audience }: { audience: CommunityAudience }) {
  const isGuest = audience === 'guest';
  const { boards } = useBoards();
  const [boardId, setBoardId] = useState<number | undefined>(undefined);
  const { data, isLoading, error, refetch } = useHomeCommunityPosts(RAIL_COUNT, boardId, isGuest);
  const posts = useMemo(() => data ?? [], [data]);
  const answers = useStaffAnswers(posts, !isGuest);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState({ left: 3, width: 0 });

  const tabs = [
    { label: '전체', id: undefined as number | undefined },
    ...COMMUNITY_TAB_BOARD_TYPES.flatMap(({ boardType, label }) => {
      const board = boards.find((item) => item.boardType === boardType);
      return board ? [{ label, id: board.id as number | undefined }] : [];
    }),
  ];

  // 글자 폭이 저마다 달라 흰 칸의 자리와 너비를 눌린 버튼에서 읽는다. 글꼴이 늦게 와도 다시 맞춘다.
  useBrowserLayoutEffect(() => {
    const list = tabsRef.current;
    if (!list) return;
    const measure = () => {
      const button = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (button) setThumb({ left: button.offsetLeft, width: button.offsetWidth });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    Array.from(list.querySelectorAll('button')).forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [boardId, tabs.length]);

  const pick = (id: number | undefined, button: HTMLElement) => {
    setBoardId(id);
    const list = tabsRef.current;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    list?.scrollTo?.({ left: button.offsetLeft - (list.clientWidth - button.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' });
  };

  return (
    <section aria-label="커뮤니티" className={styles.section}>
      <div className={styles.head}>
        <h2>커뮤니티</h2>
        <Link href="/community" aria-label="커뮤니티 전체보기" className={styles.all}>전체보기</Link>
      </div>
      <div ref={tabsRef} role="group" aria-label="게시판 고르기" className={styles.tabs}>
        {tabs.map((tab) => (
          <button key={tab.label} type="button" aria-pressed={tab.id === boardId} onClick={(event) => pick(tab.id, event.currentTarget)}>
            {tab.label}
          </button>
        ))}
        <i aria-hidden className={styles.tabThumb} style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }} />
      </div>
      {error ? (
        <div className={styles.empty}>
          <p role="alert">글을 불러오지 못했어요.</p>
          <button type="button" className={styles.white} onClick={() => void refetch()}>다시 불러오기</button>
        </div>
      ) : isLoading && !data ? (
        <div role="status" aria-label="커뮤니티 불러오는 중" className="space-y-4 py-4">
          {[0, 1, 2].map((key) => <div key={key} className={cn(styles.bone, 'h-32')} />)}
        </div>
      ) : posts.length === 0 ? (
        <p className={styles.empty}>아직 올라온 글이 없어요</p>
      ) : (
        <ul className={styles.posts} aria-busy={isLoading}>
          {posts.map((post) => <li key={post.id}><PostRow post={post} audience={audience} answer={answers[post.id]} /></li>)}
        </ul>
      )}
      {isGuest ? (
        <AuthEntryLink href="/signup?from=%2Fcommunity" className={styles.white}>가입하고 이어 읽기</AuthEntryLink>
      ) : (
        <Link href="/community/write" className={styles.white}>내 이야기 쓰기</Link>
      )}
    </section>
  );
}

/** 하루에 하나씩 바뀌고, 화살표로 다른 말도 볼 수 있다. */
export function MoonQuote({ today }: { today: string }) {
  const [step, setStep] = useState(0);
  const count = DAILY_QUOTES.length;
  const start = today ? Math.floor(Date.parse(`${today}T00:00:00Z`) / 86_400_000) : 0;
  const quote = DAILY_QUOTES[(((start + step) % count) + count) % count];
  return (
    <section aria-label="오늘의 한마디" className={styles.section}>
      <h2>오늘의 한마디</h2>
      <figure className={styles.quote}>
        <img src={quote.image} alt="" loading="lazy" />
        <blockquote aria-live="polite">{quote.text}</blockquote>
        <cite>{quote.author}, {quote.source}</cite>
        <div className={styles.quoteNav}>
          <RoundArrow direction={-1} label="이전 한마디" onClick={() => setStep(step - 1)} />
          <RoundArrow direction={1} label="다음 한마디" onClick={() => setStep(step + 1)} />
        </div>
      </figure>
    </section>
  );
}

type RailItem = { id: number; href: string; title: string; label?: string; image: React.ReactNode };

function Rail({ title, kind, href, items, isLoading, error, onRetry }: {
  title: string;
  kind: 'column' | 'video';
  href: string;
  items: RailItem[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => setEdge({ start: list.scrollLeft < 4, end: list.scrollLeft > list.scrollWidth - list.clientWidth - 4 });
    measure();
    list.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      list.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [items.length]);

  const turn = (direction: -1 | 1) => {
    const list = listRef.current;
    const card = list?.children[0] as HTMLElement | undefined;
    if (!list || !card) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    list.scrollBy({ left: direction * (card.offsetWidth + RAIL_GAP), behavior: calm ? 'instant' : 'smooth' });
  };

  return (
    <section aria-label={title} className={styles.section}>
      <div className={styles.head}>
        <h2>{title}</h2>
        <div className={styles.tools}>
          {items.length > 1 ? (
            <>
              <RoundArrow direction={-1} label={`이전 ${title}`} disabled={edge.start} onClick={() => turn(-1)} />
              <RoundArrow direction={1} label={`다음 ${title}`} disabled={edge.end} onClick={() => turn(1)} />
            </>
          ) : null}
          <Link href={href} aria-label={`${title} 전체보기`} className={styles.all}>전체보기</Link>
        </div>
      </div>
      {error ? (
        <div className={styles.empty}>
          <p role="alert">{title}을 불러오지 못했어요.</p>
          <button type="button" className={styles.white} onClick={onRetry}>다시 불러오기</button>
        </div>
      ) : isLoading ? (
        <div role="status" aria-label={`${title} 불러오는 중`} className={cn(styles.bone, 'mt-3 h-52')} />
      ) : items.length === 0 ? (
        <p className={styles.empty}>아직 올라온 {title}이 없어요</p>
      ) : (
        <ul ref={listRef} className={styles.rail} data-kind={kind}>
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                onFocus={({ currentTarget }) => {
                  // 키보드로 옮겨 가면 그 카드가 잘리지 않게 맨 앞으로 당긴다.
                  if (currentTarget.matches(':focus-visible')) currentTarget.scrollIntoView({ block: 'nearest', inline: 'start' });
                }}
              >
                <span className={styles.photo}>{item.image}</span>
                {item.label ? <small>{item.label}</small> : null}
                <b>{item.title}</b>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function MoonColumns() {
  const { contentPage, isLoading, error, refetch } = useContentList(undefined, RAIL_COUNT);
  const items = (contentPage.content ?? []).map((item) => ({
    id: item.id, href: `/contents/${item.id}`, title: item.title, label: item.category, image: <ColumnImage content={item} lazy />,
  }));
  return <Rail title="칼럼" kind="column" href="/contents" items={items} isLoading={isLoading} error={error} onRetry={() => void refetch()} />;
}

export function MoonVideos() {
  const { videoPage, isLoading, error, refetch } = useVideos(RAIL_COUNT);
  const items = (videoPage.content ?? []).map((video) => ({
    id: video.id,
    href: `/videos/${video.id}`,
    title: video.title,
    image: (
      <>
        <img src={getVideoThumbnail(video)} alt="" loading="lazy" />
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M9 6.500v11l9-5.500z" /></svg>
      </>
    ),
  }));
  return <Rail title="영상" kind="video" href="/videos" items={items} isLoading={isLoading} error={error} onRetry={() => void refetch()} />;
}

export function MoonFooter() {
  return (
    <footer className={styles.end}>
      <img src={buildPublicPath('images/home/moon.webp')} alt="" loading="lazy" />
      <div>
        <h2>
          오늘 밤 달도
          <br />
          띄워 볼까요?
        </h2>
        <a href="#home-record" className={cn(styles.cta, styles.green)}>오늘 기록하기</a>
        <p>
          헤르프리는 진단이나 치료를 하지 않아요.
          <br />
          증상이 걱정되면 병원에서 상담하세요.
        </p>
      </div>
    </footer>
  );
}
