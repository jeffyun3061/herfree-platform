import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { safeInternalReturnPath } from '@/domain/auth/returnPath';

const NAV_STACK_KEY = 'herfree_nav_stack';

function readStack(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(NAV_STACK_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeStack(stack: string[]) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(NAV_STACK_KEY, JSON.stringify(stack.slice(-40)));
}

function resolveReturnUrl(from: string | null): string {
  return safeInternalReturnPath(from, '/');
}

/** 브라우저 히스토리 없을 때 이동할 맥락별 부모 경로 */
export function resolveContextualBackTarget(pathname: string, search = ''): string {
  const params = new URLSearchParams(search.replace(/^\?/, ''));

  if (pathname === '/login' || pathname === '/signup') {
    return resolveReturnUrl(params.get('from'));
  }
  if (pathname === '/forgot-password' || pathname === '/reset-password') {
    return '/login';
  }

  if (pathname.startsWith('/community/posts/')) {
    return '/community';
  }
  if (pathname === '/community/write') {
    const boardId = params.get('boardId');
    if (boardId && /^\d+$/.test(boardId)) return `/community/${boardId}`;
    return '/community';
  }
  if (pathname === '/community/search') {
    return '/community';
  }
  if (/^\/community\/\d+$/.test(pathname)) {
    return '/community';
  }

  if (pathname.startsWith('/contents/')) {
    return '/contents';
  }
  if (pathname === '/check/read') {
    return '/check';
  }
  if (pathname.startsWith('/videos/')) {
    return '/videos';
  }

  if (pathname === '/consult/write' || /^\/consult\/\d+$/.test(pathname)) {
    return '/consult';
  }
  if (pathname === '/consult') {
    return '/mypage';
  }
  if (pathname === '/inquiry/write' || pathname === '/inquiry') {
    return '/consult';
  }

  if (pathname === '/notice') {
    return resolveNoticeBackHref();
  }

  if (pathname === '/notice/app') {
    return '/notice';
  }

  if (pathname === '/terms' || pathname === '/privacy') {
    return '/mypage';
  }

  if (pathname.startsWith('/admin')) {
    return '/';
  }

  const tabRoots = ['/community', '/journal', '/qna', '/mypage', '/contents', '/videos'];
  if (tabRoots.includes(pathname)) {
    return '/';
  }

  return '/';
}

export function canNavigateBackInApp(): boolean {
  return readStack().length > 1;
}

/** 공지사항은 홈·커뮤니티·마이페이지에서 모두 들어온다. 온 곳으로 돌려보내고, 바로 열었으면 커뮤니티로 보낸다. */
export function resolveNoticeBackHref(): string {
  const from = readStack().filter((path) => path !== '/notice').at(-1);
  return from && (['/', '/mypage'].includes(from) || /^\/community\/\d+$/.test(from)) ? from : '/community';
}

/** 주소가 바뀐 화면으로 보낸다. 옛 주소를 뒤로 가기 기록에서 지워 다시 돌아오지 않게 한다. */
export function redirectTo(router: AppRouterInstance, href: string) {
  popStackTo(href);
  router.replace(href);
}

export function syncNavigationStack(pathname: string) {
  const stack = readStack();
  if (stack.length === 0) {
    writeStack([pathname]);
    return;
  }

  const last = stack[stack.length - 1];
  const prev = stack[stack.length - 2];

  if (pathname === prev) {
    writeStack(stack.slice(0, -1));
    return;
  }

  if (pathname !== last) {
    writeStack([...stack, pathname]);
  }
}

function resetStack(pathname: string) {
  writeStack([pathname]);
}

/** UI ‹ 뒤로: 현재 항목을 빼고 부모 경로로 이동 (히스토리 push 방지) */
function popStackTo(pathname: string) {
  const stack = readStack();
  if (stack.length === 0) {
    writeStack([pathname]);
    return;
  }

  const index = stack.lastIndexOf(pathname);
  if (index >= 0) {
    writeStack(stack.slice(0, index + 1));
    return;
  }

  writeStack([...stack.slice(0, -1), pathname]);
}

type NavigateBackOptions = {
  pathname?: string;
  search?: string;
  backHref?: string;
  fallbackHref?: string;
};

export function navigateBack(
  router: AppRouterInstance,
  { pathname, search, backHref, fallbackHref }: NavigateBackOptions = {},
) {
  const currentPath =
    pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
  const currentSearch =
    search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const fallback = fallbackHref ?? resolveContextualBackTarget(currentPath, currentSearch);

  // 공지 글에서 목록으로 돌아온 뒤에도 한 번에 온 곳으로 가도록 히스토리 대신 주소로 이동한다.
  const target = backHref ?? (currentPath === '/notice' ? fallback : undefined);
  if (target) {
    popStackTo(target);
    router.replace(target);
    return;
  }

  if (fallback !== '/' && currentPath !== fallback) {
    popStackTo(fallback);
    router.replace(fallback);
    return;
  }

  if (canNavigateBackInApp()) {
    router.back();
    return;
  }

  router.push(fallback);
}

export function installBackNavigationGuard(
  pathname: string,
  router: AppRouterInstance,
): () => void {
  if (typeof window === 'undefined') return () => undefined;

  syncNavigationStack(pathname);

  const fallbackForPage = resolveContextualBackTarget(pathname, window.location.search);
  const needsGuard = !canNavigateBackInApp() && pathname !== fallbackForPage;

  if (needsGuard) {
    const state = window.history.state as { herfreeBackGuard?: boolean } | null;
    if (!state?.herfreeBackGuard) {
      window.history.pushState({ herfreeBackGuard: true }, '', window.location.href);
    }
  }

  const onPopState = (event: PopStateEvent) => {
    const state = event.state as { herfreeBackGuard?: boolean } | null;

    if (state?.herfreeBackGuard || !canNavigateBackInApp()) {
      resetStack(fallbackForPage);
      router.replace(fallbackForPage);
    }
  };

  window.addEventListener('popstate', onPopState);
  return () => window.removeEventListener('popstate', onPopState);
}
