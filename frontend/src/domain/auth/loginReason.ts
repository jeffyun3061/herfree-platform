/**
 * 로그인 화면 맨 위 "왜 로그인 화면에 왔는지" 안내 한 줄.
 * from(돌아갈 경로)의 pathname으로만 고르고, 볼 수 있다는 약속은 하지 않는다(열람 권한은 서버가 정한다).
 */
import { safeInternalReturnPath } from '@/domain/auth/returnPath';

const ORIGIN = 'https://herfree.invalid';

function pathnameOf(from: string | null | undefined): string | null {
  if (!from) return null;
  const safe = safeInternalReturnPath(from, '');
  if (!safe) return null;
  try {
    return new URL(safe, ORIGIN).pathname;
  } catch {
    return null;
  }
}

function isUnder(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function loginReasonFor(from: string | null | undefined): string | null {
  const pathname = pathnameOf(from);
  if (!pathname || pathname === '/') return null;
  if (isUnder(pathname, '/admin')) return null;

  if (isUnder(pathname, '/journal') || isUnder(pathname, '/record')) {
    return '개인일지는 로그인 후 쓸 수 있어요. 로그인하면 바로 이어서 돼요.';
  }
  if (isUnder(pathname, '/community/write')) {
    return '글쓰기는 로그인 후 할 수 있어요. 로그인하면 바로 이어서 쓸 수 있어요.';
  }
  if (/^\/community\/posts\/\d+$/.test(pathname)) {
    return '로그인하면 이 글로 돌아가요. 공개 범위에 따라 열람이 제한될 수 있어요.';
  }
  if (isUnder(pathname, '/community')) {
    return '로그인하면 커뮤니티로 돌아가요.';
  }
  if (isUnder(pathname, '/consult')) {
    return '상담문의는 로그인 후 남길 수 있어요. 로그인하면 바로 이어서 돼요.';
  }
  if (isUnder(pathname, '/mypage')) {
    return '마이페이지는 로그인 후 볼 수 있어요.';
  }
  return '로그인하면 보던 화면으로 바로 돌아가요.';
}

/** 로그인 화면 앰버 안내(세션 만료·비밀번호 변경·가입 완료). 있으면 초록 안내 대신 이것만 보인다. */
export function loginStatusNotice(reason: string | null | undefined): string | null {
  switch (reason) {
    case 'session_expired':
      return '로그인이 만료됐어요. 다시 로그인해 주세요.';
    case 'password_reset':
      return '비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.';
    case 'password_changed':
      return '비밀번호가 안전하게 변경되었습니다. 새 비밀번호로 다시 로그인해 주세요.';
    case 'signup_done':
      return '가입이 완료됐어요. 로그인해 주세요.';
    case 'signup_done_wait':
      return '가입이 완료됐어요. 잠시 후 로그인해 주세요.';
    default:
      return null;
  }
}

/** from을 유지한 채 로그인·회원가입 사이를 오가는 주소. */
export function authHrefWithFrom(base: '/login' | '/signup', from: string | null | undefined): string {
  const safe = from ? safeInternalReturnPath(from, '') : '';
  return safe ? `${base}?from=${encodeURIComponent(safe)}` : base;
}
