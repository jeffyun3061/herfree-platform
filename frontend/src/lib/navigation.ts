export const NAV_ITEMS = [
  { href: '/', label: '홈' },
  { href: '/community', label: '커뮤니티' },
  { href: '/journal', label: '개인일지' },
  { href: '/qna', label: 'FAQ' },
  { href: '/mypage', label: '마이페이지' },
] as const;

export const DESKTOP_NAV_ITEMS = [
  { href: '/', label: '홈' },
  { href: '/community', label: '커뮤니티' },
  { href: '/journal', label: '개인일지' },
  { href: '/contents', label: '칼럼' },
  { href: '/videos', label: '영상' },
  { href: '/qna', label: 'FAQ' },
] as const;

export const HIDE_NAV_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth',
  '/admin',
  '/community/write',
  '/community/posts',
  '/inquiry/write',
  '/consult/write',
] as const;

export const HIDE_SHELL_HEADER_PATHS = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/auth',
  '/admin',
  '/community/write',
  '/community/search',
  '/inquiry/write',
  '/mypage',
  '/consult',
  '/consult/write',
] as const;

const HIDE_SHELL_HEADER_EXACT_PATHS = [
  '/',
  '/community',
  '/contents',
  '/videos',
  '/journal',
  '/qna',
  '/check',
  '/check/read',
  '/inquiry',
  '/notice',
  '/notice/app',
  '/terms',
  '/privacy',
] as const;

const HIDE_DESKTOP_HEADER_PATHS = ['/login', '/signup', '/forgot-password', '/reset-password', '/auth', '/admin'] as const;

/** PC(1024px 이상) 상단 메뉴. 폰의 하단 메뉴를 대신하므로 로그인·관리자 화면을 뺀 모든 화면에 보인다. */
export function shouldShowDesktopHeader(pathname: string): boolean {
  return !HIDE_DESKTOP_HEADER_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export type DesktopLayout = 'panel' | 'wide' | 'split';

/** PC에서 본문을 얹는 면. wide는 넓은 한 면, split은 화면이 직접 면을 나눈다. */
export function getDesktopLayout(pathname: string): DesktopLayout {
  if (pathname === '/' || isCommunityListRoute(pathname)) return 'split';
  if (pathname === '/journal' || pathname === '/mypage' || pathname === '/qna') return 'wide';
  return 'panel';
}

export function shouldShowBottomNav(pathname: string): boolean {
  if (HIDE_NAV_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return false;
  }
  if (pathname === '/community/search') {
    return false;
  }
  return true;
}

export function shouldShowShellHeader(pathname: string): boolean {
  if (isCommunityListRoute(pathname)) {
    return false;
  }
  if (
    pathname.startsWith('/community/posts/') ||
    pathname.startsWith('/contents/') ||
    pathname.startsWith('/videos/')
  ) {
    return false;
  }
  if (HIDE_SHELL_HEADER_EXACT_PATHS.some((p) => pathname === p)) {
    return false;
  }
  if (HIDE_SHELL_HEADER_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return false;
  }
  return true;
}

export function isCommunityListRoute(pathname: string): boolean {
  if (pathname === '/community') return true;
  return /^\/community\/\d+$/.test(pathname);
}

const MOBILE_TAB_ROOT_TITLES: Record<string, string> = {
  '/contents': '칼럼',
  '/videos': '영상',
  '/mypage': '마이페이지',
  '/journal': '개인일지',
  '/qna': 'FAQ',
  '/consult': '상담문의',
  '/consult/write': '문의 남기기',
};

export function getMobileTabRootTitle(pathname: string): string | null {
  if (isCommunityListRoute(pathname)) {
    return '커뮤니티';
  }
  if (pathname.startsWith('/community/posts/') || pathname.startsWith('/community/write')) {
    return null;
  }
  return MOBILE_TAB_ROOT_TITLES[pathname] ?? null;
}
